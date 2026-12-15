import React, { useMemo, useState } from "react";
import GaussianSplatLab from "./GaussianSplatLab.jsx";

const TIER_CLASS = {
  "低": "tier-low",
  "较低": "tier-rel-low",
  "中等": "tier-medium",
  "较高": "tier-rel-high",
  "极高": "tier-extreme"
};

export default function ReviewLearningGuide({ guide, base = "/", referenceNumbers = {} }) {
  const [selectedGroup, setSelectedGroup] = useState("all");
  const [selectedTier, setSelectedTier] = useState("all");
  const [selectedGlossaryGroup, setSelectedGlossaryGroup] = useState("all");

  const groupMap = useMemo(
    () => new Map((guide?.trackGroups || []).map((g) => [g.id, g])),
    [guide]
  );

  if (!guide) return null;

  const tracks = guide.tracks || [];
  const filteredTracks = tracks.filter((track) => {
    const matchGroup = selectedGroup === "all" || track.group === selectedGroup;
    const matchTier = selectedTier === "all" || track.computeTier === selectedTier;
    return matchGroup && matchTier;
  });

  function workHref(work) {
    if (work.localPaperId) {
      const normalizedBase = base.endsWith("/") ? base : `${base}/`;
      return `${normalizedBase}papers/${work.localPaperId}/`;
    }
    if (work.referenceId) {
      return `#reference-${work.referenceId}`;
    }
    return "#references";
  }

  return (
    <section className="review-learning-guide" id="learning-guide" aria-labelledby="learning-guide-title">
      <header className="review-guide-header">
        <div className="review-guide-title-row">
          <span className="review-guide-badge">{guide.badge}</span>
          <span className="review-guide-composition">{guide.compositionNote}</span>
        </div>
        <h2 id="learning-guide-title">零基础导学、工程底座与算力选型全景</h2>
        <p className="review-guide-origin">{guide.originSummary}</p>
      </header>

      {guide.interactiveLab === "gaussian-splatting" && <GaussianSplatLab />}

      {Array.isArray(guide.readingPaths) && guide.readingPaths.length > 0 && (
        <div className="review-reading-paths" aria-label="推荐阅读路线">
          {guide.readingPaths.map((pathItem) => (
            <div key={pathItem.audience} className="review-reading-path-card">
              <p className="review-reading-path-audience">{pathItem.audience}</p>
              <p className="review-reading-path-desc">{pathItem.recommendation}</p>
              <a className="review-reading-path-cta" href={pathItem.targetAnchor}>
                {pathItem.ctaLabel}
              </a>
            </div>
          ))}
        </div>
      )}

      {Array.isArray(guide.glossary) && guide.glossary.length > 0 && (
        <details className="reading-disclosure review-glossary" id="term-glossary" open>
          <summary>高频专有名词“人话”速查词典（读正文前先花 2 分钟扫清术语障碍）</summary>
          <div className="review-filter-row review-glossary-tabs" role="group" aria-label="按模块筛选术语">
            <button
              type="button"
              className={`review-filter-chip${selectedGlossaryGroup === "all" ? " is-active" : ""}`}
              onClick={() => setSelectedGlossaryGroup("all")}
            >
              全部核心术语（{guide.glossary.reduce((s, g) => s + (g.items?.length || 0), 0)}）
            </button>
            {guide.glossary.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`review-filter-chip${selectedGlossaryGroup === g.id ? " is-active" : ""}`}
                onClick={() => setSelectedGlossaryGroup(g.id)}
              >
                {g.label}（{g.items?.length || 0}）
              </button>
            ))}
          </div>
          <div className="review-glossary-groups">
            {guide.glossary.map((g) => {
              const showGroup = selectedGlossaryGroup === "all" || selectedGlossaryGroup === g.id;
              return (
                <div
                  key={g.id}
                  className={`review-glossary-group${showGroup ? "" : " is-filtered-out"}`}
                >
                  <h4 className="review-glossary-group-title">{g.label}</h4>
                  <div className="review-glossary-grid">
                    {(g.items || []).map((entry) => (
                      <article key={entry.term} className="review-glossary-card">
                        <h5>{entry.term}</h5>
                        <p className="review-glossary-plain">
                          <strong>人话翻译：</strong>{entry.plainMeaning}
                        </p>
                        <p className="review-glossary-role">
                          <strong>干啥用的：</strong>{entry.roleInSystem}
                        </p>
                      </article>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      )}

      <details className="reading-disclosure review-compute-rubric" open>
        <summary>五档算力评估标尺（以「单卡 1 天内跑完一次完整实验 = 较低」为锚点）</summary>
        <div className="review-rubric-grid">
          {(guide.computeRubric || []).map((item) => (
            <div key={item.tier} className="review-rubric-item">
              <div className="review-rubric-head">
                <span className={`compute-tier-pill ${TIER_CLASS[item.tier] || ""}`}>
                  算力：{item.tier}
                </span>
                <span className="review-rubric-bench">{item.benchmark}</span>
              </div>
              <p>{item.examples}</p>
            </div>
          ))}
        </div>
      </details>

      <div className="review-tracks-block" id="track-matrix">
        <div className="review-tracks-toolbar">
          <div className="review-tracks-heading">
            <h3>主流研究方向工程选型卡片（{filteredTracks.length} / {tracks.length}）</h3>
            <p>逐方向对齐输入输出、基础 Backbone、核心算子、代表作做法与未解问题。</p>
          </div>

          <div className="review-tracks-filters" aria-label="筛选研究方向">
            <div className="review-filter-row" role="group" aria-label="按板块筛选">
              <button
                type="button"
                className={`review-filter-chip${selectedGroup === "all" ? " is-active" : ""}`}
                onClick={() => setSelectedGroup("all")}
              >
                全部板块
              </button>
              {(guide.trackGroups || []).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`review-filter-chip${selectedGroup === g.id ? " is-active" : ""}`}
                  onClick={() => setSelectedGroup(g.id)}
                >
                  {g.label}（{g.share}）
                </button>
              ))}
            </div>

            <div className="review-filter-row" role="group" aria-label="按算力档位筛选">
              <button
                type="button"
                className={`review-filter-chip${selectedTier === "all" ? " is-active" : ""}`}
                onClick={() => setSelectedTier("all")}
              >
                全部算力
              </button>
              {(guide.computeRubric || []).map((item) => (
                <button
                  key={item.tier}
                  type="button"
                  className={`review-filter-chip${selectedTier === item.tier ? " is-active" : ""}`}
                  onClick={() => setSelectedTier(item.tier)}
                >
                  {item.tier}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="review-track-list">
          {tracks.map((track) => {
            const visible = filteredTracks.includes(track);
            const group = groupMap.get(track.group);
            return (
              <article
                key={track.id}
                id={`track-${track.id}`}
                className={`review-track-card${visible ? "" : " is-filtered-out"}`}
              >
                <header className="review-track-head">
                  <div className="review-track-meta">
                    {group && <span className="review-track-group">{group.label}</span>}
                    <span className={`compute-tier-pill ${TIER_CLASS[track.computeTier] || ""}`}>
                      算力要求：{track.computeTier}
                    </span>
                    <span className="review-track-compute-detail">{track.computeDetail}</span>
                    {track.sectionAnchor && (
                      <a className="review-track-section-link" href={track.sectionAnchor}>
                        跳转正文详解 →
                      </a>
                    )}
                  </div>
                  <h4>{track.title}</h4>
                </header>

                <dl className="review-track-io-grid">
                  <div>
                    <dt>输入 (Input)</dt>
                    <dd>{track.input}</dd>
                  </div>
                  <div>
                    <dt>基础 Backbone 与核心算子</dt>
                    <dd>{track.backbone}</dd>
                  </div>
                  <div>
                    <dt>输出 (Output)</dt>
                    <dd>{track.output}</dd>
                  </div>
                </dl>

                <div className="review-track-body">
                  <p><strong>核心做法：</strong>{track.coreMechanism}</p>
                  <p><strong>解决什么问题 / 有啥用：</strong>{track.utility}</p>
                </div>

                <div className="review-track-works">
                  <p className="review-track-subhead">代表作与关键机制拆解：</p>
                  <ul>
                    {(track.representativeWorks || []).map((work) => {
                      const refNum = work.referenceId ? referenceNumbers[work.referenceId] : null;
                      return (
                        <li key={`${track.id}-${work.name}`}>
                          <a href={workHref(work)}>
                            <strong>{work.name}</strong>
                          </a>
                          <span className="review-work-venue">
                            {" "}（{work.venue}
                            {work.localPaperId ? " · 本站精读" : ""}
                            {refNum ? ` · [${refNum}]` : ""}）
                          </span>
                          ：<span>{work.mechanism}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <p className="review-track-blindspot">
                  <strong>尚未做好 / 值得切入的真问题：</strong>{track.openProblem}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
