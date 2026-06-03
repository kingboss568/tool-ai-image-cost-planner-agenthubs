/* ============================================================
   render.js — emits all HTML, sitemap and supporting files
   ============================================================ */
const fs = require("fs");
const path = require("path");
const { TOOLS, THEMES, CAT_LABEL, artFor, icon, ADCLIENT, DOMAIN, BRAND } = require("./build.js");

const ROOT = __dirname;
const CATS = ["cost", "specs", "workflow", "business", "reference"];
const bySlug = Object.fromEntries(TOOLS.map((t) => [t.slug, t]));

/* ---- system / non-tool pages registered for nav ---- */
const SYSTEM = [
  { slug: "", nav: "Dashboard", title: "Dashboard" },
  { slug: "tools", nav: "All Tools", title: "All Tools" },
  { slug: "workspace", nav: "Workspace", title: "Workspace" },
  { slug: "reports", nav: "Reports", title: "Reports" },
  { slug: "templates", nav: "Templates", title: "Templates" },
  { slug: "settings", nav: "Settings", title: "Settings" },
  { slug: "integrations", nav: "Integrations", title: "Integrations" },
  { slug: "plans", nav: "Plans", title: "Plans" },
  { slug: "faq", nav: "FAQ", title: "FAQ" },
  { slug: "examples", nav: "Examples", title: "Examples" },
  { slug: "library", nav: "Library", title: "Library" },
  { slug: "checklists", nav: "Checklists", title: "Checklists" },
  { slug: "privacy", nav: "Privacy", title: "Privacy" }
];

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function head(title, desc, canonical, theme) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:type" content="website">
  <meta name="theme-color" content="${theme.accent}">
  <meta name="google-adsense-account" content="${ADCLIENT}">
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADCLIENT}" crossorigin="anonymous"></script>`;
}

function topbar(root, active) {
  const link = (href, label, cls = "") => `<a href="${root}${href}" class="${cls}">${label}</a>`;
  return `<header class="topbar">
    <a class="brand" href="${root}"><span class="brand-mark">AI</span><span>${BRAND}<small>agenthubs.org</small></span></a>
    <nav class="nav" aria-label="Primary">
      ${link("", "Home", active === "" ? "cta" : "")}
      ${link("tools/", "All Tools")}
      ${link("tool/", "Cost Planner")}
      <a href="${root}workspace/" class="hide-sm">Workspace</a>
      <a href="${root}plans/" class="hide-sm">Plans</a>
      ${link("tool/", "Open tool", "cta")}
    </nav>
  </header>`;
}

function sidenav(root, activeSlug) {
  const item = (slug, label, cat) => {
    const href = slug === "" ? root : `${root}${slug}/`;
    const cur = slug === activeSlug ? ' aria-current="page"' : "";
    return `<a href="${href}"${cur}><span class="dot"></span>${esc(label)}</a>`;
  };
  let html = `<nav class="side-nav" aria-label="Sections">`;
  html += `<p class="group-label">Overview</p>`;
  html += item("", "Dashboard");
  html += item("tools", "All Tools");
  CATS.forEach((cat) => {
    html += `<p class="group-label">${CAT_LABEL[cat]}</p>`;
    TOOLS.filter((t) => t.cat === cat).forEach((t) => { html += item(t.slug, t.nav); });
  });
  html += `<p class="group-label">Workspace</p>`;
  ["workspace", "reports", "templates", "settings", "integrations", "plans", "faq", "privacy"].forEach((s) => {
    const sys = SYSTEM.find((x) => x.slug === s);
    html += item(s, sys.nav);
  });
  html += `</nav>`;
  return html;
}

