from pathlib import Path
import re
root = Path(__file__).resolve().parents[1]
required = ["AGENTS.md", "PROJECT_CONTEXT.md", "MASTER_PLAN.md", "TASKS.md", "PROGRESS.md", "DECISIONS.md", "CHANGELOG.md", "NEXT_BATCH_PROMPT.md", "README.md", "docs/AUTOMATION_PROTOCOL.md", "docs/01-VISION.md", "docs/02-PROBLEM.md", "docs/03-MARKET-BUSINESS.md", "docs/04-STAKEHOLDERS.md", "docs/05-REQUIREMENTS.md", "docs/06-MVP-SCOPE.md", "docs/SRS.md", "docs/PRD.md"]
for f in required:
    assert (root / f).is_file() and (root / f).stat().st_size > 0, f
prd = (root / "docs/PRD.md").read_text()
srs = (root / "docs/SRS.md").read_text()
tasks = (root / "TASKS.md").read_text()
for text, prefix, count in [(prd, "FR", 13), (srs, "NFR", 12)]:
    actual = re.findall(r"^\| (" + prefix + r"-\d{2}) \|", text, re.M)
    assert actual == [f"{prefix}-{i:02}" for i in range(1, count+1)], actual
assert len(re.findall(r"^\| B01-\d{2} \|", tasks, re.M)) == 8
for f in root.rglob("*.md"):
    for link in re.findall(r"\[[^\]]+\]\(([^)]+)\)", f.read_text()):
        if not link.startswith(("https://", "http://", "#")):
            assert (f.parent / link.split("#")[0]).exists(), (f, link)
print(f"PASS: {len(required)} required documents, 13 FR IDs, 12 NFR IDs, 8 Batch 01 task rows, Markdown links checked.")
