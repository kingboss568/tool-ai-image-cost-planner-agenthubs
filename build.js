/* ============================================================
   build.js — static site generator for AI Image Cost Planner
   Produces ~50 genuinely functional tool pages + system pages,
   each with AdSense, custom SVG illustrations and a shared UI.
   Run: node build.js
   ============================================================ */

const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PUB = "ca-pub-0268893833921284";
const ADCLIENT = "ca-pub-0268893833921284";
const DOMAIN = "https://imagecost.agenthubs.org";
const BRAND = "AI Image Cost Planner";

/* ---------------- theme palettes per category ---------------- */
const THEMES = {
  cost:      { accent: "#0d9488", accent2: "#22c55e", soft: "#e7f7f1" },
  specs:     { accent: "#4f46e5", accent2: "#06b6d4", soft: "#eef0ff" },
  workflow:  { accent: "#d97706", accent2: "#f59e0b", soft: "#fdf3e3" },
  business:  { accent: "#db2777", accent2: "#fb7185", soft: "#fdeef5" },
  reference: { accent: "#2563eb", accent2: "#0ea5e9", soft: "#eaf2ff" },
  system:    { accent: "#4f46e5", accent2: "#06b6d4", soft: "#eef0ff" }
};
const CAT_LABEL = {
  cost: "Cost & Budget",
  specs: "Image Specs",
  workflow: "Workflow",
  business: "Business & Pricing",
  reference: "Reference",
  system: "Workspace"
};

let UID = 0;
const gid = () => `g${(UID++).toString(36)}`;