function footer(root) {
  const col = (cat) => `<div><h4>${CAT_LABEL[cat]}</h4>${TOOLS.filter((t) => t.cat === cat).slice(0, 8).map((t) => `<a href="${root}${t.slug}/">${esc(t.nav)}</a>`).join("")}</div>`;
  return `<footer class="footer">
    <div class="footer-inner">
      <div>
        <a class="brand" href="${root}"><span class="brand-mark">AI</span><span>${BRAND}</span></a>
        <p>A suite of ${TOOLS.length}+ free, browser-side tools for planning, costing and shipping AI-generated images. No signup, no upload — everything runs on your device.</p>
      </div>
      ${col("cost")}
      ${col("specs")}
      <div><h4>Workflow & More</h4>
        ${TOOLS.filter((t) => t.cat === "workflow").slice(0, 4).map((t) => `<a href="${root}${t.slug}/">${esc(t.nav)}</a>`).join("")}
        <a href="${root}tools/">All tools</a>
        <a href="${root}plans/">Plans</a>
        <a href="${root}privacy/">Privacy</a>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© ${new Date().getFullYear()} ${BRAND} · agenthubs.org</span>
      <span>Estimates are planning aids — verify before commercial use.</span>
    </div>
  </footer>`;
}

function adUnit() {
  return `<div class="ad-unit" aria-label="Advertisement"><span>Advertisement</span></div>`;
}

function bodyTag(theme) {
  return `<body style="--accent:${theme.accent};--accent-2:${theme.accent2};--accent-soft:${theme.soft}">`;
}

/* ---- auto, tool-specific content ---- */
function examplesFor(t) {
  const f = t.fields || [];
  const flabel = (i) => f[i] ? f[i].label.toLowerCase() : "your inputs";
  const out = t.engine?.outputs?.find((o) => o.headline) || t.engine?.outputs?.[0];
  const olabel = out ? out.label.toLowerCase() : "the result";
  const kindLine = {
    calculator: `Enter ${flabel(0)} and ${flabel(1)}; the ${esc(t.nav)} recomputes ${olabel} live as you type — no run button, no waiting.`,
    converter: `Type a value and watch every converted figure update instantly.`,
    library: `Search by keyword or filter by category to jump straight to the entry you need.`,
    checklist: `Tick the items that still apply and watch your readiness score and risk points update in real time.`,
    matrix: `Add one option per line with its scores; the tool ranks them by your weighting automatically.`,
    prompt: `Fill the structured fields once and copy any of the generated prompt variants with a click.`,
    schedule: `List one row per item; quantities and costs total automatically and export as CSV.`,
    builder: `Fill the fields and the document assembles itself, ready to copy into a brief.`,
    contrast: `Pick two colours and read the WCAG pass/fail verdict instantly.`,
    palette: `Pick a base colour and scheme to generate a copy-ready palette.`
  };
  return [
    { title: "Real-time, in your browser", body: kindLine[t.kind] || kindLine.calculator },
    { title: "Save & compare versions", body: `Save each run to your local workspace and compare ${olabel} across scenarios before you commit time or budget.` },
    { title: "Export & hand off", body: `Copy the output or download JSON to drop ${esc(t.title)} figures straight into a brief, quote, report or spreadsheet.` }
  ];
}

function limitsFor(t) {
  return [
    `${esc(t.title)} produces planning estimates — confirm live prices, specs and rights with your provider before you commit.`,
    "All calculations run locally in your browser; nothing is uploaded and no account is required.",
    "Outputs are a structured starting point, not legal, tax, or professional certification."
  ];
}

function faqFor(t) {
  const list = (t.faq || []).slice();
  if (!list.some((q) => /free|private|browser/i.test(q.q))) {
    list.push({ q: "Is this tool free and private?", a: "Yes. It runs entirely in your browser — no signup, no upload, and saved projects stay in this device's local storage." });
  }
  return list;
}

function relatedFor(t) {
  return TOOLS.filter((x) => x.cat === t.cat && x.slug !== t.slug).slice(0, 3);
}

function siteConfig(t) {
  const cfg = {
    title: t.title,
    kind: t.kind,
    fields: t.fields || [],
    data: t.data || {},
    engine: t.engine || {},
    examples: examplesFor(t),
    faq: faqFor(t),
    limits: limitsFor(t)
  };
  return JSON.stringify(cfg).replace(/</g, "\\u003c");
}

