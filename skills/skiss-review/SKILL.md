---
name: skiss-review
description: Review a website or local build against the sites the user saved in Skiss, from measurements and screenshots, with a score card and a ranked fix list. Use when the user asks to review, critique, score or check a site or page "against" a saved site or collection, asks how close a build is to a reference, whether it looks generic, or wants design QA of a URL or local build using their Skiss library. Doesn't change any code; use build-from-skiss to build or fix.
---

# Skiss review

Score a site against references the user chose and saved in Skiss: how close it is to them, how well it holds together, and whether people can use it. Every score comes with the measurement or the screenshot behind it. Nothing is scored from the code, the owner's intentions or memory of a site.

**Skill root:** the folder holding this file (`$SKILL`; use its absolute path in commands). `scripts/skiss-check.mjs` measures the page.

**Needs the Skiss connector.** If tools like `get_site_design_md` aren't available, tell the user how to connect (Claude: Settings › Connectors › Browse connectors › Skiss; Claude Code: `claude mcp add --transport http skiss https://app.skiss.co/mcp` and a new session; other apps: an MCP server at `https://app.skiss.co/mcp`) and wait.

## 1. Target and reference

- **The target:** a URL, or a local project. For a local project, run its production build and serve it (as in build-from-skiss step 4). A dev server only if there's nothing else, and say the timing is pessimistic. Behind a login: ask for a public URL or a local build.
- **The reference:** a saved site (`get_site_design_md`) or a collection (`generate_design_md`, Pro). If the user doesn't name one, use the project's `DESIGN.md` if it came from Skiss, else ask. Save it as `.skiss-review/<target-host>/reference.md` and keep its first-screen picture.
- **Several targets** ("mine against theirs"): run steps 2 and 3 for each, with the same reference, then put the cards side by side.

## 2. Evidence

The checker needs Playwright and axe-core (the project's own, or once in `~/.cache/skiss`: `mkdir -p ~/.cache/skiss && cd ~/.cache/skiss && npm init -y >/dev/null && npm i -D playwright axe-core && npx playwright install chromium`).

```bash
node $SKILL/scripts/skiss-check.mjs <url> --design <abs>/.skiss-review/<host>/reference.md --out <abs>/.skiss-review/<host>
```

For more than one page, run it per page (home first, then the pages that matter most, at most five) into subfolders.

**Check the evidence is real before scoring.** Open the first-screen screenshots. A bot challenge, a login wall, an error page or a blank frame means there's nothing to score: stop and say so.

## 3. Score

Hand the scoring to a fresh critic: a subagent that gets **only** the target's screenshots, `report.md`, and the reference's first-screen picture plus its Design.md. Not the code, not the user's explanation of what they meant. If the user explained the idea, hold it until the scores are in, then say where the intent and the result differ. If you can't start a subagent, score it yourself from the same evidence only, and say so on the card.

The critic scores each area 1 to 10, with the evidence named for every number:

| Area | What it judges | Evidence |
| --- | --- | --- |
| **Fidelity** | How close the target's system is to the reference: colours, faces, type scale, corners, spacing | `report.md` drift counts and the worst rows |
| **Hierarchy** | One clear focus per screen; scale and space doing the work, as on the reference | first-screen screenshots, side by side with the reference |
| **Craft** | Consistency, alignment, states that exist, nothing generic or added for decoration | page screenshots; drift rows used once or twice |
| **Access** | Contrast, names, structure, focus | axe-core results from `report.md` |
| **Speed** | How fast the main content shows | largest paint: under 2.5 s good, 2.5 to 4 s needs work, over 4 s poor |

Calibrate against the reference, not against a perfect site: a 10 in Fidelity means the measured system matches; it doesn't mean the page is great. A clean axe run caps Access at 8 until a person has tried it with a keyboard and a screen reader.

## 4. Card

Write `.skiss-review/<host>/card.md` and show it:

- One line: the target, the reference, the date, and how many pages were checked.
- The five scores, each with one sentence of evidence.
- **Fixes, ranked by what they'd change most**, each with where it is (an element from the report or a screenshot), what to do, and which token or reference value to use. The top three first.
- What wasn't checked (pages beyond the ones run, logged-in screens, motion).
- "Measured by Skiss against <reference>. An automated check finds many problems, not all of them." Never say compliant.

If the user wants the fixes made, use build-from-skiss (it checks again after).
