# 更新论文简报说明

这个目录是论文简报的内容源。日常更新简报时，主要改这里，不需要直接改构建产物里的 HTML。

## 文件放哪里

```text
content/
  README.md                 # 当前说明文件
  idea-center.json          # 方向审计、前沿证据与可验证 Idea
  idea-explorations/        # 日期化的研究候选、首项实验与独立投入建议
  review-center.json        # 综述中心说明与写作范式
  research-landscape.json   # 首页全库趋势、热点和科研建议
  reviews/
    direction-id.json       # 每个长期方向一份持续更新的综述
  digest-audits/
    YYYY-MM-DD.json         # 每期真实查询、候选去向和独立复核记录
  digests/
    YYYY-MM-DD.md           # 每期简报索引
  papers/
    paper-id.md             # 每篇论文的详细报告
config/
  research-interests.json   # 长期研究兴趣配置
```

注意：不要把说明文档或草稿 Markdown 放进 `content/digests/` 或 `content/papers/`，这两个目录下的每个 `.md` 都会被构建脚本当成正式内容读取。

历史已收录论文统一维护在：

```text
content/reported-papers.md
```

生成新简报前必须先按 arXiv ID 或论文标题查这个文件。已经出现过的论文不要再次放进新简报；如果新论文入选，需要同步新增一行。

## 一次更新的流程

开始写正式简报前，先按 [写作与发布要求](templates/publication-checklist.md) 确认窗口、分工、复核和上线条件，再使用下列模板：

```text
content/templates/idea-exploration-template.md
content/templates/paper-report-template.md
content/templates/paper-selection-rubric.md
content/templates/digest-template.md
```

论文详细报告保留八章结构，章内按实际机制和证据组织，不要求相同句式。筛选时优先保留和 `config/research-interests.json` 明确匹配、来源可核验、实验有闭环或真实数据支撑、能形成后续讨论的问题导向论文。单篇详细报告必须放入至少 2 张论文原图、官方项目图或 arXiv source/PDF 提取图，并在正文里解释图片支撑的结论。

自 `config/content-quality.json` 的 `digests.auditRequiredFrom` 起，每期检索还必须保存 `content/digest-audits/YYYY-MM-DD.json`。此前简报作为遗留内容保留，不补造当时并未执行的检索账本。简报里的检索数量不得只写在叙述中：查询端点、参数、每族结果 ID、规范化候选、排除理由和最终去向都要能从审计文件复算。扫描窗口与论文提交日期分开记录，出版状态和代码/数据仓库的实际可用性在入选后再次核验。

查询端点按实际调用记录。工具搜索可写 `web.run.search_query` 并保存查询串和返回结果，不猜测其背后的搜索引擎 URL；ARIS 助手使用的 `http://export.arxiv.org/api/query` 也保留原值。其他网络端点使用 HTTPS。本地筛查官方目录时保留目录来源 URL，并在参数中记录快照、筛查规则和分页信息。

作者单位必须从论文 PDF 首页、arXiv source、项目页或会议页面核验后填写。不要使用“作者单位见论文 PDF”“unknown”“not confirmed”这类占位。arXiv API 通常没有 affiliations；如果 API 没给单位，需要继续查 PDF/source。

1. 为每篇入选论文新建一个文件：

```text
content/papers/<paper-id>.md
```

`paper-id` 用英文小写、数字和连字符，例如：

```text
content/papers/example-world-model.md
```

2. 在论文文件开头写 JSON frontmatter，下面正文写详细报告：

```md
---
{
  "id": "example-world-model",
  "tag": "world-models",
  "tags": ["world-models", "end-to-end-autonomous-driving"],
  "title": "示例：World Models for Autonomous Driving",
  "source": "arXiv / project page",
  "authors": ["First Author", "Second Author"],
  "affiliations": ["University A", "Lab B"],
  "comment": "两句话以内说明论文内容简介、应用场景或为什么值得读。"
}
---

```