/* ---- tool page ---- */
function toolPage(t) {
  const theme = THEMES[t.cat];
  const root = "../";
  const canonical = `${DOMAIN}/${t.slug}/`;
  const art = artFor(t.cat, theme.accent, theme.accent2);
  const related = relatedFor(t);
  const relHtml = related.map((r) => `<a class="tool-card" href="${root}${r.slug}/">${icon(r.cat, THEMES[r.cat].accent, THEMES[r.cat].accent2)}<span class="tag">${CAT_LABEL[r.cat]}</span><h3>${esc(r.nav)}</h3><p>${esc(r.desc)}</p></a>`).join("");
  return `${head(`${t.title} | ${BRAND}`, t.desc, canonical, theme)}
  <link rel="stylesheet" href="${root}styles.css">
</head>
${bodyTag(theme)}
  ${topbar(root, t.slug)}
  <main>
    <section class="app-grid">
      ${sidenav(root, t.slug)}
      <div class="workspace-main">
        <div class="page-title-panel">
          <div>
            <p class="eyebrow">${icon(t.cat, theme.accent, theme.accent2, "")} ${CAT_LABEL[t.cat]}</p>
            <h1>${esc(t.title)}</h1>
            <p class="lede">${esc(t.lede)}</p>
          </div>
          <div class="art">${art}</div>
        </div>
        ${adUnit()}
        <section class="hero-tool" id="tool">
          <div class="tool-panel">
            <div class="panel-heading"><h2>Inputs</h2><span class="pill">Live</span></div>
            <div class="fields-grid" id="toolFields"></div>
          </div>
          <div class="result-panel">
            <div class="result-toolbar">
              <h2>Result</h2>
              <div class="toolbar-row">
                <button class="button secondary" id="copyExport" type="button">Copy</button>
                <button class="button secondary" type="button" data-save-current>Save</button>
                <button class="button" type="button" data-download-current>Download</button>
              </div>
            </div>
            <div id="toolResult"></div>
          </div>
        </section>
        <section class="content-band">
          <div class="section-heading"><h2>How it works</h2></div>
          <p class="lede" style="max-width:72ch">${t.about}</p>
        </section>
        <section class="content-band">
          <div class="section-heading"><h2>Ways to use it</h2><p>Built for repeat workflows, not one-off filler.</p></div>
          <div class="example-grid" id="examples"></div>
        </section>
        ${adUnit()}
        <section class="content-band">
          <div class="section-heading"><h2>FAQ</h2></div>
          <div id="faq"></div>
        </section>
        <section class="content-band">
          <div class="section-heading"><h2>Good to know</h2></div>
          <ul class="checklist" id="limits"></ul>
        </section>
        <section class="content-band">
          <div class="section-heading"><h2>Related tools</h2><p>More in ${CAT_LABEL[t.cat]}.</p></div>
          <div class="card-grid">${relHtml}</div>
        </section>
      </div>
    </section>
  </main>
  ${footer(root)}
  <script>window.SITE_CONFIG = ${siteConfig(t)};</script>
  <script src="${root}app.js"></script>
  <script src="${root}saas.js"></script>
</body>
</html>`;
}

