const config = window.SITE_CONFIG || {};
const state = {};

const qs = (selector, root = document) => root.querySelector(selector);
const qsa = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function money(value) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 }).format(Number(value || 0));
}

function formatNumber(value, digits = 2) {
  const number = Number(value || 0);
  if (!Number.isFinite(number)) return "—";
  return Number.isInteger(number) ? String(number) : number.toFixed(digits);
}

function selectedList(id) {
  return Array.isArray(state[id]) ? state[id] : [];
}

function initState() {
  (config.fields || []).forEach((field) => {
    state[field.id] = field.type === "checklist" ? (field.default || []) : (field.default ?? "");
  });
}

function renderField(field) {
  const hint = field.hint ? `<span class="field-hint">${escapeHtml(field.hint)}</span>` : "";
  const value = state[field.id] ?? "";
  const wide = field.wide ? " field-wide" : "";
  if (field.type === "select") {
    return `<label class="field${wide}"><span>${escapeHtml(field.label)}</span>${hint}<select data-field="${field.id}">${(field.options || []).map((item) => `<option value="${escapeHtml(item)}" ${item === value ? "selected" : ""}>${escapeHtml(item)}</option>`).join("")}</select></label>`;
  }
  if (field.type === "textarea") {
    return `<label class="field field-wide"><span>${escapeHtml(field.label)}</span>${hint}<textarea data-field="${field.id}" rows="${field.rows || 5}">${escapeHtml(value)}</textarea></label>`;
  }
  if (field.type === "color") {
    return `<label class="field${wide}"><span>${escapeHtml(field.label)}</span>${hint}<input type="color" data-field="${field.id}" value="${escapeHtml(value)}"></label>`;
  }
  if (field.type === "range") {
    return `<label class="field field-wide"><span>${escapeHtml(field.label)} <em data-range-out="${field.id}">${escapeHtml(value)}</em></span>${hint}<input type="range" data-field="${field.id}" value="${escapeHtml(value)}" min="${escapeHtml(field.min ?? 0)}" max="${escapeHtml(field.max ?? 100)}" step="${escapeHtml(field.step ?? 1)}"></label>`;
  }
  if (field.type === "checklist") {
    return `<fieldset class="field field-wide"><legend>${escapeHtml(field.label)}</legend>${hint}<div class="check-grid">${(field.options || []).map((item) => {
      const checked = selectedList(field.id).includes(item) ? "checked" : "";
      return `<label><input type="checkbox" data-checkgroup="${field.id}" value="${escapeHtml(item)}" ${checked}> ${escapeHtml(item)}</label>`;
    }).join("")}</div></fieldset>`;
  }
  const inputType = field.type === "number" ? "number" : "text";
  const step = field.step ? ` step="${escapeHtml(field.step)}"` : "";
  const min = field.min !== undefined ? ` min="${escapeHtml(field.min)}"` : "";
  const max = field.max !== undefined ? ` max="${escapeHtml(field.max)}"` : "";
  return `<label class="field${wide}"><span>${escapeHtml(field.label)}</span>${hint}<input type="${inputType}" data-field="${field.id}" value="${escapeHtml(value)}"${step}${min}${max}></label>`;
}

function renderForm() {
  qs("#toolFields").innerHTML = (config.fields || []).map(renderField).join("");
}

function updateFromEvent(event) {
  const target = event.target;
  if (target.matches("[data-field]")) {
    state[target.dataset.field] = target.value;
    const rangeOut = qs(`[data-range-out="${target.dataset.field}"]`);
    if (rangeOut) rangeOut.textContent = target.value;
    renderResult();
  }
  if (target.matches("[data-checkgroup]")) {
    const group = target.dataset.checkgroup;
    state[group] = qsa("[data-checkgroup]").filter((node) => node.dataset.checkgroup === group && node.checked).map((node) => node.value);
    renderResult();
  }
}

function inputs() {
  const data = {};
  (config.fields || []).forEach((field) => {
    const value = state[field.id];
    if (field.type === "number" || field.type === "range") data[field.id] = Number(value || 0);
    else if (field.type === "checklist") data[field.id] = selectedList(field.id);
    else data[field.id] = value ?? "";
  });
  return data;
}