正文请完整复制 [深读版固定模板](templates/paper-report-template.md) 的八章骨架，按其中的写作任务完成分析。可对照 [DA-WAM 样例](papers/da-wam-decision-aligned-world-model.md) 检查公式解释、实验表格、相关工作差异和最小验证计划。此处只保留 frontmatter 示例，避免维护两份不同的正文模板。

行文先交代问题、方法和结果，再在相关结论旁说明实验条件与限制。用具体事实代替笼统否定，例如“论文未报告推理延迟，部署成本仍需实测”；同一段不反复使用“本报告认为”“本次未复现”。保留公式、负结果和协议差异，区分作者结论与后续研究建议。

八章规定的是阅读顺序，不是要求每篇重复同一组句式。“作者主张／我的判断”可以通过自然段中的归属与依据说明；未下载、未运行等工作记录集中到末章。短评、定位、图解、实验解释和跟进计划各自补充信息，不反复复述整篇摘要。逐段判断是否值得修改，不按词频或固定字数比例压缩。

纯文案校订不刷新检索或实质复核日期。逐页记录保留或改写的范围与文件指纹，由未参与撰写的审阅者检查含义是否变化；事实纠正另附一手来源。历史检索记录、评审意见和 Idea 判定保留原文。

字段说明：

- `id`：必须和文件名一致，不带 `.md`。
- `tag`：主方向，必须来自 `config/research-interests.json` 里的某个 `id`。
- 方向更名只改配置的 `displayLabel` 和当前范围说明，保留 `id`、稳定的 `label` 以及历史记录。页面、搜索、Idea 与生成提示使用展示名；邮件去重仍使用稳定名，避免纯改名重发历史简报。新邮件正文使用当前展示名。
- `tags`：可选数组，用于跨方向论文；数组里的每个 id 都必须来自 `config/research-interests.json`。如果省略，构建脚本会退回使用 `tag`。
- `title`：论文标题。
- `source`：抓取来源，例如 `arXiv`、`OpenReview`、`CVF`、`project page`。
- `source` 中多个 URL 用空格或 ` / ` 分隔；中文分号、句号不要紧贴 URL，避免它们和后面的说明被解析进链接。
- `authors` / `affiliations`：作者和单位数组。
- `affiliations`：必须是已核验的真实单位，不能写占位。单位来自 arXiv source/PDF 时按论文作者区块原文归并即可。
- `comment`：首页卡片上显示的短评。
- `revisionOf`：可选，仅用于保留原报告并新增人工修订版。修订版文件可以复用同一篇论文的标题和 arXiv ID，但必须指向原始论文 `id`，且不写入去重台账。

图片要求：

- 每篇论文报告至少 2 张官方图片。
- 优先使用 arXiv HTML、论文项目页或会议页面上的图片 URL。
- 如果没有可直接引用的 HTML 图，从官方 PDF/source 提取图片到 `public/assets/papers/<paper-id>-figure-1.png`，并在论文详情页中用 `../../assets/papers/<paper-id>-figure-1.png` 引用。
- 不要用无来源截图、二次摘要站图片或和论文不对应的占位图。

去重要求：

- 新论文的 arXiv ID 不能已经出现在 `content/reported-papers.md`。
- 新论文标题不能和 `content/papers/` 里已有报告标题等价或只做轻微改写。
- 同一篇论文只能出现在一个简报里；跨方向展示请用单个报告文件的 `tags` 数组，不要复制成多个 paper id。
- 若是为了对照保留的修订版，文件名建议使用 `<paper-id>-gpt.md`，并在 frontmatter 中设置 `revisionOf`。

3. 新建或更新当期简报文件：

```text
content/digests/YYYY-MM-DD.md
```

例如：

```text
content/digests/2026-05-18.md
```

简报文件只负责组织本期内容：

第一节用一段短导读交代本期问题，详细论文对照和讨论放在后续二级章节。页面会将论文列表放在导读之后，把检索、筛选和历史可靠性说明收进末尾的展开区；原 Markdown 与搜索内容保持完整。每篇论文只在主方向显示完整条目，其他标签提供跳转链接。作者与单位可在条目内展开，论文详情页继续直接显示。