/* ---- homepage ---- */
function homePage() {
  const theme = THEMES.system;
  const root = "./";
  const featured = ["tool", "per-image-cost", "aspect-ratio", "prompt-builder", "model-compare", "palette-generator", "roi-calculator", "api-vs-subscription", "glossary"];
  const cards = featured.map((slug) => {
    const t = bySlug[slug];
    const th = THEMES[t.cat];
    return `<a class="tool-card" href="${root}${t.slug}/">${icon(t.cat, th.accent, th.accent2)}<span class="tag">${CAT_LABEL[t.cat]}</span><h3>${esc(t.nav)}</h3><p>${esc(t.desc)}</p></a>`;
  }).join("");
  const catCards = CATS.map((cat) => {
    const th = THEMES[cat];
    const count = TOOLS.filter((t) => t.cat === cat).length;
    return `<a class="feature-card" href="${root}tools/#${cat}" style="--accent:${th.accent};--accent-2:${th.accent2}">${icon(cat, th.accent, th.accent2)}<h3>${CAT_LABEL[cat]}</h3><p>${count} tools</p></a>`;
  }).join("");
  return `${head(`${BRAND} | ${TOOLS.length}+ free AI image cost & workflow tools`, "A world-class suite of free, browser-side tools to plan, cost, spec and ship AI-generated images — calculators, converters, prompt builders, checklists and more.", `${DOMAIN}/`, theme)}
  <link rel="stylesheet" href="${root}styles.css">
</head>
${bodyTag(theme)}
  ${topbar(root, "")}
  <main>
    <section class="hero">
      <div>
        <p class="eyebrow">AI Ops Toolkit</p>
        <h1>Plan, cost and ship <span class="grad">AI-generated images</span> with confidence.</h1>
        <p class="lede">${TOOLS.length}+ genuinely functional tools — cost calculators, image-spec converters, prompt builders, comparison scorers and QA checklists. Free, private, and instant: everything runs in your browser.</p>
        <div class="action-row">
          <a class="button" href="${root}tool/">Open the Cost Planner</a>
          <a class="button secondary" href="${root}tools/">Browse all tools</a>
        </div>
        <div class="chips"><span>No signup</span><span>No upload</span><span>Saves locally</span><span>Export JSON / CSV</span></div>
      </div>
      <div class="hero-art">${artFor("cost", theme.accent, theme.accent2)}</div>
    </section>

    <section class="wrap" style="margin-top:26px">
      <div class="dashboard-grid">
        <div class="stat-card"><span>Tools</span><strong>${TOOLS.length}</strong><p>Functional, not filler.</p></div>
        <div class="stat-card"><span>Categories</span><strong>${CATS.length}</strong><p>Cost, specs, workflow, business, reference.</p></div>
        <div class="stat-card"><span>Saved projects</span><strong data-project-count>0</strong><p>Stored on this device.</p></div>
        <div class="stat-card"><span>Cost</span><strong>$0</strong><p>Free and ad-supported.</p></div>
      </div>
    </section>

    <section class="wrap" style="margin-top:24px">
      <div class="section-heading"><h2>Explore by category</h2><p>Every tool does real math or logic you can act on.</p></div>
      <div class="card-grid">${catCards}</div>
    </section>

    <section class="wrap" style="margin-top:24px">${adUnit()}</section>

    <section class="wrap" style="margin-top:24px">
      <div class="section-heading"><h2>Popular tools</h2><p>Jump straight into the ones teams use most.</p></div>
      <div class="card-grid">${cards}</div>
    </section>

    <section class="wrap" style="margin-top:24px">
      <div class="visual-reference">
        <div class="art">${artFor("specs", THEMES.specs.accent, THEMES.specs.accent2)}</div>
        <figcaption>
          <h2>Built like a real product</h2>
          <p>A shared design system, custom illustrations and a consistent layout across every page — so each tool feels part of one polished workspace, not a pile of disconnected calculators.</p>
          <p style="margin-top:10px"><a class="button secondary" href="${root}tools/">See the full toolkit</a></p>
        </figcaption>
      </div>
    </section>
  </main>
  ${footer(root)}
  <script src="${root}saas.js"></script>
</body>
</html>`;
}

/* ---- all-tools hub ---- */
function toolsHub() {
  const theme = THEMES.system;
  const root = "../";
  const sections = CATS.map((cat) => {
    const th = THEMES[cat];
    const cards = TOOLS.filter((t) => t.cat === cat).map((t) => `<a class="tool-card" href="${root}${t.slug}/">${icon(cat, th.accent, th.accent2)}<span class="tag">${CAT_LABEL[cat]}</span><h3>${esc(t.nav)}</h3><p>${esc(t.desc)}</p></a>`).join("");
    return `<section class="content-band" id="${cat}" style="--accent:${th.accent};--accent-2:${th.accent2};--accent-soft:${th.soft}">
      <div class="section-heading"><h2>${CAT_LABEL[cat]}</h2><p>${TOOLS.filter((t) => t.cat === cat).length} tools</p></div>
      <div class="card-grid">${cards}</div>
    </section>`;
  }).join("");
  return `${head(`All Tools | ${BRAND}`, `Browse all ${TOOLS.length} free AI image cost, spec, workflow and pricing tools in one directory.`, `${DOMAIN}/tools/`, theme)}
  <link rel="stylesheet" href="${root}styles.css">
</head>
${bodyTag(theme)}
  ${topbar(root, "tools")}
  <main>
    <section class="app-grid">
      ${sidenav(root, "tools")}
      <div class="workspace-main">
        <div class="page-title-panel">
          <div><p class="eyebrow">Directory</p><h1>All tools</h1><p class="lede">Every tool in the toolkit, grouped by what it helps you do. ${TOOLS.length} in total — each one functional.</p></div>
          <div class="art">${artFor("reference", THEMES.reference.accent, THEMES.reference.accent2)}</div>
        </div>
        ${adUnit()}
        ${sections}
      </div>
    </section>
  </main>
  ${footer(root)}
  <script src="${root}saas.js"></script>
</body>
</html>`;
}

