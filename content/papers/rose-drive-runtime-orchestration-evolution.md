---
{
  "id": "rose-drive-runtime-orchestration-evolution",
  "tag": "agentic-driving",
  "tags": [
    "agentic-driving",
    "end-to-end-autonomous-driving",
    "autonomous-driving-testing"
  ],
  "title": "ROSE-Drive: Runtime Orchestration and System Evolution for Autonomous Driving",
  "source": "arXiv:2611.30438v1 (2026-11-23) | https://arxiv.org/abs/2611.30438 (code not publicly linked as of 2026-11-30)",
  "authors": [
    "Qihang Huang",
    "Zhidong Wang",
    "Zirui Li",
    "YuJie Yan",
    "Jingsong Liang",
    "Shiyu Fang",
    "Collister Chua",
    "Zhan Chen",
    "Chen Lv"
  ],
  "affiliations": [
    "Nanyang Technological University",
    "Tongji University"
  ],
  "comment": "提出冻结底盘模型与多通道运行时编排框架 ROSE-Drive，以蒸馏 Qwen3-VL-2B 异步调度四类显式驾驶技能并按导航/横向/纵向分通道接管与 RSS 就绪/监督交接，在 Bench2Drive、Fail2Drive 和保留集 Longest6 上显著拉升 AutoMoT、SimLingo、TransFuser++ 闭环分并跳过逾七成大模型调用，但存在系统级相机—激光雷达（camera–LiDAR）感知增强与 VLM 周期尾延迟。"
}
---

## 一句话定位

`ROSE-Drive` 不再要求端到端驾驶模型或 VLA 靠重训吞下全部长尾场景，而是把它们置于一个可演化的三通道（导航、横向、纵向）运行时编排层中：由冻结的蒸馏 `Qwen3-VL-2B` 异步判定场景语义并触发带契约的显式技能，执行完后经 RSS 安全间隔监控交还给原模型。在不微调任何主干规划权重的前提下，该系统将 AutoMoT 在 Bench2Drive v0.0.3 的 Driving Score 从 `89.68` 推到 `97.71`（SR `75.45% -> 92.73%`），在未见过的 Longest6 36 条长路线上经过三阶段技能演进把 AutoMoT DS 从 `25` 提升至 `52`（同时跳过 `71.5%` 模型调用）；需注意在 SimLingo 系统级评测中引入了相机—LiDAR 感知模块，且周期性 VLM 调用会拉高 p90 尾延迟，目前尚未公开代码。

## 论文要解决的问题

### 问题与假设

近年来，端到端驾驶模型（如 TransFuser++）与 VLA 规划器（如 SimLingo、AutoMoT）在常规路线中表现迅速提升，但面对分布外障碍物、复杂施工占道、多规则复合路口和长程路线时，仍频发局部失误。如果每次暴露出新长尾失效都依赖采集数据并重新训练整个端到端权重，不仅周期长、成本高，还极易引发灾难性遗忘。

