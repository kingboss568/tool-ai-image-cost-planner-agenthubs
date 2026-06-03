# AI Image Cost Planner

A world-class static toolkit for planning, costing, spec'ing and shipping AI-generated images.

- Live site: https://imagecost.agenthubs.org/
- Repo: kingboss568/tool-ai-image-cost-planner-agenthubs
- Tool family: AI Ops

## What's inside

- **59 pages** total — **46 genuinely functional tools** plus a homepage, an all-tools directory, and workspace/system pages.
- **5 tool categories**: Cost & Budget, Image Specs, Workflow, Business & Pricing, Reference.
- Every tool does **real math or logic** (cost calculators, unit/spec converters, a colour-theory palette generator, WCAG contrast checker, weighted comparison scorers, scored checklists, prompt builders) — no thin filler content.
- **World-class UI**: a shared design system with per-category theming, custom inline SVG illustrations (no image dependencies), responsive layout, live-updating results and bar charts.
- **Browser-side & private**: no backend, no signup, no uploads. Saved projects and settings live in `localStorage`. Outputs export as JSON/CSV.
- **Google AdSense** (`ca-pub-0268893833921284`) auto-ads + account meta on every page, with `ads.txt` in place.
- SEO basics: per-page titles/descriptions/canonicals, Open Graph tags, `sitemap.xml`, `robots.txt`, custom domain via `CNAME`.

## Architecture

The site is generated from a small, dependency-free Node generator:

| File | Role |
| --- | --- |
| `build.js` | Tool catalog (all 46 tools), category themes, SVG illustration + icon library. |
| `render.js` | Emits every HTML page, the homepage, the tools hub, system pages and `sitemap.xml`. |
| `app.js` | Client-side tool engine: calculators, converters, library/search, checklists, matrices, prompt/builder, contrast and palette. |
| `saas.js` | Local save/load/export layer (`localStorage`). |
| `styles.css` | The design system. |

### Regenerate

```bash
node build.js
```

This rewrites all `*/index.html` and `sitemap.xml`. The generator has **no runtime dependencies**; `node_modules` (used only for optional screenshot QA) is gitignored.