/* ---- generic system page wrapper ---- */
function systemPage(slug, title, lede, inner, cat = "system", extraScripts = "") {
  const theme = THEMES[cat];
  const root = "../";
  return `${head(`${title} | ${BRAND}`, lede, `${DOMAIN}/${slug}/`, theme)}
  <link rel="stylesheet" href="${root}styles.css">
</head>
${bodyTag(theme)}
  ${topbar(root, slug)}
  <main>
    <section class="app-grid">
      ${sidenav(root, slug)}
      <div class="workspace-main">
        <div class="page-title-panel">
          <div><p class="eyebrow">Workspace</p><h1>${esc(title)}</h1><p class="lede">${esc(lede)}</p></div>
          <div class="art">${artFor(cat, theme.accent, theme.accent2)}</div>
        </div>
        ${adUnit()}
        ${inner}
      </div>
    </section>
  </main>
  ${footer(root)}
  ${extraScripts}
  <script src="${root}saas.js"></script>
</body>
</html>`;
}

function workspacePage() {
  const inner = `
    <div class="two-col">
      <article class="workspace-card"><span>Saved projects</span><h3>Pick up where you left off</h3><p>Runs you save from any tool appear here, stored in this browser. No account, no sync — just fast local recall.</p></article>
      <article class="workspace-card"><span>Next step</span><h3>Run, save, export</h3><p>Open any tool, enter a scenario, then Save to keep it or Download for JSON you can share.</p></article>
    </div>
    <section class="content-band"><div class="section-heading"><h2>Your saved projects</h2><p>Stored locally on this device.</p></div><div class="card-grid" data-project-list></div></section>`;
  return systemPage("workspace", "Workspace", "Saved browser-side projects and exports from every tool, ready for repeat visits.", inner);
}

function reportsPage() {
  const inner = `
    <div class="toolbar-row"><button class="button secondary" data-clear-projects>Clear local projects</button></div>
    <section class="content-band"><div class="section-heading"><h2>Saved output history</h2></div><div class="card-grid" data-project-list></div></section>`;
  return systemPage("reports", "Reports", "Review and export the outputs you've saved across the toolkit.", inner);
}

function templatesPage() {
  const presets = [
    ["Launch campaign budget", "Cost Planner", "tool", "Volume × variants × unit cost with a redo buffer for a product launch."],
    ["Catalog batch run", "Batch Cost", "batch-cost", "Cost and render time for a large product-catalog batch."],
    ["Print-ready spec", "Print → Pixels", "print-size", "Exact pixels to generate for an 8×10 at 300 DPI."],
    ["Client quote", "Freelance Pricing", "freelance-pricing", "Cost + labour + margin for a 20-image deliverable."],
    ["Provider decision", "Provider Compare", "provider-compare", "Weighted score across price, reliability, features, support."],
    ["Pre-flight check", "Pre-Gen Checklist", "pre-gen-checklist", "Readiness score before spending on a run."],
    ["Brand palette", "Palette Generator", "palette-generator", "Harmonious palette from one base colour."],
    ["Reproducibility log", "Seed Tracker", "seed-tracker", "Record seeds and settings for approved images."]
  ];
  const cards = presets.map(([name, nav, slug, desc], i) => `<article class="template-card" data-template-card><span>Preset ${i + 1}</span><h3>${esc(name)}</h3><p>${esc(desc)}</p><a class="button secondary" href="../${slug}/">Open ${esc(nav)}</a></article>`).join("");
  const inner = `<div class="toolbar-row"><input data-template-search type="search" placeholder="Search presets…"></div>
    <div class="card-grid">${cards}</div>`;
  return systemPage("templates", "Templates", "Starter presets that point you at the right tool with sensible defaults for common jobs.", inner, "workflow");
}

