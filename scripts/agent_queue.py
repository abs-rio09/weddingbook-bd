"""Trusted queue controller. Runs only on GitHub-hosted runners; never executes agent-written code with a write credential."""
import datetime as dt
import json
import os
import re
import subprocess as sp
import sys
from pathlib import Path
from urllib.parse import urlencode

CONTROL = Path(__file__).resolve().parents[1]
ROOT = Path(os.getenv("AGENT_WORKTREE", str(CONTROL))).resolve()
REPO = "abs-rio09/weddingbook-bd"
TASKS = json.loads((CONTROL / "scripts/agent-tasks.json").read_text())
BY_ID = {t["id"]: t for t in TASKS}
REPORT = 36
ZONE = dt.timezone(dt.timedelta(hours=6))
STATES = {"agent:backlog", "agent:ready", "agent:in-progress", "agent:review", "agent:done", "agent:retry", "blocked"}
LABELS = {"agent:backlog":"cccccc", "agent:ready":"0e8a16", "agent:in-progress":"1d76db", "agent:review":"fbca04", "agent:done":"0e8a16", "agent:retry":"d4c5f9", "blocked":"b60205", "needs-owner":"e99695"}
RUN_URL = "https://github.com/" + REPO + "/actions/runs/" + os.getenv("GITHUB_RUN_ID", "unknown")

def git(*args, capture=False, env=None):
    return sp.run(["git", "-c", "core.hooksPath=/dev/null", *args], cwd=ROOT, check=True, text=True, capture_output=capture, env=env).stdout if capture else sp.run(["git", "-c", "core.hooksPath=/dev/null", *args], cwd=ROOT, check=True, env=env)

def api(path, method="GET", data=None, publish=False):
    e = os.environ.copy()
    if publish:
        e["GH_TOKEN"] = e.get("PUBLISH_TOKEN", "")
        if not e["GH_TOKEN"]:
            raise RuntimeError("AGENT_PUBLISH_TOKEN missing")
    e.pop("PUBLISH_TOKEN", None)
    cmd = ["gh", "api", "--method", method, "-H", "Accept: application/vnd.github+json", path]
    if data is not None:
        cmd += ["--input", "-"]
    out = sp.run(cmd, input=json.dumps(data) if data is not None else None, capture_output=True, text=True, check=True, env=e).stdout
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
    return live[0] if live else next(iter(candidates), None)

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

def risk(t, p):
    # Deliberately conservative: unknown paths and changes to authorization,
    # security, payment, policy, data/migrations or infrastructure are human-reviewed.
    if t["owner_review"]:
        return True
    p = get(f"pulls/{p['number']}")
    files = pages(f"pulls/{p['number']}/files")
    if len(files) != p["changed_files"] or not files:
        return True
    root_allowed = {"package.json","package-lock.json","tsconfig.json","next-env.d.ts",
                    "next.config.ts","next.config.mjs","eslint.config.mjs","postcss.config.mjs",
                    "vitest.config.ts","playwright.config.ts",".gitignore","README.md"}
    safe = re.compile(r"^(?:src/(?:app|components|styles|lib/ui)/|app/|components/|public/|tests/|docs/dev/verification/)")
    sensitive = re.compile(r"(?:api|auth|admin|server|security|payment|policy|rls|migrations|supabase|middleware|session|permission|role|login|credential|otp)",re.I)
    changes = re.compile(r"\b(?:service_role|serviceRole|disable row level security|drop table|truncate|create policy|alter policy|grant all|OPENAI_API_KEY|live payment|production deploy)\b",re.I)
    for f in files:
        path = f["filename"]
        if sensitive.search(path) or not (path in root_allowed or safe.match(path)) or f.get("previous_filename") or f.get("status") == "removed":
            return True
        if path=="package-lock.json":
            continue  # generated in isolated validate job; checked by npm ci and validate()
        if "patch" not in f:
            return True
        if changes.search("\n".join(line[1:] for line in f["patch"].splitlines() if line.startswith("+") and not line.startswith("+++"))):
            return True
    return False

