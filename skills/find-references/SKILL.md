---
name: find-references
description: Find references in the user's Skiss library, by words, tags, colour, stack, section type (hero, pricing, footer and more) or a single element. Use when the user asks which saved sites use a colour, wants to see every saved hero or pricing table, or wants examples from their own library before designing.
---

# Find references in Skiss

Search the user's own saved sites, not the web.

## Which tool

- Words, tags, stack or notes ("dark fintech", "webflow", "serif headings"): `search_library`.
- A colour (a hex like `#533AFD`): `get_colour`. It returns contrast on white and black and every saved site that uses it or a near match.
- A kind of section across all sites: `find_sections` with one of: hero (home pages only), page intro, pricing, footer, feature grid, logo wall, cta, testimonial, gallery, code block.
- One site's details (palette, type, spacing, sections, speed scores): `get_entry`.
- A saved palette: `get_palette`, or `export_palette` for CSS, Tailwind, JSON or JS.
- A saved element (a button, card or nav picked in Skiss): `get_element`.
- What's in a collection: `list_collections`, then `get_collection`.

## How to answer

- Give the matches as a short list: site name, domain and the one detail that made it match.
- Don't describe screenshots you haven't been given. Skiss search results carry ids, titles, domains and summaries, not images.
- If nothing matches, say so plainly and suggest a broader search.
- Offer the next step when it fits: build from one of them (the build-from-skiss skill) or pull its Design.md (the skiss-design-md skill).
