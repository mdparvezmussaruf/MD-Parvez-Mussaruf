/**
 * RELATED PROJECTS — deterministic weighted similarity, no "AI" claims.
 *
 *   similarity = technology overlap × 0.45
 *              + skill overlap      × 0.30
 *              + category match     × 0.15
 *              + keyword overlap    × 0.10
 *
 * Overlaps are Jaccard scores (shared ÷ combined, 0–1). Category match is 1 for the
 * same main category, 0.5 when the projects only share a secondary category, else 0.
 */
export const WEIGHTS = Object.freeze({ technology: 0.45, skill: 0.3, category: 0.15, keyword: 0.1 });

const lower = (values) => new Set((Array.isArray(values) ? values : []).map((v) => String(v).toLowerCase()));

export function jaccard(a, b) {
  const A = lower(a);
  const B = lower(b);
  if (!A.size || !B.size) return 0;
  let shared = 0;
  for (const v of A) if (B.has(v)) shared++;
  return shared / (A.size + B.size - shared);
}

function shared(a, b) {
  const B = lower(b);
  return (Array.isArray(a) ? a : []).filter((v) => B.has(String(v).toLowerCase()));
}

export function categoryMatch(a, b) {
  if (a.category && a.category === b.category) return 1;
  const all = (p) => [p.category, ...(p.alsoIn ?? [])].filter(Boolean);
  return shared(all(a), all(b)).length ? 0.5 : 0;
}

export function similarity(a, b) {
  const score =
    jaccard(a.technologies, b.technologies) * WEIGHTS.technology +
    jaccard(a.skills, b.skills) * WEIGHTS.skill +
    categoryMatch(a, b) * WEIGHTS.category +
    jaccard(a.searchKeywords, b.searchKeywords) * WEIGHTS.keyword;
  return Math.round(score * 1000) / 1000;
}

/** Top related projects with the reasons they are related. Never includes the current project. */
export function relatedProjects(current, projects, limit = 3) {
  if (!current) return [];
  return (Array.isArray(projects) ? projects : [])
    .filter((p) => p && p.id !== current.id)
    .map((project, order) => ({
      project,
      order,
      score: similarity(current, project),
      sharedTechnologies: shared(current.technologies, project.technologies),
      sharedSkills: shared(current.skills, project.skills),
      sameCategory: current.category === project.category,
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, limit)
    .map(({ order, ...rest }) => rest);
}
