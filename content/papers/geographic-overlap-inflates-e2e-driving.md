---
{
  "id": "geographic-overlap-inflates-e2e-driving",
  "tag": "autonomous-driving-testing",
  "tags": [
    "autonomous-driving-testing",
    "end-to-end-autonomous-driving"
  ],
  "title": "Don't Test Where You Trained: Geographic Overlap Inflates End-to-End Driving Scores",
  "source": "arXiv:2611.28177v1 (2026-11-20) | https://arxiv.org/abs/2611.28177 (geo split release promised in paper; repository URL not included in v1 text as of 2026-11-30)",
  "authors": [
    "Willi Poh",
    "Kevin Rösch",
    "Christoph Stiller"
  ],
  "affiliations": [
    "Karlsruhe Institute of Technology",
    "FZI Research Center for Information Technology"
  ],
  "comment": "揭露主流端到端基准 NAVSIMv1 中高达 89.6% 的测试场景距离训练场景不足 4 米，构建地理互斥划分与同场景未见评测（NSIT），证实 DiffusionDrive、LTF 与无地图任务的 DrivoR 均存在 3.4–6.1 PDMS 虚高并集中于训练车驶过地点、连移除地图损失也无法消除记忆，但暂未检验 NAVSIMv2 第二阶段重渲染场景。"
}
---

## 一句话定位

这篇来自 KIT 与 FZI 的评测审计论文揭开了端到端自动驾驶最常用基准 `NAVSIMv1` 的隐性数据泄漏：官方 `navtest` 中 **`89.6%` 的测试场景位于某条训练轨迹 `4 m` 以内**（与验证集亦重叠 `80.4%`）。作者据此构建了重叠率仅 `0.20%` 的地理互斥划分（geo split），并在两者均未训练过的同一批 `7,941` 个场景（NSIT）上展开对照：所有带传感器的规划器——DiffusionDrive（`-6.1`）、Latent TransFuser（`-3.8`）乃至**完全没有辅助建图任务和显式 BEV 的 DrivoR（`-3.4`）**——得分全线滑坡，远超无传感器基线 Ego-MLP（`-1.5`），且差距几乎完全集中在原划分训练车驶过的路段；在 nuScenes 上，SparseDrive 的地理划分同样导致建图精度暴跌 `59%`、碰撞率由 `0.08%` 飙升至 `0.79%`。论文声明将公开划分文件，但 v1 正文暂未附具体仓库 URL，且未评测 NAVSIMv2 第二阶段高斯重渲染场景。

## 论文要解决的问题

### 问题与假设

在在线高精建图领域，StreamMapNet（Yuan et al.）与 Lilja et al.（2024）早已证明 nuScenes 与 Argoverse 2 官方划分存在严重地理重叠，迫使全社区重置建图榜单。但在端到端轨迹规划基准上，业界一直存在两种侥幸心理：一是认为规划基准最终只对轨迹打分而非地图像素打分；二是近期 Löwens et al.（2026，“Driving on Memory”）在 NAVSIM 去掉匹兹堡训练数据后，发现 DrivoR 在两阶段 `navhard`（第二阶段含偏离原轨迹的重渲染视图）上未明显掉分，从而推断“地点记忆不太可能是端到端规划性能的主因”。

