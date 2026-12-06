#!/usr/bin/env python3
"""Compare two results JSON files from the same paper.

Usage: python3 tools/compare.py with.json without.json
Prints overall pass counts and which items flipped.
"""
import json
import sys


def load(p):
    d = json.load(open(p))
    return d, {r["id"]: bool(r.get("pass")) for r in d.get("results", [])}


def main(a_path, b_path):
    a, ra = load(a_path)
    b, rb = load(b_path)
    print(f"A: {a_path}  pass={a.get('pass')}")
    print(f"B: {b_path}  pass={b.get('pass')}")
    print()
    ids = [i for i in ra if i in rb]
    only_a = sorted([i for i in ra if ra[i] and not rb[i]])
    only_b = sorted([i for i in rb if rb[i] and not ra[i]])
    print(f"A-only pass ({len(only_a)}): {only_a}")
    print(f"B-only pass ({len(only_b)}): {only_b}")
    print()
    na = sum(1 for i in ids if ra[i])
    nb = sum(1 for i in ids if rb[i])
    print(f"common rows={len(ids)}  A pass={na}  B pass={nb}  delta={na - nb}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("usage: python3 tools/compare.py A.json B.json", file=sys.stderr)
        sys.exit(2)
    main(sys.argv[1], sys.argv[2])