来源按钮的显示名称由 `sourceDisplayLabel` 单独映射，例如“会议页”“评审页”“仓库”；不要为了调整按钮文字而修改正式来源分类或发表状态。

```md
---
{
  "id": "2026-05-18",
  "date": "2026-05-18",
  "displayDate": "2026-05-18 (optional-label)",
  "title": "本期简报标题",
  "summary": "用一两句话概括本期内容。",
  "keywords": ["世界模型", "车路协同", "三维重建"],
  "papers": [
    "example-world-model",
    "example-roadside-perception"
  ],
  "notes": []
}
---

这里可以写给组内同学看的本期补充说明。
```

字段说明：

- `id`：必须和文件名一致。常规日报使用 `YYYY-MM-DD`；同日期对照版可使用 `YYYY-MM-DD-gpt` 这类后缀。
- `date`：必须是文件名开头的 `YYYY-MM-DD` 日期；左侧目录会按日期倒序显示，最新一期在最上方。
- `displayDate`：可选，仅用于页面显示，例如标记测试来源；不要用它替代 `id` / `date`。
- `visibility`：可选，默认 `public`。仅用于保留历史质量对照的测试简报可设为 `audit`；它不会进入公开简报导航、搜索和研究态势统计。
- `keywords`：显示在左侧目录里的几个核心关键词，保持简短。
- `papers`：本期包含的论文 `id` 列表，必须能在 `content/papers/` 里找到对应文件。
- `notes`：可留空数组；页面右侧评论区会显示这里的种子笔记。

4. 如果需要新增长期方向，改：

```text
config/research-interests.json
```

这里是给后续自动抓取使用的长期兴趣配置。普通每周更新通常不需要改它。首页顶部的 tag 会根据当期 `papers` 自动生成，不需要手动维护固定筛选项。

5. 每次形成一批正式简报后，复核首页研究态势：

```text
content/research-landscape.json
```

这个文件只维护需要人工判断的内容：全库总判断、趋势解释、热点、可立项问题，以及每个长期方向的焦点、缺口和建议。方向论文数、全库覆盖率、最近三期与此前三期的变化、交叉论文数量由构建代码从 `content/papers/` 和 `content/digests/` 自动计算，不要手填。

更新时注意：

- `updatedAt` 改成实际复核日期。
- `trends` 解释跨期变化，避免把单篇论文写成领域趋势。
- `hotspots` 至少关联两个方向，交叉论文数会自动显示。
- `opportunities` 必须同时写研究问题、为什么现在、最小可行实验和主要风险。
- `directions` 必须覆盖 `config/research-interests.json` 中的全部方向；每个方向都要写最新趋势、现有不足、吸引人的 idea 标题、核心假设、可行方法、最小验证和相对已有工作的区别。
- 新增长期方向时要同步补充一套完整的方向 idea，不能只写“继续关注”或“建立 benchmark”这类泛化建议。
- 每条趋势、热点、立项机会和方向建议都必须提供 `evidencePaperIds`，引用 2–4 篇最直接的支撑论文，其中至少一篇来自最近 `analysisWindowIssues` 期；页面会展示论文入口，构建会校验引用、方向匹配和新鲜度。
- `updatedAt` 不能早于最新一期简报日期，否则构建会失败，避免首页继续展示已经过期的趋势判断。
- 页面统计反映本内容库的筛选结果，不代表完整领域计量，正文中不要把它外推为全体论文发表趋势。

6. 需要探索可立项 Idea 时，更新：

```text
content/idea-center.json
content/idea-explorations/<YYYY-MM-DD>.json
content/idea-audits/*.json
content/templates/idea-exploration-template.md
```

研究态势总结方向变化；Idea 中心进一步提出方法与可区分的实验。新轮次按 `config/idea-exploration-workflow.json#currentExplorationPolicy` 和写作模板执行，使用本库作为种子，同时补查外部近邻与相邻领域。

当前轮次要求：