def protected():
    # Require an active strict main rule, no admin bypass assumed.
    if not get("branches/main").get("protected"):
        return False
    rules = get("rules/branches/main")
    required = [r["parameters"] for r in rules if r["type"] == "required_status_checks"]
    return (any(r["type"] == "pull_request" for r in rules)
            and any(r["type"] == "non_fast_forward" for r in rules)
            and any(r["type"] == "deletion" for r in rules)
            and any(r.get("strict_required_status_checks_policy") and any(c.get("context") == "MVP CI" for c in r.get("required_status_checks",[])) for r in required))

def merge_if_safe(t, p):
    n = t["issue"]
    if p["draft"] or ci(p) != "green" or not owned(t,p):
        return False
    if risk(t,p) or "needs-owner" in labels(issue(n)) or "needs-owner" in labels(issue(p["number"])):
        if "needs-owner" not in labels(issue(n)):
            add(n,"needs-owner")
        if "needs-owner" not in labels(issue(p["number"])):
            add(p["number"],"needs-owner")
        return False
    if os.getenv("ENABLED") != "true" or not os.getenv("PUBLISH_TOKEN") or not protected():
        return False
    current = sha()
    full = get(f"pulls/{p['number']}")
    head = p["head"]["sha"]
    compare = get(f"compare/{current}...{head}")
    if full["head"]["sha"] != head or full["base"]["sha"] != current or compare["merge_base_commit"]["sha"] != current or not full["mergeable"]:
        return False
    # Immediate squash after green, with expected head. Never arm future automatic
    # merge against a different, unreviewed diff. Strict branch rules protect base.
    result = api(endpoint(f"pulls/{p['number']}/merge"), "PUT", {"sha":head,"merge_method":"squash","commit_title":"feat: "+t["id"]+" "+t["title"]}, publish=True)
    return result.get("merged",False)

def reconcile(prs):
    done = set()
    for t in TASKS:
        n=t["issue"]
        i=issue(n)
        p=pr_for(t,prs)
        if p and p.get("merged_at") and owned(t,p):
            if verified_done(t,i,p):
                done.add(t["id"])
            elif ci(p) == "green":
                state(n,"agent:done")
                remove(n,"needs-owner")
                if i["state"] == "open":
                    comment(n, f"Verified merged PR #{p['number']} with successful MVP CI at {p['head']['sha']}.")
                    api(endpoint(f"issues/{n}"),"PATCH",{"state":"closed","state_reason":"completed"})
                done.add(t["id"])
        elif p and p["state"]=="open" and owned(t,p):
            if merge_if_safe(t,p):
                # Re-read actual merged state before marking complete.
                merged=get(f"pulls/{p['number']}")
                if merged.get("merged_at") and ci(merged)=="green":
                    state(n,"agent:done")
                    comment(n,f"Squash-merged #{p['number']} after MVP CI at {merged['head']['sha']}.")
                    api(endpoint(f"issues/{n}"),"PATCH",{"state":"closed","state_reason":"completed"})
                    done.add(t["id"])
    return done

def progress_text(done):
    return "| Batch | Verified | Pending |\n|---|---:|---:|\n" + "".join(f"| B{b:02} | {sum(x.startswith(f'B{b:02}-') for x in done)}/8 | {8-sum(x.startswith(f'B{b:02}-') for x in done)} |\n" for b in (6,7,8))

