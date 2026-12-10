from pathlib import Path
import re
root = Path(__file__).resolve().parents[1]
paths = ["AGENTS.md","README.md","docs/PRODUCT.md","docs/DECISIONS.md","docs/STATUS.md","CHANGELOG.md","docs/dev/BATCH_06_HANDOFF.md","docs/dev/BASELINE_APPROVAL.md","docs/PRD.md","docs/SRS.md","docs/architecture/README.md","docs/architecture/USE-CASES.md","docs/architecture/OPTIONS.md","docs/architecture/HLD.md","docs/architecture/LLD.md","docs/architecture/STACK.md","docs/architecture/TRACEABILITY.md","docs/architecture/VALIDATION.md","docs/diagrams/use-case.puml","docs/diagrams/activity.md","docs/diagrams/sequence.md","docs/diagrams/class.md","docs/diagrams/state.md","docs/diagrams/architecture.md"]
paths += ["docs/diagrams/erd.md"] + [f"docs/data/{x}.md" for x in ("README","SCHEMA","INVARIANTS","ACCESS","API","IDENTITY","PAYMENT","SECURITY","ACCEPTANCE","VALIDATION","REFERENCES")]
paths += ["docs/REVIEW.md"] + [f"docs/ui/{x}.md" for x in ("README","SITEMAP","CUSTOMER","WORKER","ADMIN","WIREFRAMES","DESIGN_SYSTEM","COPY_RESPONSIVE","ACCEPTANCE","CONTRACT_GAPS","VALIDATION")] + ["docs/ui/wireframes/README.md"] + [f"docs/ui/wireframes/{x}.svg" for x in ("01-public","02-checkout","03-workspaces","04-admin")]
paths += ["docs/data/AMENDMENTS-v0.4.md","docs/data/openapi.v1.json"] + [f"docs/dev/{x}.md" for x in ("README","REPOSITORY","STACK_LOCK","ENVIRONMENT","DEMO_POLICY","BACKLOG","CODEX_MASTER_PROMPT","HANDOFF","CI_TEST_PLAN","READINESS","VALIDATION")] + ["docs/dev/env.example.txt","docs/dev/ci.workflow.example.yml"]
for p in paths:
    assert (root/p).is_file() and (root/p).stat().st_size, p
trace = (root/"docs/architecture/TRACEABILITY.md").read_text()
for filename,prefix,count in [("docs/PRD.md","FR",16),("docs/SRS.md","NFR",14)]:
    expected = [f"{prefix}-{i:02}" for i in range(1,count+1)]
    for content in [(root/filename).read_text(),trace,(root/"docs/data/ACCEPTANCE.md").read_text(),(root/"docs/ui/ACCEPTANCE.md").read_text()]:
        assert re.findall(r"^\| ("+prefix+r"-\d{2}) \|",content,re.M)==expected
for f in [*root.glob("*.md"), *(root/"docs").rglob("*.md"), *(root/".github").rglob("*.md")]:
    for link in re.findall(r"\[[^\]]+\]\(([^)]+)\)", f.read_text()):
        if not link.startswith(("https://","http://","#")):
            assert (f.parent/link.split("#")[0]).exists(), (f,link)
assert len(re.findall(r"^\| B01-\d{2} \|",(root/"docs/STATUS.md").read_text(),re.M))==8
assert len(re.findall(r"^\| B02-\d{2} \|",(root/"docs/STATUS.md").read_text(),re.M))==9
assert len(re.findall(r"^\| B03-\d{2} \|",(root/"docs/STATUS.md").read_text(),re.M))==8
schema=(root/"docs/data/SCHEMA.md").read_text()
entities=(root/"docs/diagrams/erd.md").read_text()
tables=re.findall(r"^\| ([a-z][a-z_]+) \|",schema,re.M)
erd={v.lower() for pair in re.findall(r"^\s*([A-Z_]+)\s+[|}o{]+--[|}o{]+\s+([A-Z_]+)\s*:",entities,re.M) for v in pair if v!="AUTH_USERS"}
assert len(tables)==27 and len(set(tables))==27 and set(tables)==erd
assert re.findall(r"^\| (API-\d{2}) \|",(root/"docs/data/API.md").read_text(),re.M)==[f"API-{i:02}" for i in range(1,76)]
assert re.findall(r"^\| (B04-\d{2}) \|",(root/"docs/STATUS.md").read_text(),re.M)==[f"B04-{i:02}" for i in range(1,9)]
assert re.findall(r"^\| (UI-\d{2}) \|",(root/"docs/ui/SITEMAP.md").read_text(),re.M)==[f"UI-{i:02}" for i in range(1,28)]
import xml.etree.ElementTree as ET
boards=list((root/"docs/ui/wireframes").glob("*.svg"))
assert len(boards)==4
assert sum(len(re.findall(r'<g transform="translate\(', f.read_text())) for f in boards)==28
for f in boards:
    ET.parse(f)
    assert not re.search(r"<script|<foreignObject|href=|onload=",f.read_text())
assert re.findall(r"^\| (B05-\d{2}) \|",(root/"docs/STATUS.md").read_text(),re.M)==[f"B05-{i:02}" for i in range(1,9)]
backlog=(root/"docs/dev/BACKLOG.md").read_text()
for batch in (6,7,8):
    assert re.findall(r"^\| (B"+f"{batch:02}"+r"-\d{2}) \|",backlog,re.M)==[f"B{batch:02}-{i:02}" for i in range(1,9)]
import json
api=json.loads((root/"docs/data/openapi.v1.json").read_text())
rows=re.findall(r"^\| (API-\d{2}) \| (GET|POST|PUT|PATCH|DELETE) ([^|]+?) \|",(root/"docs/data/API.md").read_text(),re.M)
actual={op["operationId"]:(method.upper(),path) for path,methods in api["paths"].items() for method,op in methods.items()}
assert len(actual)==75 and actual=={i:(m,p) for i,m,p in rows}
def check_refs(value):
    if isinstance(value,dict):
        if "$ref" in value:
            r=value["$ref"]
            assert r.startswith("#/"),r
            node=api
            for key in r[2:].split("/"):
                node=node[key]
        for v in value.values(): check_refs(v)
    elif isinstance(value,list):
        for v in value: check_refs(v)
check_refs(api)
print("PASS: planning structure, traceability, links, B01–05 tasks, B06–08 backlog, ERD/API/UI IDs, SVG XML and OpenAPI internal references")
