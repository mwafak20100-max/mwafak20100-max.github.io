"""Fail if any workflow file is not valid YAML with a jobs map.

Run by .github/workflows/workflow-check.yml on every change under
.github/workflows/. The site's Actions history has 130+ one-off scripts,
and a broken file there stops the whole workflow from loading.
"""
import glob
import sys

import yaml

BROKEN = []
FILES = sorted(glob.glob(".github/workflows/*.yml") + glob.glob(".github/workflows/*.yaml"))
for path in FILES:
    try:
        doc = yaml.safe_load(open(path, encoding="utf-8"))
    except Exception as exc:  # noqa: BLE001 - any parse error is a failure
        BROKEN.append((path, str(exc).replace("\n", " ")))
        continue
    if not isinstance(doc, dict) or "jobs" not in doc:
        BROKEN.append((path, "no jobs: key"))

for path, why in BROKEN:
    print("BROKEN", path, "->", why)
print("checked %d workflow files, %d broken" % (len(FILES), len(BROKEN)))
sys.exit(1 if BROKEN else 0)