def progress_pr(done, prs):
    # One separate small generated progress PR, never direct main writes.
    if os.getenv("ENABLED")!="true" or not os.getenv("PUBLISH_TOKEN"):
        return
    main=sha()
    text=progress_text(done)
    import base64
    old=base64.b64decode(get("contents/PROGRESS.md?ref="+main)["content"]).decode()
    candidates=[p for p in prs if p["state"]=="open" and p["head"]["ref"].startswith("agent/progress-") and "<!-- weddingbook-progress -->" in (p.get("body") or "")]
    for p in candidates:
        files=pages(f"pulls/{p['number']}/files")
        if [f["filename"] for f in files] != ["PROGRESS.md"] or (p["head"].get("repo") or {}).get("full_name") != REPO:
            continue
        c=get(f"compare/{main}...{p['head']['sha']}")
        if c["merge_base_commit"]["sha"]==main and ci(p)=="green" and protected():
            api(endpoint(f"pulls/{p['number']}/merge"),"PUT",{"sha":p["head"]["sha"],"merge_method":"squash","commit_title":"docs: update verified MVP progress"},publish=True)
            return
        if c["merge_base_commit"]["sha"]!=main:
            api(endpoint(f"pulls/{p['number']}"),"PATCH",{"state":"closed"},publish=True)
        else:
            return
    if text==old:
        return
    # Use Git data API; no execution, no workflow changes.
    commit=get("git/commits/"+main)
    tree=api(endpoint("git/trees"),"POST",{"base_tree":commit["tree"]["sha"],"tree":[{"path":"PROGRESS.md","mode":"100644","type":"blob","content":text}]},publish=True)
    c=api(endpoint("git/commits"),"POST",{"message":"docs: update verified MVP progress","tree":tree["sha"],"parents":[main]},publish=True)
    name="agent/progress-"+main[:12]
    api(endpoint("git/refs"),"POST",{"ref":"refs/heads/"+name,"sha":c["sha"]},publish=True)
    api(endpoint("pulls"),"POST",{"title":"docs: update verified MVP progress","head":name,"base":"main","body":"<!-- weddingbook-progress -->\nGenerated from verified task merges."},publish=True)

def claims_today():
    now=dt.datetime.now(ZONE)
    start=now.replace(hour=0,minute=0,second=0,microsecond=0).astimezone(dt.timezone.utc).isoformat()
    return sum(c["user"]["login"]=="github-actions[bot]" and "<!-- wb-agent-claim:" in c["body"] for c in pages("issues/comments",since=start))

def attempts(t):
    return sum(c["user"]["login"]=="github-actions[bot]" and "<!-- wb-agent-failed:" in c["body"] for c in pages(f"issues/{t['issue']}/comments"))

def repairs(t):
    return sum(c["user"]["login"]=="github-actions[bot]" and "<!-- wb-agent-repair:" in c["body"] for c in pages(f"issues/{t['issue']}/comments"))

