import { createHash } from "node:crypto";

// Preserve the November 6 broad screen, then union current direction keywords, seed queries, and benchmark anchors across title + abstract.
export const BROAD_TITLE_PATTERN = "autonom|driv|vehicle|traffic|v2x|radar|lidar|occupancy|road|street|splatting|gaussian|world.model|world.action|out.of.distribution|anomaly|open.set|open.world|motion.forecast|scene.flow|connected.autom|multi.agent.*(planning|perception|forecast)|counterfactual|collision|scene.reconstruct";

export const DEFAULT_ARXIV_CATEGORIES = Object.freeze([
  "cs.RO",
  "cs.CV",
  "cs.AI",
  "cs.LG",
  "cs.MA",
  "cs.CR",
  "cs.SE",
  "eess.IV",
  "eess.SY",
  "eess.SP",
]);

export const BENCHMARK_ANCHOR_TERMS = Object.freeze([
  "nuScenes",
  "nuPlan",
  "Waymo Open",
  "Waymax",
  "SemanticKITTI",
  "Argoverse",
  "CARLA",
  "NAVSIM",
  "Bench2Drive",
  "OPV2V",
  "V2V4Real",
  "DAIR-V2X",
  "Spotting the Unexpected",
  "STU dataset",
  "Occ3D",
  "SurroundOcc",
  "OpenOccupancy",
  "View-of-Delft",
  "K-Radar",
  "TJ4DRadSet",
  "DriveLM",
  "V2X-Sim",
  "Boreas",
  "KITTI-360",
]);

const normalized = (value) => String(value).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

