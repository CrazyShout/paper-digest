import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  reviewStructureErrors,
  reviewSectionAliases,
  reviewFigureDimensionErrors,
  reviewPngFigureDimensionErrors
} from "../src/lib/review-structure.js";
import { learningGuideErrors } from "../src/lib/review-learning-guide.js";
import { reviewCitedReferenceIds } from "../src/lib/review-citations.js";
import { revealReadingFragment } from "../src/lib/reading-disclosures.js";
import { getReviewCenter } from "../src/lib/content.js";

function article() {
  return { structureVersion: 2, references: [{ id: "source-2020" }], legacyAnchors: { scope: "problem", "scope-title": "problem" }, sections: [
    { id: "problem", title: "Problem", body: "[source-2020]", covers: ["scope", "evolution"], referenceIds: ["source-2020"] },
    { id: "methods", title: "Methods", body: "Comparison", covers: ["taxonomy", "evidence"], referenceIds: ["source-2020"] },
    { id: "limits", title: "Limits", body: "Open questions", covers: ["challenges", "outlook"], referenceIds: ["source-2020"] }
  ] };
}

test("article coverage follows content and permits both combined and split dimensions", () => {
  const review = article();
  assert.deepEqual(reviewStructureErrors(review, ["scope", "scope-title"]), []);
  review.sections.push({ id: "further-results", title: "Further results", body: "Evidence", covers: ["evidence"] });
  assert.deepEqual(reviewStructureErrors(review), []);
  review.sections[2].covers = ["challenges"];
  assert.ok(reviewStructureErrors(review).some(error => error.includes("outlook")));
});

test("historical anchors cannot disappear, collide or target absent sections", () => {
  const review = article();
  assert.deepEqual(reviewSectionAliases(review, "problem"), ["scope", "scope-title"]);
  delete review.legacyAnchors.scope;
  assert.ok(reviewStructureErrors(review, ["scope"]).some(error => error.includes("missing historical")));
  review.legacyAnchors.scope = "gone";
  review.legacyAnchors["methods-title"] = "problem";
  review.legacyAnchors["reference-source-2020"] = "problem";
  const errors = reviewStructureErrors(review);
  assert.ok(errors.some(error => error.includes("target: gone")));
  assert.ok(errors.some(error => error.includes("methods-title")));
  assert.ok(errors.some(error => error.includes("reference-source-2020")));
});

test("new article anchors remain revealable through the shared fragment controller", () => {
  const review = article();
  const aliases = new Map(reviewSectionAliases(review, "problem").map(id => [id, { id, tagName: "SPAN", parentElement: null }]));
  assert.equal(revealReadingFragment({ getElementById: id => aliases.get(id) }, "#scope-title"), aliases.get("scope-title"));
});

test("SVG dimensions are read from the root, never a background rectangle", () => {
  const figure = { width: 720, height: 840 };
  assert.deepEqual(reviewFigureDimensionErrors('<svg width="720" height="840" viewBox="0 0 720 840"><rect width="1" height="1"/></svg>', figure), []);
  const masked = '<svg width="900" height="600" viewBox="0 0 900 600"><rect width="720" height="840"/></svg>';
  assert.ok(reviewFigureDimensionErrors(masked, figure).some(error => error.startsWith("width")));
  assert.ok(reviewFigureDimensionErrors('<svg width="720" height="840" viewBox="0 0 100 100"/>', figure).some(error => error.includes("aspect")));
});

test("inline citation membership ignores links, formulas, code and escaped brackets", () => {
  const refs = [{ id: "first-2020" }, { id: "second-2021" }];
  const input = '[first-2020, second-2021] ` [first-2020] ` $x[second-2021]$ [first-2020](https://example.test) \\[second-2021]';
  assert.deepEqual(reviewCitedReferenceIds(input, refs), ["first-2020", "second-2021"]);
  assert.deepEqual(reviewCitedReferenceIds('`[first-2020]` $x[second-2021]$ \\[first-2020]', refs), []);
});

