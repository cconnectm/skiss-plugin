# Skiss for Claude

<img src="icon.png" alt="Skiss" width="64" height="64">

Build from the websites you've saved in [Skiss](https://skiss.co).

Skiss is a design library for websites. Save a site you admire and Skiss keeps it as it was that day: full-page screenshots, plus its palette, type scale, spacing, components and sections, measured from the page's own CSS. This plugin connects Claude to your library and teaches it to build from those measurements, not from memory.

## What's included

**The Skiss connector** (`https://app.skiss.co/mcp`). Claude can search your saved sites, read one site's palette, type, spacing and sections, pull a Design.md for a site or a collection, find every saved hero, pricing table or footer, look up a colour, and export a palette. Every tool is read-only.

**Skills**

- `build-from-skiss`: build a page, section or component in the style of a saved site or collection, from its measured colours, type, spacing, corners and component states. Then it checks the build in a real browser against the same measurements and fixes the drift until it matches.
- `skiss-review`: review a site or local build against a saved site or collection. A score card for fidelity, hierarchy, craft, accessibility and speed, every number backed by a measurement or a screenshot, and a ranked list of fixes.
- `skiss-fix-accessibility`: fix the issues Skiss's Accessibility check found on a saved site, in the site's own code, and re-check each fix in a real browser.
- `skiss-design-md`: save a site's or collection's Design.md into your project as `DESIGN.md`, in the standard DESIGN.md format.
- `find-references`: find references in your library by words, colour, stack or section type.

**The checker** (`scripts/skiss-check.mjs`, shipped inside the skills that use it). It opens a page at 1440px and 390px, reads the computed style of every visible element, and lists each colour, font, type size, weight, corner and spacing value that isn't in a Design.md, with how often it's used and an example element. It also runs axe-core and times the largest paint. Measured, not guessed: the same idea as Skiss itself, applied to what you build.

**Commands**

- `/skiss:build <collection or site> [what to build]`
- `/skiss:review <url or "this build"> against <site or collection>`
- `/skiss:fix-accessibility <site> [page path]`
- `/skiss:design-md <site or collection>`
- `/skiss:find <words, a hex colour, or a section like hero>`

## Getting started

1. Make a free Skiss account at [app.skiss.co/signup](https://app.skiss.co/signup) and save a few sites, from a link or with the [Chrome extension](https://chromewebstore.google.com/detail/skiss/jhmejkdbceolcancplpicakgljjkpfhh).
2. Install this plugin in Claude from the Claude Directory, or in Claude Code with:

   ```
   /plugin install skiss --marketplace cconnectm/skiss-plugin
   ```

   The first time Claude uses Skiss, sign in to Skiss and choose **Allow**.

   **Any agent (Claude Code, Cursor, Codex, Gemini CLI and more), skills only:**

   ```bash
   npx skills add cconnectm/skiss-plugin -g
   ```

   Then connect the Skiss server in that app: `claude mcp add --transport http skiss https://app.skiss.co/mcp` in Claude Code, or an MCP server at `https://app.skiss.co/mcp` in other apps.

   The checker needs Node 20+, Playwright and axe-core. The skills use the project's own when it has them, and otherwise install them once into `~/.cache/skiss`, never into your project.
3. Ask something like "build a pricing section from my Fintech collection", or run `/skiss:build stripe.com a signup page`.

Skiss Free includes 30 agent calls every 30 days and a Design.md for any single site. Pro adds unlimited calls and Design.mds blended from a whole collection, and new accounts can try Pro for 14 days with no card.

## Data and privacy

- The plugin talks to one server: `https://app.skiss.co/mcp`.
- You sign in to Skiss and approve access on the Allow screen (OAuth). Claude never sees your Skiss password.
- What Claude sends to Skiss: the tool it is calling and its inputs, such as a search query, a collection name, a site's domain or a hex colour.
- What Skiss sends back: data from your own library only, such as site names, measured values, Design.md files and pictures of each site's first screen. No other account's data is reachable.
- Access is read-only. Claude can't add, tag, edit or delete anything in Skiss.
- You can switch access off or revoke it any time in Skiss under **Agent access**, which also shows the last 30 days of calls.
- The skills and commands are instructions plus the checker script. The checker runs on your computer: it opens the page you point it at in a local browser and writes its report next to your project. It sends nothing to Skiss or anyone else.

Privacy policy: [app.skiss.co/privacy](https://app.skiss.co/privacy). Terms: [app.skiss.co/terms](https://app.skiss.co/terms).

## Support

Write to [support@skiss.co](mailto:support@skiss.co), or see [app.skiss.co/support](https://app.skiss.co/support#claude).

## Licence

MIT. See [LICENSE](LICENSE). Skiss shares patterns and measured tokens from the sites you save, never their copy, images or font files.
