#!/usr/bin/env node
// skiss-check: measure a page in a real browser and compare it with a Skiss Design.md.
//
//   node skiss-check.mjs <url> --design DESIGN.md [--out .skiss-check] [--widths 1440,390] [--no-axe]
//
// Opens the page at each width, reads the computed style of every visible element (colours, fonts,
// sizes, weights, line heights, corners, spacing), runs axe-core for accessibility, times the largest
// paint, takes screenshots, and writes report.md and report.json listing every value that isn't in the
// Design.md, ranked by how often it's used, with an example element for each. Measured, not guessed.
//
// Needs Playwright (and axe-core for the accessibility pass), resolved from the current folder first,
// then from ~/.cache/skiss. Install once:  mkdir -p ~/.cache/skiss && cd ~/.cache/skiss &&
//   npm init -y >/dev/null && npm i -D playwright axe-core && npx playwright install chromium

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const flag = (n, d = null) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const url = args.find((a) => /^https?:\/\//.test(a));
const designPath = flag('design');
const out = path.resolve(flag('out', '.skiss-check'));
const widths = String(flag('widths', '1440,390')).split(',').map(Number).filter(Boolean);
const useAxe = !args.includes('--no-axe');
if (!url || !designPath) {
  console.error('Usage: node skiss-check.mjs <url> --design DESIGN.md [--out dir] [--widths 1440,390] [--no-axe]');
  process.exit(2);
}

// ---- Load Playwright and axe-core from the project, or from ~/.cache/skiss ----
function load(name) {
  for (const base of [process.cwd(), path.join(os.homedir(), '.cache', 'skiss')]) {
    try { return createRequire(path.join(base, 'x.js'))(name); } catch { /* next */ }
  }
  return null;
}
const pw = load('playwright');
if (!pw) {
  console.error('Playwright not found. Run once: mkdir -p ~/.cache/skiss && cd ~/.cache/skiss && npm init -y >/dev/null && npm i -D playwright axe-core && npx playwright install chromium');
  process.exit(3);
}
let axeSource = null;
if (useAxe) {
  for (const base of [process.cwd(), path.join(os.homedir(), '.cache', 'skiss')]) {
    try { axeSource = fs.readFileSync(createRequire(path.join(base, 'x.js')).resolve('axe-core/axe.min.js'), 'utf8'); break; } catch { /* next */ }
  }
  if (!axeSource) console.error('axe-core not found: the accessibility pass is skipped. npm i -D axe-core to add it.');
}

// ---- Read the Design.md tokens (its YAML front matter: maps of maps, quoted or plain values) ----
function frontMatter(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---/);
  if (!m) throw new Error('No YAML front matter in ' + designPath + '. Is it a Skiss Design.md?');
  const root = {}, stack = [{ indent: -1, obj: root }];
  for (const raw of m[1].split('\n')) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue;
    const indent = raw.match(/^ */)[0].length;
    const mm = raw.trim().match(/^("?)([^":]+)\1:\s*(.*)$/);
    if (!mm) continue;
    while (stack[stack.length - 1].indent >= indent) stack.pop();
    const parent = stack[stack.length - 1].obj, key = mm[2], val = mm[3];
    if (val === '') { parent[key] = {}; stack.push({ indent, obj: parent[key] }); }
    else parent[key] = /^".*"$/.test(val) ? JSON.parse(val) : val;
  }
  return root;
}
const design = frontMatter(fs.readFileSync(designPath, 'utf8'));
const ref = (v) => { const r = String(v || '').match(/^\{(\w+)\.([\w-]+)\}$/); return r ? (design[r[1]] || {})[r[2]] : v; };
const px = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };

