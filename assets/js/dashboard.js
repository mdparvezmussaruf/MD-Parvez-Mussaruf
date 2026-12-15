/**
 * MIS demonstration dashboard — SVG + vanilla JavaScript.
 * EVERY NUMBER HERE IS SYNTHETIC. It is generated from a fixed seed so all visitors
 * see the same figures. It does not represent any employer or real business.
 */
import { tr, formatNumber } from "./language.js";

const REGIONS = [["North", "উত্তর"], ["South", "দক্ষিণ"], ["East", "পূর্ব"], ["West", "পশ্চিম"], ["Central", "কেন্দ্রীয়"]];
const PRODUCTS = [["Product line A", "প্রোডাক্ট লাইন এ"], ["Product line B", "প্রোডাক্ট লাইন বি"], ["Product line C", "প্রোডাক্ট লাইন সি"]];
const MONTHS = [["Jan", "জানু"], ["Feb", "ফেব্রু"], ["Mar", "মার্চ"], ["Apr", "এপ্রি"], ["May", "মে"], ["Jun", "জুন"], ["Jul", "জুলাই"], ["Aug", "আগ"], ["Sep", "সেপ্টে"], ["Oct", "অক্টো"], ["Nov", "নভে"], ["Dec", "ডিসে"]];

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateRows(seed = 20250701) {
  const rand = mulberry32(seed);
  const regionBase = [520, 610, 450, 380, 700];
  const productShare = [0.5, 0.32, 0.18];
  const rows = [];
  for (let m = 0; m < 12; m++) {
    const season = 1 + 0.18 * Math.sin(((m - 1) / 12) * Math.PI * 2) + m * 0.012;
    for (let r = 0; r < REGIONS.length; r++) {
      for (let p = 0; p < PRODUCTS.length; p++) {
        const target = Math.round(regionBase[r] * productShare[p] * season);
        const sales = Math.round(target * (0.84 + rand() * 0.3));
        rows.push({ month: m, region: r, product: p, sales, target });
      }
    }
  }
  return rows;
}

const ROWS = generateRows();
const $ = (id) => document.getElementById(id);
const ui = { region: $("dash-region"), product: $("dash-product"), from: $("dash-from"), to: $("dash-to"), kpis: $("dash-kpis"), trend: $("dash-trend"), regions: $("dash-regions"), table: $("dash-table") };
const state = { region: "all", product: "all", from: 0, to: 11 };

const NS = "http://www.w3.org/2000/svg";
function svg(tag, attrs = {}, text) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
}
function html(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === "text") node.textContent = v; else node.setAttribute(k, v); }
  node.append(...[].concat(children));
  return node;
}
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
const pct = (value) => formatNumber(value, { style: "percent", maximumFractionDigits: 1 });
const label = (pair) => tr(pair[0], pair[1]);

function options(select, items, value) {
  select.replaceChildren(...items.map(([v, text]) => html("option", { value: v, text })));
  select.value = String(value);
}

function syncControls() {
  options(ui.region, [["all", tr("All regions", "সব অঞ্চল")], ...REGIONS.map((r, i) => [i, label(r)])], state.region);
  options(ui.product, [["all", tr("All product lines", "সব প্রোডাক্ট লাইন")], ...PRODUCTS.map((p, i) => [i, label(p)])], state.product);
  options(ui.from, MONTHS.map((m, i) => [i, label(m)]), state.from);
  options(ui.to, MONTHS.map((m, i) => [i, label(m)]), state.to);
}

function filtered() {
  return ROWS.filter((row) =>
    row.month >= state.from && row.month <= state.to &&
    (state.region === "all" || row.region === Number(state.region)) &&
    (state.product === "all" || row.product === Number(state.product)));
}

function renderKpis(rows) {
  const sales = sum(rows, "sales");
  const target = sum(rows, "target");
  const byRegion = REGIONS.map((r, i) => {
    const part = rows.filter((row) => row.region === i);
    return { name: label(r), rate: part.length ? sum(part, "sales") / sum(part, "target") : -1 };
  }).filter((r) => r.rate >= 0).sort((a, b) => b.rate - a.rate);
  const last = sum(rows.filter((row) => row.month === state.to), "sales");
  const prev = state.to > state.from ? sum(rows.filter((row) => row.month === state.to - 1), "sales") : null;
  const tiles = [
    [tr("Sales volume", "বিক্রয়ের পরিমাণ"), formatNumber(sales), tr("units, selected period", "ইউনিট, নির্বাচিত সময়")],
    [tr("Target achievement", "লক্ষ্য অর্জন"), pct(sales / target), `${tr("target", "লক্ষ্য")}: ${formatNumber(target)}`],
    [tr("Best region by achievement", "অর্জনে সেরা অঞ্চল"), byRegion[0].name, pct(byRegion[0].rate)],
    [tr("Latest month vs previous", "সর্বশেষ মাস বনাম আগের মাস"), prev ? formatNumber(last / prev - 1, { style: "percent", maximumFractionDigits: 1, signDisplay: "always" }) : "—", prev ? `${label(MONTHS[state.to])} / ${label(MONTHS[state.to - 1])}` : tr("select two or more months", "দুই বা তার বেশি মাস বাছুন")],
  ];
  ui.kpis.replaceChildren(...tiles.map(([name, value, sub]) => html("div", { class: "panel kpi" }, [
    html("p", { class: "label", text: name }), html("p", { class: "value", text: value }), html("p", { class: "sub", text: sub }),
  ])));
}

