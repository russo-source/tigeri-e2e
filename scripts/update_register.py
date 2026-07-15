#!/usr/bin/env python3
"""Fold Playwright results.json into Tigeri_Test_Case_Register.xlsx.

Maps test titles tagged like "[EXP-12] ..." to register Test IDs.
Usage: python3 scripts/update_register.py results.json path/to/Tigeri_Test_Case_Register.xlsx [tester]
"""
import json, re, sys, datetime
from openpyxl import load_workbook

def walk(suite, out):
    for s in suite.get("suites", []):
        walk(s, out)
    for spec in suite.get("specs", []):
        m = re.match(r"\[([A-Z]+-[0-9]+[a-z-]*(?:/[A-Z]+-[0-9]+)?)\]", spec["title"])
        if not m:
            continue
        ok = all(t.get("results") and t["results"][-1]["status"] == "passed" for t in spec["tests"])
        note = ""
        for t in spec["tests"]:
            for r in t.get("results", []):
                for a in r.get("annotations", []) or []:
                    note += f"{a.get('type')}: {a.get('description','')}\n"
                if r.get("error"):
                    note += (r["error"].get("message") or "")[:300]
        for tid in m.group(1).split("/"):
            tid = tid.split("-ui")[0].split("-deep")[0].split("-lite")[0]
            out[tid] = ("Pass" if ok else "Fail", note.strip()[:900])

def main():
    results_path, xlsx_path = sys.argv[1], sys.argv[2]
    tester = sys.argv[3] if len(sys.argv) > 3 else "automated"
    data = json.load(open(results_path))
    verdicts = {}
    for suite in data.get("suites", []):
        walk(suite, verdicts)
    wb = load_workbook(xlsx_path)
    ws = wb["Register"]
    today = datetime.date.today().isoformat()
    hits = 0
    for row in ws.iter_rows(min_row=2):
        tid = row[0].value
        if tid in verdicts:
            status, note = verdicts[tid]
            row[10].value = status          # K Status
            row[11].value = note or row[11].value  # L Actual result
            row[12].value = tester          # M Tester
            row[13].value = today           # N Date
            hits += 1
    wb.save(xlsx_path)
    print(f"updated {hits} register rows from {len(verdicts)} tagged results")

if __name__ == "__main__":
    main()
