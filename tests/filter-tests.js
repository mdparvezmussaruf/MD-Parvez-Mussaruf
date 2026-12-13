import test from "node:test";
import assert from "node:assert/strict";
import { applyFilters, sortProjects, validateRegistry, parseQuery, toQuery, safeUrl, facets } from "../assets/js/filter-engine.js";
import { FIXTURES } from "./fixtures.js";

const { projects } = validateRegistry(FIXTURES);
const ids = (list) => list.map((p) => p.id);

test("no filters returns every project once", () => assert.deepEqual(ids(applyFilters(projects, {})), ["a", "b", "c", "d"]));
test("category matches main and secondary categories", () => {
  assert.deepEqual(ids(applyFilters(projects, { category: "Tools & Utilities" })), ["b", "d"]);
  assert.deepEqual(ids(applyFilters(projects, { category: "Learning Projects" })), ["c"]);
});
test("technology filter", () => assert.deepEqual(ids(applyFilters(projects, { technology: "javascript" })), ["b", "c", "d"]));
test("filters combine with AND", () => {
  assert.deepEqual(ids(applyFilters(projects, { technology: "JavaScript", status: "Learning Project" })), ["c", "d"]);
  assert.deepEqual(ids(applyFilters(projects, { technology: "JavaScript", status: "Learning Project", evidence: ["liveDemo"] })), ["c"]);
  assert.deepEqual(ids(applyFilters(projects, { technology: "Power BI", featured: true })), []);
});
test("evidence filters: repository only vs live demo", () => {
  assert.deepEqual(ids(applyFilters(projects, { evidence: ["liveDemo"] })), ["b", "c"]);
  assert.deepEqual(ids(applyFilters(projects, { evidence: ["sourceCode", "documentation"] })), ["b"]);
});
test("featured filter", () => assert.deepEqual(ids(applyFilters(projects, { featured: true })), ["b", "d"]));

test("featured-first sort is stable", () => assert.deepEqual(ids(sortProjects(projects, "featured")), ["b", "d", "a", "c"]));
test("alphabetical sort", () => assert.deepEqual(ids(sortProjects(projects, "alpha")), ["c", "b", "d", "a"]));
test("recently updated puts undated projects last", () => assert.deepEqual(ids(sortProjects(projects, "updated")), ["b", "d", "a", "c"]));
test("category sort then title", () => assert.deepEqual(ids(sortProjects(projects, "category")), ["a", "c", "b", "d"]));
test("relevance sort uses the given scores", () => {
  assert.deepEqual(ids(sortProjects(projects, "relevance", new Map([["c", 9], ["a", 5]]))), ["c", "a", "b", "d"]);
});
test("sorting does not change the input array", () => {
  sortProjects(projects, "alpha");
  assert.deepEqual(ids(projects), ["a", "b", "c", "d"]);
});

test("duplicate ids keep the first record only", () => {
  const r = validateRegistry([...FIXTURES, { ...FIXTURES[0], title: "Copy" }]);
  assert.equal(r.projects.length, 4);
  assert.equal(r.projects[0].title, "Sales Dashboard");
  assert.ok(r.issues.some((i) => i.includes("Duplicate")));
});
test("records without id or title are skipped", () => {
  assert.equal(validateRegistry([{ title: "No id" }, { id: "x" }, null]).projects.length, 0);
});
test("unsafe urls are removed and evidence cannot claim a missing link", () => {
  const [p] = validateRegistry([{ id: "x", title: "X", repositoryUrl: "javascript:alert(1)", liveUrl: "http://insecure.example", evidence: { sourceCode: true, liveDemo: true } }]).projects;
  assert.equal(p.repositoryUrl, null);
  assert.equal(p.liveUrl, null);
  assert.equal(p.evidence.sourceCode, false);
  assert.equal(p.evidence.liveDemo, false);
});
test("safeUrl accepts https and relative paths only", () => {
  assert.equal(safeUrl("https://github.com/a/b"), "https://github.com/a/b");
  assert.equal(safeUrl("dashboard.html"), "dashboard.html");
  assert.equal(safeUrl("//evil.example"), null);
  assert.equal(safeUrl("/root-relative"), null);
  assert.equal(safeUrl("data:text/html,x"), null);
  assert.equal(safeUrl(""), null);
});
test("query string round-trips and ignores unknown values", () => {
  const state = parseQuery("?q=excel&cat=Tools+%26+Utilities&tech=HTML&ev=liveDemo,bogus,liveDemo&featured=1&sort=alpha&view=list");
  assert.deepEqual(state.evidence, ["liveDemo"]);
  assert.equal(state.category, "Tools & Utilities");
  assert.deepEqual(parseQuery(toQuery(state)), state);
  assert.equal(parseQuery("?sort=hacked").sort, "");
  assert.equal(toQuery({}), "");
});
test("facets are distinct and alphabetical", () => {
  assert.deepEqual(facets(projects).technologies, ["CSS", "Express", "HTML", "JavaScript", "Node.js", "Power BI"]);
});