- 通过 `currentExplorationId` 引用日期化文件，覆盖全部配置方向；先讲具体方法，再说明假设、最近邻差分、实现和实验。
- 使用独立生成结果拓展解法空间，机械合并重复项，保留原始候选。不设淘汰数量配额；需要自行实现、已有相邻工作或尚无实验结果，都不足以直接否定一项研究。
- 由未参与检索和撰写的评审者给出 `pilot`、`develop`、`park` 及理由。它们表示研究投入建议，不能写成实验通过或历史正式盲评通过。
- 每项首试记录数据、强基线、指标、统计单位、预算，以及正、负和不确定结果分别怎样改变下一步。尚未运行的状态明确保留。
- 来源按规范身份去重，本库与外部身份分别标记；正式页与 arXiv 版本变化应实际核查。最终内容复核绑定当前快照，历史文件和意见不回写。
- 展示当前方案，详细比较与历史记录可展开；保留旧锚点、搜索与完整打印。

以下是历史正式盲评记录的核验契约，不用于自动淘汰新探索候选：

- 本站已总结论文只能作为检索种子，不得当作相关工作的全集。
- `directions` 必须覆盖全部长期方向；未完成审计的方向使用 `planned`，完成候选池和盲评后使用 `reviewed`。`reviewed` 不等于存在通过候选。
- 每轮候选池单独存入 `content/idea-audits/`，记录真实查询、范围理由、执行时间、结果计数、canonical-ID 样本或可复现元数据、来源尝试、去重一手来源、固定版本资产、候选 ledger、shortlist 和逐项淘汰原因；同一方向的多轮候选池通过 `candidatePoolPaths` 引用并按 canonical ID 去重展示。
- 每个候选池还要有一份 `selectionReportPaths` 指向的独立筛选报告。筛选者只能看到去掉历史 shortlist、dossier 和评分的冻结候选输入，逐项给出保留或淘汰理由，并以 `candidatePoolSnapshotFingerprint` 绑定候选池内容。
- shortlist 必须展开为独立 dossier，并由 `candidateRefs` 引用 dossier 与原始 reviewer 报告；页面摘要不能代替这些 artifact。
- 每个 Idea 引用 4–7 篇最直接的一手论文，并写清每篇证据具体支持或限制什么；本库论文与外部证据使用互斥 provenance 标记。
- 每个 Idea 都要有可证伪假设、最小实验、定量成功标准和停止条件；不能只写方法愿景。
- 检索、独立筛选、dossier 写作和盲评角色必须分离，身份在整个中心范围内互斥。评估者独立给出五个维度及总体的 1–10 分，评估提示不得泄露发布分或其他评估结果。
- 任一已提交评审出现未达到发布分的项时，候选标记为提前淘汰并停止未启动视角；只有此前评审均满足发布分时才继续补齐五个 lens。发布候选必须有完整五视角且各项和总体均达到配置中的发布分。
- dossier 必须记录冻结时间，每份盲评必须保存并匹配 `dossierSnapshotFingerprint`；评审时间不得早于冻结时间。七个方向收口后必须由未参与前序检索、筛选或评审的独立 agent 做一次全局复核，并绑定中心及逐方向 artifact 快照；低分、淘汰和无通过结果都应如实公开。
- 日期随实际检索或复核更新；历史日期不随新简报机械推进。

7. 需要维护方向综述时，更新：

```text
content/review-center.json
content/reviews/<direction-id>.json
```

综述中心面向“一个方向已经知道什么、证据在哪里、还缺什么”组织内容，而不是把本站论文卡片重新排列一遍。`content/reviews/` 必须恰好覆盖 `config/research-interests.json` 中的全部长期方向；文件名、正文 `id` 和方向 id 必须一致。

综述章节按领域的技术关系组织，不固定章数或开篇套路。`structureVersion: 2` 的每节包含 `id/title/body/referenceIds/covers`；`covers` 合计覆盖 scope、evolution、taxonomy、evidence、challenges、outlook 六个编辑维度。相同方法尽量在一个论证位置展开，保留公式、比较条件和重要负结果。摘要交代文章角度，正文解释机制，不强制章导语与结尾清单。旧章节、问题和结尾片段通过 `legacyAnchors` 指向对应新章，历史锚点登记见 `config/review-anchors.json`。