function integrationsPage() {
  const rows = [
    ["Export to spreadsheets", "Every calculator and sheet exports CSV or JSON you can paste into Sheets, Excel or Notion."],
    ["Prompt hand-off", "Copy structured prompts straight into Midjourney, DALL·E, Stable Diffusion or your API client."],
    ["Design tokens", "Palette and contrast outputs drop into Figma, Tailwind or CSS variables."],
    ["Invoicing", "Line-item builders export totals you can import into your invoicing tool."],
    ["Storage planning", "Storage and bandwidth estimates map onto S3, R2, GCS or any CDN's pricing."],
    ["Local-first", "No API keys or OAuth — tools never call out, so they work offline once loaded."]
  ];
  const cards = rows.map(([h, p]) => `<article class="feature-card">${icon("workflow", THEMES.workflow.accent, THEMES.workflow.accent2)}<h3>${esc(h)}</h3><p>${esc(p)}</p></article>`).join("");
  const inner = `<section class="content-band"><div class="section-heading"><h2>How this toolkit fits your stack</h2><p>It's intentionally local-first — outputs are portable, not locked in.</p></div><div class="card-grid">${cards}</div></section>`;
  return systemPage("integrations", "Integrations", "How the toolkit's exports plug into the tools you already use.", inner, "reference");
}

function settingsPage() {
  const inner = `
    <section class="content-band"><div class="section-heading"><h2>Defaults</h2><p>Saved in this browser and reused as hints across tools.</p></div>
      <div class="mini-form two-col">
        <label class="field"><span>Default currency label</span><input data-setting="currency" data-default="USD"></label>
        <label class="field"><span>Default hourly rate ($)</span><input data-setting="rate" data-default="50" type="number"></label>
        <label class="field"><span>Default unit cost ($)</span><input data-setting="unit" data-default="0.04" type="number" step="0.01"></label>
        <label class="field"><span>Default redo %</span><input data-setting="redo" data-default="15" type="number"></label>
      </div>
      <div class="toolbar-row" style="margin-top:16px"><button class="button" data-save-settings>Save settings</button><span data-settings-status class="muted-note"></span></div>
    </section>`;
  return systemPage("settings", "Settings", "Personal defaults stored locally to speed up repeat estimates.", inner);
}

function plansPage() {
  const theme = THEMES.business;
  const root = "../";
  const tiers = [
    ["Free", "$0", "Everything, forever", ["All " + TOOLS.length + " tools", "Local save & export", "No signup", "Ad-supported"], false],
    ["Pro (concept)", "$6/mo", "For power users", ["Everything in Free", "Cloud sync of saved projects", "Bulk CSV export", "Ad-free experience"], true],
    ["Studio (concept)", "$24/mo", "For teams & agencies", ["Everything in Pro", "Shared team presets", "Client-ready PDF reports", "Priority support"], false]
  ];
  const cards = tiers.map(([name, price, sub, feats, hot]) => `<article class="feature-card"${hot ? ' style="border-color:'+theme.accent+';box-shadow:0 18px 40px '+theme.soft+'"' : ""}><span class="tag">${esc(name)}</span><h3 style="font-size:1.8rem;margin:6px 0">${esc(price)}</h3><p style="margin-bottom:12px">${esc(sub)}</p><ul class="checklist">${feats.map((f) => `<li>${esc(f)}</li>`).join("")}</ul><p style="margin-top:14px"><a class="button ${hot ? "" : "secondary"}" href="${root}tool/">Start free</a></p></article>`).join("");
  const inner = `<section class="content-band"><div class="section-heading"><h2>Simple, honest pricing</h2><p>The whole toolkit is free today. Paid tiers below are a concept roadmap.</p></div><div class="card-grid">${cards}</div></section>
    <section class="content-band"><div class="section-heading"><h2>Pricing FAQ</h2></div>
      <details><summary>Is everything really free?</summary><p>Yes. All ${TOOLS.length} tools work in full today at no cost, supported by ads. The Pro and Studio tiers are a concept roadmap, not yet on sale.</p></details>
      <details><summary>Do you upload my data?</summary><p>No. Tools run in your browser and saved projects live in local storage on your device.</p></details>
      <details><summary>Can I use outputs commercially?</summary><p>The tool outputs are yours to use. Always confirm the commercial license of the AI image provider you generate with — see the License Check tool.</p></details>
    </section>`;
  return systemPage("plans", "Plans", "Free today, with an optional concept roadmap for sync and team features.", inner, "business");
}

