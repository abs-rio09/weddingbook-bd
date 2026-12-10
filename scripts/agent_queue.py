"""Free task-state reconciliation. Never runs an agent, pushes code or merges PRs."""
import datetime as dt
import json
import os
import re
import subprocess as sp
import sys
from pathlib import Path
from urllib.parse import urlencode

CONTROL = Path(__file__).resolve().parents[1]
REPO = "abs-rio09/weddingbook-bd"
TASKS = json.loads((CONTROL / "scripts/agent-tasks.json").read_text())
BY_ID = {t["id"]: t for t in TASKS}
REPORT = 36
ZONE = dt.timezone(dt.timedelta(hours=6))
STATES = {"agent:backlog", "agent:ready", "agent:in-progress", "agent:review", "agent:done", "agent:retry", "blocked"}
LABELS = {"agent:backlog":"cccccc", "agent:ready":"0e8a16", "agent:in-progress":"1d76db", "agent:review":"fbca04", "agent:done":"0e8a16", "agent:retry":"d4c5f9", "blocked":"b60205", "needs-owner":"e99695"}

def api(path, method="GET", data=None):
    cmd = ["gh", "api", "--method", method, "-H", "Accept: application/vnd.github+json", path]
    if data is not None:
        cmd += ["--input", "-"]
    out = sp.run(cmd, input=json.dumps(data) if data is not None else None, capture_output=True, text=True, check=True).stdout
    return json.loads(out) if out.strip() else None

def endpoint(s):
    return "repos/" + REPO + "/" + s

def get(s):
    return api(endpoint(s))

def pages(s, **params):
    result = []
    for n in range(1, 101):
        data = get(s + "?" + urlencode({**params, "per_page":100,"page":n}))
        if not isinstance(data, list):
            raise RuntimeError("Expected a paginated list")
        result.extend(data)
        if len(data) < 100:
            return result
    raise RuntimeError("Pagination limit reached")

def issue(n):
    return get(f"issues/{n}")

def labels(i):
    return {x["name"] for x in i["labels"]}

def add(n, *names):
    api(endpoint(f"issues/{n}/labels"), "POST", {"labels":list(names)})

def remove(n, name):
    if name in labels(issue(n)):
        api(endpoint(f"issues/{n}/labels/{name}"), "DELETE")

def state(n, name, owner=False):
    # Add first, then remove only managed status labels. Preserve unrelated labels.
    add(n, name, *(["needs-owner"] if owner else []))
    current = labels(issue(n))
    for old in (current & STATES) - {name}:
        remove(n, old)

def comment(n, body):
    api(endpoint(f"issues/{n}/comments"), "POST", {"body":body})

def sha(branch="main"):
    return get("git/ref/heads/" + branch)["object"]["sha"]

def branch(t):
    return "agent/" + t["id"]

def marker(t):
    return "<!-- weddingbook-agent-task:" + t["id"] + " -->"

def pr_for(t, prs):
    candidates = [p for p in prs if p["base"]["ref"] == "main" and p["head"]["ref"] == branch(t)
                  and (p["head"].get("repo") or {}).get("full_name") == REPO]
    live = [p for p in candidates if p["state"] == "open"]
    if len(live) > 1:
        raise RuntimeError("Duplicate live PR for " + t["id"])
    return live[0] if live else next((p for p in candidates if p.get("merged_at") and owned(t,p)), next(iter(candidates), None))

def owned(t, p):
    return marker(t) in (p.get("body") or "")

def ci(p):
    head = p["head"]["sha"]
    query = urlencode({"event":"pull_request","head_sha":head,"per_page":100})
    runs = get("actions/workflows/ci.yml/runs?" + query)["workflow_runs"]
    runs = [r for r in runs if r["head_sha"] == head and r["head_branch"] == p["head"]["ref"]]
    if not runs:
        return "pending"
    r = max(runs, key=lambda x: (x["run_number"],x["run_attempt"]))
    if r["status"] != "completed":
        return "pending"
    if r["conclusion"] != "success":
        return "failed"
    jobs = get(f"actions/runs/{r['id']}/attempts/{r['run_attempt']}/jobs?per_page=100")["jobs"]
    return "green" if any(j["name"] == "MVP CI" and j["conclusion"] == "success" for j in jobs) else "failed"

def initialize():
    existing = {x["name"] for x in pages("labels")}
    for name,color in LABELS.items():
        if name not in existing:
            api(endpoint("labels"), "POST", {"name":name,"color":color,"description":"WeddingBook BD task queue"})
    # All issue numbers are committed and checked, not sourced from arbitrary issue text.
    for t in TASKS:
        i = issue(t["issue"])
        if not i["title"].startswith(t["id"] + " —") or i.get("pull_request"):
            raise RuntimeError("Task issue identity mismatch")
        if not labels(i) & STATES and i["state"] == "open":
            state(t["issue"], "blocked" if t["external_gate"] else "agent:backlog", t["external_gate"])