/* ---------------- SVG illustrations ---------------- */
function gradDefs(id, c1, c2) {
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><linearGradient id="${id}b" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="${c1}"/></linearGradient></defs>`;
}

function artFor(cat, c1, c2) {
  const id = gid();
  const bg = `<rect x="0" y="0" width="480" height="360" rx="24" fill="${c1}" opacity="0.06"/>`;
  const defs = gradDefs(id, c1, c2);
  const scenes = {
    cost: `${defs}${bg}
      <g transform="translate(60 70)">
        <rect x="0" y="150" width="60" height="90" rx="10" fill="url(#${id})" opacity="0.85"/>
        <rect x="80" y="100" width="60" height="140" rx="10" fill="url(#${id}b)" opacity="0.9"/>
        <rect x="160" y="50" width="60" height="190" rx="10" fill="url(#${id})"/>
        <path d="M10 150 L110 95 L190 45 L290 20" fill="none" stroke="${c2}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="290" cy="20" r="9" fill="${c2}"/>
        <g transform="translate(250 150)">
          <circle cx="40" cy="40" r="40" fill="url(#${id}b)"/>
          <text x="40" y="54" font-size="40" font-family="Inter,sans-serif" font-weight="800" fill="#fff" text-anchor="middle">$</text>
        </g>
      </g>`,
    specs: `${defs}${bg}
      <g transform="translate(70 60)">
        <rect x="0" y="0" width="240" height="180" rx="14" fill="#fff" stroke="${c1}" stroke-width="3"/>
        <g opacity="0.5" stroke="${c1}" stroke-width="1.5">
          ${Array.from({length:5},(_,i)=>`<line x1="${i*48}" y1="0" x2="${i*48}" y2="180"/>`).join("")}
          ${Array.from({length:4},(_,i)=>`<line x1="0" y1="${i*45}" x2="240" y2="${i*45}"/>`).join("")}
        </g>
        <circle cx="80" cy="70" r="26" fill="url(#${id})"/>
        <path d="M20 160 L100 90 L150 130 L200 80 L240 120 L240 180 L0 180 Z" fill="url(#${id}b)" opacity="0.55"/>
        <g stroke="${c2}" stroke-width="3" fill="none">
          <path d="M0 210 L240 210"/><path d="M0 204 L0 216"/><path d="M240 204 L240 216"/>
        </g>
        <text x="120" y="232" font-size="16" font-family="Inter" font-weight="700" fill="${c2}" text-anchor="middle">W × H</text>
      </g>`,
    workflow: `${defs}${bg}
      <g transform="translate(60 70)" fill="none" stroke-width="4">
        <path d="M70 50 C 160 50 160 120 250 120 C 320 120 320 190 360 190" stroke="${c2}" opacity="0.6"/>
        <path d="M70 50 C 150 50 150 200 250 200" stroke="${c1}" opacity="0.45"/>
        ${[[40,50],[250,120],[250,200],[360,190]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="22" fill="url(#${id})" stroke="#fff" stroke-width="4"/>`).join("")}
        <rect x="20" y="28" width="44" height="44" rx="12" fill="url(#${id}b)" stroke="#fff"/>
      </g>`,
    business: `${defs}${bg}
      <g transform="translate(60 60)">
        <rect x="0" y="0" width="300" height="220" rx="16" fill="#fff" stroke="${c1}" stroke-width="2" opacity="0.9"/>
        <path d="M30 180 L90 130 L140 150 L200 80 L260 50" fill="none" stroke="url(#${id})" stroke-width="6" stroke-linecap="round"/>
        <path d="M30 180 L90 130 L140 150 L200 80 L260 50 L260 190 L30 190 Z" fill="url(#${id})" opacity="0.15"/>
        <circle cx="260" cy="50" r="10" fill="${c2}"/>
        <path d="M236 60 L260 36 L284 60" fill="none" stroke="${c2}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      </g>`,
    reference: `${defs}${bg}
      <g transform="translate(80 70)">
        <rect x="0" y="40" width="180" height="140" rx="12" fill="url(#${id})" opacity="0.85"/>
        <rect x="24" y="20" width="180" height="140" rx="12" fill="#fff" stroke="${c1}" stroke-width="2"/>
        <line x1="48" y1="56" x2="180" y2="56" stroke="${c1}" stroke-width="4" opacity="0.4"/>
        <line x1="48" y1="80" x2="180" y2="80" stroke="${c1}" stroke-width="4" opacity="0.4"/>
        <line x1="48" y1="104" x2="150" y2="104" stroke="${c1}" stroke-width="4" opacity="0.4"/>
        <g transform="translate(170 120)"><circle cx="34" cy="34" r="30" fill="none" stroke="url(#${id}b)" stroke-width="8"/><line x1="56" y1="56" x2="84" y2="84" stroke="${c2}" stroke-width="9" stroke-linecap="round"/></g>
      </g>`,
    system: `${defs}${bg}
      <g transform="translate(60 60)">
        <rect x="0" y="0" width="120" height="100" rx="14" fill="url(#${id})" opacity="0.9"/>
        <rect x="140" y="0" width="200" height="100" rx="14" fill="#fff" stroke="${c1}" stroke-width="2"/>
        <rect x="0" y="120" width="200" height="120" rx="14" fill="#fff" stroke="${c1}" stroke-width="2"/>
        <rect x="220" y="120" width="120" height="120" rx="14" fill="url(#${id}b)" opacity="0.9"/>
        <g stroke="${c1}" stroke-width="5" opacity="0.4" stroke-linecap="round">
          <line x1="160" y1="36" x2="320" y2="36"/><line x1="160" y1="60" x2="280" y2="60"/>
          <line x1="20" y1="156" x2="180" y2="156"/><line x1="20" y1="180" x2="140" y2="180"/><line x1="20" y1="204" x2="160" y2="204"/>
        </g>
      </g>`
  };
  return `<svg viewBox="0 0 480 360" role="img" aria-label="${CAT_LABEL[cat]||"AI"} illustration" xmlns="http://www.w3.org/2000/svg">${scenes[cat]||scenes.system}</svg>`;
}

function icon(cat, c1, c2, cls = "ic") {
  const id = gid();
  const paths = {
    cost: `<rect x="3" y="11" width="6" height="10" rx="2" fill="url(#${id})"/><rect x="11" y="6" width="6" height="15" rx="2" fill="url(#${id})"/><circle cx="20" cy="6" r="4" fill="${c2}"/>`,
    specs: `<rect x="3" y="4" width="18" height="14" rx="3" fill="none" stroke="url(#${id})" stroke-width="2.4"/><circle cx="8" cy="9" r="2" fill="${c2}"/><path d="M5 16l4-4 3 3 3-4 4 5" fill="none" stroke="url(#${id})" stroke-width="2.2" stroke-linecap="round"/>`,
    workflow: `<circle cx="5" cy="6" r="2.6" fill="url(#${id})"/><circle cx="19" cy="6" r="2.6" fill="url(#${id})"/><circle cx="12" cy="18" r="2.6" fill="${c2}"/><path d="M5 8v3a3 3 0 003 3h2m9-6v3a3 3 0 01-3 3h-2" fill="none" stroke="url(#${id})" stroke-width="2"/>`,
    business: `<path d="M3 18l5-5 4 3 6-8" fill="none" stroke="url(#${id})" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 8h5v5" fill="none" stroke="${c2}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,
    reference: `<rect x="4" y="4" width="13" height="16" rx="2" fill="none" stroke="url(#${id})" stroke-width="2.2"/><line x1="7" y1="8" x2="14" y2="8" stroke="${c2}" stroke-width="2" stroke-linecap="round"/><line x1="7" y1="12" x2="14" y2="12" stroke="${c2}" stroke-width="2" stroke-linecap="round"/>`,
    system: `<rect x="3" y="3" width="8" height="8" rx="2" fill="url(#${id})"/><rect x="13" y="3" width="8" height="8" rx="2" fill="${c2}"/><rect x="3" y="13" width="8" height="8" rx="2" fill="${c2}"/><rect x="13" y="13" width="8" height="8" rx="2" fill="url(#${id})"/>`
  };
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>${paths[cat]||paths.system}</svg>`;
}

/* ---------------- field / output helpers ---------------- */
const N = (id, label, def, o = {}) => ({ id, label, type: "number", default: def, min: o.min ?? 0, step: o.step ?? "1", hint: o.hint || "", wide: o.wide });
const Sel = (id, label, options, def, o = {}) => ({ id, label, type: "select", options, default: def ?? options[0], hint: o.hint || "", wide: o.wide });
const Txt = (id, label, def, o = {}) => ({ id, label, type: "text", default: def, hint: o.hint || "", wide: o.wide });
const Area = (id, label, def, o = {}) => ({ id, label, type: "textarea", default: def, rows: o.rows || 6, hint: o.hint || "" });
const Rng = (id, label, def, min, max, step, hint) => ({ id, label, type: "range", default: def, min, max, step, hint });
const Col = (id, label, def) => ({ id, label, type: "color", default: def });
const O = (label, expr, format, extra = {}) => ({ label, expr, format, ...extra });

/* ============================================================
   TOOL CATALOG
   ============================================================ */
const TOOLS = [];
const tool = (t) => { TOOLS.push(t); return t; };

/* ---- shared FAQ tail ---- */
const freeFaq = { q: "Is this tool free and private?", a: "Yes. Every tool runs entirely in your browser — there is no signup, no upload, and any saved project stays in this device's local storage." };

/* ---------- COST & BUDGET ---------- */
tool({ slug: "tool", cat: "cost", kind: "calculator", featured: true,
  title: "AI Image Cost Planner", nav: "Cost Planner",
  desc: "Estimate monthly AI image generation spend from volume, variants, unit cost and redo rate.",
  lede: "Model your monthly AI image generation budget in seconds. Enter how many images you ship, how many variants you generate per final, your per-image cost and a realistic redo rate.",
  about: "The planner multiplies <b>images × variants × cost each</b> for the base spend, then adds a redo allowance of <b>base × redo% ÷ 100</b> for the reruns every real project needs. The total is what you should actually budget.",
  fields: [N("images", "Final images / month", 800), N("variants", "Variants per final", 3), N("unitCost", "Cost per generation ($)", 0.04, { step: "0.01" }), N("reviewPercent", "Redo / rerun %", 15)],
  engine: { outputs: [O("Base cost", "images*variants*unitCost", "money"), O("Redo allowance", "images*variants*unitCost*reviewPercent/100", "money"), O("Monthly budget", "images*variants*unitCost*(1+reviewPercent/100)", "money", { headline: true }), O("Cost per final image", "variants*unitCost*(1+reviewPercent/100)", "money")],
    rules: [{ if: "reviewPercent>40", text: "A redo rate above 40% usually means prompt or reference issues — fix the upstream brief before scaling volume." }, { if: "variants>6", text: "{{variants}} variants per final is high; A/B test whether 3–4 reach the same hit rate for less spend." }],
    defaultAdvice: "Budget the monthly total with a little headroom and revisit unit cost whenever you switch model or provider." },
  faq: [{ q: "What counts as a generation?", a: "Each image the model renders — including every variant — counts as one generation. The cost per generation is your provider's price for a single render at your chosen resolution and quality." }, { q: "How should I set the redo rate?", a: "Track a few real batches: divide total renders by the ones you actually kept. Most teams land between 10% and 25%; lower it as your prompt library matures." }] });

tool({ slug: "per-image-cost", cat: "cost", kind: "calculator",
  title: "Per-Image Cost Calculator", nav: "Per-Image Cost",
  desc: "Work out the true unit cost of one finished AI image including variants and reruns.",
  lede: "Find the real cost of a single delivered image once you account for the variants you discard and the occasional rerun.",
  about: "True unit cost = <b>(generations per final × cost each) ÷ (1 − reject rate)</b>. Discarded variants and rejects are spread across the images you keep, so the real number is higher than the sticker price.",
  fields: [N("genPer", "Generations per final", 4), N("unitCost", "Cost per generation ($)", 0.04, { step: "0.01" }), N("rejectRate", "Reject rate %", 20), N("editMinutes", "Manual edit minutes", 6), N("hourly", "Your hourly rate ($)", 45)],
  engine: { outputs: [O("Raw render cost", "genPer*unitCost", "money"), O("Cost after rejects", "genPer*unitCost/((100-rejectRate)/100)", "money"), O("Edit labour", "editMinutes/60*hourly", "money"), O("All-in per image", "genPer*unitCost/((100-rejectRate)/100)+editMinutes/60*hourly", "money", { headline: true })],
    rules: [{ if: "editMinutes>15", text: "Edit time dominates this cost — a better prompt or a fine-tuned model often pays for itself faster than cheaper renders." }],
    defaultAdvice: "Use the all-in figure, not the render cost, when you quote clients or compare providers." },
  faq: [{ q: "Why include edit time?", a: "Most 'finished' AI images still need a crop, retouch, or upscale. Labour is frequently the largest line in the all-in cost, so leaving it out understates your real unit price." }, { q: "What is a reject rate?", a: "The share of generations you throw away. If you keep 4 of every 5 renders, your reject rate is 20%." }] });

tool({ slug: "batch-cost", cat: "cost", kind: "calculator",
  title: "Batch Generation Cost Estimator", nav: "Batch Cost",
  desc: "Estimate the cost and render time of a single large AI image batch.",
  lede: "Planning a big batch run? Estimate total spend and wall-clock render time before you queue it.",
  about: "Total cost = <b>batch size × cost each</b>. Render time = <b>batch size ÷ images-per-minute throughput</b>, shown in minutes and hours so you can schedule around it.",
  fields: [N("batch", "Images in batch", 500), N("unitCost", "Cost per image ($)", 0.05, { step: "0.01" }), N("throughput", "Images per minute", 12), N("failPct", "Expected failure %", 5)],
  engine: { outputs: [O("Batch cost", "batch*unitCost", "money", { headline: true }), O("With reruns", "batch*unitCost*(1+failPct/100)", "money"), O("Render time (min)", "batch/throughput", "number", { unit: "min", digits: 0 }), O("Render time (hr)", "batch/throughput/60", "number", { unit: "hr" })],
    rules: [{ if: "batch>2000", text: "Large batches benefit from a small pilot of 20–50 first to confirm the prompt before you spend on the full run." }],
    defaultAdvice: "Confirm throughput on a small test; queue depth and resolution change it dramatically." },
  faq: [{ q: "How do I find images per minute?", a: "Run a timed test batch of 20 images and divide 20 by the minutes it took. Higher resolution and busier queues lower this number." }, { q: "Should I run the whole batch at once?", a: "Pilot first. A 30-image test confirms the prompt and settings so a single mistake doesn't get multiplied across thousands of paid renders." }] });

tool({ slug: "upscale-cost", cat: "cost", kind: "calculator",
  title: "Upscaling Cost Calculator", nav: "Upscale Cost",
  desc: "Budget the extra cost of upscaling a set of AI images to delivery resolution.",
  lede: "Upscaling is a separate paid step. Estimate what it adds on top of generation for a delivery set.",
  about: "Upscale spend = <b>images to upscale × upscale cost each</b>. The tool also shows upscaling as a share of total image spend so you can judge whether selective upscaling is worth it.",
  fields: [N("images", "Images to upscale", 200), N("upCost", "Upscale cost each ($)", 0.06, { step: "0.01" }), N("genCost", "Generation cost each ($)", 0.04, { step: "0.01" }), N("upscalePct", "% that need upscaling", 60)],
  engine: { outputs: [O("Images upscaled", "images*upscalePct/100", "integer"), O("Upscale spend", "images*upscalePct/100*upCost", "money", { headline: true }), O("Generation spend", "images*genCost", "money"), O("Upscale share of total", "(images*upscalePct/100*upCost)/(images*genCost+images*upscalePct/100*upCost)*100", "percent")],
    defaultAdvice: "Upscale only the finals you ship — upscaling rejected variants is pure waste." },
  faq: [{ q: "Should I upscale every image?", a: "Rarely. Upscale only approved finals at the resolution the deliverable actually needs. Upscaling drafts and rejects is one of the most common sources of wasted spend." }, { q: "Is upscaling always paid separately?", a: "On most API providers, yes — it's a distinct operation with its own price. Some subscription tools bundle a quota of upscales, so check your plan." }] });

tool({ slug: "api-vs-subscription", cat: "cost", kind: "calculator",
  title: "API vs Subscription Break-even", nav: "API vs Subscription",
  desc: "Find the monthly volume where a flat subscription beats pay-per-image API pricing.",
  lede: "Should you pay per image or buy a flat plan? Find the break-even volume for your workload.",
  about: "Break-even volume = <b>subscription price ÷ API cost per image</b>. Below it, pay-as-you-go wins; above it, the flat plan is cheaper. The tool compares both at your actual volume.",
  fields: [N("subPrice", "Subscription / month ($)", 30), N("subIncluded", "Images included in plan", 1000), N("apiCost", "API cost per image ($)", 0.04, { step: "0.01" }), N("volume", "Your images / month", 1200)],
  engine: { outputs: [O("API cost at your volume", "volume*apiCost", "money"), O("Subscription cost", "subPrice + (volume>subIncluded ? (volume-subIncluded)*apiCost : 0)", "money"), O("Break-even volume", "subPrice/apiCost", "integer", { headline: true }), O("Monthly saving with best option", "abs(volume*apiCost-(subPrice+(volume>subIncluded?(volume-subIncluded)*apiCost:0)))", "money")],
    rules: [{ if: "volume*apiCost < subPrice", text: "At {{volume}} images, pay-per-image API is cheaper — keep the subscription off until volume rises." }, { if: "volume*apiCost >= subPrice", text: "At {{volume}} images, the subscription wins; lock it in to cap your spend." }],
    defaultAdvice: "Re-run this whenever your monthly volume shifts by more than 20%." },
  faq: [{ q: "What if my plan includes some images?", a: "Enter the included quota; the tool only charges API overage above it, so the comparison reflects tiered plans accurately." }, { q: "Does quality differ between API and subscription?", a: "Often the underlying model is identical — you're only choosing a billing structure. Confirm resolution and commercial-use rights match before deciding on price alone." }] });

tool({ slug: "credit-converter", cat: "cost", kind: "calculator",
  title: "Credits-to-Cost Converter", nav: "Credit Converter",
  desc: "Convert credit packs into a real dollar cost per image and per credit.",
  lede: "Most AI image tools sell credits, not dollars. Convert a credit pack into the real cost per image.",
  about: "Cost per credit = <b>pack price ÷ credits in pack</b>. Cost per image = <b>credits per image × cost per credit</b>. This turns opaque credit pricing into a number you can compare across tools.",
  fields: [N("packPrice", "Credit pack price ($)", 10, { step: "0.01" }), N("packCredits", "Credits in pack", 1000), N("creditsPerImage", "Credits per image", 4), N("monthlyImages", "Images / month", 600)],
  engine: { outputs: [O("Cost per credit", "packPrice/packCredits", "money", { digits: 4 }), O("Cost per image", "creditsPerImage*(packPrice/packCredits)", "money", { headline: true, digits: 3 }), O("Monthly credits needed", "creditsPerImage*monthlyImages", "integer"), O("Monthly cost", "creditsPerImage*monthlyImages*(packPrice/packCredits)", "money")],
    defaultAdvice: "Compare cost-per-image across tools rather than headline pack prices — pack sizes are designed to look different." },
  faq: [{ q: "Why do credits cost more at higher resolution?", a: "Most platforms charge more credits per image as resolution, steps, or model quality increase. Enter the credits-per-image for the exact settings you use." }, { q: "Do unused credits expire?", a: "Many subscriptions reset credits monthly. If yours expire, factor in the waste — your effective cost per image is higher than the raw division suggests." }] });

tool({ slug: "gpu-cost", cat: "cost", kind: "calculator",
  title: "Self-Hosted GPU Cost Estimator", nav: "GPU Cost",
  desc: "Estimate the per-image cost of running open models on a rented or owned GPU.",
  lede: "Running Stable Diffusion or Flux yourself? Estimate the real per-image cost on a rented GPU.",
  about: "Images per hour = <b>3600 ÷ seconds per image</b>. Cost per image = <b>GPU $/hour ÷ images per hour</b>, plus an overhead factor for idle, setup and failed renders.",
  fields: [N("gpuHourly", "GPU $/hour", 0.8, { step: "0.01" }), N("secsPerImage", "Seconds per image", 8), N("overhead", "Idle / overhead %", 25), N("monthlyImages", "Images / month", 5000)],
  engine: { outputs: [O("Images per hour", "3600/secsPerImage", "integer"), O("Cost per image", "(gpuHourly/(3600/secsPerImage))*(1+overhead/100)", "money", { headline: true, digits: 4 }), O("GPU hours / month", "monthlyImages*secsPerImage/3600*(1+overhead/100)", "number", { unit: "hr" }), O("Monthly cost", "monthlyImages*(gpuHourly/(3600/secsPerImage))*(1+overhead/100)", "money")],
    rules: [{ if: "monthlyImages<2000", text: "At low volume, a managed API is usually cheaper than renting a GPU once you count setup and idle time." }],
    defaultAdvice: "Self-hosting wins at scale; below a few thousand images a month the overhead rarely pays off." },
  faq: [{ q: "Why add an overhead percentage?", a: "GPUs aren't busy 100% of the time. Boot, model load, queue gaps and failed renders all bill while producing nothing, so 20–30% overhead keeps the estimate honest." }, { q: "Does this include electricity for owned GPUs?", a: "Use your blended $/hour: for rentals it's the listed rate; for owned cards, divide hardware amortisation plus power by expected runtime hours." }] });

tool({ slug: "storage-cost", cat: "cost", kind: "calculator",
  title: "Image Storage Cost Calculator", nav: "Storage Cost",
  desc: "Estimate monthly cloud storage cost for an AI image library that keeps growing.",
  lede: "AI image libraries grow fast. Estimate what storing every render and variant costs per month.",
  about: "Library size = <b>image count × average MB ÷ 1024</b> (GB). Monthly cost = <b>GB × $/GB</b>. The tool also projects 12-month growth so you can plan a retention policy.",
  fields: [N("images", "Images stored now", 20000), N("avgMb", "Average size (MB)", 3, { step: "0.1" }), N("perGb", "Storage $/GB-month", 0.023, { step: "0.001" }), N("monthlyAdd", "New images / month", 5000)],
  engine: { outputs: [O("Library size", "images*avgMb/1024", "number", { unit: "GB" }), O("Monthly cost now", "images*avgMb/1024*perGb", "money", { headline: true }), O("Size in 12 months", "(images+monthlyAdd*12)*avgMb/1024", "number", { unit: "GB" }), O("Monthly cost in 12 months", "(images+monthlyAdd*12)*avgMb/1024*perGb", "money")],
    rules: [{ if: "monthlyAdd>3000", text: "At this growth, set a retention rule — archive or delete rejected variants instead of keeping every render forever." }],
    defaultAdvice: "Store finals in standard storage and push raw variants to cheaper cold/archive tiers." },
  faq: [{ q: "Should I keep every variant?", a: "Usually not. Keep approved finals and the seed/prompt to regenerate; archive or delete the discarded variants to keep storage and backup costs flat." }, { q: "What's a realistic $/GB rate?", a: "Standard object storage runs roughly $0.02–$0.03 per GB-month; archive tiers are far cheaper but slower to retrieve. Use your provider's published rate." }] });

tool({ slug: "cdn-bandwidth-cost", cat: "cost", kind: "calculator",
  title: "CDN Bandwidth Cost Estimator", nav: "Bandwidth Cost",
  desc: "Estimate monthly CDN egress cost for serving AI images to your audience.",
  lede: "Serving images to a real audience costs bandwidth. Estimate monthly CDN egress before traffic scales.",
  about: "Monthly transfer = <b>monthly views × images per view × average MB ÷ 1024</b> (GB). Cost = <b>GB × CDN $/GB</b>, after subtracting any free egress allowance.",
  fields: [N("views", "Monthly page views", 100000), N("imgPerView", "Images per view", 6), N("avgMb", "Average image (MB)", 0.4, { step: "0.01" }), N("perGb", "CDN $/GB", 0.085, { step: "0.001" }), N("freeGb", "Free GB / month", 100)],
  engine: { outputs: [O("Monthly transfer", "views*imgPerView*avgMb/1024", "number", { unit: "GB" }), O("Billable transfer", "max(0, views*imgPerView*avgMb/1024 - freeGb)", "number", { unit: "GB" }), O("Monthly CDN cost", "max(0, views*imgPerView*avgMb/1024 - freeGb)*perGb", "money", { headline: true }), O("Cost per 1k views", "max(0, views*imgPerView*avgMb/1024 - freeGb)*perGb/(views/1000)", "money", { digits: 3 })],
    rules: [{ if: "avgMb>0.5", text: "Average image is heavy — modern formats (WebP/AVIF) and right-sized thumbnails often cut egress 40–60%." }],
    defaultAdvice: "Compress and lazy-load: bandwidth is where image-heavy sites quietly overspend." },
  faq: [{ q: "How do I cut bandwidth cost?", a: "Serve WebP or AVIF, generate per-breakpoint thumbnails instead of shipping full-resolution images, and lazy-load below the fold. Together these routinely halve egress." }, { q: "Does caching help?", a: "Yes — a high CDN cache-hit ratio means origin transfer stays near zero. The egress you pay is mostly edge-to-user, which compression and sizing control." }] });

tool({ slug: "redo-cost", cat: "cost", kind: "calculator",
  title: "Rerun & Redo Cost Calculator", nav: "Redo Cost",
  desc: "Quantify the hidden cost of reruns and revisions across an AI image project.",
  lede: "Reruns are the silent budget killer. Quantify what revisions actually add to a project.",
  about: "Redo spend = <b>finals × redo rounds × variants × cost each</b>. The tool contrasts it with the clean base spend so you can see the revision tax as a percentage.",
  fields: [N("finals", "Final images", 300), N("variants", "Variants per attempt", 3), N("unitCost", "Cost per generation ($)", 0.04, { step: "0.01" }), N("redoRounds", "Average redo rounds", 1.5, { step: "0.1" })],
  engine: { outputs: [O("Base spend", "finals*variants*unitCost", "money"), O("Redo spend", "finals*variants*unitCost*redoRounds", "money", { headline: true }), O("Total spend", "finals*variants*unitCost*(1+redoRounds)", "money"), O("Revision tax", "redoRounds/(1+redoRounds)*100", "percent")],
    rules: [{ if: "redoRounds>2", text: "More than two redo rounds on average points to a brief or reference problem — a 30-minute style guide usually pays for itself many times over." }],
    defaultAdvice: "Lock the brief and a reference board before generating to drive redo rounds toward zero." },
  faq: [{ q: "What is a redo round?", a: "One full pass of regenerating an image after feedback. 1.5 rounds means half your images need a second pass on average — a useful early-warning metric for brief quality." }, freeFaq] });

tool({ slug: "annual-projection", cat: "cost", kind: "calculator",
  title: "Annual Cost Projection", nav: "Annual Projection",
  desc: "Project a year of AI image spend with month-over-month volume growth.",
  lede: "Turn this month's spend into a credible annual forecast with a growth assumption.",
  about: "With monthly growth g, twelve months of a starting spend S compound to <b>S × (1 − (1+g)¹²) ÷ (−g)</b>. The tool shows the annual total, the final month, and the effective average.",
  fields: [N("monthly", "This month's spend ($)", 1200, { step: "1" }), N("growth", "Monthly growth %", 8), N("flatMonths", "Flat months first", 0)],
  engine: { outputs: [O("Annual total", "growth==0 ? monthly*12 : monthly*flatMonths + monthly*(1-pow(1+growth/100,12-flatMonths))/(-(growth/100))", "money", { headline: true }), O("Final month spend", "monthly*pow(1+growth/100,max(0,12-flatMonths-1))", "money"), O("Average month", "(growth==0 ? monthly*12 : monthly*flatMonths + monthly*(1-pow(1+growth/100,12-flatMonths))/(-(growth/100)))/12", "money")],
    rules: [{ if: "growth>15", text: "Compounding at {{growth}}%/month is aggressive — negotiate volume pricing now so the final months don't blow the budget." }],
    defaultAdvice: "Forecast with growth, but renegotiate unit cost at every doubling of volume." },
  faq: [{ q: "Where does the formula come from?", a: "It's the sum of a geometric series — each month's spend is the previous month times (1 + growth%). That compounding is why late-year months dominate the annual total." }, freeFaq] });

tool({ slug: "token-burn-rate", cat: "cost", kind: "calculator",
  title: "Credit Burn-Rate & Runway", nav: "Burn Rate",
  desc: "See how many days your remaining AI image credits or balance will last.",
  lede: "Know exactly when your credits or prepaid balance runs dry — before generation stops mid-project.",
  about: "Daily burn = <b>images per day × credits per image</b>. Runway = <b>balance ÷ daily burn</b>, shown in days and as a projected empty date.",
  fields: [N("balance", "Credits remaining", 8000), N("imagesPerDay", "Images per day", 120), N("creditsPerImage", "Credits per image", 4)],
  engine: { outputs: [O("Daily burn", "imagesPerDay*creditsPerImage", "integer", { unit: "credits" }), O("Runway", "balance/(imagesPerDay*creditsPerImage)", "number", { unit: "days", headline: true, digits: 1 }), O("Weekly burn", "imagesPerDay*creditsPerImage*7", "integer", { unit: "credits" }), O("Images until empty", "balance/creditsPerImage", "integer")],
    rules: [{ if: "balance/(imagesPerDay*creditsPerImage) < 7", text: "Less than a week of runway — top up now or pause non-essential batches to avoid a mid-project stop." }],
    defaultAdvice: "Set a top-up reminder a few days before the projected empty date." },
  faq: [{ q: "How do I keep runway predictable?", a: "Hold images-per-day steady and watch the runway number after each top-up. Spikes in daily burn — big batches, higher resolution — shorten it fast." }, freeFaq] });

tool({ slug: "cost-per-client", cat: "cost", kind: "calculator",
  title: "Cost-per-Client Allocator", nav: "Cost per Client",
  desc: "Split shared AI tooling and generation cost fairly across multiple clients.",
  lede: "Running an agency? Allocate shared subscription and generation cost across clients by usage.",
  about: "A client's share = <b>(their images ÷ total images) × fixed tooling cost</b>, plus <b>their images × variable cost each</b>. This blends fixed overhead with usage-based variable cost.",
  fields: [N("fixedMonthly", "Fixed tooling / month ($)", 200, { step: "1" }), N("totalImages", "Total images all clients", 2000), N("clientImages", "This client's images", 400), N("unitCost", "Variable cost per image ($)", 0.05, { step: "0.01" })],
  engine: { outputs: [O("Usage share", "clientImages/totalImages*100", "percent"), O("Allocated fixed cost", "clientImages/totalImages*fixedMonthly", "money"), O("Variable cost", "clientImages*unitCost", "money"), O("Total to this client", "clientImages/totalImages*fixedMonthly+clientImages*unitCost", "money", { headline: true })],
    defaultAdvice: "Rebill at this internal cost plus your markup — see the Markup and Margin calculators." },
  faq: [{ q: "Is usage-based allocation fair?", a: "It's the most defensible method: each client pays for the tooling in proportion to the images they consume, plus the direct variable cost of their own renders." }, freeFaq] });

tool({ slug: "breakeven-images", cat: "business", kind: "calculator",
  title: "Break-even Image Volume", nav: "Break-even Volume",
  desc: "Find how many images you must sell to cover fixed costs at a given margin.",
  lede: "Selling AI image packs or a stock set? Find the volume that covers your fixed costs.",
  about: "Break-even units = <b>fixed cost ÷ (price per image − cost per image)</b>. Below it you're funding the project; above it, every image is profit.",
  fields: [N("fixed", "Fixed cost ($)", 1500, { step: "1" }), N("price", "Price per image ($)", 2, { step: "0.01" }), N("cost", "Cost per image ($)", 0.3, { step: "0.01" })],
  engine: { outputs: [O("Margin per image", "price-cost", "money"), O("Break-even images", "price-cost>0 ? fixed/(price-cost) : 0", "integer", { headline: true }), O("Revenue at break-even", "price-cost>0 ? fixed/(price-cost)*price : 0", "money")],
    rules: [{ if: "price<=cost", text: "Price is at or below cost — you can never break even. Raise price or cut per-image cost first." }],
    defaultAdvice: "Once past break-even, contribution margin per image drops straight to profit." },
  faq: [{ q: "What goes in fixed cost?", a: "One-off and recurring costs that don't scale with volume: subscriptions, a fine-tune, design time, licensing. Per-image render and edit cost goes in 'cost per image'." }, freeFaq] });

/* ---------- IMAGE SPECS ---------- */
tool({ slug: "aspect-ratio", cat: "specs", kind: "calculator",
  title: "Aspect Ratio Calculator", nav: "Aspect Ratio",
  desc: "Reduce any pixel dimensions to a clean aspect ratio and decimal value.",
  lede: "Enter width and height to get the simplified aspect ratio, decimal value, and the nearest common ratio.",
  about: "The ratio is reduced by the greatest common divisor of width and height. The decimal (<b>width ÷ height</b>) lets you match a target like 1.778 for 16:9 or 1.0 for square.",
  fields: [N("w", "Width (px)", 1920), N("h", "Height (px)", 1080)],
  engine: { outputs: [O("Decimal ratio", "h>0 ? w/h : 0", "number", { digits: 4, headline: true }), O("Reduced width", "(function(){var a=Math.round(w),b=Math.round(h);function g(x,y){return y?g(y,x%y):x}var d=g(a,b)||1;return a/d})()", "integer"), O("Reduced height", "(function(){var a=Math.round(w),b=Math.round(h);function g(x,y){return y?g(y,x%y):x}var d=g(a,b)||1;return b/d})()", "integer"), O("Orientation", "w>h ? 'Landscape' : (w<h ? 'Portrait' : 'Square')", "text")],
    defaultAdvice: "Match the reduced ratio to your platform's spec to avoid auto-cropping." },
  faq: [{ q: "Why doesn't my ratio match 16:9 exactly?", a: "If the decimal is close to 1.778 but not exact, your pixels don't reduce cleanly to 16:9. Adjust width or height by a few pixels until the reduced ratio matches." }, freeFaq] });

tool({ slug: "megapixel", cat: "specs", kind: "calculator",
  title: "Megapixel Calculator", nav: "Megapixels",
  desc: "Convert pixel dimensions to megapixels and total pixel count.",
  lede: "Convert any width × height into megapixels — handy for matching model output tiers and print needs.",
  about: "Megapixels = <b>(width × height) ÷ 1,000,000</b>. Many generators and upscalers price by megapixel tier, so this maps dimensions straight to a billing bucket.",
  fields: [N("w", "Width (px)", 2048), N("h", "Height (px)", 2048)],
  engine: { outputs: [O("Megapixels", "w*h/1000000", "number", { digits: 2, headline: true, unit: "MP" }), O("Total pixels", "w*h", "integer"), O("Aspect (w/h)", "h>0 ? w/h : 0", "number", { digits: 3 })],
    rules: [{ if: "w*h/1000000>16", text: "Above ~16 MP most pipelines upscale rather than natively generate — check whether the model bills this as a premium tier." }],
    defaultAdvice: "Match megapixels to the smallest tier that meets your delivery spec." },
  faq: [{ q: "Why do tools price by megapixel?", a: "Compute scales with pixel count, so megapixels are a fair proxy for cost. Knowing your MP tells you which pricing tier a render falls into." }, freeFaq] });

tool({ slug: "print-resolution", cat: "specs", kind: "calculator",
  title: "Print Size from Pixels", nav: "Pixels → Print",
  desc: "Calculate the largest print size an AI image supports at a target DPI.",
  lede: "Have a pixel size and need a print? Find the largest size it prints cleanly at your target DPI.",
  about: "Print dimension (inches) = <b>pixels ÷ DPI</b>. At 300 DPI a 3000px edge prints 10 inches. The tool flags whether your image meets the target for the size you want.",
  fields: [N("w", "Width (px)", 3000), N("h", "Height (px)", 2400), N("dpi", "Target DPI", 300)],
  engine: { outputs: [O("Print width", "w/dpi", "number", { digits: 2, unit: "in", headline: true }), O("Print height", "h/dpi", "number", { digits: 2, unit: "in" }), O("Print width (cm)", "w/dpi*2.54", "number", { digits: 1, unit: "cm" }), O("Print height (cm)", "h/dpi*2.54", "number", { digits: 1, unit: "cm" })],
    rules: [{ if: "dpi<200", text: "Below 200 DPI prints look soft up close — upscale before printing if the piece will be viewed in hand." }],
    defaultAdvice: "300 DPI is the standard for sharp print; 150 DPI is fine for large-format viewed from a distance." },
  faq: [{ q: "What DPI do I need?", a: "300 DPI for brochures, cards and anything held in hand; 150 DPI for posters; 72–100 DPI for billboards viewed from far away. Lower DPI lets the same pixels print larger." }, freeFaq] });

tool({ slug: "print-size", cat: "specs", kind: "calculator",
  title: "Pixels Needed for Print Size", nav: "Print → Pixels",
  desc: "Find the pixel dimensions required to print a target size at a given DPI.",
  lede: "Know the print size you want? Find the exact pixel dimensions to generate or upscale to.",
  about: "Required pixels = <b>inches × DPI</b>. For an 8×10 inch print at 300 DPI you need 2400 × 3000 px. Generate or upscale to at least this size.",
  fields: [N("inW", "Print width (in)", 8, { step: "0.1" }), N("inH", "Print height (in)", 10, { step: "0.1" }), N("dpi", "Target DPI", 300)],
  engine: { outputs: [O("Width needed", "inW*dpi", "integer", { unit: "px", headline: true }), O("Height needed", "inH*dpi", "integer", { unit: "px" }), O("Megapixels needed", "inW*dpi*inH*dpi/1000000", "number", { digits: 1, unit: "MP" })],
    defaultAdvice: "Generate larger than needed and downscale — downscaling stays sharp, upscaling can soften detail." },
  faq: [{ q: "Should I generate exactly this size?", a: "Generate at or above it. Downscaling a larger render preserves crispness, whereas upscaling a too-small image can introduce softness or artefacts." }, freeFaq] });

tool({ slug: "file-size-estimator", cat: "specs", kind: "calculator",
  title: "Image File Size Estimator", nav: "File Size",
  desc: "Estimate the saved file size of an AI image by dimensions, format and quality.",
  lede: "Estimate how big a render will be on disk so you can plan storage and bandwidth.",
  about: "Uncompressed size = <b>width × height × bytes-per-pixel</b>. The tool then applies a typical compression ratio for your chosen format to estimate the saved file size.",
  fields: [N("w", "Width (px)", 2048), N("h", "Height (px)", 2048), Sel("format", "Format", ["PNG", "JPG (high)", "JPG (web)", "WebP", "AVIF"], "WebP"), N("bpp", "Bytes per pixel (raw)", 3, { step: "0.5" })],
  engine: { outputs: [O("Raw size", "w*h*bpp/1048576", "number", { digits: 2, unit: "MB" }), O("Estimated saved size", "w*h*bpp/1048576 * (format=='PNG'?0.45:format=='JPG (high)'?0.18:format=='JPG (web)'?0.08:format=='WebP'?0.06:0.04)", "number", { digits: 2, unit: "MB", headline: true }), O("Per 1000 images", "w*h*bpp/1048576 * (format=='PNG'?0.45:format=='JPG (high)'?0.18:format=='JPG (web)'?0.08:format=='WebP'?0.06:0.04) * 1000 / 1024", "number", { digits: 1, unit: "GB" })],
    rules: [{ if: "format=='PNG'", text: "PNG is large for photographic AI output — switch finals to WebP or AVIF unless you need lossless transparency." }],
    defaultAdvice: "Estimates are typical-case; real size varies with image complexity." },
  faq: [{ q: "Why is my real file different?", a: "Compression depends on image content — flat areas compress far more than busy detail. This gives a realistic typical-case estimate, not an exact byte count." }, freeFaq] });

tool({ slug: "resize-dimensions", cat: "specs", kind: "calculator",
  title: "Aspect-Locked Resize Calculator", nav: "Resize",
  desc: "Resize an image to a new width or height while preserving aspect ratio.",
  lede: "Change one dimension and get the other automatically, with the aspect ratio kept intact.",
  about: "New height = <b>new width × (original height ÷ original width)</b>. Lock the ratio so resized images never stretch or squash.",
  fields: [N("ow", "Original width", 1920), N("oh", "Original height", 1080), N("nw", "New width", 1280)],
  engine: { outputs: [O("New height", "ow>0 ? nw*(oh/ow) : 0", "integer", { unit: "px", headline: true }), O("Scale factor", "ow>0 ? nw/ow : 0", "number", { digits: 3, unit: "×" }), O("New megapixels", "ow>0 ? (nw*(nw*(oh/ow)))/1000000 : 0", "number", { digits: 2, unit: "MP" })],
    defaultAdvice: "Round the new height to an even number for codecs that prefer even dimensions." },
  faq: [{ q: "Why keep the aspect ratio?", a: "Changing width and height independently distorts the image. Locking the ratio means a resize only scales — faces and shapes stay proportional." }, freeFaq] });

tool({ slug: "crop-ratio", cat: "specs", kind: "calculator",
  title: "Crop-to-Ratio Calculator", nav: "Crop Ratio",
  desc: "Work out the largest crop of a target aspect ratio that fits inside your image.",
  lede: "Need a 16:9 crop from a square render? Find the largest crop of a target ratio that fits.",
  about: "The tool fits a <b>ratioW : ratioH</b> rectangle inside your image, maximising area without padding, and reports the crop dimensions and how much you lose.",
  fields: [N("w", "Image width", 2048), N("h", "Image height", 2048), N("rw", "Target ratio width", 16), N("rh", "Target ratio height", 9)],
  engine: { outputs: [O("Crop width", "(w/h > rw/rh) ? h*(rw/rh) : w", "integer", { unit: "px", headline: true }), O("Crop height", "(w/h > rw/rh) ? h : w*(rh/rw)", "integer", { unit: "px" }), O("Area kept", "((((w/h > rw/rh) ? h*(rw/rh) : w) * ((w/h > rw/rh) ? h : w*(rh/rw))) / (w*h))*100", "percent")],
    rules: [{ if: "((((w/h > rw/rh) ? h*(rw/rh) : w) * ((w/h > rw/rh) ? h : w*(rh/rw))) / (w*h))*100 < 70", text: "You're discarding over 30% of the image — consider re-generating directly at the target ratio instead of cropping." }],
    defaultAdvice: "When the area kept is low, generate at the target ratio rather than cropping." },
  faq: [{ q: "Is it better to crop or regenerate?", a: "If the crop keeps most of the frame, crop. If you'd lose a large share of the image, regenerate at the target aspect ratio so the composition is built for it." }, freeFaq] });

tool({ slug: "upscale-factor", cat: "specs", kind: "calculator",
  title: "Upscale Factor Calculator", nav: "Upscale Factor",
  desc: "Calculate the scale factor and megapixel gain between a source and target size.",
  lede: "Going from a base render to a delivery size? Find the exact upscale factor and quality gain.",
  about: "Scale factor = <b>target width ÷ source width</b>. Megapixel gain is the ratio of target to source pixels — a 2× linear upscale is a 4× pixel increase.",
  fields: [N("sw", "Source width", 1024), N("sh", "Source height", 1024), N("tw", "Target width", 4096), N("th", "Target height", 4096)],
  engine: { outputs: [O("Linear factor", "sw>0 ? tw/sw : 0", "number", { digits: 2, unit: "×", headline: true }), O("Pixel multiplier", "(sw*sh)>0 ? (tw*th)/(sw*sh) : 0", "number", { digits: 1, unit: "×" }), O("Source MP", "sw*sh/1000000", "number", { digits: 1, unit: "MP" }), O("Target MP", "tw*th/1000000", "number", { digits: 1, unit: "MP" })],
    rules: [{ if: "sw>0 && tw/sw>4", text: "Above 4× linear upscaling, do it in stages (e.g. 2× then 2×) for cleaner detail than a single big jump." }],
    defaultAdvice: "Most upscalers are tuned for 2× and 4× — match those for best results." },
  faq: [{ q: "Why is 2× a 4× pixel increase?", a: "Doubling width and height each quadruples area, so a 2× linear upscale produces four times the pixels — and roughly four times the file size and compute." }, freeFaq] });

tool({ slug: "tiling-grid", cat: "specs", kind: "calculator",
  title: "Tiling & Grid Calculator", nav: "Tiling Grid",
  desc: "Calculate tile counts and totals for outpainting, mosaics, or sprite sheets.",
  lede: "Building a large canvas from tiles, a sprite sheet, or an outpaint grid? Get the counts instantly.",
  about: "Columns = <b>canvas width ÷ tile width</b>, rows = <b>canvas height ÷ tile height</b>, total tiles = columns × rows. The tool rounds up so the canvas is fully covered.",
  fields: [N("cw", "Canvas width", 4096), N("ch", "Canvas height", 4096), N("tw", "Tile width", 1024), N("tl", "Tile height", 1024), N("overlap", "Overlap %", 0)],
  engine: { outputs: [O("Columns", "ceil(cw/(tw*(1-overlap/100)))", "integer"), O("Rows", "ceil(ch/(tl*(1-overlap/100)))", "integer"), O("Total tiles", "ceil(cw/(tw*(1-overlap/100)))*ceil(ch/(tl*(1-overlap/100)))", "integer", { headline: true }), O("Renders at 1 each", "ceil(cw/(tw*(1-overlap/100)))*ceil(ch/(tl*(1-overlap/100)))", "integer")],
    rules: [{ if: "overlap==0", text: "Zero overlap can leave visible seams — 10–15% overlap helps tiles blend on outpainted canvases." }],
    defaultAdvice: "Each tile is a paid render — total tiles is your generation count for the canvas." },
  faq: [{ q: "Why add overlap?", a: "Overlap gives the model shared context between neighbouring tiles, which prevents hard seams when you stitch them. It increases tile count, so it's a quality-versus-cost trade-off." }, freeFaq] });

tool({ slug: "dpi-converter", cat: "specs", kind: "calculator",
  title: "Pixel / Inch / cm Converter", nav: "Unit Converter",
  desc: "Convert between pixels, inches and centimetres at a chosen DPI.",
  lede: "Convert a measurement between pixels, inches and centimetres at any DPI in one place.",
  about: "Pixels = <b>inches × DPI</b>, inches = <b>pixels ÷ DPI</b>, and centimetres = <b>inches × 2.54</b>. Enter pixels and DPI; the rest follow.",
  fields: [N("px", "Pixels", 3000), N("dpi", "DPI", 300)],
  engine: { outputs: [O("Inches", "px/dpi", "number", { digits: 2, unit: "in", headline: true }), O("Centimetres", "px/dpi*2.54", "number", { digits: 2, unit: "cm" }), O("Millimetres", "px/dpi*25.4", "number", { digits: 1, unit: "mm" }), O("Points (72dpi)", "px/dpi*72", "number", { digits: 0, unit: "pt" })],
    defaultAdvice: "DPI only matters for physical output — on screen, pixels are pixels." },
  faq: [{ q: "Does DPI affect screen display?", a: "No. DPI describes how densely pixels print on paper. On a screen the image just shows its pixels; DPI metadata is ignored for display sizing." }, freeFaq] });

tool({ slug: "color-contrast", cat: "specs", kind: "contrast",
  title: "Color Contrast Checker", nav: "Contrast Checker",
  desc: "Check WCAG contrast ratio between a foreground and background colour for AI graphics.",
  lede: "Putting text or UI over an AI background? Check the WCAG contrast ratio for accessibility.",
  about: "Contrast ratio uses the WCAG formula on relative luminance: <b>(L1 + 0.05) ÷ (L2 + 0.05)</b>. AA needs 4.5:1 for normal text, 3:1 for large; AAA needs 7:1.",
  fields: [Col("foreground", "Foreground / text", "#10231f"), Col("background", "Background", "#e7f7f1")],
  faq: [{ q: "Which level should I hit?", a: "Aim for AA (4.5:1) for body text as a baseline. AAA (7:1) is stricter and ideal for small or critical text over busy AI backgrounds." }, freeFaq] });

tool({ slug: "palette-generator", cat: "specs", kind: "palette",
  title: "Brand Palette Generator", nav: "Palette Generator",
  desc: "Generate a harmonious colour palette from one base colour using colour theory.",
  lede: "Turn one base colour into a harmonious palette — complementary, analogous, triadic and more.",
  about: "Colours are derived in HSL space by rotating the base hue. Complementary uses +180°, triadic ±120°, analogous small steps; monochrome holds hue and varies lightness. Click any swatch to copy its hex.",
  fields: [Col("base", "Base colour", "#4f46e5"), Sel("scheme", "Scheme", ["Analogous", "Complementary", "Triadic", "Tetradic", "Split", "Monochrome"], "Analogous")],
  faq: [{ q: "How do I use the palette?", a: "Feed the hex codes into your prompt (e.g. 'palette: #4f46e5, #06b6d4') or your design tokens so AI renders and UI stay visually consistent." }, freeFaq] });

/* ---------- WORKFLOW ---------- */
tool({ slug: "prompt-builder", cat: "workflow", kind: "prompt",
  title: "AI Image Prompt Builder", nav: "Prompt Builder",
  desc: "Assemble structured, reusable image prompts from subject, style and technical fields.",
  lede: "Build clean, structured prompts from reusable parts — subject, style, lighting, camera and quality.",
  about: "The builder assembles your fields into three prompt variants — concise, detailed and a structured template — so you can A/B test phrasings without rewriting from scratch.",
  fields: [Txt("subject", "Subject", "a ceramic coffee cup on a linen table", { wide: true }), Txt("style", "Style / medium", "editorial product photography"), Txt("lighting", "Lighting", "soft window light, golden hour"), Txt("camera", "Camera / lens", "85mm, shallow depth of field"), Txt("mood", "Mood / palette", "warm, minimal, calm"), Txt("quality", "Quality tags", "high detail, sharp focus, 4k")],
  engine: { variants: [
    { title: "Concise", body: "{{subject}}, {{style}}, {{lighting}}, {{quality}}" },
    { title: "Detailed", body: "{{subject}}. {{style}}. Lighting: {{lighting}}. Shot on {{camera}}. Mood: {{mood}}. {{quality}}." },
    { title: "Structured template", body: "Subject: {{subject}} | Style: {{style}} | Light: {{lighting}} | Camera: {{camera}} | Mood: {{mood}} | Quality: {{quality}}" }
  ] },
  faq: [{ q: "Which variant should I use?", a: "Start with Concise for fast iteration, then switch to Detailed once you've locked the subject. The structured template is ideal for batch runs where you swap one field at a time." }, freeFaq] });

tool({ slug: "negative-prompt", cat: "workflow", kind: "prompt",
  title: "Negative Prompt Builder", nav: "Negative Prompt",
  desc: "Assemble a negative prompt to suppress common AI image artefacts.",
  lede: "Build a tidy negative prompt to suppress the artefacts you keep seeing — by category.",
  about: "Pick the defect families you want to exclude and the builder assembles a comma-separated negative prompt, plus a stronger variant for stubborn cases.",
  fields: [Txt("anatomy", "Anatomy issues", "extra fingers, deformed hands, malformed limbs", { wide: true }), Txt("quality", "Quality defects", "blurry, low resolution, jpeg artifacts, noise"), Txt("style", "Unwanted style", "cartoon, oversaturated, watermark, text"), Txt("extras", "Other exclusions", "duplicate, cropped, out of frame")],
  engine: { variants: [
    { title: "Standard negative", body: "{{anatomy}}, {{quality}}, {{style}}, {{extras}}" },
    { title: "Strong (weighted)", body: "(deformed:1.3), (blurry:1.2), {{anatomy}}, {{quality}}, {{style}}, {{extras}}, worst quality, low quality" }
  ] },
  faq: [{ q: "Do negative prompts work on every model?", a: "Most diffusion models honour them; some API endpoints accept a separate negative field instead of inline syntax. Keep negatives short — over-stuffing can suppress wanted detail too." }, freeFaq] });

tool({ slug: "generation-schedule", cat: "workflow", kind: "schedule",
  title: "Generation Schedule & Cost Sheet", nav: "Schedule Sheet",
  desc: "Plan a multi-scene image shoot as line items with quantities and per-image cost.",
  lede: "Plan a multi-scene generation run as a costed line-item sheet. One row per scene.",
  about: "Enter rows as <b>Scene, Quantity, Cost each, Notes</b>. The sheet multiplies quantity × cost per row, totals the run, and exports as CSV for your brief or invoice.",
  fields: [Area("rows", "Rows: Scene, Qty, Cost each, Notes", "Hero shot, 12, 0.08, primary banner\nProduct angles, 40, 0.05, catalog\nLifestyle, 25, 0.06, social\nBackgrounds, 60, 0.03, web", { rows: 8 })],
  engine: { columns: ["Scene", "Qty", "Cost each", "Notes"], qtyIndex: 1, costIndex: 2 },
  faq: [{ q: "Can I export this?", a: "Yes — the Copy and Download buttons output clean CSV you can paste into a spreadsheet, brief, or invoice line-by-line." }, freeFaq] });

tool({ slug: "seed-tracker", cat: "workflow", kind: "schedule",
  title: "Seed & Settings Tracker", nav: "Seed Tracker",
  desc: "Log seeds and settings of approved renders so you can reproduce them later.",
  lede: "Keep a reproducibility log: which seed and settings produced each approved image.",
  about: "Track rows as <b>Image, Seed, Steps/CFG, Notes</b>. Reproducibility depends on recording the seed plus the exact settings — this keeps that record in one exportable place.",
  fields: [Area("rows", "Rows: Image, Seed, Steps/CFG, Notes", "hero-final, 184422, 30/7, approved\nproduct-A, 905513, 28/6.5, client pick\nbg-blue, 220104, 25/7, reuse for series", { rows: 8 })],
  engine: { columns: ["Image", "Seed", "Steps/CFG", "Notes"], qtyIndex: 1, costIndex: 3 },
  faq: [{ q: "Why log seeds?", a: "The seed plus identical settings lets you regenerate or make controlled variations of an approved image. Without it, a great result can be impossible to reproduce." }, freeFaq] });

tool({ slug: "batch-naming", cat: "workflow", kind: "builder",
  title: "Batch File Naming Convention", nav: "Naming Convention",
  desc: "Generate a consistent, sortable file-naming scheme for AI image batches.",
  lede: "Stop losing renders. Generate a consistent, sortable naming convention for every batch.",
  about: "The builder assembles a naming pattern from project code, date, scene and a zero-padded index, then shows worked examples you can hand to your pipeline.",
  fields: [Txt("project", "Project code", "ACME"), Txt("scene", "Scene / set", "hero"), Sel("date", "Date format", ["YYYYMMDD", "YYMMDD", "none"], "YYYYMMDD"), Sel("pad", "Index padding", ["001", "0001", "01"], "001")],
  engine: { sections: [
    { title: "Pattern", body: "{{project}}_{{scene}}_{{date}}_{{pad}}\n\nExample order keeps batches sortable by project, then scene, then date, then index." },
    { title: "Examples", body: "{{project}}_{{scene}}_20240115_001\n{{project}}_{{scene}}_20240115_002\n{{project}}_{{scene}}_20240115_003" },
    { title: "Rules", body: "Lowercase, underscores not spaces, zero-pad the index, never reuse a number after deletion." }
  ] },
  faq: [{ q: "Why zero-pad the index?", a: "Padding (001 instead of 1) keeps files in correct order in every file browser. Without it, image 10 sorts before image 2." }, freeFaq] });

tool({ slug: "model-compare", cat: "workflow", kind: "matrix",
  title: "Model Comparison Scorer", nav: "Model Compare",
  desc: "Score AI image models on weighted quality, cost, speed and licensing criteria.",
  lede: "Choosing between models? Score each one on weighted quality, cost, speed and licensing.",
  about: "Enter each model as <b>Name, Quality, Cost, Speed, License</b> (score 1–10). The tool applies your weighting and ranks them, so the decision is transparent rather than vibes-based.",
  fields: [Area("rows", "Rows: Model, Quality, Cost, Speed, License (1-10)", "Model A, 9, 6, 7, 8\nModel B, 7, 9, 9, 6\nModel C, 8, 7, 6, 9", { rows: 7 })],
  engine: { weights: { Quality: 0.4, Cost: 0.25, Speed: 0.2, License: 0.15 } },
  faq: [{ q: "How do I score cost 1–10?", a: "Higher means better value, so a cheaper model scores higher on the cost axis. Keep the scale consistent across all rows for a fair weighted ranking." }, freeFaq] });

tool({ slug: "provider-compare", cat: "workflow", kind: "matrix",
  title: "Provider Comparison Scorer", nav: "Provider Compare",
  desc: "Rank AI image providers on price, reliability, features and support.",
  lede: "Compare API or SaaS providers on the factors that matter — weighted and ranked.",
  about: "Score each provider as <b>Name, Price, Reliability, Features, Support</b> (1–10). The weighted total surfaces the best overall fit, not just the cheapest.",
  fields: [Area("rows", "Rows: Provider, Price, Reliability, Features, Support (1-10)", "Provider X, 8, 9, 7, 8\nProvider Y, 9, 6, 8, 6\nProvider Z, 6, 9, 9, 9", { rows: 7 })],
  engine: { weights: { Price: 0.3, Reliability: 0.3, Features: 0.25, Support: 0.15 } },
  faq: [{ q: "Should price always win?", a: "Not if reliability or commercial-licensing gaps create rework or legal risk. The weights let you reflect that — drop price's weight if uptime matters more to your pipeline." }, freeFaq] });

tool({ slug: "pre-gen-checklist", cat: "workflow", kind: "checklist",
  title: "Pre-Generation Readiness Checklist", nav: "Pre-Gen Checklist",
  desc: "Score how ready a brief is before you spend on AI image generation.",
  lede: "Tick the gaps in your brief before you generate — and get a readiness score for the run.",
  about: "Each unchecked item carries a risk weight. Your readiness score falls as open risks rise, so you can see whether a brief is solid enough to spend real budget on.",
  data: { items: [
    { title: "No locked subject brief", weight: 3, category: "Brief", note: "Define the subject precisely before generating." },
    { title: "No reference board", weight: 2, category: "Brief", note: "Gather references so style is shared, not guessed." },
    { title: "Aspect ratio undecided", weight: 1, category: "Spec", note: "Pick the delivery ratio first to avoid re-crops." },
    { title: "Resolution / DPI unknown", weight: 2, category: "Spec", note: "Confirm the final size the deliverable needs." },
    { title: "No prompt template", weight: 2, category: "Prompt", note: "Reuse a structured prompt for consistency." },
    { title: "Budget not set", weight: 3, category: "Cost", note: "Cap spend with the cost planner first." },
    { title: "License terms unread", weight: 3, category: "Legal", note: "Confirm commercial rights before commercial use." }
  ] },
  fields: [{ id: "items", label: "Open items in your brief", type: "checklist", default: [], options: ["No locked subject brief", "No reference board", "Aspect ratio undecided", "Resolution / DPI unknown", "No prompt template", "Budget not set", "License terms unread"] }],
  faq: [{ q: "What's a good score to start a run?", a: "Aim above 80%. Below that, the open items — especially legal and budget — are the ones that cause expensive rework after you've already generated." }, freeFaq] });

tool({ slug: "delivery-checklist", cat: "workflow", kind: "checklist",
  title: "Image Delivery QA Checklist", nav: "Delivery QA",
  desc: "Catch delivery defects in AI images before they reach a client.",
  lede: "Run a final QA pass before delivery and score the risk still left in the set.",
  data: { items: [
    { title: "Visible artefacts / glitches", weight: 3, category: "Quality", note: "Inspect hands, text, edges and reflections." },
    { title: "Wrong resolution for deliverable", weight: 2, category: "Spec", note: "Match the size the client needs." },
    { title: "Colour profile not checked", weight: 1, category: "Quality", note: "Confirm sRGB for web or CMYK for print." },
    { title: "No alt text / metadata", weight: 1, category: "Delivery", note: "Add alt text and naming for handoff." },
    { title: "Watermark / signature present", weight: 3, category: "Legal", note: "Remove stray watermarks and trial marks." },
    { title: "License not documented", weight: 3, category: "Legal", note: "Attach usage rights to the delivery." }
  ] },
  fields: [{ id: "items", label: "Issues still open", type: "checklist", default: [], options: ["Visible artefacts / glitches", "Wrong resolution for deliverable", "Colour profile not checked", "No alt text / metadata", "Watermark / signature present", "License not documented"] }],
  faq: [{ q: "Why weight legal items highest?", a: "A stray watermark or undocumented license can force a recall or create liability after delivery — far more costly than a minor quality tweak, so they carry the most risk weight." }, freeFaq] });

tool({ slug: "license-checklist", cat: "workflow", kind: "checklist",
  title: "Commercial Use Compliance Checklist", nav: "License Check",
  desc: "Check whether AI images are cleared for commercial use before you ship them.",
  lede: "Before commercial use, confirm the rights. Tick what's unresolved and score your exposure.",
  data: { items: [
    { title: "Provider commercial license unconfirmed", weight: 3, category: "Rights", note: "Verify the plan grants commercial use." },
    { title: "Training-data / IP risk unreviewed", weight: 2, category: "Rights", note: "Check for recognisable IP or trademarks." },
    { title: "Recognisable real person likeness", weight: 3, category: "Likeness", note: "Avoid or clear real-person likeness." },
    { title: "Brand logos in image", weight: 2, category: "Rights", note: "Remove third-party logos unless licensed." },
    { title: "Attribution requirement unmet", weight: 1, category: "Rights", note: "Add attribution if the license requires it." },
    { title: "No usage record kept", weight: 1, category: "Process", note: "Log where each image is published." }
  ] },
  fields: [{ id: "items", label: "Unresolved compliance items", type: "checklist", default: [], options: ["Provider commercial license unconfirmed", "Training-data / IP risk unreviewed", "Recognisable real person likeness", "Brand logos in image", "Attribution requirement unmet", "No usage record kept"] }],
  faq: [{ q: "Is this legal advice?", a: "No — it's a practical risk checklist to help you spot issues and ask the right questions. Confirm anything material with a qualified professional before commercial release." }, freeFaq] });

/* ---------- BUSINESS ---------- */
tool({ slug: "freelance-pricing", cat: "business", kind: "calculator",
  title: "Freelance AI Image Pricing", nav: "Freelance Pricing",
  desc: "Price an AI image project covering cost, your time and a target margin.",
  lede: "Quote AI image work with confidence — cost, labour and margin built into one number.",
  about: "Price = <b>(generation cost + labour) × (1 + margin%)</b>, where labour = hours × your rate. The tool also shows the effective price per delivered image.",
  fields: [N("images", "Delivered images", 20), N("genCost", "Generation cost total ($)", 25, { step: "1" }), N("hours", "Your hours", 6, { step: "0.5" }), N("rate", "Hourly rate ($)", 60), N("margin", "Target margin %", 35)],
  engine: { outputs: [O("Labour", "hours*rate", "money"), O("Base cost", "genCost+hours*rate", "money"), O("Quote price", "(genCost+hours*rate)*(1+margin/100)", "money", { headline: true }), O("Price per image", "images>0 ? (genCost+hours*rate)*(1+margin/100)/images : 0", "money")],
    rules: [{ if: "margin<20", text: "Margin under 20% leaves little room for revisions — most sustainable studios target 30–50%." }],
    defaultAdvice: "Quote the total, but know your price-per-image so you can offer add-ons cleanly." },
  faq: [{ q: "Should I charge per image or per project?", a: "Quote a project total so clients aren't nickel-and-dimed, but track price-per-image internally so you can price extra deliverables and revision rounds fairly." }, freeFaq] });

tool({ slug: "margin-calculator", cat: "business", kind: "calculator",
  title: "Profit Margin Calculator", nav: "Margin",
  desc: "Calculate gross profit, margin and markup from cost and selling price.",
  lede: "Turn cost and price into gross profit, margin and markup — the three numbers clients confuse.",
  about: "Profit = <b>price − cost</b>. Margin = <b>profit ÷ price</b>; markup = <b>profit ÷ cost</b>. They're different: a 50% markup is only a 33% margin.",
  fields: [N("cost", "Cost ($)", 40, { step: "0.01" }), N("price", "Selling price ($)", 100, { step: "0.01" })],
  engine: { outputs: [O("Gross profit", "price-cost", "money"), O("Margin", "price>0 ? (price-cost)/price*100 : 0", "percent", { headline: true }), O("Markup", "cost>0 ? (price-cost)/cost*100 : 0", "percent")],
    rules: [{ if: "price<cost", text: "You're selling below cost — every sale loses money. Raise price or cut cost." }],
    defaultAdvice: "Quote on margin, not markup, so discounts don't quietly erase your profit." },
  faq: [{ q: "Margin vs markup — which matters?", a: "Margin is profit as a share of price and is the one that protects you in discounts; markup is profit over cost and looks bigger. Always sanity-check discounts against margin." }, freeFaq] });

tool({ slug: "roi-calculator", cat: "business", kind: "calculator",
  title: "AI Image ROI Calculator", nav: "ROI",
  desc: "Measure the return on investment of switching a workflow to AI image generation.",
  lede: "Justify the switch to AI: compare old production cost against new cost and tooling.",
  about: "ROI = <b>(savings − investment) ÷ investment × 100</b>, where savings = old cost − new cost. The tool also shows payback in months.",
  fields: [N("oldCost", "Old monthly cost ($)", 4000, { step: "1" }), N("newCost", "New monthly cost ($)", 900, { step: "1" }), N("investment", "One-off setup / tooling ($)", 2000, { step: "1" })],
  engine: { outputs: [O("Monthly saving", "oldCost-newCost", "money"), O("Annual saving", "(oldCost-newCost)*12", "money"), O("Payback", "(oldCost-newCost)>0 ? investment/(oldCost-newCost) : 0", "number", { digits: 1, unit: "months" }), O("First-year ROI", "investment>0 ? ((oldCost-newCost)*12-investment)/investment*100 : 0", "percent", { headline: true })],
    rules: [{ if: "(oldCost-newCost)<=0", text: "There's no monthly saving yet — the case rests on speed or capacity, not cost. Quantify those separately." }],
    defaultAdvice: "Include quality and turnaround gains alongside the pure cost ROI." },
  faq: [{ q: "What counts as the investment?", a: "One-off costs to switch: a fine-tune, prompt-library build, integration time, and any new tooling. Recurring spend belongs in 'new monthly cost' instead." }, freeFaq] });

tool({ slug: "discount-calculator", cat: "business", kind: "calculator",
  title: "Discount & Bundle Calculator", nav: "Discount",
  desc: "See the real margin impact of a volume discount on an AI image package.",
  lede: "Before you offer a discount, see exactly what it does to your margin and break-even.",
  about: "Discounted price = <b>price × (1 − discount%)</b>. The tool shows the new margin and how many extra units you'd need to sell to keep the same total profit.",
  fields: [N("price", "List price ($)", 100, { step: "0.01" }), N("cost", "Cost ($)", 40, { step: "0.01" }), N("discount", "Discount %", 20)],
  engine: { outputs: [O("Discounted price", "price*(1-discount/100)", "money"), O("New profit / unit", "price*(1-discount/100)-cost", "money"), O("New margin", "price*(1-discount/100)>0 ? (price*(1-discount/100)-cost)/(price*(1-discount/100))*100 : 0", "percent", { headline: true }), O("Extra units for same profit", "(price*(1-discount/100)-cost)>0 ? ((price-cost)/(price*(1-discount/100)-cost)-1)*100 : 0", "percent" )],
    rules: [{ if: "price*(1-discount/100)<cost", text: "This discount sells below cost — cap the discount or raise list price." }],
    defaultAdvice: "A discount that halves margin needs a big volume jump to be worth it — check the extra-units figure." },
  faq: [{ q: "Why does a small discount hurt so much?", a: "Discount comes entirely out of profit, not cost. A 20% cut on a 40%-margin item can erase half your profit per unit — the 'extra units' figure shows how much more you'd need to sell." }, freeFaq] });

tool({ slug: "invoice-builder", cat: "business", kind: "schedule",
  title: "Invoice Line-Item Builder", nav: "Invoice Builder",
  desc: "Build a costed, exportable invoice for an AI image deliverable.",
  lede: "Turn a deliverable into clean invoice line items with quantities and a running total.",
  about: "Enter rows as <b>Item, Quantity, Unit price, Notes</b>. The builder totals quantity × unit price per line and the whole invoice, exportable as CSV.",
  fields: [Area("rows", "Rows: Item, Qty, Unit price, Notes", "Concept images, 10, 25, initial set\nRevisions, 8, 15, two rounds\nUpscales, 10, 6, delivery res\nLicensing, 1, 120, commercial", { rows: 8 })],
  engine: { columns: ["Item", "Qty", "Unit price", "Notes"], qtyIndex: 1, costIndex: 2 },
  faq: [{ q: "Can I send this as an invoice?", a: "Use it to build and total your line items, then export the CSV into your invoicing tool of choice for tax handling, numbering and payment terms." }, freeFaq] });

tool({ slug: "package-builder", cat: "business", kind: "builder",
  title: "Service Package Builder", nav: "Package Builder",
  desc: "Generate a tiered service-package description for AI image offerings.",
  lede: "Productise your AI image service into clear Good / Better / Best tiers clients can choose from.",
  about: "Fill in your tiers and the builder writes a clean, copy-ready package description with deliverables and positioning for each level.",
  fields: [Txt("brand", "Your studio / name", "Studio Aperture"), Txt("basic", "Starter deliverables", "10 images, 1 revision round, web resolution"), Txt("pro", "Pro deliverables", "30 images, 2 revisions, print resolution, source files"), Txt("premium", "Premium deliverables", "75 images, unlimited revisions, full commercial license, priority")],
  engine: { sections: [
    { title: "{{brand}} — Starter", body: "Best for a quick launch.\nIncludes: {{basic}}." },
    { title: "{{brand}} — Pro", body: "Best for ongoing brands.\nIncludes: {{pro}}." },
    { title: "{{brand}} — Premium", body: "Best for full campaigns.\nIncludes: {{premium}}." }
  ] },
  faq: [{ q: "How many tiers should I offer?", a: "Three is the sweet spot — most buyers anchor on the middle option. Make the differences concrete (counts, revisions, license) so the upgrade reasoning is obvious." }, freeFaq] });

tool({ slug: "time-savings", cat: "business", kind: "calculator",
  title: "AI vs Manual Time Savings", nav: "Time Savings",
  desc: "Quantify hours and dollars saved by generating images instead of producing them manually.",
  lede: "Show the real time and money saved by switching from manual production to AI generation.",
  about: "Time saved = <b>images × (manual minutes − AI minutes) ÷ 60</b>. Multiply by your hourly rate for the dollar value of reclaimed time.",
  fields: [N("images", "Images / month", 200), N("manualMin", "Manual minutes each", 45), N("aiMin", "AI minutes each", 6), N("rate", "Hourly rate ($)", 50)],
  engine: { outputs: [O("Hours saved / month", "images*(manualMin-aiMin)/60", "number", { digits: 1, unit: "hr", headline: true }), O("Value of time saved", "images*(manualMin-aiMin)/60*rate", "money"), O("Hours saved / year", "images*(manualMin-aiMin)/60*12", "number", { digits: 0, unit: "hr" }), O("Annual value", "images*(manualMin-aiMin)/60*rate*12", "money")],
    rules: [{ if: "aiMin>=manualMin", text: "AI isn't faster here — the gain must come from volume or consistency, not per-image speed." }],
    defaultAdvice: "Reinvest reclaimed hours into review and art direction, where humans add the most value." },
  faq: [{ q: "Is AI time really just minutes?", a: "Include realistic editing — prompt iteration, selection and retouch — not just the render. Even so, AI usually wins on time once your prompt library is mature." }, freeFaq] });

/* ---------- REFERENCE (libraries) ---------- */
tool({ slug: "glossary", cat: "reference", kind: "library",
  title: "AI Image Terms Glossary", nav: "Glossary",
  desc: "Searchable glossary of AI image generation, cost and licensing terms.",
  lede: "A searchable glossary of the terms that show up in AI image pricing, specs and licensing.",
  about: "Search by keyword or filter by category. Every entry pairs a plain-language definition with how it affects your cost or output.",
  data: { items: [
    { title: "Generation", category: "Cost", note: "A single image render. Most providers bill per generation, including each variant.", use: "Counting spend", caution: "Variants each count as a paid generation." },
    { title: "Credit", category: "Cost", note: "A platform's internal unit of spend, redeemable for renders at a credits-per-image rate.", use: "Pricing", caution: "Credits may expire monthly." },
    { title: "Seed", category: "Workflow", note: "A number that initialises generation; the same seed + settings reproduces an image.", use: "Reproducibility", caution: "Changing settings breaks reproducibility." },
    { title: "CFG scale", category: "Workflow", note: "How strictly the model follows the prompt. Higher is more literal but can over-bake.", use: "Prompt control", caution: "Too high causes artefacts." },
    { title: "Steps", category: "Workflow", note: "Number of denoising iterations. More steps can add detail at higher cost and time.", use: "Quality/cost", caution: "Diminishing returns past ~30." },
    { title: "Upscale", category: "Specs", note: "Increasing an image's resolution after generation, usually a separate paid step.", use: "Delivery res", caution: "Upscale only finals." },
    { title: "Megapixel", category: "Specs", note: "One million pixels; width × height ÷ 1,000,000. Often a pricing tier.", use: "Sizing", caution: "Higher MP costs more." },
    { title: "DPI", category: "Specs", note: "Dots per inch — pixel density for print. 300 DPI is the print standard.", use: "Print", caution: "Irrelevant for screens." },
    { title: "Negative prompt", category: "Workflow", note: "Text describing what to exclude, used to suppress artefacts.", use: "Quality", caution: "Over-stuffing hurts wanted detail." },
    { title: "Commercial license", category: "Legal", note: "Rights to use generated images for business or paid work.", use: "Compliance", caution: "Confirm before commercial use." },
    { title: "Aspect ratio", category: "Specs", note: "Proportional relationship of width to height, e.g. 16:9.", use: "Composition", caution: "Mismatched ratios get cropped." },
    { title: "Inference", category: "Cost", note: "The compute run that produces an image; the thing you pay for per render.", use: "Cost model", caution: "Scales with resolution and steps." },
    { title: "Batch", category: "Workflow", note: "A group of images generated in one run, often at a throughput rate.", use: "Planning", caution: "Pilot before large batches." },
    { title: "Outpainting", category: "Workflow", note: "Extending an image beyond its original borders, often tile by tile.", use: "Large canvas", caution: "Each tile is a paid render." },
    { title: "Egress", category: "Cost", note: "Outbound data transfer billed by CDNs when serving images to users.", use: "Bandwidth", caution: "Compress to control it." }
  ] },
  fields: [Txt("query", "Search terms", "", { hint: "Try 'cost', 'seed', 'license'" }), Sel("category", "Category", ["All", "Cost", "Workflow", "Specs", "Legal"], "All")],
  faq: [{ q: "How current is this glossary?", a: "It covers the durable concepts behind AI image cost, specs and licensing — the vocabulary that stays stable even as individual models and prices change." }, freeFaq] });

tool({ slug: "style-library", cat: "reference", kind: "library",
  title: "Prompt Style Library", nav: "Style Library",
  desc: "A searchable library of reusable image style descriptors for prompts.",
  lede: "Browse reusable style descriptors you can drop straight into a prompt for consistent looks.",
  about: "Search or filter styles by family. Each entry gives a ready-to-paste descriptor and a note on where it works best.",
  data: { items: [
    { title: "Editorial product photo", category: "Photography", note: "Clean studio product look with soft directional light.", use: "soft window light, 85mm, shallow depth of field, minimal set", caution: "State surface and background." },
    { title: "Golden hour lifestyle", category: "Photography", note: "Warm natural lighting for human, lifestyle scenes.", use: "golden hour, backlit, warm tones, candid", caution: "Watch for over-saturation." },
    { title: "Flat vector illustration", category: "Illustration", note: "Clean geometric vector style for UI and marketing.", use: "flat vector, geometric shapes, limited palette, no gradients", caution: "Specify the palette." },
    { title: "Isometric 3D", category: "3D", note: "Isometric mini-scene look for explainers.", use: "isometric, soft shadows, pastel palette, 3d render", caution: "Keep objects simple." },
    { title: "Watercolour", category: "Illustration", note: "Soft, organic painted texture.", use: "watercolour, soft edges, paper texture, muted", caution: "Less crisp for UI." },
    { title: "Cinematic dramatic", category: "Photography", note: "High-contrast, moody, filmic grade.", use: "cinematic lighting, high contrast, teal and orange, film grain", caution: "Can crush shadow detail." },
    { title: "Minimal line art", category: "Illustration", note: "Single-weight line drawing on plain ground.", use: "line art, single weight, white background, minimal", caution: "Keep prompts short." },
    { title: "Neon cyberpunk", category: "Concept", note: "Saturated neon, night, reflective surfaces.", use: "cyberpunk, neon, rain, reflections, night city", caution: "Often very busy." },
    { title: "Claymation", category: "3D", note: "Soft, handmade clay character look.", use: "claymation, soft clay texture, studio light, playful", caution: "Detail is limited." },
    { title: "Risograph print", category: "Illustration", note: "Two-colour print texture with grain.", use: "risograph, two-tone, halftone grain, offset", caution: "Limit to 2-3 colours." }
  ] },
  fields: [Txt("query", "Search styles", "", { hint: "Try 'photo', 'vector', '3d'" }), Sel("category", "Family", ["All", "Photography", "Illustration", "3D", "Concept"], "All")],
  faq: [{ q: "How do I use a descriptor?", a: "Paste the 'Use' phrase into the style slot of your prompt — pair it with the Prompt Builder so subject and style stay cleanly separated and reusable." }, freeFaq] });

tool({ slug: "model-library", cat: "reference", kind: "library",
  title: "Model & Use-Case Library", nav: "Model Library",
  desc: "Reference library matching AI image model types to the right use cases.",
  lede: "Match the right kind of model to the job — photoreal, illustration, editing or upscaling.",
  about: "Filter by capability to see which model class fits a task, what it's good at, and the cost or licensing caution that comes with it.",
  data: { items: [
    { title: "Photoreal diffusion", category: "Photoreal", note: "General photographic generation across subjects.", use: "Product, lifestyle, scenes", caution: "Check commercial license tier." },
    { title: "Illustration / art model", category: "Illustration", note: "Stylised art, vector-like and painterly output.", use: "Marketing art, concept", caution: "Style consistency needs references." },
    { title: "Inpainting / editing", category: "Editing", note: "Modify part of an existing image by mask.", use: "Fixes, object removal", caution: "Mask quality drives results." },
    { title: "Upscaler", category: "Upscale", note: "Increase resolution and recover detail.", use: "Delivery resolution", caution: "Separate paid step; upscale finals only." },
    { title: "ControlNet / guided", category: "Control", note: "Condition output on pose, depth or edges.", use: "Layout control, consistency", caution: "Adds setup complexity." },
    { title: "Fine-tuned / LoRA", category: "Custom", note: "Model adapted to a specific subject or style.", use: "Brand consistency", caution: "Upfront training cost." },
    { title: "Fast / turbo model", category: "Photoreal", note: "Low-step models tuned for speed and low cost.", use: "Drafts, high volume", caution: "Lower peak quality." },
    { title: "Text-capable model", category: "Illustration", note: "Better at rendering legible text in images.", use: "Posters, signage", caution: "Still proofread the text." }
  ] },
  fields: [Txt("query", "Search models", "", { hint: "Try 'upscale', 'edit', 'photo'" }), Sel("category", "Capability", ["All", "Photoreal", "Illustration", "Editing", "Upscale", "Control", "Custom"], "All")],
  faq: [{ q: "Which model should I start with?", a: "Match the capability to the task: a photoreal model for products, an illustration model for art, an upscaler for delivery resolution. Use the comparison scorers to choose a specific provider." }, freeFaq] });

module.exports = { TOOLS, THEMES, CAT_LABEL, artFor, icon, PUB, ADCLIENT, DOMAIN, BRAND };

/* ============================================================
   RENDERING — only runs when executed directly
   ============================================================ */
if (require.main === module) {
  require("./render.js");
}
