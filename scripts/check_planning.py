from pathlib import Path
import re
root = Path(__file__).resolve().parents[1]
paths = ["AGENTS.md","README.md","PROJECT_CONTEXT.md","DECISIONS.md","MASTER_PLAN.md","TASKS.md","PROGRESS.md","CHANGELOG.md","NEXT_BATCH_PROMPT.md","docs/PRD.md","docs/SRS.md","docs/architecture/README.md","docs/architecture/USE-CASES.md","docs/architecture/OPTIONS.md","docs/architecture/HLD.md","docs/architecture/LLD.md","docs/architecture/STACK.md","docs/architecture/TRACEABILITY.md","docs/architecture/VALIDATION.md","diagrams/use-case.puml","diagrams/activity.md","diagrams/sequence.md","diagrams/class.md","diagrams/state.md","diagrams/architecture.md"]
for p in paths:
    assert (root/p).is_file() and (root/p).stat().st_size, p
trace = (root/"docs/architecture/TRACEABILITY.md").read_text()
for filename,prefix,count in [("docs/PRD.md","FR",16),("docs/SRS.md","NFR",14)]:
    expected = [f"{prefix}-{i:02}" for i in range(1,count+1)]
    for content in [(root/filename).read_text(),trace]:
        assert re.findall(r"^\| ("+prefix+r"-\d{2}) \|",content,re.M)==expected
for f in root.rglob("*.md"):
    for link in re.findall(r"\[[^\]]+\]\(([^)]+)\)", f.read_text()):
        if not link.startswith(("https://","http://","#")):
            assert (f.parent/link.split("#")[0]).exists(), (f,link)
assert len(re.findall(r"^\| B02-\d{2} \|",(root/"TASKS.md").read_text(),re.M))==9
print("PASS: planning structure, IDs, traceability, local links and nine Batch 02 rows")