每节 `referenceIds` 对应正文引用、阅读入口或图表依据；未展开的保留文献放在 `additionalReferenceIds`，在完整书目中标为延伸阅读。原创综合图使用 `figures` 记录 URL、真实尺寸、来源 reference IDs 与 SHA-256；图文件变化会使校验失败，必须重新检查并绑定。图用于解释关系，表用于对齐条件，不设统一数量。作者及独立审阅者都需打开实际图片。纯编辑调整保留历史检索和实质复核日期，另存当前语料与改写审核记录。参考文献同时覆盖本库报告和站外重要论文：

- 本库论文填写 `localPaperId`，标题必须与对应论文报告完全一致；页面会派生“本库已报告”标记并跳转本站详情。
- 站外论文不填写 `localPaperId`，使用 DOI、会议、期刊或 arXiv 的 HTTPS 一手链接；页面会派生“外部文献”标记并直达原文。
- 不要手填来源布尔值。本库状态以 `localPaperId` 为唯一依据；论文日后入库时补上该字段即可自动切换状态。
- 每方向至少 10 篇参考文献，并同时包含本库论文、外部论文、基础工作、近期工作、正式发表成果和至少一篇 `survey` 或 `tutorial`；具体阈值以 `config/literature-review-workflow.json` 为准。
- 数量阈值只是最低检查。每次实质更新还要对照互补的成熟与近期综述，检查方法源头、关键转折及基准是否遗漏；阅读分类与引用章节，再回到原论文核对。正文引入范围时给出有用途说明的综述阅读顺序，技术章节吸收补全的脉络。
- 每篇开头用 `surveyReading` 提供近期综述阅读入口，默认取核对年份及之前两年，优先选择相关且已有引用积累的综述；新发表的论文可作为前沿补充，不能仅凭新日期称为高引用。每条写清适合阅读的内容，按正式在线发表日期（会议用会议发表日期；预印本用首次发布日期）倒序排列，版本修订日期不用于抬高排序。无法核实正式在线日时，使用一手来源确认的卷期日期并标为“卷期”，保留年/月精度，不猜日。较早的经典综述继续留在正文和参考文献中。保存一手日期来源、正式版与 arXiv 入口、OpenAlex 精确匹配的 work ID、引用数及核对日期；聚合器数据与一手作者或日期冲突时以一手来源为准。
- 推荐阅读是有单独日期的编辑书目，`surveyReading` 的数据纳入整篇指纹和独立复核，检索与筛选证据另存本轮 `docs/` 目录。新增推荐不冒充整篇重新检索：未重新核对的正文 `reviewedAt`、历史查询、来源计数和方法引用维持原状。若新综述改变正文判断或补入正文引用，则按完整综述更新流程核对相关论断和候选台账。
- `searchAudit.foundationsAudit` 保存 `surveyAnchors`（已有/前沿综述、实际阅读章节、用途与覆盖范围）、`milestones`、逐分支 `coverage`、可追溯的 `citationTrace` 和 `limitations`。领域较新或缺少匹配综述时，用 `surveyGap` 记录实际查询、已检查的一手链接及具体缺口，避免为了数量贴上“经典”标签。
- `publicationType` 只使用 `survey`、`tutorial`、`method`、`benchmark`、`dataset`、`standard`、`position`。
- `publicationStatus` 只使用 `peer-reviewed`、`accepted`、`workshop`、`workshop-accepted`、`preprint`、`technical-report`、`standard` 或 `dataset`。`peer-reviewed` 与 `workshop` 必须已有可核验的正式出版页；仅确认录用但正式页尚未发布时分别使用 `accepted` 或 `workshop-accepted`，并保留预印本证据边界。
- 已录用论文若同时存在正式出版页与 arXiv，`url` 应指向正式出版页。有正式 DOI 时优先使用 `doi:<id>` 作为 `canonicalId`，并在 `links` 显式加入 arXiv；没有正式 DOI 时可保留 `arxiv:<id>`，页面会自动派生 arXiv 入口。代码、项目页或其他一手入口也放入 `links: [{ "label": "...", "url": "https://..." }]`。
- `sourceFamily` 必须来自工作流允许的来源族，并记录实际用于核验的主来源，不要把搜索引擎摘要当作来源。
- 外部引用若与本库论文的规范化标题或 arXiv ID 重合会校验失败，防止同一论文被错误标成两种来源。
- `reviewedAt` 和 `searchWindow` 必须记录真实复核时间与检索范围；综述不应为了追平简报日期而虚假刷新。
- 更新前必须运行 `npm run review:preflight`，并用 `npm run review:prompt -- <direction-id>` 生成该方向的统一检索提示。提示会强制读取本机已安装的 ARIS `research-lit`、`comm-lit-review`（通信方向）和 `citation-audit` 技能。
- 每个方向必须维护可重算的 `searchAudit`：每个配置查询族恰好对应一条 `queryRuns`，保存实际查询串、族对应说明、来源、执行日期、筛入去重池的候选数、规范化 ID 样本以及 `retrieval` 中的端点、参数、排序和上限；本库宽泛检索还要分开保存 `rawHitCount`、`screenedOutCount` 和 `screeningNote`，不得把 `rg` 命中文件数当成候选数。命中且带当前方向标签的规范化论文必须完整写入 `localCandidateDisposition.candidateLocalPaperIds`，并落到最终引用或有理由的 `deferredGroups`；`retainedCanonicalIds` 必须与参考文献完全一致，站外 `excludedCandidates` 必须逐条保存一手链接、排除代码和理由。
- `sourceAttempts` 必须逐一记录本库、arXiv、正式出版源、Semantic Scholar、OpenAlex 和官方项目页的真实检索状态与采纳数。`acceptedCount` 只统计最终纳入且以该来源族核验的引用，必须与 `references[].sourceFamily` 逐源一致；聚合器只用于发现和元数据交叉核对，来源不可用时标为 `limited`，不能虚报覆盖。
- 去重键固定为 DOI、arXiv ID、正式 venue ID 和规范化标题，并在比较前统一做 Unicode 规范化、去空白和大小写折叠。计数只保留 `searchAudit.counts`；不得同时维护 `candidateCount` 等旧字段。自工作流配置的 `candidateLedgerRequiredFrom` 起，还必须逐篇保存主 canonical ID、`included` / `excluded` / `deferred` 去向、所属 `queryFamilies` 和跨查询族 `occurrences`；DOI、arXiv 与 venue 别名先归并到同一主记录，使每族 `resultCount`、候选总数和去重总数都能由台账重算。
- 检索分片只负责扩大覆盖，最终结论必须经过未参与撰写的独立复核；复核完成前保持 `independentReview.status: "pending"`，不得机械改为通过。通过后必须记录当前综述内容的 `snapshotFingerprint`，之后任何正文、引用或检索审计修改都会使旧通过记录失效。
- 每条参考文献必须记录 `authors`、`publicationStatus`、`canonicalId`、`supports` 和 `limitation`；不得把搜索结果摘要或二手解读当作论文证据。
- 每次终审必须逐项执行 `content/templates/review-quality-checklist.md`，尤其核对查询族错位、Workshop 状态和实物/实车实验的访问权限、平台尺度、环境及重复次数。
- `config/literature-review-workflow.json` 定义最低覆盖与动态更新期限，构建校验会阻止来源过窄、基础/近期文献失衡或证据元数据不完整的综述发布。

