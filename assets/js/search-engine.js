/**
 * SEARCH ENGINE — small, local and transparent.
 *
 * Score per project (higher is better):
 *   whole query equals the title ............ +100
 *   whole query is part of the title ........ +60
 *   whole query equals a technology ......... +40
 * and then, for each word of the query, the best single match:
 *   equals a technology word ................ 28
 *   equals a title word ..................... 26   (starts a title word: 20)
 *   equals a category word .................. 16
 *   equals a skill word ..................... 14
 *   equals a keyword word ................... 10
 *   equals a description word ............... 6
 * A word that only starts a field word scores 75% of that field, and a
 * near-miss spelling (one typo, two for long words) scores 60%.
 * Every query word must match somewhere, otherwise the project is left out.
 *
 * Ties are broken in order by: featured, number of evidence types, registry order.
 * Tie-breakers never add to the score, so a featured project cannot outrank a better match.
 */

export function normalize(value) {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}\p{M}+#]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(value) {
  const n = normalize(value);
  return n ? n.split(" ") : [];
}

export function editDistance(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** 1 = exact, 0.75 = prefix, 0.6 = near-miss spelling, 0 = no match. */
export function wordMatch(queryWord, fieldWord) {
  if (queryWord === fieldWord) return 1;
  if (queryWord.length >= 2 && fieldWord.startsWith(queryWord)) return 0.75;
  const allowed = queryWord.length >= 8 ? 2 : queryWord.length >= 4 ? 1 : 0;
  if (allowed && Math.abs(queryWord.length - fieldWord.length) <= allowed && editDistance(queryWord, fieldWord) <= allowed) return 0.6;
  return 0;
}

const FIELD_WEIGHTS = [
  ["technology", 28],
  ["title", 26],
  ["category", 16],
  ["skill", 14],
  ["keyword", 10],
  ["description", 6],
];

function list(v) {
  return Array.isArray(v) ? v : [];
}

export function buildIndex(project) {
  const bn = project.bn ?? {};
  const words = (values) => [...new Set(values.flatMap((v) => tokenize(v)))];
  return {
    titleText: normalize(project.title),
    technologyTexts: list(project.technologies).map(normalize),
    fields: {
      technology: words(list(project.technologies)),
      title: words([project.title]),
      category: words([project.category, ...list(project.alsoIn)]),
      skill: words(list(project.skills)),
      keyword: words(list(project.searchKeywords)),
      description: words([project.summary, project.objective, project.status, bn.summary, bn.objective]),
    },
  };
}

export function evidenceCount(project) {
  return Object.values(project.evidence ?? {}).filter(Boolean).length;
}

/** Returns { score, reasons } — score 0 means "not a match". */
export function scoreProject(project, query) {
  const q = normalize(query);
  const tokens = q ? q.split(" ") : [];
  if (!tokens.length) return { score: 0, reasons: [] };
  const index = buildIndex(project);
  let score = 0;
  const reasons = [];
  if (index.titleText === q) { score += 100; reasons.push("exact title"); }
  else if (index.titleText.includes(q)) { score += 60; reasons.push("title contains query"); }
  if (index.technologyTexts.includes(q)) { score += 40; reasons.push("exact technology"); }

  for (const token of tokens) {
    let best = 0;
    let bestField = null;
    for (const [field, weight] of FIELD_WEIGHTS) {
      for (const word of index.fields[field]) {
        let quality = wordMatch(token, word);
        if (field === "title" && quality === 0.75) quality = 20 / 26;
        const value = weight * quality;
        if (value > best) { best = value; bestField = field; }
      }
    }
    if (!best) return { score: 0, reasons: [] };
    score += best;
    reasons.push(`${token} → ${bestField}`);
  }
  return { score: Math.round(score * 100) / 100, reasons };
}

/** Ranked results: [{ project, score, reasons }]. An empty query returns everything with score 0. */
export function searchProjects(projects, query) {
  const items = list(projects);
  if (!normalize(query)) return items.map((project) => ({ project, score: 0, reasons: [] }));
  return items
    .map((project, order) => ({ project, order, ...scoreProject(project, query) }))
    .filter((r) => r.score > 0)
    .sort((a, b) =>
      b.score - a.score ||
      Number(Boolean(b.project.featured)) - Number(Boolean(a.project.featured)) ||
      evidenceCount(b.project) - evidenceCount(a.project) ||
      a.order - b.order)
    .map(({ project, score, reasons }) => ({ project, score, reasons }));
}

export function debounce(fn, wait = 150) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}