def prepare():
    initialize()
    prs=all_prs()
    done=reconcile(prs)
    prs=all_prs()
    # Sync label states before enabling any billable execution.
    candidates=[]
    fixes=[]
    for t in TASKS:
        n=t["issue"]
        i=issue(n)
        l=labels(i)
        p=pr_for(t,prs)
        if i["state"]!="open" or t["id"] in done or t["external_gate"] or "agent:in-progress" in l or "blocked" in l:
            continue
        if p:
            if p["state"]=="open" and owned(t,p):
                check=ci(p)
                if check=="failed" and attempts(t)<2 and repairs(t)<2:
                    fixes.append((t,p))
                elif check=="failed":
                    state(n,"blocked",True)
                    comment(n,f"CI repair limit reached for PR #{p['number']}; review failing job and resolve before retry.")
                elif "agent:review" not in l:
                    state(n,"agent:review",t["owner_review"])
            continue
        if not set(t["depends"]) <= done:
            if "agent:backlog" not in l:
                state(n,"agent:backlog")
            continue
        if "needs-owner" in l:
            continue
        if not l & {"agent:ready","agent:retry"}:
            state(n,"agent:ready")
        candidates.append((t,None))
    if dt.datetime.now(ZONE).date()>dt.date(2027,1,8) or os.getenv("ENABLED")!="true" or os.getenv("HAS_OPENAI","").lower()!="true" or not os.getenv("PUBLISH_TOKEN"):
        print("Execution disabled or owner secrets missing. Labels synchronized only.")
        return
    try:
        progress_pr(done,prs)
    except sp.CalledProcessError:
        print("Progress PR deferred; check owner permissions or existing branch.")
    try:
        limit=int(os.getenv("DAILY_LIMIT") or "4")
    except ValueError:
        raise RuntimeError("Invalid daily run limit")
    if not 1 <= limit <= 12:
        raise RuntimeError("AGENT_MAX_RUNS_PER_DAY must be 1..12")
    if claims_today()>=limit:
        print("Daily claim cap reached.")
        return
    for t,p in fixes+candidates:
        n=t["issue"]
        fresh=issue(n)
        if fresh["state"]!="open" or labels(fresh)&{"agent:in-progress","blocked","agent:done"}:
            continue
        base=sha()
        name=branch(t)
        head=p["head"]["sha"] if p else base
        if p:
            # A stale branch must be reconciled separately; no overwrites/rebases.
            if get(f"compare/{base}...{head}")["merge_base_commit"]["sha"]!=base or sha(name)!=head:
                state(n,"blocked")
                comment(n,"Branch is stale or moved; sync/reconcile existing PR before retry. No overwrite.")
                continue
        else:
            refs=pages("branches")
            existing=next((b for b in refs if b["name"]==name),None)
            if existing:
                # Only retry our own failed, untouched claim.
                if "agent:retry" not in labels(fresh) or existing["commit"]["sha"]!=base:
                    state(n,"blocked")
                    comment(n,"Existing branch claim detected; coordinate with its agent. No overwrite.")
                    continue
            else:
                try:
                    api(endpoint("git/refs"),"POST",{"ref":"refs/heads/"+name,"sha":base})
                except sp.CalledProcessError:
                    continue
        if attempts(t)>=2:
            state(n,"blocked")
            continue
        state(n,"agent:in-progress")
        comment(n,f"<!-- wb-agent-claim:{os.getenv('GITHUB_RUN_ID')} -->"+(f"\n<!-- wb-agent-repair:{os.getenv('GITHUB_RUN_ID')} -->" if p else "")+f"\nClaimed {t['id']}; branch {name}, base {base}, head {head}. [Run]({RUN_URL}).")
        with open(os.environ["GITHUB_OUTPUT"],"a") as f:
            for k,v in {"issue":n,"task":t["id"],"head":head,"base":base,"branch":name,"mode":"repair" if p else "implement"}.items():
                f.write(f"{k}={v}\n")
        return

def prompt(task_id, mode):
    t=BY_ID[task_id]
    print("Implement exactly the canonical task below. This owner-authorized local MVP task is not permission for production, paid services other than this approved Codex call, live keys, data deletion, or scope changes. Read AGENTS.md, docs/PRD.md, docs/SRS.md, docs/dev/BACKLOG.md, relevant contracts and current code. Do not change automation, workflow, task state, approval policies or issue/PR metadata. Do not use or request secrets. Use fictional data, fake payments and local mail only. Security/auth/RLS changes must remain reviewable; never weaken tests or grants. If repair mode, diagnose the existing failing change and fix without bypassing checks. Keep one small task diff, add task-specific tests and concise evidence in docs/dev/verification/"+task_id+".md. Record actual commands and exit codes, unrun checks and limitations. Do not claim success for unrun commands. Do not push or merge. For B06-01 use exact supported dependencies, Node 24, npm scripts lint, typecheck, test and build, and generate package-lock if registry access permits; a separate credential-free step can resolve the lockfile. Never edit .github or scripts/agent_queue.py. Do not invent real provider credentials.")
    print(json.dumps({"mode":mode,"task":t},ensure_ascii=False,indent=2))