本文直接向这一乐观结论发起实证挑战：作者先测出 NAVSIMv1 官方划分的 `navtest` 有 `89.6%` 落在 `navtrain` 场景 `4 m` 半径内、`navval` 与 `navtrain` 重叠亦达 `83.8%`。即便端到端模型不输出地图、甚至不带辅助地图损失，只要视觉输入能认出某个曾在训练集经过的路口、环岛或落客区，网络依然可以靠“背住这个地点的路形与开法”拿到虚高 PDMS（Predictive Driver Model Score）。因此，必须建立兼顾四座城市与稀有场景（环岛、落客区、左右手交通）的地理互斥划分，并设计严格控制测试集成分差异的同场景对照协议，才能区分“真泛化”与“背地图”。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| Lilja et al.（CVPR 2024，[arXiv:2312.06420](https://arxiv.org/abs/2312.06420)） | 系统揭露 nuScenes 与 Argoverse 2 在线建图划分的地理泄漏并提出 nuScenes 地理互斥划分，使 MapTRv2 与 StreamMapNet 掉分逾半。 | 本文将地理泄漏审计从在线建图推进到端到端规划核心基准 NAVSIMv1，同时把 nuScenes 地理划分引入完整端到端规划器 SparseDrive，证实地图记忆失灵会直接传导为轨迹碰撞率飙升。 |
| Driving on Memory（Löwens et al., 2026，[arXiv:2608.31029](https://arxiv.org/abs/2608.31029)） | 在 NAVSIM 训练集中移除匹兹堡后，观测到 DrivoR 在两阶段 `navhard`（含第二阶段重渲染）上未掉分，认为地点记忆影响有限。 | 本文复现匹兹堡留出实验并测录真实日志段（`navtest` 与 `navhard` 一阶段）：DiffusionDrive 与 LTF 在匹兹堡猛跌约 `11` PDMS 与 `19.4 / 15.9` EPDMS，证明在实录场景下地点记忆是巨大的得分膨胀源（第二阶段重渲染影响仍留待检验）。 |
| DiffusionDrive（Liao et al., CVPR 2025，[arXiv:2411.15139](https://arxiv.org/abs/2411.15139)） | 基于相机—LiDAR TransFuser 骨干与截断扩散规划头，带辅助 BEV 建图任务，是 NAVSIMv1 代表强基线。 | 作为核心被测对象，其在同场景 NSIT 上因地理去重猛跌 `6.1` PDMS、零分场景翻倍（`5.4% -> 10.6%`），且去掉辅助地图损失后差距依然高达 `5.5` 点。 |
| DrivoR（Kirby et al., 2026，文中引用 `drivor`） | 仅用四路相机、无辅助地图监督与无显式 BEV 的 NAVSIM 榜单领先模型。 | 证明即便彻底去掉显式地图表征与地图损失，模型依然会隐式记忆训练地点（NSIT 掉 `3.4` PDMS，训练车驶过处净效应 `+3.6` PDMS）。 |

## 方法和系统设计

### 输入输出与流程

本文是一篇严密的基准诊断与实证协议工作，核心方法由三部分组成：

- **NAVSIMv1 地理互斥划分（Geo Split）**：按整块地理多边形把四座城市（新加坡、波士顿、匹兹堡、拉斯维加斯）的道路划入互不相交的 `train / val / test` 区域，保持接近原版的规模比例（$r_{\text{train}}:r_{\text{val}}:r_{\text{test}} = 0.74:0.16:0.11$，实际场景数 `83,945 / 15,521 / 15,227`，对比原版 `85,109 / 18,179 / 12,146`），同时确保每座城市及路口、高速、环岛、转向、落客区在三个子集中均有分布。改造后，`test` 与 `train` 的 `4 m` 空间重叠由 **`89.6%` 骤降至 `0.20%`**，`test` 与 `val` 重叠由 `80.4%` 降至 `0.08%`（仅剩极少数多边形边界 4 m 擦边样本）。该划分直接复用于共享底图的 NAVSIMv2 与 nuPlan。
- **双协议无偏对照（OVG 与 NSIT）**：若只让原版模型测原版 `navtest`、地理模型测地理 `test`（称为 OVG，Original vs. Geo），两个测试集的城市比例和难度本就不同（地理测试集拉斯维加斯占 `55.6%` vs 原版 `33.5%`）。因此作者构造了核心对照集 **NSIT（Never Seen In Training，共 `7,941` 个样本）**——全部位于两套划分中至少一套的测试集、且**两个模型均未在训练阶段见过该样本**（原版模型仅可能在别的训练行程里经过同一地点，地理模型从未去过该地点）。另保留两套划分共同验证集的 `3,859` 个场景做额外复核。
- **因果归因拆解（训练行程效应 + 传感器对照 + 损失消融）**：将 `7,941` 个 NSIT 场景按“原版训练集是否有同向（航向差 $\le 15^\circ$）车次在 `5 m` 内驶过该处”分为**有训练行程组（`6,769` 场景）**与**无训练行程组（`1,172` 场景）**，定义二者的 PDMS 差值之差为**训练行程效应（training-drive effect）**；引入仅用自车状态与历史轨迹、完全无视觉感知的 **Ego-MLP** 作为不可能“认出地点”的阴性对照，剔除训练集城市分布差异的混杂影响；并按整条驾驶行程做 `2,000` 次区块自助法（drive-level bootstrap）计算 95% 置信区间，避免同行程相邻帧相关性夸大显著性。

### 关键公式与直觉

**训练行程因果分离统计量（论文 Section 4.2 & Table `tab:R16_full`）**：对于任意模型，在 NSIT 同场景集上定义原版与地理版得分差 $\Delta_{\text{split}}(x) = \text{PDMS}_{\text{orig}}(x) - \text{PDMS}_{\text{geo}}(x)$，并按该场景是否存在原版同向训练行程（距离 $\le 5\text{ m}$、航向差 $\le 15^\circ$）划分为集合 $\mathcal{S}_{\text{vis}}$（$n=6,769$）与 $\mathcal{S}_{\text{unvis}}$（$n=1,172$），则净地点记忆效应为：

$$
\Delta_{\text{drive}} = \mathbb{E}_{x \in \mathcal{S}_{\text{vis}}}\left[\Delta_{\text{split}}(x)\right] - \mathbb{E}_{x \in \mathcal{S}_{\text{unvis}}}\left[\Delta_{\text{split}}(x)\right]
$$

直觉极度锋利：如果原版划分真的教出了更强的通用驾驶能力，那么在原版训练集**没驶过**的地方（$\mathcal{S}_{\text{unvis}}$），原版模型也应当大幅领先地理模型，从而 $\Delta_{\text{drive}} \approx 0$；反之，如果领先只出现在训练车**曾经开过**的地方（$\mathcal{S}_{\text{vis}}$），而在未驶过处二者打平甚至持平于零，那这部分增益就不是泛化能力，而是纯粹的“认路记忆”。附录 Figure `fig:app_gap_distance` 进一步按到最近训练行程的距离分段，显示差距在 `2 m` 内最大、超过 `5 m` 后与零一致，直接支撑了 `5 m` 阈值设定。

### 训练与推理

NAVSIMv1 实验覆盖四款模型：DiffusionDrive 与 Latent TransFuser（LTF）在两套划分上各跑 **3 个随机种子**（共计 9 组种子配对检验稳健性），DrivoR 与 Ego-MLP 各跑 1 个种子；辅助地图损失消融在 seed 0 上对比有无地图损失；nuScenes 上沿用 Lilja et al. 地理划分（并切分跨界场景、剔除短于 2 帧片段）评估模块化端到端模型 SparseDrive。

## 关键图与可视化结果

![Figure 1：拉斯维加斯 NAVSIMv1 测试场景中的相机盲区“背地图”实证](../../assets/papers/geographic-overlap-inflates-e2e-driving-figure-1.png)

原论文 Figure 1（`sec/fig/ch1_teaser`）是一张极具说服力的“抓现行”案例图：从上往下依次是 (a) 拉斯维加斯某测试场景的当前相机输入；(b) 原版划分训练的 LTF 竟然在**所有相机都完全看不见的阴影斜线区（洋红圈）里精准画出了一条额外支路**；(c) 轨迹叠加图揭晓答案——原版训练集蓝线曾反复驶过这条支路；(d) 换用地理互斥划分训练的 LTF 后，盲区幻觉彻底消失，模型只预测相机真正能看见的路面。因为 LTF 仅输入当前单帧（无历史记忆），它在不可见区凭空画出准确道路只能归因于训练数据地理泄漏。

![Figure 3：NSIT 上冲出路面深度与最近障碍物距离的“训练行程效应”对照](../../assets/papers/geographic-overlap-inflates-e2e-driving-figure-2.png)

原论文 Figure 3（`sec/fig/nsit_combined`）把地理版相对原版的失效增量拆成两条曲线：实线代表原版训练车去过的地方（$n=6,769$），虚线代表没去过的地方（$n=1,172$），左列 (a) 为冲出可行驶区深度 $>d$ 的比例差，右列 (b) 为与最近物体间距 $\le d$ 的比例差。一眼可见：在无训练行程的地点（虚线），DiffusionDrive 与 DrivoR 均贴近零线，LTF 甚至略偏负值（$d=0$ 处约 `-2.5 pp`，与下文新加坡 10 条同车行程的 `-2.8` PDMS 反超一致，原版并不比地理版开得更好）；一旦到了训练车驶过的地方（实线），三款传感器模型立刻拉出显著正差距（冲出路面净增量 DiffusionDrive `+3.7 pp [1.6, 5.9]`、LTF `+4.7 pp [2.4, 7.1]`、DrivoR `+1.8 pp [0.3, 3.6]`），而无法认路的无传感器 Ego-MLP 两条曲线完全重合（`-0.3 pp [-2.7, 2.2]`）。

## 实验结论与证据

### 设置与指标

- **NAVSIMv1**：主评测指标为 **PDMS（0–100，$\uparrow$）**，并拆解为 PDMS $=0$ 彻底失败占比、剩余场景均分及五类失效原因贡献（冲出道路 $<0.5\text{ m}$ / $\ge 0.5\text{ m}$、路内碰撞、仅 TTC 违规、进度损失）；对 DiffusionDrive 与 LTF 额外评估 BEV 预测地图在可见/不可见区（全图 `65%` 不可见）的道路、人行道与车道中心线 IoU。
- **匹兹堡留出复核**：去除全部匹兹堡训练样本（保留 `77,269 / 85,109` 帧），同时测 NAVSIMv1 `navtest`（PDMS）与 NAVSIMv2 `navhard` 第一阶段实录 450 场景（EPDMS，非反应式交通）。
- **nuScenes**：按地理划分对比 SparseDrive 的检测、跟踪、向量建图 AP（%）、预测与开环规划 L2（m）和碰撞率 CR（%）。

### 主要结果与比较

| 评测设置与原表位置 | 方法/配置 | 关键指标及单位 | 比较条件与边界 |
| --- | --- | ---: | --- |
| NAVSIMv1 NSIT 同场景（Table `tab:R02-03` & `tab:R10`） | DiffusionDrive（原版 → 地理版） | PDMS `87.45 → 81.39`（**`-6.1`**）；PDMS=0 `5.4% → 10.6%` | 3 种子均值；OVG 下 `87.7 → 85.6`（`-2.1`） |
| NAVSIMv1 NSIT 同场景（Table `tab:R02-03` & `tab:R10`） | LTF（原版 → 地理版） | PDMS `81.02 → 77.19`（**`-3.8`**）；PDMS=0 `12.1% → 15.1%` | 3 种子均值；OVG 下 `80.7 → 80.4`（`-0.3`） |
| NAVSIMv1 NSIT 同场景（Table `tab:R02-03` & `tab:R10`） | DrivoR（原版 → 地理版） | PDMS `93.16 → 89.72`（**`-3.4`**）；PDMS=0 `2.7% → 5.5%` | 单种子；无地图损失、无显式 BEV 依然显著虚高 |
| NAVSIMv1 NSIT 同场景（Table `tab:R02-03` & `tab:R10`） | Ego-MLP（无传感器阴性对照） | PDMS `64.34 → 62.82`（`-1.5`）；PDMS=0 `28.4% → 30.1%` | OVG 甚至反升 `+2.3`（因测试集成分不同） |
| 训练行程效应 $\Delta_{\text{drive}}$（Table `tab:R16_full`） | DDrive / LTF / DrivoR / Ego-MLP | **`+6.2`** / **`+7.7`** / **`+3.6`** / `+0.8` PDMS | 前三者 95% 置信区间均严格大于 0；Ego-MLP `[-1.5, 3.0]` 含零 |
| 盲区地图 IoU（65% 不可见区，Table `tab:R23`） | DiffusionDrive（原版 vs 地理版） | 道路 `0.654` vs `0.480`；中心线 `0.354` vs `0.097` | 原版在不可见区中心线 IoU（`0.354`）竟高于可见区（`0.324`）！ |
| 移除辅助地图损失（NSIT seed 0，Table `tab:R29`） | DiffusionDrive / LTF（有→无地图损失） | 差距 `+5.63 → +5.48` / `+3.45 → +5.81` PDMS | 拿掉地图损失无法消除地理记忆；LTF 差距反而再扩 `+2.4` |
| 匹兹堡留出（Table `tab:pittsburgh_holdout`） | DDrive / LTF / Ego-MLP（匹兹堡场景） | `navtest` `+10.8 / +10.6 / +3.3`；`navhard` S1 `+19.4 / +15.9 / +2.9` | 其他城市差距在 `navtest` 均 $<1$ PDMS（`+0.5 / +0.6 / +0.4`），但在 `navhard` S1 为 `+2.0 [0.2, 4.0]`（DDrive，显著）/ `+0.8`（LTF）/ `+2.3 [-0.1, 4.8]`（Ego-MLP）EPDMS；DDrive 在 `navtest` 因单次无效轨迹剔除 `24` 场景（含匹兹堡 `9` 个） |
| nuScenes（Table `tab:spdr`） | SparseDrive（原版 → 地理版） | 建图 mAP `55.1% → 22.3%`（**`-59%`**）；规划 CR `0.08% → 0.79%`；L2 `0.61 → 0.76 m` | 建图退化幅度与 MapTRv2（`-56%`）、StreamMapNet2D（`-58%`）一致，并直接拖垮规划安全 |

### 消融与证据边界

- **为什么分数下降且重塑模型间距**：拆解发现几乎全部虚高都来自彻底零分（PDMS $=0$）场景翻倍（DiffusionDrive `5.4% -> 10.6%`，DrivoR `2.7% -> 5.5%`），而非零分场景的均分变化最多仅 `1.4` 点；失效主因是冲出可行驶区（DiffusionDrive 深度冲出 $\ge 0.5\text{ m}$ 独占 `2.73 / 6.01` 分，DrivoR 浅度冲出 $<0.5\text{ m}$ 占 `1.76 / 3.44` 分）和路内碰撞（DiffusionDrive `+1.36`、LTF `+1.44`）。更值得注意的是，虽然四款模型排名未变，但**相对差距被剧烈改写**：DiffusionDrive 相对 LTF 的领先从 `6.4` 缩水至 `4.2` 分，而 DrivoR 相对 DiffusionDrive 的领先反而从 `5.7` 扩大到 `8.3` 分——这意味着原版榜单的增量中有相当一部分只是在比谁更擅长“背考场地图”。
- **跨城市、跨种子与验证集三重交叉稳健性**：所有 18 组（DiffusionDrive 与 LTF 各 $3\times 3$）跨种子配对全部呈正差距且有训练行程处恒高于无训练行程处；在新加坡、波士顿、匹兹堡三城内部（拉斯维加斯无训练行程仅 41 帧样本过少），除波士顿的 DrivoR（`+1.2 [-3.2, 5.0]`，置信区间含零）外，三款传感器模型均呈显著正效应（排除城市比例混杂）；在两划分共同验证集的 `3,859` 场景上复现相同结论（DiffusionDrive `+8.7`，LTF `+4.8`）。唯一反常点是无训练行程处地理版 LTF 反超 `-2.8` 分，作者查明该现象仅局限于新加坡约 10 条同一辆车的行程（剔除后归零为 `-0.2`）。
- **尚未检验的边界**：论文明确指出，NAVSIMv2 `navhard` 的第二阶段包含偏离原轨迹的高斯溅射重渲染场景（每场景需 1–2 小时重建，且仅支持纯相机），本次未对重渲染阶段运行地理划分评测，因此地点记忆在脱离原轨迹视角下的衰减程度仍是开放问题。

## 应用场景与启发

这篇论文应当成为所有使用 NAVSIMv1 或 nuScenes 评测端到端规划器的必读审计基准：**今后凡是在 NAVSIMv1 汇报 `1–3` 分 PDMS 榜单提升的方法，若未同步报告地理互斥划分成绩，读者都无法分辨它究竟提升了泛化规划能力，还是只是换了更能记住 4 米内历史路形的骨干或训练策略**。

更具深层启发的是“无地图监督依然背地点”的发现：无论是去掉辅助地图损失的 DiffusionDrive / LTF，还是压根没有显式地图的 DrivoR，都会通过视觉外观与动作监督隐式记下具体路口的开法。这提醒研究社区，修复端到端泛化不能靠取消地图辅助头（对 LTF 而言去掉地图损失反而削弱了正则化、使地理版再掉 `4.3` 分），而必须从评测划分本身强制地理隔离，并把空间外推/跨城留出列为标准验收项。

## 局限与阅读风险

- **NAVSIMv2 重渲染阶段未测**：受限于高斯重渲染每场景 1–2 小时的生成成本及相机限制，本文仅测了实录日志场景（NAVSIMv1 全量及 `navhard` 一阶段实录 450 场景），尚未直接验证偏离原轨迹的新视角合成是否能削弱或消除地点记忆。
- **仅测了四款 NAVSIM 模型与一款 nuScenes 模型**：虽然覆盖了 BEV 扩散、BEV 回归、无显式 BEV 的隐式视觉（DrivoR）及稀疏向量端到端（SparseDrive），但未涵盖近年来兴起的 VLA 驾驶大模型（例如基于强预训练 VLM 骨干的模型是否更易还是更不易过拟合具体街景）。
- **单种子模型与划分文件暂未附链**：DrivoR 与 Ego-MLP 仅训练单个种子（尽管按行程 bootstrap 的置信区间已足够紧）；截至 `2026-11-30`，v1 正文声明发布 geo split 但尚未写入公开下载 URL。
- **地理划分天然伴随城市占比变动**：按大区域整块划分导致地理测试集拉斯维加斯占比高于原版（`55.6%` vs `33.5%`），因此直接读 OVG 分数容易受测试集难度混淆，须始终结合 NSIT 或分城市切片解读。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-11-30`）**：论文 `arXiv:2611.28177v1` 全文、全表及四城地理多边形示意图（Figure 2 与附录 Figure A1）可访问；作者声明将释放 geo split 划分文件，但 v1 正文中尚未给出 GitHub/HuggingFace URL。
- **最小实验**：待作者公开 geo split 索引（或基于论文四城多边形与 nuPlan 坐标自建重叠率 $<0.5\%$ 的地理互斥索引）后，挑选一款近期端到端 VLA/WAM 强基线（例如 ReCogDrive 或基于预训练 VLM 的 NAVSIM 模型）分别在原版与地理版训练并在 NSIT 上测 PDMS 与训练行程效应 $\Delta_{\text{drive}}$，检验大规模视觉语言预训练是否减轻地点过拟合。
- **成功信号**：若新基准划分在自有训练管线上复现传感器模型 $\Delta_{\text{drive}} > +3$ PDMS、无传感器对照接近 0，且能在 VLA 模型上清晰区分“预训练先验泛化”与“微调地点记忆”。
- **停止/转向条件**：若在 NAVSIMv2 第二阶段离线重渲染评测中，地理互斥与原版模型的分差收窄至统计不显著区间，则需进一步对比“视角偏移重渲染”与“全新地理区域”各自拦截的失效类型差异。

### 来源与核验记录

- 依据版本：`arXiv:2611.28177v1`（2026-11-20 提交），核验日期 `2026-11-30`。
- 全文核验范围：完整 LaTeX 源码、正文与全部附录 Section A–I（含 Table `tab:city_composition`、`tab:evaluation_schemes`、`tab:R02-03`、`tab:R10`、`tab:R16`、`tab:R16_full`、`tab:R23`、`tab:R29`、`tab:R38`、`tab:spdr`、`tab:map_ablation`、`tab:pittsburgh_holdout`、`tab:seed_robustness`、`tab:valval`）；已逐张打开核验 `public/assets/papers/geographic-overlap-inflates-e2e-driving-figure-1.png`（原 Figure 1）与 `figure-2.png`（原 Figure 3）。
- 相关工作一手入口：Lilja et al. [arXiv:2312.06420](https://arxiv.org/abs/2312.06420)、StreamMapNet [arXiv:2308.12570](https://arxiv.org/abs/2308.12570)、DiffusionDrive [arXiv:2411.15139](https://arxiv.org/abs/2411.15139)、Driving on Memory [arXiv:2608.31029](https://arxiv.org/abs/2608.31029)。
- 未执行部分：因 geo split 文件链接尚未附于 v1 正文，本次未重新训练 NAVSIM 模型或复算 nuScenes 指标。
