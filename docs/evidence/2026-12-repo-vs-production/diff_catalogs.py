"""Compare two schema snapshots made with catalog_queries.sql.

Usage:
    python diff_catalogs.py production_catalog.csv local_catalog.csv > diff.md

Each input is the query result saved as CSV (columns: section, item_count,
items) or as JSON (a list of {section, item_count, items} objects, as the
Supabase SQL Editor's "Copy as JSON" gives). Items are matched by their "key"
field inside each section; every other field is compared as is.

The output lists, per section: items only in production, items only in the
local rebuild, and items whose fields differ. Anything that looks like an
email address is masked, in case a policy or default contains one.
"""

import csv
import json
import re
import sys

csv.field_size_limit(1 << 30)
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")


def load(path):
    with open(path, encoding="utf-8-sig") as f:
        text = f.read()
    if text.lstrip().startswith("["):
        rows = json.loads(text)
    else:
        rows = list(csv.DictReader(text.splitlines(keepends=True)))
    out = {}
    for row in rows:
        items = row["items"]
        if isinstance(items, str):
            items = json.loads(items)
        out[row["section"]] = {item["key"]: item for item in items}
    return out


def mask(value):
    return EMAIL.sub("<email>", json.dumps(value, ensure_ascii=False))


def main(prod_path, local_path):
    prod, local = load(prod_path), load(local_path)
    sections = list(dict.fromkeys(list(prod) + list(local)))
    print(f"# Catalog diff: production ({prod_path}) vs local ({local_path})\n")
    print("| Section | Prod | Local | Same | Prod only | Local only | Differ |")
    print("|---|---:|---:|---:|---:|---:|---:|")
    details = []
    for s in sections:
        p, l = prod.get(s, {}), local.get(s, {})
        only_p = sorted(set(p) - set(l))
        only_l = sorted(set(l) - set(p))
        differ = []
        for k in sorted(set(p) & set(l)):
            fields = sorted(f for f in set(p[k]) | set(l[k])
                            if p[k].get(f) != l[k].get(f))
            if fields:
                differ.append((k, fields))
        same = len(set(p) & set(l)) - len(differ)
        print(f"| {s} | {len(p)} | {len(l)} | {same} | {len(only_p)} "
              f"| {len(only_l)} | {len(differ)} |")
        details.append((s, p, l, only_p, only_l, differ))

    for s, p, l, only_p, only_l, differ in details:
        if not (only_p or only_l or differ):
            continue
        print(f"\n## {s}\n")
        if only_p:
            print("**Only in production:**\n")
            for k in only_p:
                print(f"- `{EMAIL.sub('<email>', k)}`  {mask(p[k])}")
            print()
        if only_l:
            print("**Only in the local rebuild:**\n")
            for k in only_l:
                print(f"- `{EMAIL.sub('<email>', k)}`  {mask(l[k])}")
            print()
        if differ:
            print("**Different:**\n")
            for k, fields in differ:
                print(f"- `{EMAIL.sub('<email>', k)}`")
                for f in fields:
                    print(f"  - {f}: prod={mask(p[k].get(f))} "
                          f"local={mask(l[k].get(f))}")
            print()


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv[1], sys.argv[2])