function evaluate(expression, data) {
  try {
    const preamble = "const {abs,max,min,ceil,floor,round,pow,sqrt,log,sign} = Math;";
    const value = Function("inputs", "Math", `"use strict"; const { ${Object.keys(data).join(", ")} } = inputs; ${preamble} return (${expression});`)(data, Math);
    return Number.isFinite(value) ? value : (typeof value === "string" ? value : 0);
  } catch (error) {
    return 0;
  }
}

function formatOutput(value, output) {
  if (output.format === "money") return money(value);
  if (output.format === "percent") return `${formatNumber(value, output.digits ?? 1)}%`;
  if (output.format === "integer") return formatNumber(Math.round(Number(value) || 0), 0);
  if (output.format === "text") return String(value);
  return `${formatNumber(value, output.digits ?? 2)}${output.unit ? ` ${output.unit}` : ""}`;
}

function resultShell(summary, html, exportText) {
  window.lastExportText = exportText;
  return `<div class="result-summary">${summary}</div><div class="result-body">${html}</div>`;
}

function replaceTokens(text, data) {
  return String(text || "").replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key) => {
    const value = data[key];
    return Array.isArray(value) ? value.join(", ") : String(value ?? "");
  });
}

function barChart(items) {
  const numeric = items.filter((item) => typeof item.value === "number" && Number.isFinite(item.value));
  const max = Math.max(...numeric.map((item) => Math.abs(item.value)), 1);
  if (numeric.length < 2) return "";
  return `<div class="bar-chart">${numeric.map((item) => `<div class="bar-row"><span>${escapeHtml(item.label)}</span><div class="bar-track"><i style="width:${Math.max(3, (Math.abs(item.value) / max) * 100)}%"></i></div><strong>${escapeHtml(formatOutput(item.value, item))}</strong></div>`).join("")}</div>`;
}