function renderTrend(rows) {
  const months = [];
  for (let m = state.from; m <= state.to; m++) {
    const part = rows.filter((row) => row.month === m);
    months.push({ m, sales: sum(part, "sales"), target: sum(part, "target") });
  }
  const W = 640, H = 300, L = 48, R = 12, T = 14, B = 34;
  const max = Math.max(...months.flatMap((d) => [d.sales, d.target])) * 1.1;
  const x = (i) => (months.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (months.length - 1));
  const y = (v) => H - B - (v / max) * (H - T - B);
  const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": tr("Line chart of monthly sales against target. The same figures are in the table below.", "মাসিক বিক্রয় বনাম লক্ষ্যের লাইন চার্ট। একই সংখ্যা নিচের টেবিলে আছে।") });
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    root.append(svg("line", { class: "axis", x1: L, x2: W - R, y1: y(v), y2: y(v) }), svg("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end" }, formatNumber(Math.round(v / 10) * 10)));
  }
  months.forEach((d, i) => root.append(svg("text", { x: x(i), y: H - 10, "text-anchor": "middle" }, label(MONTHS[d.m]))));
  const path = (key) => months.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d[key]).toFixed(1)}`).join(" ");
  root.append(svg("path", { class: "line-target", d: path("target") }), svg("path", { class: "line", d: path("sales") }));
  months.forEach((d, i) => {
    const dot = svg("circle", { class: "dot", cx: x(i), cy: y(d.sales), r: 4 });
    dot.append(svg("title", {}, `${label(MONTHS[d.m])}: ${formatNumber(d.sales)} / ${formatNumber(d.target)}`));
    root.append(dot);
  });
  ui.trend.replaceChildren(root);
}

function regionTotals(rows) {
  const total = sum(rows, "sales");
  return REGIONS.map((r, i) => {
    const part = rows.filter((row) => row.region === i);
    const sales = sum(part, "sales");
    const target = sum(part, "target");
    return { name: label(r), sales, target, rate: target ? sales / target : 0, share: total ? sales / total : 0, empty: !part.length };
  }).filter((r) => !r.empty);
}

function renderRegions(data) {
  const W = 420, H = 300, L = 10, B = 34, T = 14;
  const max = Math.max(...data.flatMap((d) => [d.sales, d.target])) * 1.1;
  const band = (W - L * 2) / data.length;
  const y = (v) => H - B - (v / max) * (H - T - B);
  const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": tr("Bar chart of sales and target by region. The same figures are in the table below.", "অঞ্চলভিত্তিক বিক্রয় ও লক্ষ্যের বার চার্ট। একই সংখ্যা নিচের টেবিলে আছে।") });
  root.append(svg("line", { class: "axis", x1: L, x2: W - L, y1: H - B, y2: H - B }));
  data.forEach((d, i) => {
    const x0 = L + i * band + band * 0.18;
    const w = band * 0.3;
    root.append(
      svg("rect", { class: "bar-target", x: x0, y: y(d.target), width: w, height: H - B - y(d.target) }),
      svg("rect", { class: "bar", x: x0 + w + 2, y: y(d.sales), width: w, height: H - B - y(d.sales) }),
      svg("text", { x: x0 + w + 1, y: H - 10, "text-anchor": "middle" }, d.name),
      svg("text", { x: x0 + w + 1, y: Math.min(y(d.sales), y(d.target)) - 6, "text-anchor": "middle" }, pct(d.rate)));
  });
  ui.regions.replaceChildren(root);
}

function renderTable(data) {
  const head = [tr("Region", "অঞ্চল"), tr("Sales (units)", "বিক্রয় (ইউনিট)"), tr("Target (units)", "লক্ষ্য (ইউনিট)"), tr("Achievement", "অর্জন"), tr("Share of sales", "বিক্রয়ের অংশ")];
  const total = { sales: data.reduce((t, d) => t + d.sales, 0), target: data.reduce((t, d) => t + d.target, 0) };
  ui.table.replaceChildren(
    html("caption", { text: tr("Regional performance — synthetic demonstration data", "অঞ্চলভিত্তিক পারফরম্যান্স — কৃত্রিম ডেমোনস্ট্রেশন ডেটা") }),
    html("thead", {}, html("tr", {}, head.map((h) => html("th", { scope: "col", text: h })))),
    html("tbody", {}, data.map((d) => html("tr", {}, [
      html("th", { scope: "row", text: d.name }), html("td", { text: formatNumber(d.sales) }), html("td", { text: formatNumber(d.target) }),
      html("td", d.rate >= 1 ? { class: "good", text: pct(d.rate) } : { text: pct(d.rate) }), html("td", { text: pct(d.share) }),
    ]))),
    html("tfoot", {}, html("tr", {}, [
      html("th", { scope: "row", text: tr("Total", "মোট") }), html("td", { text: formatNumber(total.sales) }), html("td", { text: formatNumber(total.target) }),
      html("td", { text: pct(total.sales / total.target) }), html("td", { text: pct(1) }),
    ])));
}

function render() {
  syncControls();
  const rows = filtered();
  const regions = regionTotals(rows);
  renderKpis(rows);
  renderTrend(rows);
  renderRegions(regions);
  renderTable(regions);
}

if (ui.region) {
  ui.region.addEventListener("change", () => { state.region = ui.region.value; render(); });
  ui.product.addEventListener("change", () => { state.product = ui.product.value; render(); });
  ui.from.addEventListener("change", () => { state.from = Number(ui.from.value); if (state.from > state.to) state.to = state.from; render(); });
  ui.to.addEventListener("change", () => { state.to = Number(ui.to.value); if (state.to < state.from) state.from = state.to; render(); });
  document.addEventListener("langchange", render);
  render();
}