def all_prs():
    return pages("pulls", state="all", sort="updated", direction="desc")

def verified_done(t, i, p):
    return bool(i["state"] == "closed" and "agent:done" in labels(i)
                and p and p.get("merged_at") and owned(t,p) and ci(p) == "green")

def snapshot():
    issues = {i["number"]:i for i in pages("issues",state="all") if not i.get("pull_request")}
    prs = all_prs()
    done=set()
    for t in TASKS:
        i=issues[t["issue"]]
        if not i["title"].startswith(t["id"]+" —"):
            raise RuntimeError("Task issue identity mismatch")
        p=pr_for(t,prs)
        if verified_done(t,i,p):
            done.add(t["id"])
    return issues,prs,done

def sync():
    initialize()
    issues,prs,done=snapshot()
    for t in TASKS:
        n=t["issue"]
        i=issues[n]
        l=labels(i)
        p=pr_for(t,prs)
        if t["id"] in done:
            continue
        if p and p.get("merged_at") and owned(t,p):
            if ci(p)=="green":
                state(n,"agent:done")
                remove(n,"needs-owner")
                if i["state"]=="open":
                    comment(n,f"Verified owner-merged PR #{p['number']}; MVP CI passed for {p['head']['sha']}.")
                    api(endpoint(f"issues/{n}"),"PATCH",{"state":"closed","state_reason":"completed"})
                done.add(t["id"])
            elif "blocked" not in l:
                state(n,"blocked",True)
                comment(n,f"PR #{p['number']} merged without verified green MVP CI. Review the exact head checks; not counted as done.")
            continue
        if i["state"]!="open" or p and p["state"]=="open" or l&{"agent:in-progress","agent:review","blocked","needs-owner"}:
            continue
        if t["external_gate"] and "agent:ready" not in l:
            continue
        target="agent:ready" if set(t["depends"])<=done else "agent:backlog"
        if target not in l:
            state(n,target)
    print(f"Verified merged tasks: {len(done)}/24. No model/API call or code publication.")

def progress_text(done):
    return "| Batch | Verified | Pending |\n|---|---:|---:|\n"+"".join(f"| B{b:02} | {sum(x.startswith(f'B{b:02}-') for x in done)}/8 | {8-sum(x.startswith(f'B{b:02}-') for x in done)} |\n" for b in (6,7,8))

def report():
    now=dt.datetime.now(ZONE)
    date=now.date()
    tag=f"<!-- daily-report:{date} -->"
    if any(tag in c["body"] for c in pages(f"issues/{REPORT}/comments")):
        return
    issues,prs,done=snapshot()
    yesterday=[]; active=[]; blocked=[]
    for t in TASKS:
        n=t["issue"]
        i=issues[n]
        p=pr_for(t,prs)
        l=labels(i)
        link=f"[{t['id']} (#{n})](https://github.com/{REPO}/issues/{n})"
        if t["id"] in done:
            when=dt.datetime.fromisoformat(p["merged_at"].replace("Z","+00:00")).astimezone(ZONE)
            if when.date()==date-dt.timedelta(days=1):
                yesterday.append(link)
        elif l&{"blocked","needs-owner","agent:retry"}:
            blocked.append(link+" ("+", ".join(sorted(l&{"blocked","needs-owner","agent:retry"}))+")")
        elif l&{"agent:in-progress","agent:review"}:
            active.append(link)
    fmt=lambda xs:"\n".join("- "+x for x in xs) or "- None"
    comment(REPORT,f"{tag}\n### {date} — Daily Report\n**Done yesterday**\n{fmt(yesterday)}\n\n**In progress / review**\n{fmt(active)}\n\n**Blocked / needs owner**\n{fmt(blocked)}\n\n**MVP:** {len(done)}/24 verified ({len(done)/24:.1%}).")

def selftest():
    assert len(TASKS)==24 and len(BY_ID)==24 and len({t["issue"] for t in TASKS})==24
    seen=set()
    for t in TASKS:
        assert re.fullmatch(r"B0[678]-0[1-8]",t["id"])
        assert set(t["depends"])<=seen
        seen.add(t["id"])
    assert BY_ID["B08-07"]["external_gate"]
    assert "0/8" in progress_text(set())
    print("Queue manifest and dependency DAG OK")

if __name__=="__main__":
    if os.getenv("GITHUB_REPOSITORY",REPO)!=REPO:
        raise RuntimeError("Unexpected repository")
    cmd=sys.argv[1]
    if cmd=="progress":
        print(progress_text(snapshot()[2]),end="")
    else:
        {"sync":sync,"report":report,"selftest":selftest}[cmd]()
