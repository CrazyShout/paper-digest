import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  BENCHMARK_ANCHOR_TERMS,
  BROAD_TITLE_PATTERN,
  DEFAULT_ARXIV_CATEGORIES,
  screenCatalogTitles,
} from "../src/lib/catalog-screen.js";

test("configured keywords recover the actual AgentNorm title missed by the old broad pattern", async () => {
  const config = JSON.parse(await readFile("config/research-interests.json", "utf8"));
  const row = { canonicalId: "arxiv:2610.39505", title: "Agent-Wise Test-Time Normalization for Camera-Based Cooperative Perception with Corrupted Collaborators" };
  assert.equal(new RegExp(BROAD_TITLE_PATTERN, "i").test(row.title), false);
  const result = screenCatalogTitles([row], config.interests);
  assert.equal(result.counts.additionalKeywordMatches, 1);
  assert.ok(result.matched[0].keywordMatches.some((entry) => entry.directionId === "cooperative-autonomous-driving" && entry.terms.includes("cooperative perception")));
});

test("known WAM acronym is discovered without treating a substring as the acronym", () => {
  const rows = ["Utility-WAM: Correcting Future-Induced Action Changes", "An XWAMX controller"].map((title, i) => ({ id: String(i), title }));
  const result = screenCatalogTitles(rows, [{ id: "world-models", includeKeywords: ["WAM"] }]);
  assert.equal(result.matched.length, 1);
  assert.equal(result.unmatchedSample[0].canonicalId, "1");
});

test("string categories stay whole and invalid category metadata fails clearly", () => {
  const row = { id: "example", title: "Unrelated study", categories: "cs.CV" };
  assert.deepEqual(screenCatalogTitles([row], []).unmatchedSample[0].categories, ["cs.CV"]);
  assert.throws(() => screenCatalogTitles([{ ...row, categories: 42 }], []), /Catalog categories/);
  assert.throws(() => screenCatalogTitles([{ ...row, categories: [null] }], []), /Catalog categories/);
});

test("broad recall is preserved; duplicated categories are sampled once and reproducibly", () => {
  const rows = [{ id: "0", title: "LiDAR model" },
    ...Array.from({ length: 8 }, (_, i) => ({ id: `u${i}`, title: `Unrelated ${i}`, categories: [i % 2 ? "cs.AI" : "cs.CV"] })),
    { id: "u1", title: "Unrelated 1", categories: ["cs.CV"] }];
  const options = { sampleSize: 4, seed: "fixed" };
  const a = screenCatalogTitles(rows, [], options);
  const b = screenCatalogTitles([...rows].reverse(), [], options);
  assert.equal(a.counts.broadMatches, 1);
  assert.equal(a.counts.uniqueRecords, 9);
  assert.deepEqual(a.unmatchedSample.map((row) => row.canonicalId), b.unmatchedSample.map((row) => row.canonicalId));
  assert.equal(new Set(a.unmatchedSample.map((row) => row.canonicalId)).size, 4);
  assert.match(a.boundary, /not accepted papers/);
});

test("abstract and benchmark anchors recover generic-title papers while respecting excludeKeywords", async () => {
  const config = JSON.parse(await readFile("config/research-interests.json", "utf8"));
  const rows = [
    {
      canonicalId: "arxiv:2611.00001",
      title: "Fast-Slow Latent Evolution for Continuous Spatial Reasoning",
      abstract: "We evaluate our occupancy prediction and planner alignment method on nuScenes and NAVSIM closed-loop driving benchmarks.",
      categories: ["cs.CV", "cs.RO"],
    },
    {
      canonicalId: "arxiv:2611.00002",
      title: "Contrastive Token Pruning for Vision-Language Pretraining",
      summary: "A generic multimodal pretraining study with medical segmentation experiments and no driving task.",
      categories: ["cs.CV"],
    },
  ];
  const result = screenCatalogTitles(rows, config.interests);
  assert.equal(result.counts.matched, 1);
  assert.equal(result.counts.abstractRecoveredMatches, 1);
  assert.equal(result.counts.benchmarkMatches, 1);
  assert.equal(result.matched[0].canonicalId, "arxiv:2611.00001");
  assert.equal(result.matched[0].abstractRecovered, true);
  assert.deepEqual(result.matched[0].benchmarkMatches, ["nuScenes", "NAVSIM"]);
  assert.equal(DEFAULT_ARXIV_CATEGORIES.length, 10);
  assert.ok(DEFAULT_ARXIV_CATEGORIES.includes("cs.MA"));
  assert.ok(DEFAULT_ARXIV_CATEGORIES.includes("cs.CR"));
  assert.ok(DEFAULT_ARXIV_CATEGORIES.includes("cs.SE"));
  assert.ok(DEFAULT_ARXIV_CATEGORIES.includes("eess.SP"));
  assert.ok(BENCHMARK_ANCHOR_TERMS.includes("Bench2Drive"));
});
