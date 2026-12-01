---
name: build-from-skiss
description: Build a page, section or component in the style of websites the user has saved in Skiss, then prove it matches. Use when the user asks to build, design or restyle something "like" a saved site or collection, "from my Skiss library", or names a Skiss collection. Works from measured values (colours, type, spacing, corners, components and their states), never guessed ones, and checks the finished build in a real browser against the same measurements before calling it done.
---

# Build from Skiss

Skiss keeps the websites the user has saved, with every value measured from each site's own CSS. Build from those measurements, not from memory of what a site looks like. Then measure what you built the same way and fix the drift. A build isn't done until the check says it matches.

**Needs the Skiss connector** (tools such as `search_library` and `get_site_design_md`). If those tools aren't available, stop and tell the user how to connect, then wait:
- Claude (web or desktop): Settings › Connectors › Browse connectors, find Skiss, Connect, then Allow.
- Claude Code: `claude mcp add --transport http skiss https://app.skiss.co/mcp`, then start a new session.
- Cursor and others: add an MCP server with the address `https://app.skiss.co/mcp`.
They need a Skiss account at app.skiss.co with at least one saved site.

## 1. Find the reference

- If the user names a collection, call `list_collections` to match the name, then `generate_design_md` with that collection.
- If they name one site, call `get_site_design_md` with its domain (for example `stripe.com`).
- If they describe it ("the dark fintech one", "that pricing page I saved"), call `search_library` first, pick the closest match and say which one you picked.
- If nothing matches, say so and list close matches. Don't fall back to a site from memory.

A collection's Design.md is part of Skiss Pro. If `generate_design_md` says it isn't available, use `get_site_design_md` on the collection's lead site and tell the user that's what you did.

**Save it.** Write the Design.md, exactly as returned, to `DESIGN.md` in the project root (or `design/<site>.md` if a `DESIGN.md` already exists that the user didn't make from Skiss). The check in step 4 reads it.

## 2. Read it before writing code

- Look at the picture of each site's first screen that comes with the Design.md. Note the layout, scale and density: how big the headline is against the page, how much space sits around it, how many things compete for attention.
- Read the tokens in the YAML at the top: colour roles, type scale (sizes, weights, line heights, letter-spacing), spacing steps, corners, container width and margins.
- Read Components: buttons, cards, inputs, navigation, tags, with their hover, pressed and focus states.
- Read the Do's and Don'ts and Known Gaps. Where something wasn't measured, don't invent it: keep it plain and say so.
- If the result has `upToDate: false`, tell the user and suggest re-capturing the site in Skiss first.

## 3. Build

- **Tokens first.** Put every measured value into CSS variables (or the project's token system) before writing a component, and use only the variables. No hex, px size, weight or radius in a component that isn't a token.
- **Set the font on form controls.** Buttons, inputs, selects and textareas don't inherit the page font by default: add `font: inherit` (or the token) or they fall back to Arial.
- **The user's brand wins where they say so.** Take their colours and typefaces; take layout, rhythm, spacing and component shapes from the reference.
- **Licensed faces:** use the free alternative the Design.md names unless the user has the licence. Load fonts properly (self-hosted or a font service), never assume they're installed.
- **States:** build hover, pressed and keyboard focus as the Design.md gives them. Keep a visible focus ring.
- **Contrast:** text 4.5:1 or more on its background (3:1 for 24px and up, or 19px bold).
- **Real content.** Real images where the page needs them; otherwise clearly marked placeholders, never gradient boxes or decorative shapes. Don't copy a site's text, images, logos or font files: Skiss shares patterns and tokens, not content.
- **Add nothing the reference doesn't have:** no extra accent colour, grain, glow, spinning badge or animation it doesn't use (the Do's and Don'ts list them).

## 4. Check it against the measurements

Run the build in a browser and measure it. Use the production build when there is one (a dev server adds overlays and slows the timing).

- Next.js: `npm run build && npx next start -p 4400` in the background. Static output: `npx serve <dist> -l 4400` or any static server. A single HTML file: `python3 -m http.server 4400`.

Open it at 1440px and 390px wide with the browser tool you have (Playwright or Puppeteer in the project, or your own browser tool) and read the computed style of every visible element: text colour, background and border colours, font family, size, weight, line height and letter-spacing, corner radius, padding and gaps. Leave code samples (`pre`, `code`) out. Compare each value with the Design.md's YAML tokens and list every mismatch, with how many elements use it and one example element:
- a colour more than a hair away (about ΔE 3) from every token colour, component colours included,
- a font family that isn't a token face (ignore words like "Variable" in the name),
- a size or weight that isn't on the type scale,
- a corner that isn't a token radius, and spacing off the grid.

Check accessibility too: run axe-core if the project has it, otherwise at least check text contrast (4.5:1, or 3:1 for 24px and up). Take a screenshot at each width and save the report in `.skiss-check/`.

**Then look.** Open the 1440px screenshot next to the reference's first-screen picture from step 2. Compare the things numbers can't: the headline's scale against the page, the space around it, alignment, and how busy it is.

**Fix and run it again** until:
- no colour off the Design.md is used on more than two elements (one-offs need a reason you can state),
- every font is a token font (or the user's own),
- every text size and weight is on the scale,
- corners match the tokens, spacing sits on the grid,
- axe reports no failures,
- and the first screen reads like the reference at a glance.

Stop after three rounds and report what's left rather than looping. Add `.skiss-check/` to `.gitignore`.

## 5. Report

- The reference used (site or collection) and that the Design.md is saved in `DESIGN.md`.
- The check's final numbers at each width, and what changed between rounds.
- Anything left off the Design.md on purpose (the user's brand, a value that wasn't measured), and why.
- Anything you couldn't match because it wasn't measured (Known Gaps).

Never call the page accessible or compliant: say the automated check passed, and that a person should still try it with a keyboard and a screen reader.