## 本地检查

方向阅读页由已发布简报自动归组，包含主方向和相关方向的公开论文，并沿用原始收录期号。`content/direction-reading.json` 只保存需要编辑判断的变化摘要、对照理由和可选跟进，`issueId` 指向这些判断对应的简报；后续发刊不自动把旧判断改成新一期结论。读者反馈入口是公开 GitHub Issue 表单，本机笔记不会发送给编辑。

目录初筛可运行 `npm run discover:screen -- --input records.json --output screen.json --seed YYYY-MM-DD`。输入为含 `canonicalId`、`title`、可选 `abstract`/`summary` 和可选类别的数组，也可用 `{ "records": [...] }` 包装。初筛默认对应 10 个核心 arXiv 类别（`cs.RO, cs.CV, cs.AI, cs.LG, cs.MA, cs.CR, cs.SE, eess.IV, eess.SY, eess.SP`），将宽泛规则、当前方向配置关键词/种子查询与自动驾驶核心基准锚点在标题与摘要上取并集；输出保留匹配理由和未命中抽查样本。此命令不接受论文、不改历史审计，后续仍按筛选规则阅读原文。

更新完内容后，按发布要求运行：

```bash
npm run review:preflight
npm run validate
npm test
TZ=UTC GITHUB_ACTIONS=true npm run build
```

