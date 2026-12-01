import assert from "node:assert/strict";
import test from "node:test";
import { getNotebookData, getNotebookSearchIndex } from "../src/lib/navigation.js";
import { buildDirectionReading, readerFeedbackUrl, validateDirectionReading } from "../src/lib/direction-reading.js";

test("all directions retain primary and related papers in issue order, including current 2026-12-01 coverage", async () => {
  const notebook = await getNotebookData("/paper-digest/");
  assert.equal(notebook.directionReading.length, notebook.tags.length);
  const reconstruction = notebook.directionReading.find((entry) => entry.id === "3d-reconstruction");
  assert.equal(reconstruction.currentPrimaryCount, 1);
  assert.equal(reconstruction.currentCount, 1);
  assert.equal(reconstruction.latest.id, "2026-12-01");
  assert.equal(reconstruction.latest.papers[0].id, "aether-gaussian-closed-loop-testbed");
  const security = notebook.directionReading.find((entry) => entry.id === "autonomous-driving-security");
  assert.equal(security.currentCount, 0);
  assert.equal(security.latest.id, "2026-11-21");
  assert.equal(security.latest.papers[0].id, "trpb-transferable-pretend-benign-cooperative-attack");
  const agentic = notebook.directionReading.find((entry) => entry.id === "agentic-driving");
  assert.equal(agentic.currentPrimaryCount, 1);
  assert.equal(agentic.currentCount, 1);
  assert.equal(agentic.latest.id, "2026-12-01");
  assert.equal(agentic.latest.papers[0].id, "rose-drive-runtime-orchestration-evolution");
  const testing = notebook.directionReading.find((entry) => entry.id === "autonomous-driving-testing");
  assert.equal(testing.currentPrimaryCount, 1);
  assert.equal(testing.currentCount, 7);
  assert.equal(testing.latest.id, "2026-12-01");
  const e2e = notebook.directionReading.find((entry) => entry.id === "end-to-end-autonomous-driving");
  assert.equal(e2e.currentPrimaryCount, 2);
  assert.equal(e2e.currentCount, 5);
  assert.equal(e2e.latest.id, "2026-12-01");
  const worldModels = notebook.directionReading.find((entry) => entry.id === "world-models");
  assert.equal(worldModels.currentPrimaryCount, 1);
  assert.equal(worldModels.currentCount, 2);
  assert.equal(worldModels.latest.id, "2026-12-01");
  for (const direction of notebook.directionReading) {
    assert.ok(direction.issues.every((issue, i) => i === 0 || issue.date <= direction.issues[i - 1].date));
    const ids = direction.issues.flatMap((issue) => issue.papers.map((paper) => paper.id));
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(direction.paperCount >= direction.primaryCount);
  }
});

test("direction projection uses canonical revision content but never invents a new issue", () => {
  const tags = [{ id: "a" }, { id: "b" }];
  const paper = { id: "paper", tags: ["a", "b"], title: "Updated report", comment: "Verified correction", revisionId: "revision" };
  const direction = buildDirectionReading({ tags,
    papers: [paper, { id: "audit-only", tags: ["b"] }],
    digests: [{ id: "2026-01-01", date: "2026-01-01", papers: [{ ...paper, title: "Original" }] }],
    reading: { version: 1, updatedAt: "2026-01-02", directions: [] } })[1];
  assert.equal(direction.paperCount, 1);
  assert.equal(direction.latest.papers[0].title, "Updated report");
  assert.equal(direction.latest.papers[0].primary, false);
  assert.equal(direction.latest.id, "2026-01-01");
});

test("editorial references must resolve to public papers and real issue coverage", () => {
  const reading = { version: 1, updatedAt: "2026-01-02", directions: [{ id: "a", issueId: "missing", changeSummary: "New evidence",
    comparisons: [{ paperIds: ["hidden", "missing"], reason: "Compare" }], connections: [], followUps: [] }] };
  const errors = validateDirectionReading(reading, { tags: [{ id: "a" }], digests: [], papers: [{ id: "hidden", tags: ["a"] }] });
  assert.ok(errors.some((error) => error.includes("issue does not cover")));
  assert.ok(errors.some((error) => error.includes("unresolved")));
});

test("direction search indexes reading guidance and feedback prepares a form without sending", async () => {
  const records = await getNotebookSearchIndex("/paper-digest/");
  assert.equal(records.filter((entry) => entry.kind === "direction").length, 11);
  assert.ok(records.some((entry) => entry.url === "/paper-digest/directions/lidar-anomaly-segmentation/"));
  const url = new URL(readerFeedbackUrl({ direction: "雷达 & 占据", issueId: "2026-11-06" }));
  assert.equal(url.origin, "https://github.com");
  assert.equal(url.pathname, "/CrazyShout/paper-digest/issues/new");
  assert.match(url.searchParams.get("body"), /雷达 & 占据/);
});