def validate():
    # Run before credential use in publisher. Reject control-plane changes,
    # special file modes, ignored secret-like names and unexpected paths.
    paths=git("diff","--cached","--name-only","--no-renames","-z",capture=True).split("\0")
    allowed_root={"package.json","package-lock.json","tsconfig.json","next-env.d.ts","next.config.ts","next.config.mjs","eslint.config.mjs","postcss.config.mjs","vitest.config.ts","playwright.config.ts",".gitignore","README.md",".env.example"}
    allowed_prefix=("app/","src/","components/","public/","tests/","types/","supabase/","docs/dev/verification/")
    for p in filter(None,paths):
        if any(c in p for c in ("\n","\r","\t","\\")) or ".." in Path(p).parts or not (p in allowed_root or p.startswith(allowed_prefix)):
            raise RuntimeError("Prohibited control/unexpected path: "+repr(p))
        if any(part.startswith(".env") and part!=".env.example" or part in {".git",".github","node_modules",".gitattributes",".gitmodules",".npmrc"} or part.endswith((".pem",".key",".p12")) for part in Path(p).parts):
            raise RuntimeError("Prohibited secret/control path")
        entries=git("ls-files","--stage","--",p,capture=True)
        for line in entries.splitlines():
            if line.split()[0] not in {"100644","100755"}:
                raise RuntimeError("Special file mode rejected")
    if not any(paths):
        raise RuntimeError("Empty patch")
    pkg=ROOT/"package.json"
    if pkg.exists():
        data=json.loads(pkg.read_text())
        for key in ("dependencies","devDependencies","optionalDependencies"):
            for name,version in data.get(key,{}).items():
                if not re.fullmatch(r"\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?",str(version)):
                    raise RuntimeError("Direct dependency must use an exact registry version: "+name)
    lock=ROOT/"package-lock.json"
    if lock.exists():
        entries=json.loads(lock.read_text()).get("packages",{})
        for entry in entries.values():
            resolved=entry.get("resolved","")
            if resolved and not resolved.startswith("https://registry.npmjs.org/"):
                raise RuntimeError("Non-registry lockfile resolution rejected")
    added=git("diff","--cached","--no-ext-diff","--unified=0",capture=True)
    known_secret=re.compile(r"(?:sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{24,}|github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)")
    if any(known_secret.search(line) for line in added.splitlines() if line.startswith("+") and not line.startswith("+++")):
        raise RuntimeError("Possible credential detected; patch rejected without printing value")

def publish():
    t=BY_ID[os.environ["TASK"]]
    n=t["issue"]
    name=branch(t)
    head=os.environ["HEAD_SHA"]
    base=os.environ["BASE_SHA"]
    if str(n)!=os.environ["ISSUE"] or name!=os.environ["BRANCH"] or not re.fullmatch(r"[0-9a-f]{40}",head) or not re.fullmatch(r"[0-9a-f]{40}",base):
        raise RuntimeError("Invalid task binding")
    if sha()!=base or sha(name)!=head or "agent:in-progress" not in labels(issue(n)):
        raise RuntimeError("Base, branch or claim changed; no push")
    patch=os.environ["PATCH"]
    if Path(patch).stat().st_size>2000000:
        raise RuntimeError("Oversize patch")
    # No application command is executed in this job.
    git("apply","--check","--index",patch)
    git("apply","--index",patch)
    # The running Python module was loaded from the trusted checkout.
    validate()
    git("config","user.name","WeddingBook BD agent")
    git("config","user.email","github-actions[bot]@users.noreply.github.com")
    previous=pr_for(t,all_prs())
    if previous and (previous["state"]!="open" or not owned(t,previous) or previous["head"]["sha"]!=head):
        raise RuntimeError("Unexpected existing PR ownership")
    git("commit","-m",f"feat: {t['id']} {t['title']}")
    e=os.environ.copy()
    e["GH_TOKEN"]=e.pop("PUBLISH_TOKEN")
    sp.run(["gh","auth","setup-git"],check=True,env=e,cwd=ROOT)
    if sha()!=base or sha(name)!=head:
        raise RuntimeError("Ref moved before publication")
    git("push","origin",f"HEAD:refs/heads/{name}",env=e)
    p=pr_for(t,all_prs())
    if not p:
        p=api(endpoint("pulls"),"POST",{"title":f"feat: {t['id']} {t['title']}","head":name,"base":"main","body":marker(t)+f"\nTask #{n}\n\nAcceptance: {t['acceptance']}\n\nProposed implementation; CI and task-specific evidence pending. [Agent run]({RUN_URL}).\nNo live services or production deployment."},publish=True)
    elif p["state"]!="open" or not owned(t,p):
        raise RuntimeError("Unexpected PR ownership")
    needs=t["owner_review"] or risk(t,get(f"pulls/{p['number']}"))
    state(n,"agent:review",needs)
    if needs:
        add(p["number"],"needs-owner")
    comment(n,f"PR #{p['number']} published; CI/acceptance review pending. [Run]({RUN_URL}).")