test("every retained reference has a reading destination and historical anchors survive", async () => {
  const center = await getReviewCenter();
  const anchors = JSON.parse(await readFile("config/review-anchors.json", "utf8"));
  for (const review of center.directions) {
    assert.deepEqual(reviewStructureErrors(review, anchors[review.id]), [], review.id);
    const cited = new Set(review.sections.flatMap(section => section.referenceIds));
    for (const id of review.additionalReferenceIds || []) assert.equal(cited.has(id), false, `${review.id}/${id}`);
    assert.deepEqual(new Set([...cited, ...(review.additionalReferenceIds || [])]), new Set(review.references.map(reference => reference.id)));
    for (const figure of review.figures || []) assert.ok(review.sections.some(section => section.bodyHtml.includes(`width="${figure.width}" height="${figure.height}"`)));
  }
});

test("PNG figure dimensions are verified directly from the PNG IHDR header", () => {
  const header = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(header, 0);
  header.writeUInt32BE(13, 8);
  header.write("IHDR", 12, "ascii");
  header.writeUInt32BE(1280, 16);
  header.writeUInt32BE(640, 20);
  assert.deepEqual(reviewPngFigureDimensionErrors(header, { width: 1280, height: 640 }), []);
  assert.ok(reviewPngFigureDimensionErrors(header, { width: 800, height: 640 }).some((e) => e.startsWith("width")));
  assert.ok(reviewPngFigureDimensionErrors(Buffer.from("not-png"), { width: 100, height: 100 }).includes("invalid PNG header"));
});

test("learningGuide validates five-tier compute rubric and reference/localPaper targets", () => {
  const validGuide = {
    badge: "零基础导学",
    originSummary: "从 EWA Splatting 与 NeRF 演进而来。",
    compositionNote: "40% 通用基础 + 60% 自动驾驶全栈",
    interactiveLab: "gaussian-splatting",
    readingPaths: [
      {
        audience: "零基础读者",
        recommendation: "先读人话词典与第 1–3 章建立直觉。",
        ctaLabel: "从第 1 章开始 →",
        targetAnchor: "#origins-and-rasterization"
      }
    ],
    glossary: [
      {
        id: "geometry-basics",
        label: "几何与光栅化基础",
        items: [
          {
            term: "球谐函数 (SH)",
            plainMeaning: "球面上的视角方向傅里叶基函数。",
            roleInSystem: "让同一高斯球在不同观察角度呈现不同车漆高光。"
          }
        ]
      }
    ],
    computeRubric: [
      { tier: "低", benchmark: "单卡数小时内", examples: "单场景静态 3DGS" },
      { tier: "较低", benchmark: "单卡 1 天内训练完跑完一次实验", examples: "街景 4DGS 逐片段实验" },
      { tier: "中等", benchmark: "4–8 卡 1–2 天", examples: "nuScenes 高斯占据" },
      { tier: "较高", benchmark: "8×A100 2–5 天", examples: "前馈 4DGS 全量训练" },
      { tier: "极高", benchmark: "16+×A100 数周", examples: "视频世界模型联合预训练" }
    ],
    trackGroups: [
      { id: "foundation", label: "通用 3D/4D 基础", share: "40%", summary: "底层表示与优化" }
    ],
    tracks: [
      {
        id: "core-surface",
        group: "foundation",
        title: "表面几何与压缩",
        computeTier: "低",
        computeDetail: "1×24GB · 20 分钟/场景",
        input: "多视角 RGB + COLMAP 位姿",
        backbone: "CUDA 光栅器 gsplat",
        output: "精确三角网格或压缩高斯",
        coreMechanism: "降维圆盘或锚点解码",
        utility: "导出网格与轻量部署",
        openProblem: "镜面与透明材质法线退化",
        representativeWorks: [
          { name: "2DGS", venue: "SIGGRAPH 2024", mechanism: "二维椭圆圆盘射线求交", referenceId: "2dgs-2024" }
        ]
      }
    ]
  };
  assert.deepEqual(
    learningGuideErrors(validGuide, { referenceIds: new Set(["2dgs-2024"]), localPaperIds: new Set() }),
    []
  );
  assert.ok(
    learningGuideErrors(validGuide, { referenceIds: new Set(), localPaperIds: new Set() })
      .some((error) => error.includes("2dgs-2024"))
  );
});