function examplesPage() {
  const picks = [
    ["Cost a product launch", "tool", "Budget a 800-image launch with variants and a redo buffer."],
    ["Right-size for print", "print-size", "Find the exact pixels for an 8×10 at 300 DPI."],
    ["Choose a provider", "provider-compare", "Score providers on price, reliability, features and support."],
    ["Build a reusable prompt", "prompt-builder", "Separate subject, style and camera into a clean template."],
    ["Check accessibility", "color-contrast", "Verify text over an AI background passes WCAG AA."],
    ["Justify the switch", "roi-calculator", "Compare old production cost to AI cost and tooling."]
  ];
  const cards = picks.map(([h, slug, p]) => `<a class="tool-card" href="../${slug}/"><span class="tag">Walkthrough</span><h3>${esc(h)}</h3><p>${esc(p)}</p></a>`).join("");
  const inner = `<section class="content-band"><div class="section-heading"><h2>Worked examples</h2><p>Concrete starting points for real jobs.</p></div><div class="card-grid">${cards}</div></section>`;
  return systemPage("examples", "Examples", "Concrete, worked starting points that show how the tools fit real jobs.", inner, "reference");
}

function libraryRedirect() {
  // /library/ is a curated landing into the reference tools
  const root = "../";
  const cards = TOOLS.filter((t) => t.cat === "reference").map((t) => `<a class="tool-card" href="${root}${t.slug}/">${icon("reference", THEMES.reference.accent, THEMES.reference.accent2)}<span class="tag">Reference</span><h3>${esc(t.nav)}</h3><p>${esc(t.desc)}</p></a>`).join("");
  const inner = `<section class="content-band"><div class="section-heading"><h2>Reference libraries</h2><p>Searchable glossaries and style references.</p></div><div class="card-grid">${cards}</div></section>`;
  return systemPage("library", "Library", "Searchable reference libraries for AI image terms, styles and models.", inner, "reference");
}

function checklistsLanding() {
  const root = "../";
  const checks = TOOLS.filter((t) => t.kind === "checklist");
  const cards = checks.map((t) => `<a class="tool-card" href="${root}${t.slug}/">${icon("workflow", THEMES.workflow.accent, THEMES.workflow.accent2)}<span class="tag">Checklist</span><h3>${esc(t.nav)}</h3><p>${esc(t.desc)}</p></a>`).join("");
  const inner = `<section class="content-band"><div class="section-heading"><h2>Scored checklists</h2><p>Each gives you a readiness or risk score, not just boxes.</p></div><div class="card-grid">${cards}</div></section>`;
  return systemPage("checklists", "Checklists", "Scored readiness and QA checklists for AI image projects.", inner, "workflow");
}

