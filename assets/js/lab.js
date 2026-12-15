/** EVIDENCE LAB controller: search + filters + sorting, mirrored in the URL so any view can be shared. */
import { PROJECTS, CATEGORIES, EVIDENCE_TYPES } from "./projects-data.js";
import { searchProjects, debounce } from "./search-engine.js";
import { validateRegistry, applyFilters, sortProjects, facets, parseQuery, toQuery } from "./filter-engine.js";
import { el, projectCard, projectRow, categoryLabel, statusLabel, detailHref } from "./project-renderer.js";
import { tr, formatNumber } from "./language.js";
import { setJsonLd, projectListSchema } from "./seo.js";

const { projects } = validateRegistry(PROJECTS);
setJsonLd("ld-projects", projectListSchema(projects, detailHref));
const FACETS = facets(projects);
const $ = (id) => document.getElementById(id);
const ui = {
  q: $("lab-q"), categories: $("lab-categories"), tech: $("lab-tech"), status: $("lab-status"), sort: $("lab-sort"),
  featured: $("lab-featured"), evidence: [...document.querySelectorAll('input[name="ev"]')],
  active: $("lab-active"), clear: $("lab-clear"), count: $("lab-count"), results: $("lab-results"),
  views: [...document.querySelectorAll("[data-view]")],
};

let state = parseQuery(location.search);

const SORTS = [
  ["featured", "Featured first", "ফিচার্ড আগে"],
  ["relevance", "Most relevant", "সবচেয়ে প্রাসঙ্গিক"],
  ["updated", "Recently updated", "সাম্প্রতিক আপডেট"],
  ["alpha", "Alphabetical", "বর্ণানুক্রমিক"],
  ["category", "Category", "ক্যাটাগরি"],
];

const effectiveSort = () => state.sort || (state.q ? "relevance" : "featured");
const canonical = (value, options) => options.find((o) => o.toLowerCase() === value.toLowerCase()) ?? "";

function fillSelect(select, options, value) {
  select.replaceChildren(...options.map(([val, label]) => el("option", { value: val, text: label, selected: val === value })));
  select.value = value;
}

function syncControls() {
  if (document.activeElement !== ui.q) ui.q.value = state.q;
  const chip = (name, label) => el("li", {}, el("a", {
    class: "chip", href: `projects.html${toQuery({ ...state, category: name })}`, "data-filter": true, text: label,
    "aria-current": (state.category.toLowerCase() === name.toLowerCase()) ? "true" : null,
  }));
  ui.categories.replaceChildren(chip("", tr("All Projects", "সব প্রজেক্ট")), ...CATEGORIES.map((c) => chip(c.name, categoryLabel(c.name))));
  fillSelect(ui.tech, [["", tr("Any technology", "যেকোনো প্রযুক্তি")], ...FACETS.technologies.map((t) => [t, t])], canonical(state.technology, FACETS.technologies));
  fillSelect(ui.status, [["", tr("Any status", "যেকোনো অবস্থা")], ...FACETS.statuses.map((s) => [s, statusLabel(s)])], canonical(state.status, FACETS.statuses));
  fillSelect(ui.sort, SORTS.map(([v, en, bn]) => [v, tr(en, bn)]), effectiveSort());
  ui.featured.checked = state.featured;
  for (const box of ui.evidence) box.checked = state.evidence.includes(box.value);
  for (const btn of ui.views) btn.setAttribute("aria-pressed", String(btn.dataset.view === state.view));
}

function activeFilters() {
  const list = [];
  const add = (label, patch) => list.push({ label, patch });
  if (state.q) add(`${tr("Search", "অনুসন্ধান")}: “${state.q}”`, { q: "" });
  if (state.category) add(`${tr("Category", "ক্যাটাগরি")}: ${categoryLabel(canonical(state.category, CATEGORIES.map((c) => c.name)) || state.category)}`, { category: "" });
  if (state.technology) add(`${tr("Technology", "প্রযুক্তি")}: ${state.technology}`, { technology: "" });
  if (state.skill) add(`${tr("Skill", "দক্ষতা")}: ${state.skill}`, { skill: "" });
  if (state.status) add(`${tr("Status", "অবস্থা")}: ${statusLabel(state.status)}`, { status: "" });
  if (state.featured) add(tr("Featured only", "শুধু ফিচার্ড"), { featured: false });
  for (const key of state.evidence) {
    const type = EVIDENCE_TYPES.find((t) => t.key === key);
    add(tr(type.short, type.shortBn), { evidence: state.evidence.filter((k) => k !== key) });
  }
  return list;
}

function group(title, items, featured = false) {
  if (!items.length) return [];
  return [el("h2", { class: "group-title", text: title }), el("div", { class: "cards" }, items.map((p) => projectCard(p, { featured })))];
}