function calculatorTool() {
  const data = inputs();
  const outputs = (config.engine?.outputs || []).map((output) => ({
    ...output,
    value: evaluate(output.expr, data)
  }));
  const rules = (config.engine?.rules || [])
    .filter((rule) => !rule.if || Boolean(evaluate(rule.if, data)))
    .map((rule) => replaceTokens(rule.text, data));
  if (!rules.length) rules.push(config.engine?.defaultAdvice || "Inputs are within the expected planning range. Review assumptions before using the result.");
  const headline = outputs.find((output) => output.headline) || outputs[0];
  const html = `<div class="metric-grid">${outputs.map((output) => `<div${output.headline ? ' class="metric-lead"' : ""}><span>${escapeHtml(output.label)}</span><strong>${escapeHtml(formatOutput(output.value, output))}</strong></div>`).join("")}</div>${barChart(outputs)}<ul class="clean-list">${rules.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
  const exportText = `${config.title}\n${outputs.map((output) => `${output.label}: ${formatOutput(output.value, output)}`).join("\n")}\n\nNotes\n- ${rules.join("\n- ")}`;
  const lead = headline ? `${escapeHtml(headline.label)}: <strong>${escapeHtml(formatOutput(headline.value, headline))}</strong>` : `${outputs.length} calculated outputs ready.`;
  return resultShell(lead, html, exportText);
}

function libraryTool() {
  const data = inputs();
  const query = String(data.query || "").toLowerCase();
  const category = data.category || "All";
  const items = (config.data?.items || []).filter((item) => {
    const text = `${item.title} ${item.category} ${item.use} ${item.note} ${item.tags || ""}`.toLowerCase();
    return (!query || text.includes(query)) && (category === "All" || item.category === category);
  }).slice(0, 24);
  const html = `<div class="result-list">${items.map((item) => `<article><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.note)}</p><dl><dt>Use</dt><dd>${escapeHtml(item.use || "Reference")}</dd><dt>Caution</dt><dd>${escapeHtml(item.caution || "Verify against project standards.")}</dd></dl></article>`).join("") || "<p>No match yet. Try a shorter keyword or All categories.</p>"}</div>`;
  const exportText = items.map((item) => `${item.title} | ${item.category} | ${item.use || ""} | ${item.caution || ""}`).join("\n");
  return resultShell(`${items.length} reference items matched.`, html, exportText);
}

function builderTool() {
  const data = inputs();
  const sections = config.engine?.sections || [
    { title: "Starter", body: "{{projectName}}\n\nUse the generated structure as a first pass, then review details before publication." }
  ];
  const html = `<div class="doc-preview">${sections.map((section) => `<h3>${escapeHtml(replaceTokens(section.title, data))}</h3><p>${escapeHtml(replaceTokens(section.body, data)).replace(/\n/g, "<br>")}</p>`).join("")}</div>`;
  const exportText = sections.map((section) => `${replaceTokens(section.title, data)}\n${replaceTokens(section.body, data)}`).join("\n\n");
  return resultShell(`${sections.length} document sections generated.`, html, exportText);
}

function parseRows(text) {
  return String(text || "").split("\n").map((line) => line.split(",").map((part) => part.trim())).filter((row) => row.some(Boolean));
}

function scheduleTool() {
  const rows = parseRows(inputs().rows || "");
  const columns = config.engine?.columns || ["Item", "Qty", "Unit", "Notes"];
  const qtyIndex = config.engine?.qtyIndex ?? 1;
  const costIndex = config.engine?.costIndex ?? 2;
  const total = rows.reduce((sum, row) => sum + Number(row[qtyIndex] || 0) * Number(row[costIndex] || 0), 0);
  const warnings = [];
  rows.forEach((row, index) => {
    if (row.length < columns.length) warnings.push(`Row ${index + 1} is missing fields.`);
    if (Number.isNaN(Number(row[qtyIndex] || 0))) warnings.push(`Row ${index + 1} needs a numeric quantity.`);
  });
  const html = `<div class="metric-grid"><div><span>Rows</span><strong>${rows.length}</strong></div><div class="metric-lead"><span>Estimated total</span><strong>${money(total)}</strong></div><div><span>Warnings</span><strong>${warnings.length}</strong></div></div><div class="table-wrap"><table><thead><tr>${columns.map((col) => `<th>${escapeHtml(col)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${columns.map((_, index) => `<td>${escapeHtml(row[index] || "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>${warnings.length ? `<ul class="warn-list">${warnings.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : `<p class="good">No obvious gaps found in the line items.</p>`}`;
  const csv = `${columns.join(",")}\n${rows.map((row) => columns.map((_, index) => `"${String(row[index] || "").replaceAll('"', '""')}"`).join(",")).join("\n")}`;
  return resultShell(`Estimated total: <strong>${money(total)}</strong> across ${rows.length} rows.`, html, csv);
}

function checklistTool() {
  const data = inputs();
  const selected = data.items || data.checks || [];
  const items = config.data?.items || [];
  const selectedItems = items.filter((item) => selected.includes(item.title));
  const risk = selectedItems.reduce((sum, item) => sum + Number(item.weight || 1), 0);
  const maxRisk = items.reduce((sum, item) => sum + Number(item.weight || 1), 0) || 1;
  const score = Math.max(0, 100 - (risk / maxRisk) * 100);
  const html = `<div class="metric-grid"><div><span>Open items</span><strong>${selectedItems.length}</strong></div><div class="metric-lead"><span>Readiness</span><strong>${score.toFixed(0)}%</strong></div><div><span>Risk points</span><strong>${risk}</strong></div></div><div class="meter"><i style="width:${score}%"></i></div><div class="result-list">${selectedItems.map((item) => `<article><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.note || "Resolve before final issue.")}</p><small>${escapeHtml(item.category || "Review")}</small></article>`).join("") || "<p class=\"good\">No open risk items selected. Keep a final human review step.</p>"}</div>`;
  const exportText = `${config.title}\nReadiness: ${score.toFixed(0)}%\nOpen items:\n- ${selectedItems.map((item) => `${item.title}: ${item.note || ""}`).join("\n- ")}`;
  return resultShell(`Readiness score: <strong>${score.toFixed(0)}%</strong>`, html, exportText);
}

function matrixTool() {
  const data = inputs();
  const rows = parseRows(data.rows || "");
  const weights = config.engine?.weights || { Quality: 0.4, Cost: 0.3, Speed: 0.3 };
  const weightKeys = Object.keys(weights);
  const weightValues = Object.values(weights);
  const ranked = rows.map((row) => {
    const score = weightValues.reduce((sum, weight, index) => sum + Number(row[index + 1] || 0) * weight, 0);
    return { name: row[0] || "Option", score, row };
  }).sort((a, b) => b.score - a.score);
  const html = `<div class="result-list">${ranked.map((item, index) => `<article><h3>${index + 1}. ${escapeHtml(item.name)}</h3><p>Weighted score: <strong>${item.score.toFixed(2)}</strong></p><small>${escapeHtml(weightKeys.join(" / "))}</small></article>`).join("") || "<p>Add one option per line with comma-separated scores.</p>"}</div>`;
  const exportText = ranked.map((item, index) => `${index + 1}. ${item.name}: ${item.score.toFixed(2)}`).join("\n");
  const top = ranked[0];
  return resultShell(top ? `Top option: <strong>${escapeHtml(top.name)}</strong> (${top.score.toFixed(2)})` : `${ranked.length} options ranked.`, html, exportText);
}

function promptTool() {
  const data = inputs();
  const variants = config.engine?.variants || [
    { title: "Prompt", body: "Create {{projectType}} with {{style}} and practical constraints." }
  ];
  const html = `<div class="prompt-stack">${variants.map((item) => `<article><h3>${escapeHtml(replaceTokens(item.title, data))}</h3><p>${escapeHtml(replaceTokens(item.body, data))}</p><button class="chip-btn" type="button" data-copy-text="${escapeHtml(replaceTokens(item.body, data))}">Copy</button></article>`).join("")}</div>`;
  const exportText = variants.map((item) => `${replaceTokens(item.title, data)}\n${replaceTokens(item.body, data)}`).join("\n\n");
  return resultShell(`${variants.length} prompt variants generated.`, html, exportText);
}

function hexToRgb(hex) {
  const clean = String(hex || "#000000").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  return [0, 2, 4].map((index) => parseInt(full.slice(index, index + 2), 16) || 0);
}

function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0; const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [h * 360, s * 100, l * 100];
}

function hslToRgb(h, s, l) {
  h /= 360; s /= 100; l /= 100;
  let r, g, b;
  if (s === 0) { r = g = b = l; }
  else {
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3); g = hue2rgb(p, q, h); b = hue2rgb(p, q, h - 1 / 3);
  }
  return [r * 255, g * 255, b * 255];
}

