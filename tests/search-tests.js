import test from "node:test";
import assert from "node:assert/strict";
import { searchProjects, scoreProject, normalize, editDistance } from "../assets/js/search-engine.js";
import { FIXTURES } from "./fixtures.js";

const ids = (q) => searchProjects(FIXTURES, q).map((r) => r.project.id);

test("exact title ranks first and scores above 100", () => {
  const r = searchProjects(FIXTURES, "Dice Game");
  assert.equal(r[0].project.id, "c");
  assert.ok(r[0].score > 100);
});
test("partial title matches", () => assert.deepEqual(ids("dash"), ["a"]));
test("search is case-insensitive and normalises whitespace", () => {
  assert.deepEqual(ids("  EXCEL    cheat "), ["b"]);
  assert.equal(normalize("  Power   BI "), "power bi");
});
test("technology-only search returns every project using it", () => {
  assert.deepEqual(ids("javascript").sort(), ["b", "c", "d"]);
});
test("multi-word technology matches exactly", () => assert.deepEqual(ids("power bi"), ["a"]));
test("category words match (tie broken by evidence count)", () => assert.deepEqual(ids("utilities"), ["b", "d"]));
test("every query word must match", () => {
  assert.deepEqual(ids("javascript dice"), ["c"]);
  assert.deepEqual(ids("javascript retail"), []);
});
test("one-letter typos are tolerated", () => {
  assert.deepEqual(ids("exel"), ["b"]);
  assert.equal(editDistance("exel", "excel"), 1);
});
test("a typo scores lower than the exact word", () => {
  assert.ok(scoreProject(FIXTURES[1], "exel").score < scoreProject(FIXTURES[1], "excel").score);
});
test("empty and whitespace-only queries return everything in registry order", () => {
  assert.deepEqual(ids(""), ["a", "b", "c", "d"]);
  assert.deepEqual(ids("    "), ["a", "b", "c", "d"]);
});
test("no-match queries return nothing", () => assert.deepEqual(ids("zzzqqq"), []));
test("a featured project never outranks a clearly better match", () => {
  // "d" is featured and matches "game"? no — "c" matches title; featured "b" matches nothing.
  assert.equal(ids("game")[0], "c");
  // "server": keyword on featured d (10) vs nothing else
  // "sales": title word on non-featured a (26) must beat featured projects
  assert.equal(ids("sales")[0], "a");
});
test("equal scores are ordered by featured, then evidence, then registry order", () => {
  // all three score 28 for the technology; b and d are featured, b has more evidence
  assert.deepEqual(ids("javascript"), ["b", "d", "c"]);
});
test("ranking is repeatable", () => assert.deepEqual(ids("html"), ids("html")));
test("records with missing optional fields do not throw", () => {
  assert.deepEqual(searchProjects([{ id: "x", title: "Bare" }], "bare").map((r) => r.project.id), ["x"]);
  assert.deepEqual(searchProjects(null, "bare"), []);
});
