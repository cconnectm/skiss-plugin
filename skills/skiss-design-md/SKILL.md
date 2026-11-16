---
name: skiss-design-md
description: Pull a DESIGN.md for a saved site or collection from Skiss and save it in the project, so any coding agent can build in that style. Use when the user asks for a Design.md, design tokens, a style guide or a design spec from a site or collection they saved in Skiss.
---

# Design.md from Skiss

Skiss writes Design.md files in the standard DESIGN.md format: YAML design tokens, then Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Components, Do's and Don'ts, Responsive Behavior and Known Gaps. Every value is measured from the site's own CSS.

## Steps

1. Work out what the user means:
   - One site: call `get_site_design_md` with its domain.
   - A collection: call `list_collections` to match the name, then `generate_design_md`. A collection Design.md is part of Skiss Pro; if it isn't available, say so and offer the lead site's Design.md instead.
   - Not sure: call `search_library` and confirm the match before going on.
2. Save the Markdown it returns as `DESIGN.md` in the project root, unless the user names another path. If a `DESIGN.md` already exists, ask before replacing it.
3. Save it exactly as returned. Don't edit values, round numbers or fill in sections the Design.md lists under Known Gaps.
4. If the result says it is out of date (`upToDate: false`), tell the user and suggest regenerating it in Skiss.
5. Tell the user where it was saved and give a short summary: the ground and accent colours, the typefaces, the type scale range, the container width and anything under Known Gaps.