function render() {
  syncControls();
  const ranked = searchProjects(projects, state.q);
  const scores = new Map(ranked.map((r) => [r.project.id, r.score]));
  const list = sortProjects(applyFilters(ranked.map((r) => r.project), state), effectiveSort(), scores);
  const filters = activeFilters();

  ui.active.replaceChildren(...filters.map(({ label, patch }) => {
    const btn = el("button", { type: "button", class: "tag", text: `${label} ×`, "aria-label": `${tr("Remove filter", "ফিল্টার সরান")}: ${label}` });
    btn.addEventListener("click", () => update(patch));
    return el("li", {}, btn);
  }));
  ui.clear.hidden = filters.length === 0;
  ui.count.textContent = tr(
    `Showing ${list.length} of ${projects.length} project records`,
    `${formatNumber(projects.length)}টি প্রজেক্ট রেকর্ডের মধ্যে ${formatNumber(list.length)}টি দেখানো হচ্ছে`);

  if (!list.length) {
    ui.results.replaceChildren(el("div", { class: "empty" }, [
      el("h2", { text: tr("No project records match", "কোনো প্রজেক্ট রেকর্ড মেলেনি") }),
      el("p", { class: "muted", text: tr("Try a different word, or remove a filter. Nothing is hidden — the registry simply has no record for this combination.", "অন্য শব্দ দিয়ে চেষ্টা করুন বা একটি ফিল্টার সরান। কিছু লুকানো নেই — এই সমন্বয়ে রেজিস্ট্রিতে কোনো রেকর্ড নেই।") }),
      el("a", { class: "btn", href: "projects.html", "data-filter": true, text: tr("Clear all filters", "সব ফিল্টার মুছুন") }),
    ]));
    return;
  }
  if (state.view === "list") {
    ui.results.replaceChildren(el("div", { class: "rows" }, list.map(projectRow)));
    return;
  }
  const isDefault = filters.length === 0 && effectiveSort() === "featured";
  if (isDefault) {
    const featured = list.filter((p) => p.featured);
    const learning = list.filter((p) => !p.featured && p.status === "Learning Project");
    const rest = list.filter((p) => !p.featured && p.status !== "Learning Project");
    ui.results.replaceChildren(
      ...group(tr("Featured evidence", "ফিচার্ড প্রমাণ"), featured, true),
      ...group(tr("More projects", "আরও প্রজেক্ট"), rest),
      ...group(tr("Learning projects", "শেখার প্রজেক্ট"), learning));
  } else {
    ui.results.replaceChildren(el("div", { class: "cards" }, list.map((p) => projectCard(p))));
  }
}

function update(patch, { push = false } = {}) {
  state = { ...state, ...patch };
  const url = `projects.html${toQuery(state)}`;
  if (push) history.pushState(null, "", url); else history.replaceState(null, "", url);
  render();
}

ui.q.addEventListener("input", debounce(() => update({ q: ui.q.value.replace(/\s+/g, " ").trim().slice(0, 80) }), 140));
ui.q.form?.addEventListener("submit", (e) => { e.preventDefault(); update({ q: ui.q.value.replace(/\s+/g, " ").trim().slice(0, 80) }); });
ui.tech.addEventListener("change", () => update({ technology: ui.tech.value }));
ui.status.addEventListener("change", () => update({ status: ui.status.value }));
ui.sort.addEventListener("change", () => update({ sort: ui.sort.value }));
ui.featured.addEventListener("change", () => update({ featured: ui.featured.checked }));
for (const box of ui.evidence) box.addEventListener("change", () => update({ evidence: ui.evidence.filter((b) => b.checked).map((b) => b.value) }));
for (const btn of ui.views) btn.addEventListener("click", () => update({ view: btn.dataset.view }));

// Tag, category and "clear" links are real links to a filtered view; here they update the gallery without a reload.
document.addEventListener("click", (event) => {
  const link = event.target.closest?.("a[data-filter]");
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
  event.preventDefault();
  const next = parseQuery(new URL(link.href).search);
  const fromCard = Boolean(link.closest("#lab-results")) && !link.classList.contains("btn");
  state = fromCard ? { ...state, ...Object.fromEntries(Object.entries(next).filter(([k, v]) => ["category", "technology", "skill"].includes(k) && v)) } : { ...next, view: next.view === "list" ? "list" : state.view };
  history.pushState(null, "", `projects.html${toQuery(state)}`);
  render();
  if (fromCard) ui.count.scrollIntoView({ block: "center", behavior: "auto" });
});
window.addEventListener("popstate", () => { state = parseQuery(location.search); render(); });
document.addEventListener("langchange", render);

render();
