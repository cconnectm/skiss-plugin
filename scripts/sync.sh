#!/bin/sh
# The checker lives in scripts/ and ships inside each skill that uses it, so a skill installed on its own
# (npx skills add … --skill <name>) still has it. Run this after editing scripts/skiss-check.mjs.
cd "$(dirname "$0")/.." || exit 1
for s in build-from-skiss skiss-review skiss-fix-accessibility; do mkdir -p "skills/$s/scripts" && cp scripts/skiss-check.mjs "skills/$s/scripts/"; done
