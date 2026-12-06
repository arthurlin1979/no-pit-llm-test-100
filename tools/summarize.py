#!/usr/bin/env python3
"""Summarize a results JSON: per-question time, tokens, tokens/sec + totals.

Usage: python3 tools/summarize.py results.json
"""
import json
import sys


def main(path):
    d = json.load(open(path))
    rows = d.get("results", [])
    print(f"file: {path}")
    print(f"ts: {d.get('ts')}  model: {d.get('model', '?')}  base: {d.get('base', '?')}")
    print(f"pass: {d.get('pass')}")
    print()
    print("| id | pass | ms | prompt_tok | completion_tok | tok/s |")
    print("|---|---:|---:|---:|---:|---:|")
    tot_ms = tot_pt = tot_ct = 0
    for r in rows:
        ms = r.get("ms")
        pt = r.get("prompt_tokens")
        ct = r.get("completion_tokens")
        tps = r.get("tokens_per_sec")
        if tps is None and ms and ct:
            tps = round(ct / (ms / 1000), 2)
        print(f"| {r.get('id')} | {'PASS' if r.get('pass') else 'FAIL'} | "
              f"{ms if ms is not None else '-'} | {pt if pt is not None else '-'} | "
              f"{ct if ct is not None else '-'} | {tps if tps is not None else '-'} |")
        tot_ms += ms or 0
        tot_pt += pt or 0
        tot_ct += ct or 0
    print()
    print(f"total_ms={tot_ms}  prompt_tokens={tot_pt}  completion_tokens={tot_ct}")
    if tot_ms:
        print(f"avg_tokens_per_sec={round(tot_ct / (tot_ms / 1000), 2)}")
    if d.get("summary"):
        print(f"runner_summary={json.dumps(d['summary'], ensure_ascii=False)}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("usage: python3 tools/summarize.py results.json", file=sys.stderr)
        sys.exit(2)
    main(sys.argv[1])