// ---- Colour maths: hex, alpha, Lab, ΔE ----
function parseColour(c) {
  c = String(c || '').trim();
  let m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) { let h = m[1]; if (h.length === 3) h = h.split('').map((x) => x + x).join(''); return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 }; }
  m = c.match(/^rgba?\(([^)]+)\)$/i);
  if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; }
  return null;
}
const hex = (c) => '#' + [c.r, c.g, c.b].map((x) => Math.round(x).toString(16).padStart(2, '0')).join('').toUpperCase();
function lab({ r, g, b }) {
  const f = (v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; };
  const [R, G, B] = [f(r), f(g), f(b)];
  const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047, Y = R * 0.2126 + G * 0.7152 + B * 0.0722, Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const t = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  return [116 * t(Y) - 16, 500 * (t(X) - t(Y)), 200 * (t(Y) - t(Z))];
}
const dE = (a, b) => { const [x, y] = [lab(a), lab(b)]; return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

// Every colour the Design.md names: the roles, plus fills and text in its components.
const tokenColours = [];
for (const [k, v] of Object.entries(design.colors || {})) { const c = parseColour(v); if (c) tokenColours.push({ name: 'colors.' + k, c }); }
for (const [k, comp] of Object.entries(design.components || {})) for (const p of ['backgroundColor', 'textColor']) { const c = parseColour(ref(comp[p])); if (c) tokenColours.push({ name: 'components.' + k + '.' + p, c }); }
// A family's name without the words builds add ("Inter Variable", "Inter Display" and "Inter" are one face).
const fam = (f) => String(f || '').split(',')[0].trim().replace(/^["']|["']$/g, '').toLowerCase().replace(/\b(variable|var|vf|display|text|web|pro)\b/g, '').replace(/\s+/g, ' ').trim();
const typo = Object.entries(design.typography || {}).map(([k, t]) => ({ name: k, family: fam(t.fontFamily), size: px(t.fontSize), weight: Number(t.fontWeight) || null }));
const families = new Set(typo.map((t) => t.family).filter(Boolean));
const sizes = [...new Set(typo.map((t) => t.size).filter((x) => x != null))].sort((a, b) => a - b);
const weights = new Set(typo.map((t) => t.weight).filter(Boolean));
const radii = new Set([...Object.values(design.rounded || {}).map(px), ...Object.values(design.components || {}).map((c) => px(ref(c.rounded)))].filter((x) => x != null));
const spacingTokens = Object.entries(design.spacing || {}).filter(([k]) => !/container|gutter|margin/.test(k)).map(([, v]) => px(v)).filter((x) => x > 0);
const base = spacingTokens.length ? Math.min(...spacingTokens) : 4;

// ---- In the page: every visible element's computed style ----
function collect() {
  const out = { text: [], fills: [], borders: [], radii: [], spacing: [], code: 0, width: innerWidth };
  const sel = (el) => { const parts = []; for (let e = el; e && e.nodeType === 1 && parts.length < 4; e = e.parentElement) { let s = e.tagName.toLowerCase(); if (e.id) { parts.unshift(s + '#' + e.id); break; } const c = [...e.classList].slice(0, 2).join('.'); if (c) s += '.' + c; parts.unshift(s); } return parts.join(' > '); };
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0 || r.width < 1 || r.height < 1) continue;
    const s = sel(el);
    const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    // Code samples carry their own syntax colours and a mono face: counted apart, never as drift.
    if (el.closest('pre, code, kbd, samp')) { if (ownText) out.code++; continue; }
    if (ownText) out.text.push({ s, color: cs.color, family: cs.fontFamily, size: cs.fontSize, weight: cs.fontWeight, lh: cs.lineHeight, ls: cs.letterSpacing });
    if (!/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) out.fills.push({ s, color: cs.backgroundColor, area: r.width * r.height });
    if (parseFloat(cs.borderTopWidth) > 0 && !/rgba\(0, 0, 0, 0\)/.test(cs.borderTopColor) && cs.borderTopStyle !== 'none') out.borders.push({ s, color: cs.borderTopColor });
    const rad = parseFloat(cs.borderTopLeftRadius);
    if (rad > 0 && !/%/.test(cs.borderTopLeftRadius) && (!/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) || parseFloat(cs.borderTopWidth) > 0)) out.radii.push({ s, v: rad, h: r.height });
    for (const p of ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'rowGap', 'columnGap']) { const v = parseFloat(cs[p]); if (v > 0) out.spacing.push({ s, p, v }); }
  }
  return out;
}