然而，把传统规则安全盾直接粗暴盖在端到端模型上面同样行不通：论文消融实验显示，整车一刀切接管（whole-vehicle takeover）或用固定规则直接替代主干模型会割裂连续轨迹、诱发频繁交接震荡（62 路线子集上整车接管仅 `84.47` DS / `66.13%` SR，纯规则替代更跌至 `71.83` DS / `43.55%` SR）。ROSE-Drive 的核心假设是：不同驾驶风险往往只影响部分自由度（例如只需横向微绕静态施工区，纵向速度仍可交给或受控于原模型），只要用显式技能契约定义“谁拥有哪个控制通道、何时退出以及交接前如何做短期安全试探”，就能在完全冻结底盘模型权重的前提下通过增量扩展技能库实现持续系统演进。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| AutoMoT（2026，[arXiv:2603.14851](https://arxiv.org/abs/2603.14851)） | 采用异步 Mixture-of-Transformers 统一 VLM 与端到端轨迹规划，靠联合训练与异步推理提升驾驶表现。 | ROSE-Drive 不改变 AutoMoT 权重，而是将其作为可插拔底层模型纳入多通道运行时编排，在 Bench2Drive v0.0.3 将其 DS 从 `89.68` 提至 `97.71`。 |
| SimLingo（Renz et al., CVPR 2025，[arXiv:2503.09594](https://arxiv.org/abs/2503.09594)） | 纯视觉闭环 VLA，以 Action Dreaming 对齐语言指令与动作预测，依赖大规模闭环模仿学习数据。 | ROSE-Drive 以冻结技能编排包装 SimLingo，跳过 `71.3%` 模型调用并将 RTX 5090 中位延迟从 `521.3 ms` 降至 `103.2 ms`（但引入了相机—LiDAR 感知模块用于技能执行）。 |
| AutoAgent0（[本站报告](../autoagent0-runtime-recovery/)，arXiv:2610.18866） | 为闭环驾驶构建智能体运行时恢复机制，在检测到卡死或异常后介入恢复。 | ROSE-Drive 将运行时控制细化为 `nav/lat/lon` 三通道非抢占式所有权、带契约的四族显式技能与最长 `2 s` 的 RSS 监督试运行交接，并系统评估了多阶段离线技能演进。 |
| BridgeDrive（ICLR 2026，[arXiv:2509.23589](https://arxiv.org/abs/2509.23589)） | 采用扩散桥策略直接生成多模态闭环轨迹，改善端到端分布覆盖。 | ROSE-Drive 作为外置运行时层同样可叠加于 BridgeDrive，在 Fail2Drive 分布外基准上将其平均 DS 从 `86.8` 提至 `90.3`（SR `85.0% -> 96.5%`）。 |

## 方法和系统设计

### 输入输出与流程

ROSE-Drive 在每个仿真控制步接收环视/前视图像与底层感知状态（障碍物、车道线、信号灯与路由），由四大组件协同运转：

- **轻量异步语义编排器（Orchestrator）**：基于蒸馏后的 `Qwen3-VL-2B`（LoRA rank `64`，输入 4 帧 `512x256` 前视图像，每隔 5 个控制步异步推理一次；在初始驾驶适配之后，从包含 `4,000` 条 SimLingo 辅助 VQA 样本在内的 `116,903` 条数据集中采样训练 `1,200` 步、有效 batch size `16`，此后全程冻结）。它不直接输出方向盘或油门，而是识别当前交通结构关系并从技能库选择合适技能。
- **契约化四族显式技能库**：每个技能携带五元组契约 $K_i = (\Omega_i, W_i, \kappa_i, d_i, h_i)$（Section 3.3 Eq. 1 与 Appendix C.2：适用条件 $\Omega_i$、占用通道子集 $W_i \subseteq \mathcal{W}$、输出生成 $\kappa_i$、任务完成条件 $d_i$ 与交接就绪条件 $h_i$），覆盖四大族：**交通交互动态规划（Traffic interaction DP）**、**障碍绕行二次规划（Obstacle passage QP）**、**交规遵循（Rule compliance）**与**路径引导（Route guidance）**。
- **三通道非抢占仲裁、RSS 就绪检查与监督交接**：控制空间被拆为三个独立通道 $\mathcal{W} = \{\mathsf{nav}, \mathsf{lat}, \mathsf{lon}\}$。仲裁器分别维护每个通道的当前所有权 $\alpha_t(c)$ 与实际输出源 $s_t(c)$，实行非抢占式持有直至技能完成或遇更高安全事件；技能退出交还控制权给冻结模型分两步——首先满足交接就绪门控 $h_i$（其中交通交互技能在进入试运行**之前**即用 RSS 纵向安全间隔同时检查前车与后车间距，Appendix D.3 Eq. S6），通过就绪检查后再进入最长 `2 s` 的**监督模型试运行（monitored model trial）**，核查底层模型能否产生前向进展或符合交通情境的合理等待，确认无误后才正式释放所有权。
- **自适应模型调用调度与离线系统演进**：当某一通道已有活跃技能持控、结果可复用或无刷新必要时，调度门控跳过底层大模型前向计算；面对新评测集暴露出的长尾失效，论文明确记录由离线编程智能体（Codex `gpt-6-sol` 与 Claude `Opus 5.5`，Section 3.7 / Appendix E.1）协同分析执行日志并向技能库增补/修订显式技能（不重新训练底盘模型与 VLM），实现逐阶段系统演进（Stage 1 -> Stage 2 -> Stage 3）。

以“双向单车道遇前方施工障碍”为例：异步 VLM 识别占道关系后，激活 Obstacle passage QP 技能并只接管 $\mathsf{lat}$ 与必要的 $\mathsf{lon}$ 通道，绕行完成回到本车道并通过就绪门控后进入最长 `2 s` 的监督试运行窗口，确认冻结底层模型恢复稳定推进后才平稳释放控制权。

### 关键公式与直觉

**自适应模型触发门控（论文 Section 3.6，Eq. 5）**：为了避免在技能接管期间空转昂贵的底层端到端/VLA 模型，ROSE-Drive 定义了逐帧调用开关 $a_t \in \{0, 1\}$：

$$
a_t = \eta_t^{\mathrm{refresh}} \lor \neg\left(\eta_t^{\mathrm{hold}} \lor \eta_t^{\mathrm{reuse}} \lor \eta_t^{\mathrm{plan}}\right)
$$

其中 $\eta_t^{\mathrm{refresh}}$ 表示强制刷新信号（如进入监督试运行交接窗口或环境突变），$\eta_t^{\mathrm{hold}}$ 表示当前由技能持续持有关键通道、$\eta_t^{\mathrm{reuse}}$ 表示上一周期的规划输出在当前步仍有效可复用、$\eta_t^{\mathrm{plan}}$ 表示由显式局部规划器（DP/QP）接管轨迹计算。只有当需要强制刷新、或不存在任何持控/复用/显式规划覆盖时，系统才调用底层神经网络模型。正是这一门控使系统在 Longest6 上跳过了 `71.5%`（AutoMoT）与 `71.3%`（SimLingo）的模型调用。

**交接前 RSS 纵向安全间隔就绪门控（论文 Appendix D.3，Eq. S6）**：对于交通交互类技能，在进入最长 `2 s` 监督试运行**之前**的交接就绪判定阶段，系统用物理可验证的 RSS 安全间距阈值 $\delta(v_r, v_f)$ 同时审查前方间距 $\delta(v_{\mathrm{ego}}, v_{\mathrm{lead}})$ 与后方间距 $\delta(v_{\mathrm{follower}}, v_{\mathrm{ego}})$：

$$
\delta(v_r, v_f) = \left[ v_r \rho + \frac{1}{2} a \rho^2 + \frac{(v_r + \rho a)^2}{2 b_r} - \frac{v_f^2}{2 b_f} \right]_+
$$

其中 $v_r, v_f$ 分别为后车与前车速度，参数固定为反应时间 $\rho = 0.6\text{ s}$、最大加速 $a = 2\text{ m/s}^2$、后车舒适制动 $b_r = 4\text{ m/s}^2$、前车最大制动 $b_f = 6\text{ m/s}^2$，$[x]_+ = \max(x, 0)$。只有当前后纵向间距同时满足 RSS 就绪条件、且随后的最长 `2 s` 监督试运行确认底层模型能合理前向行驶或合规等待时，系统才会正式交回控制权，避免直接硬交接（direct handover）导致的瞬时追尾或摇摆。

### 训练与推理

ROSE-Drive 唯一训练的神经网络组件是用于语义编排的 `Qwen3-VL-2B`（LoRA rank `64`，在初始驾驶适配后从包含 `4,000` 条 SimLingo 辅助 VQA 样本在内的 `116,903` 条数据集中采样训练 `1,200` 步，有效 batch size `16`）；所有底层端到端驾驶模型（AutoMoT、SimLingo、TransFuser++、BridgeDrive）以及训练后的编排器在全部评测与三阶段演进过程中均保持参数冻结。推理延迟在单张 RTX 5090 回放评测下测得：对重量级 SimLingo，中位步长延迟由 `521.3 ms` 大幅降至 `103.2 ms`（均值 `539.0 -> 280.9 ms`），但周期性 VLM 异步/刷新步把 p90 延迟从 `660 ms` 拉高到 `840 ms`；对本身更快的 AutoMoT，中位延迟从 `171.3 ms` 降至 `107.2 ms`，而均值略升（`138.9 -> 155.2 ms`）、p90 由 `180 ms` 升至 `340 ms`。论文截至 `2026-11-30` 未提供公开代码或权重链接。

## 关键图与可视化结果

![Figure 2：ROSE-Drive 系统级运行时编排与离线演进框架](../../assets/papers/rose-drive-runtime-orchestration-evolution-figure-1.png)

原论文 Figure 2（`figures/fig2_framework.pdf`）采用左—右分区布局：左侧大框展示 **System-level orchestration** 主链路（依次为信息提取 `Information extraction`、共享物理状态 `Shared physical state`、内含 `Qwen3-VL-2B` 与三项支柱的编排器 `Orchestrator`、感知/决策/控制三大适配套具 `Perception/Decision/Control harnesses`，以及动作合成与安全滤波器 `Action composition + safety filter`）；右上角展示 **Offline evolution** 离线演进闭环（基于失败日志迭代更新套具/技能而不触碰主干模型权重）；右下角连接 **Driving environment** 仿真闭环。关于四族技能契约、三通道仲裁与 RSS 就绪门控的细粒度机制详见正文与附录。

![Figure 4：保留集 Longest6 三阶段演进性能变化](../../assets/papers/rose-drive-runtime-orchestration-evolution-figure-2.png)

原论文 Figure 4（`figures/longest6_evolution.pdf`）展示了完全保留未见过的 36 条长路线基准（Longest6）上，随 Stage 1 -> Stage 2 -> Stage 3 增量补充显式技能后，冻结的 AutoMoT 与 SimLingo 在 Driving Score 与 Route Completion 上的阶梯式跃升（AutoMoT DS `25 -> 36 -> 44 -> 52`、RC `70% -> 71% -> 83% -> 91%`；SimLingo DS `22 -> 36 -> 39 -> 47`、RC `70% -> 73% -> 80% -> 84%`）。该图说明在复杂长程路由上，把长尾失误沉淀为可组合的显式技能库，能持续推高多个不同底盘模型的上限。

## 实验结论与证据

### 设置与指标

论文在三大 CARLA 闭环基准与专项消融上检验通用性与系统演进能力：
- **Bench2Drive v0.0.3 与 v0.0.4**：官方 220 条交互短路线，同时评估 AutoMoT、SimLingo 与 TransFuser++ 三个不同范式的底盘模型，报告 Driving Score（DS，$\uparrow$）与 Success Rate（SR，$\uparrow$，%）。
- **Fail2Drive**：专门检验分布外泛化（新场景与极端故障）的闭环基准，评估 AutoMoT、SimLingo 与 BridgeDrive，报告平均 DS 与 SR。
- **Longest6（36 条保留长路线）**：检验在完全冻结底盘模型与编排器权重下，仅靠三阶段技能库增量演进的泛化表现，报告 DS、RC（%）与模型调用跳过率。
- **62 路线子集消融**：剥离通道粒度、编排方式与监督交接机制，对比整车接管、纯规则替代、决策树编排与直接硬交接。

### 主要结果与比较

| 评测设置与原表位置 | 方法/配置 | 关键指标及单位 | 比较条件与边界 |
| --- | --- | ---: | --- |
| Bench2Drive v0.0.3（主表） | AutoMoT → **+ ROSE-Drive** | DS `89.68 → 97.71` / SR `75.45% → 92.73%` | 冻结 AutoMoT，DS `+8.03`，SR `+17.28 pp` |
| Bench2Drive v0.0.3（主表） | SimLingo → **+ ROSE-Drive** | DS `85.07 → 95.20` / SR `67.27% → 89.09%` | 系统级引入相机—LiDAR（TransFuser++）感知用于技能执行，并非纯单视觉对比 |
| Bench2Drive v0.0.3（主表） | TransFuser++ → **+ ROSE-Drive** | DS `84.21 → 96.09` / SR `67.27% → 90.00%` | 相同相机—LiDAR 传感器条件，DS `+11.88` |
| Bench2Drive v0.0.4（主表） | AutoMoT / SimLingo / TransFuser++ → **+ ROSE-Drive** | DS `84.32→97.66` / `86.55→94.89` / `86.52→94.27` | AutoMoT SR 亦由 `66.36%` 升至 `93.18%` |
| Fail2Drive 平均（分布外主表） | AutoMoT / SimLingo / BridgeDrive → **+ ROSE-Drive** | DS `74.8→87.4` / `77.2→87.3` / `86.8→90.3` | SR 分别从 `64.0 / 67.2 / 85.0%` 升至 `89.0 / 92.0 / 96.5%` |
| Longest6（36 路线演进） | AutoMoT（基线→S1→S2→S3） | DS `25 → 36 → 44 → 52`；RC `70 → 71 → 83 → 91%` | 跳过 `71.5%` 模型调用；底盘与 VLM 全程冻结 |
| Longest6（36 路线演进） | SimLingo（基线→S1→S2→S3） | DS `22 → 36 → 39 → 47`；RC `70 → 73 → 80 → 84%` | 跳过 `71.3%` 模型调用；底盘与 VLM 全程冻结 |
| 62 路线机制消融 | Full / Direct handover / Decision-tree / Whole-vehicle / Rule-only | DS `99.77 / 95.20 / 92.11 / 84.47 / 71.83` | SR 对应 `96.77% / 88.71% / 80.65% / 66.13% / 43.55%` |

### 消融与证据边界

- **为什么不是简单套个规则壳**：62 路线消融最能说明问题——去掉学习底盘、纯用规则替代仅得 `71.83` DS（`43.55%` SR）；保留底盘但用整车一刀切接管升至 `84.47` DS（`66.13%` SR）；改用分通道编排但以决策树替代 VLM 得 `92.11` DS（`80.65%` SR）；保留 VLM 与分通道但去掉监督交接（直接硬切）为 `95.20` DS（`88.71%` SR）；全部机制协同才达到 `99.77` DS（`96.77%` SR）。每一层（分通道所有权、VLM 场景编排、RSS 就绪与监督试运行交接）都贡献了清晰可分离的闭环增益。
- **开发集与留出路由拆解及感知边界（Appendix E.4 Table S7）**：须留意 Bench2Drive v0.0.3（82 开发 / 138 留出）、v0.0.4（60 开发 / 160 留出）与 Fail2Drive（68 开发 / 132 留出）主表合并了用于离线技能修订的开发路由与留出路由：在 v0.0.3 留出路由上 AutoMoT 单模型已达 `97.63` DS / `93.48%` SR（+ROSE-Drive `97.91` / `93.48%`，`+0.29` DS），更实质的留出收益体现在 v0.0.4 留出集（`87.16 -> 98.43`）、Fail2Drive 留出集（`79.46 -> 91.75`）、冻结跨模型迁移及完全未见的 Longest6。此外，SimLingo 与 BridgeDrive 在系统级接入了共享的 PDM-Lite TransFuser++ 相机—LiDAR 感知套具（且部分单模型基线引自已发表数值），因此 SimLingo 的大幅跃升（`85.07 -> 95.20`）同时包含编排增益与多传感器几何感知增益；同传感器条件下的 TransFuser++（`84.21 -> 96.09`）与 AutoMoT 留出提升仍印证了编排架构本身的独立价值。
- **计算开销的两面性**：虽然自适应门控跳过七成以上底盘模型调用并大幅压低中位延迟（SimLingo `521.3 -> 103.2 ms`），但 VLM 周期性推理引发了明显的尾延迟尖峰（SimLingo p90 `660 -> 840 ms`，AutoMoT p90 `180 -> 340 ms`）。若未来部署到严格硬实时控制回路，必须评估该尾延迟对紧急场景反应的影响（可对照本站往期 [SWIFT](../swift-asynchronous-world-action-driving/) 关于闭环时延超过 `500 ms` 导致性能骤降的实证）。

## 应用场景与启发

ROSE-Drive 为自动驾驶工程团队提供了一套清晰的系统架构模板：**不要强迫单一端到端大模型同时承担常规驾驶流畅性与罕见交规/障碍硬兜底，而应将其视为多通道运行时中的一个可被按需调度、受契约约束的策略组件**。尤其在需要快速修复路测暴露的长尾问题（例如新型施工区围挡或特殊路口让行逻辑）时，通过增补带契约的局部 DP/QP 技能并配以 RSS 监督交接，可以在不冒着重训回归风险的情况下实现小时级/天级系统演进。

结合本期另一篇 [Commit2Drive](../commit2drive-language-commitments-vla/)，两条路线形成了有趣互补：Commit2Drive 从模型内部打通“语言承诺与动作执行的一致性”并允许外部规则直接下发承诺给动作专家；ROSE-Drive 则从模型外部按 `nav/lat/lon` 通道编排显式技能并管理平滑交接。将两者的接口打通（让外部编排器既可接管通道也可直接向可顺从的 VLA 动作专家下发参数化承诺）是值得进一步考察的方向。

## 局限与阅读风险

- **技能工程成本与离线迭代演进**：Longest6 上从 Stage 1 到 Stage 3 的演进依赖对失败日志的分析并由离线编程智能体（Codex `gpt-6-sol` 与 Claude `Opus 5.5`）及工程审核修订显式技能，尚非在线闭环全自动自演化；技能库规模膨胀后的契约冲突维护成本尚未在百级技能规模下检验。
- **VLM 尾延迟风险**：尽管中位延迟下降，p90 延迟显著上升（AutoMoT 达 `340 ms`，SimLingo 达 `840 ms`），且论文基于仿真步长回放而非真实异步超时丢帧环境测得。
- **感知依赖与纯仿真边界**：显式 DP/QP 技能与 RSS 交接高度依赖上游障碍物与车道几何感知精度；所有评测均基于 CARLA 仿真基准（Bench2Drive、Fail2Drive、Longest6），未在真实道路或带显著感知噪声/漏检的环境下验证。
- **资源未公开**：截至 `2026-11-30`，未见公开代码、技能契约实现或蒸馏后的 `Qwen3-VL-2B` 编排器权重。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-11-30`）**：论文 `arXiv:2611.30438v1` 全文及 LaTeX 源码可访问；代码、技能库实现、蒸馏数据集与编排器权重均未公开。
- **最小实验**：前置条件为在 Bench2Drive 上部署一个开源底盘模型（如 TransFuser++ 或 SimLingo）；先不训练 VLM，只实现三通道非抢占仲裁（$\mathsf{nav}, \mathsf{lat}, \mathsf{lon}$）+ 1 个障碍绕行 QP 技能 + 最长 `2 s` 的 RSS 监督试运行交接，对比“直接硬交接”与“整车接管”在 Bench2Drive 施工/障碍子集上的碰撞率与接管震荡次数，同时注入实测级异步推理延迟（`340 ms` / `840 ms` p90）观察闭环退化。
- **成功信号**：分通道接管 + RSS 监督交接在障碍子集上相对直接硬交接与整车接管均显著提升 SR 并减少交接处碰撞，且在引入 `300+ ms` VLM 异步推理延迟后仍保持净正向 DS 增益。
- **停止/转向条件**：若真实异步尾延迟或上游感知误检导致频繁错误触发技能或反复卡在试运行交接期，则应将高频安全判定进一步下沉到毫秒级确定性模块，仅让 VLM 处理低频高层意图调度。

### 来源与核验记录

- 依据版本：`arXiv:2611.30438v1`（2026-11-23 提交），核验日期 `2026-11-30`。
- 全文核验范围：完整 LaTeX 源码与 PDF 全文（含架构、Section 3.3 Eq. 1 技能契约五元组、Section 3.6 Eq. 5 自适应门控、Appendix D.3 Eq. S6 RSS 参数、Bench2Drive v0.0.3/v0.0.4、Fail2Drive、Appendix E.4 Table S7 留出拆解、Longest6 三阶段演进、62 路线消融及 RTX 5090 延迟分位统计）；已逐张打开核验 `public/assets/papers/rose-drive-runtime-orchestration-evolution-figure-1.png`（原 Figure 2）与 `figure-2.png`（原 Figure 4）。
- 相关工作一手入口：AutoMoT [arXiv:2603.14851](https://arxiv.org/abs/2603.14851)、SimLingo [arXiv:2503.09594](https://arxiv.org/abs/2503.09594)、BridgeDrive [arXiv:2509.23589](https://arxiv.org/abs/2509.23589)、Fail2Drive [arXiv:2604.08535](https://arxiv.org/abs/2604.08535)、AutoAgent0（本站已有全文报告）。
- 未执行部分：因代码与编排器权重未公开，本次未执行仿真复现或延迟实测。