function luminance(hex) {
  const values = hexToRgb(hex).map((value) => {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * values[0] + 0.7152 * values[1] + 0.0722 * values[2];
}

function contrastTool() {
  const data = inputs();
  const fg = data.foreground || "#12312d";
  const bg = data.background || "#ffffff";
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  const normal = ratio >= 4.5 ? "Pass" : "Review";
  const large = ratio >= 3 ? "Pass" : "Review";
  const aaa = ratio >= 7 ? "Pass" : "Review";
  const html = `<div class="metric-grid"><div class="metric-lead"><span>Contrast ratio</span><strong>${ratio.toFixed(2)}:1</strong></div><div><span>AA normal (4.5)</span><strong class="${normal === "Pass" ? "good" : "warn"}">${normal}</strong></div><div><span>AA large (3.0)</span><strong class="${large === "Pass" ? "good" : "warn"}">${large}</strong></div><div><span>AAA (7.0)</span><strong class="${aaa === "Pass" ? "good" : "warn"}">${aaa}</strong></div></div><div class="swatch-row"><div class="swatch" style="background:${fg};color:${bg}"><span>Sample text</span><strong>${escapeHtml(fg)}</strong></div><div class="swatch" style="background:${bg};color:${fg}"><span>Sample text</span><strong>${escapeHtml(bg)}</strong></div></div>`;
  return resultShell(`Contrast ratio: <strong>${ratio.toFixed(2)}:1</strong>`, html, `Contrast ratio: ${ratio.toFixed(2)}:1\nAA normal: ${normal}\nAA large: ${large}\nAAA: ${aaa}`);
}

function paletteTool() {
  const data = inputs();
  const base = data.base || "#1c7f84";
  const scheme = data.scheme || "Analogous";
  const [h, s, l] = rgbToHsl(...hexToRgb(base));
  const wrap = (deg) => ((deg % 360) + 360) % 360;
  let hues = [];
  if (scheme === "Complementary") hues = [0, 180];
  else if (scheme === "Triadic") hues = [0, 120, 240];
  else if (scheme === "Tetradic") hues = [0, 90, 180, 270];
  else if (scheme === "Split") hues = [0, 150, 210];
  else hues = [-30, -15, 0, 15, 30];
  const swatches = [];
  if (scheme === "Monochrome") {
    [88, 72, 56, 42, 28].forEach((light) => swatches.push(rgbToHex(...hslToRgb(h, s, light))));
  } else {
    hues.forEach((shift) => swatches.push(rgbToHex(...hslToRgb(wrap(h + shift), s, l))));
    while (swatches.length < 5) swatches.push(rgbToHex(...hslToRgb(wrap(h + swatches.length * 24), Math.max(20, s - 12), Math.min(86, l + 12))));
  }
  const html = `<div class="swatch-row palette">${swatches.map((hex) => {
    const text = luminance(hex) > 0.4 ? "#10231f" : "#ffffff";
    const rgb = hexToRgb(hex);
    return `<div class="swatch" style="background:${hex};color:${text}"><strong>${hex.toUpperCase()}</strong><small>rgb(${rgb.join(", ")})</small><button class="chip-btn" type="button" data-copy-text="${hex.toUpperCase()}">Copy</button></div>`;
  }).join("")}</div><p class="muted-note">${escapeHtml(scheme)} palette derived from base hue ${Math.round(h)}°, saturation ${Math.round(s)}%, lightness ${Math.round(l)}%.</p>`;
  return resultShell(`${swatches.length}-color ${escapeHtml(scheme.toLowerCase())} palette generated.`, html, swatches.map((c) => c.toUpperCase()).join("\n"));
}

function renderResult() {
  const map = {
    calculator: calculatorTool,
    converter: calculatorTool,
    library: libraryTool,
    builder: builderTool,
    schedule: scheduleTool,
    checklist: checklistTool,
    matrix: matrixTool,
    prompt: promptTool,
    contrast: contrastTool,
    palette: paletteTool
  };
  const node = qs("#toolResult");
  if (node) node.innerHTML = (map[config.kind] || builderTool)();
}

function renderStaticContent() {
  const ex = qs("#examples");
  if (ex) ex.innerHTML = (config.examples || []).map((item) => `<article><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.body)}</p></article>`).join("");
  const faq = qs("#faq");
  if (faq) faq.innerHTML = (config.faq || []).map((item) => `<details><summary>${escapeHtml(item.q)}</summary><p>${escapeHtml(item.a)}</p></details>`).join("");
  const limits = qs("#limits");
  if (limits) limits.innerHTML = (config.limits || []).map((item) => `<li>${escapeHtml(item)}</li>`).join("");
}

async function copyText(text, btn) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  if (btn) {
    const original = btn.textContent;
    btn.textContent = "Copied";
    setTimeout(() => (btn.textContent = original), 1200);
  }
}

function boot() {
  if (!qs("#toolFields")) return;
  initState();
  renderForm();
  renderResult();
  renderStaticContent();
  qs("#toolFields").addEventListener("input", updateFromEvent);
  qs("#toolFields").addEventListener("change", updateFromEvent);
  const copyExport = qs("#copyExport");
  if (copyExport) copyExport.addEventListener("click", () => copyText(window.lastExportText || "", copyExport));
  document.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-copy-text]");
    if (chip) copyText(chip.dataset.copyText, chip);
  });
}

boot();