// ---- Compare and tally ----
function tally(list, key) { const m = new Map(); for (const x of list) { const k = key(x); if (k == null) continue; const e = m.get(k) || { n: 0, ex: x.s }; e.n++; m.set(k, e); } return [...m].sort((a, b) => b[1].n - a[1].n); }
function nearestColour(c) { let best = null; for (const t of tokenColours) { const d = dE(c, t.c); if (!best || d < best.d) best = { name: t.name, hex: hex(t.c), d }; } return best; }
function compare(p) {
  const colourRows = [];
  const addColours = (list, kind) => {
    for (const [h, e] of tally(list, (x) => { const c = parseColour(x.color); return c ? hex(c) + (c.a < 1 ? ' @' + Math.round(c.a * 100) + '%' : '') : null; })) {
      const c = parseColour(h.split(' ')[0]), near = nearestColour(c);
      if (!near || near.d > 3) colourRows.push({ kind, colour: h, uses: e.n, nearest: near ? near.name + ' ' + near.hex + ' (ΔE ' + near.d.toFixed(1) + ')' : 'none', example: e.ex });
    }
  };
  addColours(p.text, 'text'); addColours(p.fills, 'fill'); addColours(p.borders, 'border');
  const fontRows = tally(p.text, (x) => fam(x.family)).filter(([f]) => families.size && !families.has(f)).map(([f, e]) => ({ family: f, uses: e.n, example: e.ex }));
  const sizeRows = tally(p.text, (x) => px(x.size)).filter(([v]) => !sizes.some((t) => Math.abs(t - v) <= 0.5)).map(([v, e]) => ({ size: v + 'px', uses: e.n, nearest: sizes.length ? sizes.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)) + 'px' : 'none', example: e.ex }));
  const weightRows = tally(p.text, (x) => Number(x.weight)).filter(([v]) => weights.size && !weights.has(v)).map(([v, e]) => ({ weight: v, uses: e.n, example: e.ex }));
  const radiusRows = tally(p.radii, (x) => (x.v >= x.h / 2 - 1 ? 'pill' : Math.round(x.v))).filter(([v]) => (v === 'pill' ? ![...radii].some((r) => r >= 999) : ![...radii].some((r) => Math.abs(r - v) <= 1))).map(([v, e]) => ({ radius: v === 'pill' ? 'pill' : v + 'px', uses: e.n, example: e.ex }));
  const spacingRows = tally(p.spacing, (x) => Math.round(x.v)).filter(([v]) => v % base !== 0 && !spacingTokens.some((t) => Math.abs(t - v) <= 1)).map(([v, e]) => ({ value: v + 'px', uses: e.n, example: e.ex }));
  const counts = { code: p.code, text: p.text.length, colours: colourRows.length, fonts: fontRows.length, sizes: sizeRows.length, weights: weightRows.length, radii: radiusRows.length, spacing: spacingRows.length };
  return { counts, colourRows, fontRows, sizeRows, weightRows, radiusRows, spacingRows };
}

// ---- Run ----
fs.mkdirSync(out, { recursive: true });
const browser = await pw.chromium.launch();
const results = [];
try {
  for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w < 600 ? 844 : 900 }, deviceScaleFactor: 1, isMobile: w < 600, hasTouch: w < 600 });
    const page = await ctx.newPage();
    await page.addInitScript(() => { window.__lcp = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch { /* not supported */ } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
    await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 }).catch(() => page.goto(url, { waitUntil: 'load', timeout: 60000 }));
    await page.waitForTimeout(1200);
    // The largest paint is read before the scroll-through: scrolling paints lazy images further down, which would
    // count as later, larger paints (a scripted scroll isn't user input, so it doesn't stop the measurement).
    const lcp = Math.round(await page.evaluate(() => window.__lcp || 0));
    // Scroll through once so lazy sections render, then back to the top.
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } scrollTo(0, 0); });
    await page.waitForTimeout(500);
    const tag = w + 'px';
    await page.screenshot({ path: path.join(out, tag + '-first-screen.png') });
    const full = await page.evaluate(() => document.body.scrollHeight);
    await page.screenshot({ path: path.join(out, tag + '-page.png'), fullPage: full <= 8000, clip: full > 8000 ? { x: 0, y: 0, width: w, height: 8000 } : undefined });
    const data = await page.evaluate(collect);
    let axe = null;
    if (axeSource) {
      await page.addScriptTag({ content: axeSource });
      const r = await page.evaluate(async () => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }));
      axe = r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, example: (v.nodes[0] && v.nodes[0].target.join(' ')) || '' }));
    }
    results.push({ width: w, lcp, errors, axe, ...compare(data) });
    await ctx.close();
  }
} finally { await browser.close(); }

