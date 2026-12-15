/**
 * FILTER ENGINE — registry validation, combined filters, sorting and shareable URL state.
 */
import { evidenceCount } from "./search-engine.js";

/** Accepts https links and relative paths inside this site. Everything else becomes null. */
export function safeUrl(value) {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!url) return null;
  if (/^https:\/\/[^\s]+$/i.test(url)) return url;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("//") || url.startsWith("/")) return null;
  return /^[\w\-./?=&#%]+$/.test(url) ? url : null;
}

export function isExternal(url) {
  return typeof url === "string" && /^https:\/\//i.test(url);
}

const URL_FIELDS = ["primaryUrl", "repositoryUrl", "liveUrl", "caseStudyUrl", "documentationUrl"];

/**
 * Cleans the registry before anything is rendered:
 * drops records without an id or title, keeps the first of duplicate ids,
 * removes unsafe URLs and never lets an evidence flag claim a link that is missing.
 */
export function validateRegistry(input) {
  const issues = [];
  const seen = new Set();
  const projects = [];
  for (const raw of Array.isArray(input) ? input : []) {
    if (!raw || typeof raw !== "object" || !raw.id || !raw.title) {
      issues.push("Skipped a record without id or title");
      continue;
    }
    if (seen.has(raw.id)) {
      issues.push(`Duplicate id skipped: ${raw.id}`);
      continue;
    }
    seen.add(raw.id);
    const p = { ...raw };
    for (const field of URL_FIELDS) {
      const clean = safeUrl(raw[field]);
      if (raw[field] && !clean) issues.push(`Invalid ${field} removed: ${raw.id}`);
      p[field] = clean;
    }
    p.slug = raw.slug || raw.id;
    p.technologies = Array.isArray(raw.technologies) ? raw.technologies : [];
    p.skills = Array.isArray(raw.skills) ? raw.skills : [];
    p.alsoIn = Array.isArray(raw.alsoIn) ? raw.alsoIn : [];
    p.searchKeywords = Array.isArray(raw.searchKeywords) ? raw.searchKeywords : [];
    p.previewImage = safeUrl(raw.previewImage);
    const e = raw.evidence ?? {};
    p.evidence = {
      sourceCode: Boolean(e.sourceCode && p.repositoryUrl),
      liveDemo: Boolean(e.liveDemo && p.liveUrl),
      screenshots: Boolean(e.screenshots && p.previewImage),
      documentation: Boolean(e.documentation && p.documentationUrl),
      caseStudy: Boolean(e.caseStudy && p.caseStudyUrl),
    };
    projects.push(p);
  }
  return { projects, issues };
}

export const EMPTY_FILTERS = Object.freeze({
  q: "", category: "", technology: "", skill: "", status: "", evidence: [], featured: false, sort: "featured", view: "grid",
});

const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

/** All active filters must match (AND). Evidence filters must all be present. */
export function applyFilters(projects, filters = {}) {
  const f = { ...EMPTY_FILTERS, ...filters };
  return projects.filter((p) =>
    (!f.category || same(p.category, f.category) || p.alsoIn.some((c) => same(c, f.category))) &&
    (!f.technology || p.technologies.some((t) => same(t, f.technology))) &&
    (!f.skill || p.skills.some((s) => same(s, f.skill))) &&
    (!f.status || same(p.status, f.status)) &&
    (!f.featured || Boolean(p.featured)) &&
    f.evidence.every((key) => Boolean(p.evidence[key])));
}

export const SORT_MODES = ["featured", "relevance", "updated", "alpha", "category"];

/**
 * Stable sort. `scores` maps project id → search score (used by "relevance").
 * Projects without a date always come after dated ones in "updated".
 */
export function sortProjects(projects, mode = "featured", scores = new Map()) {
  const order = new Map(projects.map((p, i) => [p.id, i]));
  const byOrder = (a, b) => order.get(a.id) - order.get(b.id);
  const byTitle = (a, b) => a.title.localeCompare(b.title, "en", { sensitivity: "base" });
  const compare = {
    featured: (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || evidenceCount(b) - evidenceCount(a),
    relevance: (a, b) => (scores.get(b.id) ?? 0) - (scores.get(a.id) ?? 0) || Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || evidenceCount(b) - evidenceCount(a),
    updated: (a, b) => {
      const da = a.dateUpdated || a.dateCreated || "";
      const db = b.dateUpdated || b.dateCreated || "";
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      return db.localeCompare(da);
    },
    alpha: byTitle,
    category: (a, b) => a.category.localeCompare(b.category, "en") || byTitle(a, b),
  }[mode] ?? (() => 0);
  return [...projects].sort((a, b) => compare(a, b) || byOrder(a, b));
}

/** Distinct values for the filter menus, alphabetical. */
export function facets(projects) {
  const uniq = (values) => [...new Set(values)].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
  return {
    technologies: uniq(projects.flatMap((p) => p.technologies)),
    statuses: uniq(projects.map((p) => p.status).filter(Boolean)),
    skills: uniq(projects.flatMap((p) => p.skills)),
  };
}

const EVIDENCE_KEYS = ["sourceCode", "liveDemo", "screenshots", "documentation", "caseStudy"];

export function parseQuery(search) {
  const params = new URLSearchParams(search ?? "");
  const text = (key) => (params.get(key) ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  const sort = text("sort");
  return {
    q: text("q"),
    category: text("cat"),
    technology: text("tech"),
    skill: text("skill"),
    status: text("status"),
    evidence: [...new Set(text("ev").split(",").filter((k) => EVIDENCE_KEYS.includes(k)))],
    featured: params.get("featured") === "1",
    sort: SORT_MODES.includes(sort) ? sort : "",
    view: text("view") === "list" ? "list" : "grid",
  };
}

export function toQuery(filters) {
  const f = { ...EMPTY_FILTERS, ...filters };
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.category) params.set("cat", f.category);
  if (f.technology) params.set("tech", f.technology);
  if (f.skill) params.set("skill", f.skill);
  if (f.status) params.set("status", f.status);
  if (f.evidence.length) params.set("ev", f.evidence.join(","));
  if (f.featured) params.set("featured", "1");
  if (f.sort && f.sort !== "featured") params.set("sort", f.sort);
  if (f.view === "list") params.set("view", "list");
  const s = params.toString();
  return s ? `?${s}` : "";
}