export function screenCatalogTitles(records, interests, { sampleSize = 20, seed = "paper-digest", broadPattern = BROAD_TITLE_PATTERN, benchmarkTerms = BENCHMARK_ANCHOR_TERMS } = {}) {
  const broad = new RegExp(broadPattern, "i");
  const vocabulary = interests.map((direction) => ({
    id: direction.id,
    terms: [...new Set([...(direction.includeKeywords || []), ...(direction.seedQueries || [])])]
      .map((term) => ({ term, match: normalized(term) }))
      .filter((item) => item.match),
    excludeTerms: [...new Set(direction.excludeKeywords || [])]
      .map((term) => ({ term, match: normalized(term) }))
      .filter((item) => item.match),
  }));
  const benchmarkVocabulary = [...new Set(benchmarkTerms || [])]
    .map((term) => ({ term, match: normalized(term) }))
    .filter((item) => item.match);

  const unique = new Map();
  for (const record of records) {
    const id = String(record.canonicalId || record.id || "").trim().toLowerCase();
    if (!id || typeof record.title !== "string" || !record.title.trim()) throw new Error("Every catalog record needs a canonicalId/id and title");
    const rawCategories = record.categoriesSeen ?? record.categories ?? record.category ?? [];
    const categories = typeof rawCategories === "string" ? [rawCategories] : rawCategories;
    if (!Array.isArray(categories) || categories.some((category) => typeof category !== "string" || !category.trim())) {
      throw new Error(`Catalog categories must be a string or non-empty strings: ${id}`);
    }
    const rawAbstract = record.abstract ?? record.summary ?? "";
    if (rawAbstract !== undefined && rawAbstract !== null && typeof rawAbstract !== "string") {
      throw new Error(`Catalog abstract/summary must be a string when provided: ${id}`);
    }
    if (!unique.has(id)) unique.set(id, { canonicalId: id, title: record.title, abstract: "", categories: [] });
    const entry = unique.get(id);
    if (!entry.abstract && rawAbstract.trim()) entry.abstract = rawAbstract.trim();
    entry.categories = [...new Set([...entry.categories, ...categories.map((category) => category.trim())])];
  }
  const matched = [];
  const unmatched = [];
  for (const record of unique.values()) {
    const title = ` ${normalized(record.title)} `;
    const abstractText = record.abstract ? ` ${normalized(record.abstract)} ` : "";
    const combinedText = `${title}${abstractText}`;

    const titleKeywordMatches = vocabulary.flatMap((direction) => {
      const terms = direction.terms.filter((term) => title.includes(` ${term.match} `)).map((item) => item.term);
      return terms.length ? [{ directionId: direction.id, terms }] : [];
    });
    const abstractKeywordMatches = abstractText
      ? vocabulary.flatMap((direction) => {
          const hasExclude = direction.excludeTerms.some((term) => combinedText.includes(` ${term.match} `));
          if (hasExclude) return [];
          const terms = direction.terms.filter((term) => abstractText.includes(` ${term.match} `)).map((item) => item.term);
          return terms.length ? [{ directionId: direction.id, terms }] : [];
        })
      : [];

    const mergedDirections = new Map();
    for (const entry of [...titleKeywordMatches, ...abstractKeywordMatches]) {
      if (!mergedDirections.has(entry.directionId)) mergedDirections.set(entry.directionId, new Set());
      const bucket = mergedDirections.get(entry.directionId);
      for (const term of entry.terms) bucket.add(term);
    }
    const keywordMatches = [...mergedDirections.entries()].map(([directionId, terms]) => ({ directionId, terms: [...terms] }));
    const benchmarkMatches = benchmarkVocabulary
      .filter((item) => title.includes(` ${item.match} `) || (abstractText && abstractText.includes(` ${item.match} `)))
      .map((item) => item.term);

    const titleBroadMatch = broad.test(record.title);
    const abstractBroadMatch = Boolean(record.abstract) && broad.test(record.abstract) && (keywordMatches.length > 0 || benchmarkMatches.length > 0);
    const broadMatch = titleBroadMatch || abstractBroadMatch;
    const titleMatched = titleBroadMatch || titleKeywordMatches.length > 0 || benchmarkVocabulary.some((item) => title.includes(` ${item.match} `));
    const abstractRecovered = !titleMatched && (broadMatch || keywordMatches.length > 0 || benchmarkMatches.length > 0);

    const cleanRecord = { canonicalId: record.canonicalId, title: record.title, categories: record.categories };
    if (record.abstract) cleanRecord.abstract = record.abstract;
    if (broadMatch || keywordMatches.length || benchmarkMatches.length) {
      const matchedRow = { ...cleanRecord, broadMatch, keywordMatches };
      if (benchmarkMatches.length) matchedRow.benchmarkMatches = benchmarkMatches;
      if (abstractRecovered) matchedRow.abstractRecovered = true;
      matched.push(matchedRow);
    } else {
      unmatched.push(cleanRecord);
    }
  }
  const buckets = new Map();
  for (const record of unmatched) {
    for (const category of record.categories.length ? record.categories : ["uncategorized"]) {
      if (!buckets.has(category)) buckets.set(category, []);
      buckets.get(category).push(record);
    }
  }
  const score = (record) => createHash("sha256").update(`${seed}:${record.canonicalId}`).digest("hex");
  const queues = [...buckets].sort(([a], [b]) => a.localeCompare(b)).map(([, rows]) => rows.sort((a, b) => score(a).localeCompare(score(b))));
  const sampled = new Map();
  while (sampled.size < sampleSize && queues.some((queue) => queue.length)) {
    for (const queue of queues) {
      while (queue.length && sampled.has(queue[0].canonicalId)) queue.shift();
      if (queue.length && sampled.size < sampleSize) { const row = queue.shift(); sampled.set(row.canonicalId, row); }
    }
  }
  return { counts: { inputOccurrences: records.length, uniqueRecords: unique.size,
    broadMatches: matched.filter((row) => row.broadMatch).length,
    additionalKeywordMatches: matched.filter((row) => !row.broadMatch).length,
    abstractRecoveredMatches: matched.filter((row) => row.abstractRecovered).length,
    benchmarkMatches: matched.filter((row) => row.benchmarkMatches?.length > 0).length,
    matched: matched.length, unmatched: unmatched.length },
  matched, unmatchedSample: [...sampled.values()], sampleSeed: seed,
  boundary: "Lexical discovery across title, optional abstract, and benchmark anchors. Matches are not accepted papers; the category-balanced sample is for manual inspection, not a recall estimate." };
}
