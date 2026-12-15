import test from "node:test";
import assert from "node:assert/strict";
import { jaccard, similarity, relatedProjects, categoryMatch } from "../assets/js/recommendation-engine.js";
import { FIXTURES } from "./fixtures.js";
import { PROJECTS } from "../assets/js/projects-data.js";
import { validateRegistry } from "../assets/js/filter-engine.js";

const [a, b, c, d] = FIXTURES;

test("jaccard is normalised between 0 and 1", () => {
  assert.equal(jaccard(["a", "b"], ["a", "b"]), 1);
  assert.equal(jaccard(["a"], ["b"]), 0);
  assert.equal(jaccard(["HTML", "CSS"], ["html", "css", "js"]), 2 / 3);
  assert.equal(jaccard([], ["a"]), 0);
});
test("category match: same 1, shared secondary 0.5, none 0", () => {
  assert.equal(categoryMatch(a, a), 1);
  assert.equal(categoryMatch(b, d), 0.5);
  assert.equal(categoryMatch(a, c), 0);
});
test("similarity follows the documented weights", () => {
  // b vs c: technologies identical (1 × 0.45) + skills 1 of 2 (0.5 × 0.30) + no category + no keywords
  assert.equal(similarity(b, c), 0.6);
  assert.equal(similarity(b, c), similarity(c, b));
});
test("related projects exclude the current project and unrelated ones", () => {
  const r = relatedProjects(b, FIXTURES);
  assert.ok(!r.some((x) => x.project.id === "b"));
  assert.deepEqual(r.map((x) => x.project.id), ["c", "d"]);
  assert.deepEqual(r[0].sharedTechnologies, ["HTML", "CSS", "JavaScript"]);
});
test("results are deterministic and respect the limit", () => {
  assert.deepEqual(relatedProjects(c, FIXTURES, 1), relatedProjects(c, FIXTURES, 1));
  assert.equal(relatedProjects(c, FIXTURES, 1).length, 1);
  assert.deepEqual(relatedProjects(null, FIXTURES), []);
});

test("real registry: unique ids, no validation issues, evidence flags have links", () => {
  const { projects, issues } = validateRegistry(PROJECTS);
  assert.deepEqual(issues, []);
  assert.equal(projects.length, PROJECTS.length);
  for (const p of PROJECTS) {
    if (p.evidence.sourceCode) assert.ok(p.repositoryUrl, p.id);
    if (p.evidence.liveDemo) assert.ok(p.liveUrl, p.id);
    if (p.evidence.documentation) assert.ok(p.documentationUrl, p.id);
    if (p.evidence.caseStudy) assert.ok(p.caseStudyUrl, p.id);
    for (const key of ["summary", "objective", "problem", "contribution", "implementation"]) assert.ok(p.bn[key], `${p.id} bn.${key}`);
    assert.equal(p.bn.features.length, p.features.length, p.id);
    assert.equal(p.bn.notes.length, p.notes.length, p.id);
  }
});