def handoff():
    t=BY_ID[os.environ["TASK"]]
    n=t["issue"]
    if str(n)!=os.environ["ISSUE"]:
        raise RuntimeError("Invalid issue")
    if os.getenv("RESULT")=="success":
        return
    if "agent:in-progress" not in labels(issue(n)):
        return
    comment(n,f"<!-- wb-agent-failed:{os.getenv('GITHUB_RUN_ID')} -->\nRun did not publish a verified patch. Review [run]({RUN_URL}) for exact failing step; retry only after checking branch and claim. No task completion claimed.")
    state(n,"blocked" if attempts(t)>=2 else "agent:retry")

def report():
    now=dt.datetime.now(ZONE)
    date=now.date()
    tag=f"<!-- daily-report:{date} -->"
    if any(tag in c["body"] for c in pages(f"issues/{REPORT}/comments")):
        return
    prs=all_prs()
    done=[]; yesterday=[]; active=[]; blocked=[]
    for t in TASKS:
        n=t["issue"]
        i=issue(n)
        p=pr_for(t,prs)
        l=labels(i)
        link=f"[{t['id']} (#{n})](https://github.com/{REPO}/issues/{n})"
        if verified_done(t,i,p):
            done.append(t["id"])
            when=dt.datetime.fromisoformat(p["merged_at"].replace("Z","+00:00")).astimezone(ZONE)
            if when.date()==date-dt.timedelta(days=1):
                yesterday.append(link)
        elif l&{"blocked","needs-owner","agent:retry"}:
            blocked.append(link+" ("+", ".join(sorted(l&{"blocked","needs-owner","agent:retry"}))+")")
        elif l&{"agent:in-progress","agent:review"}:
            active.append(link)
    fmt=lambda xs:"\n".join("- "+x for x in xs) or "- None"
    body=f"{tag}\n### {date} — Daily Report\n**Done yesterday**\n{fmt(yesterday)}\n\n**In progress / review**\n{fmt(active)}\n\n**Blocked / needs owner**\n{fmt(blocked)}\n\n**MVP:** {len(done)}/24 verified ({len(done)/24:.1%})."
    if os.getenv("ENABLED")!="true":
        body+="\n\nAgent execution disabled; awaiting owner setup."
    comment(REPORT,body)

if __name__=="__main__":
    if os.getenv("GITHUB_REPOSITORY",REPO)!=REPO:
        raise RuntimeError("Unexpected repository")
    cmd=sys.argv[1]
    if cmd=="selftest":
        assert len(TASKS)==24 and len(BY_ID)==24 and len({t["issue"] for t in TASKS})==24
        seen=set()
        for t in TASKS:
            assert re.fullmatch(r"B0[678]-0[1-8]",t["id"])
            assert set(t["depends"]) <= seen
            seen.add(t["id"])
        assert BY_ID["B08-07"]["external_gate"]
        assert "0/8" in progress_text(set())
        print("Queue manifest and dependency DAG OK")
    elif cmd=="prompt":
        prompt(sys.argv[2],sys.argv[3])
    else:
        {"prepare":prepare,"validate":validate,"publish":publish,"handoff":handoff,"report":report}[cmd]()