其中构建会：

- 检查 Markdown frontmatter 是否是合法 JSON。
- 检查简报引用的论文 id 是否存在。
- 检查论文 `tag` / `tags` 是否存在于 `config/research-interests.json`。
- 检查 digest 日期是否是 `YYYY-MM-DD`，且 `id`、文件名和 `date` 一致。
- 检查 arXiv ID、论文标题和 digest 引用是否重复。
- 检查 `content/reported-papers.md` 是否和当前内容一致。
- 检查论文 frontmatter 的作者、单位、关键词、notes 等 UI 依赖字段类型。
- 检查新论文是否缺少图片，或是否使用“作者单位见论文 PDF”等占位单位。
- 检查常见 arXiv HTML 图片路径错误。
- 检查首页研究态势是否覆盖全部方向，tags 和证据论文是否有效，并确保至少引用一篇近期论文。
- 检查当前 Idea 探索是否覆盖全部方向、使用一手证据、完成独立内容复核并区分计划与结果；历史正式盲评分数继续按原始记录复算。
- 重新生成 `dist/` 里的静态页面。

本地预览可以用：

```bash
npm run dev
```

或者直接打开：

```text
dist/index.html
```

## 发布到 GitHub Pages

确认独立复核、本地验证和浏览器检查完成后，核对并提交本期修改的具体文件，再推送到 `main`。不要用整目录暂存顺带提交本地配置或无关改动。仓库使用 GitHub Actions 部署 GitHub Pages；`dist/` 及旧的页面构建产物不入库。

推送后核对最终提交的完整 SHA 与成功的 Pages 工作流一致，再检查新增报告、修改综述、搜索 JSON/gzip、原图及 CSS。保存部署和线上核验回执；只有推送成功或本地构建成功时，不能写“已上线”。每次简报更新均须按 [通知要求](templates/publication-checklist.md#邮件通知) 向当前订阅者发送一次 BCC 邮件，无需再次确认；仅当用户当次明确要求不发时跳过。部署与通知都完成后，才算完成整期发布。

Actions 页面：

```text
https://github.com/CrazyShout/paper-digest/actions
```

线上地址：

```text
https://crazyshout.github.io/paper-digest/
```

## 常见错误

- `references missing paper`：简报里的 `papers` 写了不存在的论文 `id`。
- `references missing tag`：论文里的 `tag` 或 `tags` 不在 `config/research-interests.json`。
- `invalid JSON frontmatter`：开头 `---` 中间的 JSON 有多余逗号、缺引号或数组格式错误。
- `duplicate arXiv id` / `duplicate paper title`：候选论文已经收录过，需要换论文。
- `appears in multiple digests`：同一篇论文被放进多个简报，应该只保留第一次收录。
- `reported-papers.md ... expected`：去重台账没有同步更新。
- `must use verified affiliations`：论文单位仍是占位，需要从 PDF/source/项目页核验后填写。
- `must include at least one official figure image`：论文报告缺少官方图片，需要补 arXiv HTML/项目页图片，或从官方 PDF/source 提取到 `public/assets/papers/`。
- 页面没更新：先看 GitHub Actions 是否完成，再强制刷新浏览器缓存。
