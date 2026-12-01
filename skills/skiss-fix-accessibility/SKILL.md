---
name: skiss-fix-accessibility
description: Fix the accessibility issues Skiss found on a saved site, in the site's own code, and prove each fix in a real browser. Use when the user asks to fix accessibility, contrast, alt text, labels, headings or keyboard issues on a site they've saved in Skiss, mentions the Skiss Accessibility check, or asks "what should I fix first" for accessibility on their site. Works in the repository that builds the site.
---

# Fix accessibility from Skiss

Skiss runs an Accessibility check on every page it captures (WCAG A and AA, desktop and phone): what to fix first, then every issue with why it matters, how to fix it, and the element it was found on. This skill turns that list into fixes in the user's code, checks each one in a real browser, and tells the user how to confirm it in Skiss.

**Skill root:** the folder holding this file (`$SKILL`; use its absolute path in commands). `scripts/skiss-check.mjs` re-checks the build.

**Needs the Skiss connector** (the `get_accessibility` tool). If it isn't available, tell the user how to connect (Claude: Settings › Connectors › Browse connectors › Skiss; Claude Code: `claude mcp add --transport http skiss https://app.skiss.co/mcp` and a new session; other apps: an MCP server at `https://app.skiss.co/mcp`) and wait. Seeing every issue, not just the summary, is part of Skiss Pro.

## 1. Read the check

- Call `get_accessibility` with the site (and a page path if the user names one; the home page otherwise). Note the score, the capture date, and `sinceLastCheck` if there is one (what was fixed, what's still there and what's new since the previous capture).
- If the capture is older than the code the user is working on, say so: the list describes the site as it was then.
- Work in this order: what the check lists to fix first, then errors, then contrast, then warnings. Leave "needs a person" items for the end, and only describe them (they need judgement, not a code change).

## 2. Find each issue in the code

Each issue comes with a CSS selector and the element's HTML. Find the source:
- Search the repository for distinctive pieces of the HTML (text, class names, `id`, `href`, `alt`), not the generated selector path.
- For a component used in many places, fix the component once.
- If an issue sits in third-party code (an embed, a widget), say so and skip it.

## 3. Fix it properly

- **Contrast:** change the colour token, not one element, unless only that element is wrong. Keep the brand's hue; shift lightness until it reaches 4.5:1 (3:1 for 24px and up, or 19px bold). If the project has a DESIGN.md from Skiss, update the token there too and say so.
- **Images:** a real description of what the image shows or does in `alt`; `alt=""` for decoration. Never "image of".
- **Links and buttons without a name:** visible text first; `aria-label` only for icon-only controls, saying what it does ("Close", "Open menu").
- **Form fields:** a `<label>` tied to the field. A placeholder isn't a label.
- **Headings:** one `h1`, no skipped levels. Change the element, keep the look with a class.
- **Landmarks and language:** `main`, `nav`, `header`, `footer`; `lang` on `<html>`.
- **Keyboard:** everything clickable reachable and visible on focus; no `outline: none` without a replacement focus style.
- **Small text and tight targets:** follow the check's fix (at least 12px text, 24 by 24px targets).
- Don't paper over an issue with ARIA when HTML does the job, and don't hide content from screen readers to silence a warning.

## 4. Prove it

Run the site's production build locally and re-check it. The checker needs Playwright and axe-core (the project's own, or once in `~/.cache/skiss`: `mkdir -p ~/.cache/skiss && cd ~/.cache/skiss && npm init -y >/dev/null && npm i -D playwright axe-core && npx playwright install chromium`).

```bash
node $SKILL/scripts/skiss-check.mjs http://localhost:4400 --design DESIGN.md --out .skiss-check
```

(No DESIGN.md? Save one first with `get_site_design_md` for the site: the checker needs it, and its token checks show whether a contrast fix moved a colour off the system.) Read the Accessibility section of `.skiss-check/report.md`. Each issue you fixed should be gone at both widths. If one isn't, fix it again before moving on.

## 5. Report and close the loop

- What you fixed, grouped by issue, with the files changed.
- What's left and why (third-party code, needs a person, needs a design decision).
- The re-check's accessibility result at 1440px and 390px.
- Then tell the user: deploy, open the site in Skiss and press **Check again**. Skiss re-captures it and shows what's fixed, what's still there and what's new.

Never call the site accessible or compliant. Say the automated checks pass, and that a person should still try it with a keyboard and a screen reader.
