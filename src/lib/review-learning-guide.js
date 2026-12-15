export const COMPUTE_TIERS = ["低", "较低", "中等", "较高", "极高"];
export const SUPPORTED_INTERACTIVE_LABS = ["gaussian-splatting"];

const nonEmptyString = (value) => typeof value === "string" && value.trim().length > 0;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function learningGuideErrors(guide, { referenceIds = new Set(), localPaperIds = new Set() } = {}) {
  if (guide === undefined) return [];
  const errors = [];
  if (!guide || typeof guide !== "object" || Array.isArray(guide)) {
    return ["learningGuide must be an object when present"];
  }

  for (const field of ["badge", "originSummary", "compositionNote"]) {
    if (!nonEmptyString(guide[field])) {
      errors.push(`learningGuide.${field} must be a non-empty string`);
    }
  }

  if (guide.interactiveLab !== undefined && !SUPPORTED_INTERACTIVE_LABS.includes(guide.interactiveLab)) {
    errors.push(`learningGuide.interactiveLab is unsupported: ${guide.interactiveLab}`);
  }

  const rubric = Array.isArray(guide.computeRubric) ? guide.computeRubric : [];
  if (rubric.length !== COMPUTE_TIERS.length) {
    errors.push(`learningGuide.computeRubric must define all ${COMPUTE_TIERS.length} compute tiers in order`);
  } else {
    rubric.forEach((entry, index) => {
      if (!entry || typeof entry !== "object") {
        errors.push(`learningGuide.computeRubric[${index}] must be an object`);
        return;
      }
      if (entry.tier !== COMPUTE_TIERS[index]) {
        errors.push(`learningGuide.computeRubric[${index}].tier must equal "${COMPUTE_TIERS[index]}"`);
      }
      for (const field of ["benchmark", "examples"]) {
        if (!nonEmptyString(entry[field])) {
          errors.push(`learningGuide.computeRubric[${index}].${field} must be a non-empty string`);
        }
      }
    });
  }

  const groups = Array.isArray(guide.trackGroups) ? guide.trackGroups : [];
  const groupIds = new Set();
  if (!groups.length) {
    errors.push("learningGuide.trackGroups must be a non-empty array");
  }
  groups.forEach((group, index) => {
    if (!group || typeof group !== "object") {
      errors.push(`learningGuide.trackGroups[${index}] must be an object`);
      return;
    }
    if (!slugPattern.test(group.id || "") || groupIds.has(group.id)) {
      errors.push(`learningGuide.trackGroups[${index}].id must be a unique slug`);
    }
    groupIds.add(group.id);
    for (const field of ["label", "share", "summary"]) {
      if (!nonEmptyString(group[field])) {
        errors.push(`learningGuide.trackGroups[${index}].${field} must be a non-empty string`);
      }
    }
  });

  const tracks = Array.isArray(guide.tracks) ? guide.tracks : [];
  const trackIds = new Set();
  if (!tracks.length) {
    errors.push("learningGuide.tracks must be a non-empty array");
  }
  tracks.forEach((track, index) => {
    const label = `learningGuide.tracks[${index}]`;
    if (!track || typeof track !== "object") {
      errors.push(`${label} must be an object`);
      return;
    }
    if (!slugPattern.test(track.id || "") || trackIds.has(track.id)) {
      errors.push(`${label}.id must be a unique lowercase slug`);
    }
    trackIds.add(track.id);
    if (!groupIds.has(track.group)) {
      errors.push(`${label}.group references unknown trackGroup: ${track.group}`);
    }
    if (!COMPUTE_TIERS.includes(track.computeTier)) {
      errors.push(`${label}.computeTier must be one of ${COMPUTE_TIERS.join("/")}`);
    }
    for (const field of [
      "title", "computeDetail", "input", "backbone", "output",
      "coreMechanism", "utility", "openProblem"
    ]) {
      if (!nonEmptyString(track[field])) {
        errors.push(`${label}.${field} must be a non-empty string`);
      }
    }
    const works = Array.isArray(track.representativeWorks) ? track.representativeWorks : [];
    if (!works.length) {
      errors.push(`${label}.representativeWorks must be a non-empty array`);
    }
    works.forEach((work, workIndex) => {
      const workLabel = `${label}.representativeWorks[${workIndex}]`;
      if (!work || typeof work !== "object") {
        errors.push(`${workLabel} must be an object`);
        return;
      }
      for (const field of ["name", "venue", "mechanism"]) {
        if (!nonEmptyString(work[field])) {
          errors.push(`${workLabel}.${field} must be a non-empty string`);
        }
      }
      if (work.referenceId !== undefined && !referenceIds.has(work.referenceId)) {
        errors.push(`${workLabel}.referenceId is missing from review references: ${work.referenceId}`);
      }
      if (work.localPaperId !== undefined && !localPaperIds.has(work.localPaperId)) {
        errors.push(`${workLabel}.localPaperId is missing from local corpus: ${work.localPaperId}`);
      }
      if (!work.referenceId && !work.localPaperId) {
        errors.push(`${workLabel} must link to either referenceId or localPaperId`);
      }
    });
  });

  return errors;
}

export function learningGuideSearchText(guide) {
  if (!guide || typeof guide !== "object") return "";
  const parts = [
    guide.badge,
    guide.originSummary,
    guide.compositionNote,
    ...(guide.computeRubric || []).flatMap((item) => [item.tier, item.benchmark, item.examples]),
    ...(guide.trackGroups || []).flatMap((group) => [group.label, group.share, group.summary]),
    ...(guide.tracks || []).flatMap((track) => [
      track.title,
      track.computeTier,
      track.computeDetail,
      track.input,
      track.backbone,
      track.output,
      track.coreMechanism,
      track.utility,
      track.openProblem,
      ...(track.representativeWorks || []).flatMap((work) => [work.name, work.venue, work.mechanism])
    ])
  ];
  return parts.filter(Boolean).join(" ");
}