// ---- Report ----
const table = (rows, cols) => (rows.length ? ['| ' + cols.join(' | ') + ' |', '|' + cols.map(() => ' --- ').join('|') + '|', ...rows.slice(0, 15).map((r) => '| ' + cols.map((c) => String(r[c] ?? '').replace(/\|/g, '/')).join(' | ') + ' |')].join('\n') + (rows.length > 15 ? '\n\n…and ' + (rows.length - 15) + ' more in report.json.' : '') : 'None. Everything matches the Design.md.');
const lines = ['# Skiss check: ' + url, '', 'Compared with `' + path.basename(designPath) + '` (' + (design.name || 'Design.md') + '). ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC.', ''];
for (const r of results) {
  const c = r.counts;
  lines.push('## ' + r.width + 'px', '', `${c.text} text elements read` + (c.code ? ` (and ${c.code} in code samples, left out)` : '') + `. Off the Design.md: ${c.colours} colours, ${c.fonts} fonts, ${c.sizes} type sizes, ${c.weights} weights, ${c.radii} corners, ${c.spacing} spacing values.` + (r.axe ? ` Accessibility: ${r.axe.length ? r.axe.length + ' rules fail (' + r.axe.reduce((t, v) => t + v.nodes, 0) + ' elements)' : 'no automated failures'}.` : '') + (r.lcp ? ` Largest paint: ${r.lcp} ms.` : '') + (r.errors.length ? ` Script errors: ${r.errors.length}.` : ''), '');
  lines.push('### Colours not in the Design.md', '', table(r.colourRows, ['kind', 'colour', 'uses', 'nearest', 'example']), '');
  lines.push('### Fonts not in the Design.md', '', table(r.fontRows, ['family', 'uses', 'example']), '');
  lines.push('### Type sizes off the scale', '', table(r.sizeRows, ['size', 'uses', 'nearest', 'example']), '');
  lines.push('### Weights not in the Design.md', '', table(r.weightRows, ['weight', 'uses', 'example']), '');
  lines.push('### Corners not in the Design.md', '', table(r.radiusRows, ['radius', 'uses', 'example']), '');
  lines.push('### Spacing off the ' + base + 'px grid', '', table(r.spacingRows, ['value', 'uses', 'example']), '');
  if (r.axe) lines.push('### Accessibility (axe-core, WCAG A and AA)', '', table(r.axe, ['id', 'impact', 'nodes', 'help', 'example']), '');
  if (r.errors.length) lines.push('### Script errors', '', ...r.errors.map((e) => '- ' + e), '');
  lines.push('Screenshots: `' + r.width + 'px-first-screen.png`, `' + r.width + 'px-page.png`.', '');
}
lines.push('An automated check finds many problems, not all of them. It never makes a page compliant.');
fs.writeFileSync(path.join(out, 'report.md'), lines.join('\n') + '\n');
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ url, design: designPath, base, results }, null, 2));
for (const r of results) {
  const c = r.counts;
  console.log(`${r.width}px: ${c.colours} colours, ${c.fonts} fonts, ${c.sizes} sizes, ${c.weights} weights, ${c.radii} corners, ${c.spacing} spacing off the Design.md` + (r.axe ? `; ${r.axe.length} accessibility rules failing` : '') + (r.lcp ? `; largest paint ${r.lcp} ms` : ''));
}
console.log('Report: ' + path.join(out, 'report.md'));
