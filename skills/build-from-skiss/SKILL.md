---
name: build-from-skiss
description: Build a page, section or component in the style of websites the user has saved in Skiss. Use when the user asks to build, design or restyle something "like" a saved site or collection, or "from my Skiss library", or names a Skiss collection. Works from measured values (colours, type, spacing, corners, grid, components and their states), never guessed ones.
---

# Build from Skiss

Skiss keeps the websites the user has saved, with every value measured from each site's own CSS. Build from those measurements, not from memory of what a site looks like.

## 1. Find the reference

- If the user names a collection, call `list_collections` to match the name, then `generate_design_md` with that collection.
- If they name one site, call `get_site_design_md` with its domain (for example `stripe.com`).
- If they describe it ("the dark fintech one", "that pricing page I saved"), call `search_library` first, then pick the closest match and say which one you picked.
- If nothing matches, say so and ask which site or collection to use. Don't fall back to a site from memory.

A collection's Design.md is part of Skiss Pro. If `generate_design_md` says it isn't available, use `get_site_design_md` on the collection's lead site instead and tell the user that's what you did.

## 2. Read it before writing code

- Look at the pictures of each site's first screen that come with the Design.md. Match the layout, scale and density you see there.
- Read the tokens: colour roles, type scale (sizes, weights, line heights, letter-spacing), spacing steps, corners, container width, grid and side margins.
- Read the components section: buttons, cards, inputs, navigation, tags and bands, including their hover, pressed and focus states.
- Read the Do's and Don'ts and Known Gaps. Where something is listed as not measured, don't invent it: keep it plain and say so.
- If the result has `upToDate: false`, tell the user the Design.md is out of date and suggest regenerating it in Skiss before relying on it.

## 3. Build

- Use the measured values exactly: hex colours, px sizes, weights, radii and spacing steps. Put them in CSS variables or the project's token system first, then use the variables.
- Keep the user's own brand when they ask for it: take their colours and typefaces, and take layout, rhythm, spacing and component shapes from the reference.
- When a reference uses a licensed typeface, use the free alternative the Design.md names unless the user has the licence.
- Build the states the Design.md gives: hover, pressed and keyboard focus. If it asks for a visible focus ring, add one.
- Keep text at 4.5:1 contrast or more on its background.
- Use real images where the page needs them. If there are none, leave clearly marked placeholders rather than gradient boxes or decorative shapes.
- Don't copy a site's text, images, logos or font files. Skiss shares patterns and tokens, not content.

## 4. Report

When done, list which values came from which reference, anything you couldn't match because it wasn't measured, and anything you changed on purpose (for example the user's brand colours).