function privacyPage() {
  const inner = `<section class="content-band" style="line-height:1.75">
    <h2>Privacy policy</h2>
    <p class="muted-note">Last updated ${new Date().toISOString().slice(0, 10)}.</p>
    <p>${BRAND} is a static website. The tools run entirely in your browser. We do not run a backend, we do not have user accounts, and we never receive the values you type into any tool.</p>
    <h3>What stays on your device</h3>
    <p>When you use "Save project" or adjust Settings, that data is written to your browser's <b>localStorage</b> on this device only. It is never transmitted to us. Clearing your browser data removes it.</p>
    <h3>Advertising</h3>
    <p>This site displays ads through Google AdSense. Google and its partners may use cookies to serve ads based on your prior visits to this and other websites. You can opt out of personalised advertising via <a href="https://www.google.com/settings/ads" rel="nofollow">Google Ads Settings</a>. See Google's <a href="https://policies.google.com/technologies/ads" rel="nofollow">advertising policies</a> for details.</p>
    <h3>Analytics & third parties</h3>
    <p>Beyond the advertising scripts above, the tools themselves make no external network calls. Standard server logs may record anonymous request metadata from our static host.</p>
    <h3>Contact</h3>
    <p>Questions about this policy can be raised through the agenthubs.org project.</p>
  </section>`;
  return systemPage("privacy", "Privacy", "How this static, browser-side toolkit handles your data and advertising.", inner);
}

function faqPage() {
  const groups = [
    ["General", [
      ["Is the whole toolkit free?", `Yes. All ${TOOLS.length} tools are fully functional and free, supported by ads.`],
      ["Do I need an account?", "No. There's no signup or login. Saved projects are stored locally in your browser."],
      ["Does anything get uploaded?", "No. Every calculation runs in your browser; the values you enter never leave your device."]
    ]],
    ["Costs & accuracy", [
      ["How accurate are the estimates?", "They're as accurate as your inputs. Use your provider's real unit price, resolution tier and redo rate for trustworthy numbers."],
      ["Why does my real bill differ?", "Live prices, resolution tiers, taxes and reruns vary. Treat outputs as planning estimates and reconcile against your provider's invoice."]
    ]],
    ["Images & specs", [
      ["Do these tools generate images?", "No — they help you plan, cost, spec and QA AI images. Generate with your model of choice, then use these tools around it."],
      ["What DPI should I use for print?", "300 DPI for hand-held prints; 150 DPI for posters; lower for large-format viewed from a distance. See the print tools."]
    ]],
    ["Licensing", [
      ["Can I use generated images commercially?", "That depends on your generator's license, not these tools. Run the Commercial Use checklist and confirm rights before publishing."]
    ]]
  ];
  const inner = groups.map(([h, items]) => `<section class="content-band"><div class="section-heading"><h2>${esc(h)}</h2></div>${items.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>`).join("");
  return systemPage("faq", "FAQ", "Answers about pricing accuracy, privacy, image specs and licensing across the toolkit.", inner);
}

/* ---- sitemap ---- */
function sitemap() {
  const urls = [""].concat(["tools"], TOOLS.map((t) => t.slug), ["workspace", "reports", "templates", "settings", "integrations", "plans", "faq", "examples", "library", "checklists", "privacy"]);
  const uniq = [...new Set(urls)];
  const body = uniq.map((u) => {
    const loc = u === "" ? `${DOMAIN}/` : `${DOMAIN}/${u}/`;
    const pri = u === "" ? "1.0" : (u === "tool" || u === "tools" ? "0.9" : "0.7");
    return `  <url><loc>${loc}</loc><changefreq>weekly</changefreq><priority>${pri}</priority></url>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

/* ---- write everything ---- */
function writeFile(rel, content) {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

let count = 0;
writeFile("index.html", homePage()); count++;
writeFile("tools/index.html", toolsHub()); count++;
TOOLS.forEach((t) => { writeFile(`${t.slug}/index.html`, toolPage(t)); count++; });
writeFile("workspace/index.html", workspacePage()); count++;
writeFile("reports/index.html", reportsPage()); count++;
writeFile("templates/index.html", templatesPage()); count++;
writeFile("integrations/index.html", integrationsPage()); count++;
writeFile("settings/index.html", settingsPage()); count++;
writeFile("plans/index.html", plansPage()); count++;
writeFile("examples/index.html", examplesPage()); count++;
writeFile("library/index.html", libraryRedirect()); count++;
writeFile("checklists/index.html", checklistsLanding()); count++;
writeFile("faq/index.html", faqPage()); count++;
writeFile("privacy/index.html", privacyPage()); count++;
writeFile("sitemap.xml", sitemap());

console.log(`Generated ${count} HTML pages (+ sitemap). ${TOOLS.length} tools across ${CATS.length} categories.`);
