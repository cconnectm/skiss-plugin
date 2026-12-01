---
description: Fix the accessibility issues Skiss found on a saved site, in this project's code, and re-check them
argument-hint: <site> [page path]
---

Use the skiss-fix-accessibility skill.

Site and page: $ARGUMENTS

The first part is the saved site's domain, as in the user's Skiss library. A page path after it (like /pricing) picks one page; the home page otherwise. Work in the current repository, which should be the one that builds that site; if it clearly isn't, say so before changing anything.
