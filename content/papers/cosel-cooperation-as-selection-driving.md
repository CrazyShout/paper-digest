---
{
  "id": "cosel-cooperation-as-selection-driving",
  "tag": "cooperative-autonomous-driving",
  "tags": [
    "cooperative-autonomous-driving",
    "end-to-end-autonomous-driving",
    "autonomous-driving-testing"
  ],
  "title": "CoSel: Cooperation as Selection for End-to-End Driving",
  "source": "arXiv:2611.30918v1 (2026-11-23) | https://arxiv.org/abs/2611.30918 (code not publicly linked as of 2026-11-30)",
  "authors": [
    "Yiping Li",
    "Haohua Que",
    "Zhipeng Bao",
    "Wenjie Zhao",
    "Qianwen Li"
  ],
  "affiliations": [
    "University of Georgia"
  ],
  "comment": "通过对 V2Xverse 的制动因果审计指出协同端到端驾驶的瓶颈常在规划执行而非路侧视野缺失，并提出即插即用的概率风险轨迹选择器 CoSel，在冻结单车规划器的前提下于 V2Xverse-85 将 Driving Score 推至 70.7（较 CoDriving 提升 +11.6），但尚未在真实通信时延、丢包与位姿误差下验证。"
}
---

## 一句话定位

`CoSel` 将车路协同从“路侧特征融合进黑盒规划器”改写为“冻结单车规划器输出多模态候选轨迹，再用跨节点共享的稀疏物体语义与概率机会约束选出安全轨迹”。在未重新训练单车规划器（SparseDriveV2）的前提下，该框架在 V2Xverse-85 未见 Town05 达到 `70.7` Driving Score（DS）与 `88.7` Route Completion（RC），并在 MDrive 三个闭环套件平均取得 `85.8` DS / `78.1%` Success Rate（SR），同时在 72 场景行人遮挡压力测试中把总碰撞场景控制在 `17 -> 19` 个；目前所有闭环结论均建立在 CARLA 仿真与理想 V2X 通信假设之上，论文未公开代码与权重链接。

## 论文要解决的问题

### 问题与假设

现有车路协同端到端自动驾驶（Cooperative E2E Driving）大多假定性能瓶颈在于单车视角盲区，因此将路侧单元（RSU）的密集鸟瞰图（BEV）特征经特征压缩后融合到自车感知与规划骨干网中，再做端到端微调。作者首先在自采的 V2Xverse 149 条训练路线、292 次自车运行中的 `7,158` 次制动事件上做了制动因果审计（正文 Section 1 与补充材料 Section A、Table 4）：其中 `97.7%`（`6,992` 次）在制动起始帧本就处于自车传感器可见范围内，而自车完全不可见且由 RSU 持续决定前向避让的事件为 `0` 次。

这一诊断把问题拆成两个层面：第一，在常规协同基准中，单车规划头虽然已经在候选轨迹词表里生成了可行避让轨迹（作者在 Section 3.1 测得 SparseDriveV2 的路径×速度分解词表在训练集上中位误差仅 `0.06 m`，99% 样本低于 `0.23 m`），却经常因为特征融合域偏移或模仿学习打分失准而选中碰撞轨迹；第二，在真正出现盲区遮挡（例如被遮挡行人突然横穿）的极端场景里，如果协同只发生在隐空间特征融合，单车规划头既难以获得显式安全约束，也难以即插即用地迁移到已部署的单车规划器。CoSel 因此假设上游可提供候选轨迹集合与低带宽物体级感知（含存在概率与多模态未来预测），将协同问题转化为带回退机制的机会约束轨迹选择问题。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| CoDriving（Liu et al., IEEE T-PAMI 2025，[arXiv:2404.09496](https://arxiv.org/abs/2404.09496)） | 构建 V2Xverse 仿真平台与协作端到端系统，在 BEV 特征层进行空间稀疏选择通信，并将路侧特征融回自车规划头联合训练。 | CoSel 不修改或重训单车规划器，也不传输密集 BEV 特征；改为只共享物体级感知语义，在规划器输出的候选轨迹上执行解析机会约束选择。 |
| CoLMDriver（Liu et al., ICCV 2025，[arXiv:2503.08683](https://arxiv.org/abs/2503.08683)） | 采用双层大语言模型协商框架，以自然语言意图与高层航点在多车之间进行交互协商，再交由底层控制器执行。 | CoSel 不依赖 LLM 推理或自然语言协商，以毫秒级 CPU 概率安全检查（中位延迟 `27–48 ms`）完成轨迹选择，侧重可预测时延与物理碰撞包络。 |
| When2Go（[本站报告](../when2go-route-time-conflict-cooperative-driving/)，arXiv:2611.09283v1） | 基于纯激光雷达压缩路线—时间冲突图（每 0.2 s 约 6,000 数值）与 64 条速度候选包络，用 Ranked-Pairs 无环排序解决多车通行权冲突。 | When2Go 聚焦多车交互通行次序并输出纵向速度调制；CoSel 面向通用单车候选轨迹集合（兼容 SparseDriveV2、CoDriving 规划头等），直接对 2D 时空轨迹做机会约束与停车安全回退筛选。 |
| SparseDriveV2（Sun et al., 2026，[arXiv:2603.29163](https://arxiv.org/abs/2603.29163)） | 单车端到端多模态规划器，通过候选轨迹词表与评分模块选出最优轨迹。 | CoSel 将在 V2Xverse 上仅用单车数据训练的 SparseDriveV2 作为冻结候选生成器，证明无需端到端协同微调，仅靠外置协同选择器即可显著抬升闭环安全。 |

## 方法和系统设计

### 输入输出与流程

CoSel 运行在标准规划周期（每 `0.2 s` 一次）内，整体数据流分为四步：

- **单车候选轨迹生成**：冻结的单车端到端规划器（默认采用仅用自车数据在 V2Xverse Towns 1–4、6 上训练的 SparseDriveV2）根据当前观测输出候选轨迹集合 $\mathcal{C}$ 及其首选轨迹 $c_\pi$；每条规划候选本身覆盖 `2 s` 时域，风险检查时再按其末端速度匀速直线外推至 $H=4\text{ s}$。
- **车路稀疏物体级共享与协同预测**：自车、RSU 与网联车（CAV）各自共享稀疏检测结果，经统一坐标系融合后由独立训练的轻量协同预测器 $q_\theta$ 输出周围交通参与者的存在置信度 $e_i$ 及 $M=6$ 条带权重 $w_{im}$ 的多模态未来轨迹，避免传输高维 BEV 特征图。
- **概率通行与容许续行评估**：对每条候选轨迹 $c \in \mathcal{C}$，在 $H=4\text{ s}$ 评估其持续按原方案通行无碰撞的概率 $P_c^{\text{go}}$（定义通行安全集 $\mathcal{G} = \{c \in \mathcal{C} : P_c^{\text{go}} \ge 1 - \delta\}$）；同时计算候选在执行一个动作间隔 $T_p=0.4\text{ s}$ 后“继续通行或立即刹停至少有一种续行无碰撞”的联合概率 $P_c^{\text{adm}} = \prod_i a_i^{\text{go}} + \prod_i a_i^{\text{stop}} - \prod_i a_i^{\text{both}}$，定义容许集合 $\mathcal{A} = \{c \in \mathcal{C} : P_c^{\text{adm}} \ge 1 - \delta\} \supseteq \mathcal{G}$，避免选出“当下不撞但下一步既冲不过又刹不住”的盲冲轨迹。
- **规划器优先的字典序最小偏离选择**：采用最小违约（minimum-violation）原则——只要 $\mathcal{A} \neq \emptyset$，就在满足约束的候选里最小化相对原规划器首选 $c_\pi$ 的偏离度量 $d(c, c_\pi)$（若 $c_\pi \in \mathcal{G}$ 则原样执行 $c_\pi$ 不做干预；若 $\mathcal{G}=\emptyset$ 则在 $\mathcal{A}$ 内取偏离最小者）；仅当 $\mathcal{A}=\emptyset$ 时回退至最小化前瞻时刻速度 $v_c(T_p)$ 的减速避险轨迹。

举一个具体场景：当右侧停靠车辆挡住一名正欲横穿马路的行人时，单车视角下该行人存在概率接近 0，冻结规划器给出的首选直行候选 $c_\pi$ 看似畅通；但 RSU 提供的行人检测与 6 条横向穿越模态使直行候选的 $P_c^{\text{go}}$ 跌破阈值 $1-\delta$ 并被移出 $\mathcal{G}$，CoSel 自动从同一候选词表中挑出偏离 $c_\pi$ 最小的安全让行或微绕候选，在不改动规划器权重的情况下完成避撞。

### 关键公式与直觉

**机会约束无碰撞概率（论文 Section 3.3，Eq. 4）**：在独立物体与存在性不确定模型下，候选轨迹 $c$ 在外推时域 $H=4\text{ s}$ 内不与任意 $N$ 个已融合交通参与者发生碰撞的概率写为：

$$
P_c^{\text{go}} = \prod_{i=1}^{N} \left[ (1 - e_i) + e_i \sum_{m=1}^{M} w_{im} \, s_c(i, m) \right] \ge 1 - \delta
$$

其中 $e_i \in [0, 1]$ 为第 $i$ 个物体的存在概率（用来抑制虚警导致的不必要急刹），$w_{im}$ 为该物体第 $m$ 条运动模态的概率权重（$\sum_{m=1}^M w_{im}=1$，$M=6$），$s_c(i,m) \in \{0, 1\}$ 指示候选轨迹 $c$ 与物体 $i$ 的第 $m$ 条模态在时域 $H$ 上是否全程满足几何安全包络，风险容忍度默认 $\delta = 0.3$。该式直接把上游感知置信度与多模态预测不确定性折算为统一的轨迹通过门槛：低置信虚警因 $(1-e_i)$ 项大而不会轻易否决正常行驶，高置信高风险目标即使只有部分模态相交也能拉低 $P_c^{\text{go}}$。需要注意的是，连乘形式默认不同目标间的碰撞事件条件独立，未显式建模多车协同交互下的联合相关风险。

**规划器优先的字典序选择与安全回退（论文 Section 3.4，Eq. 5；结合 Section 3 Eq. 1 与 Suppl. Section E Eq. 6）**：记通行安全集为 $\mathcal{G}=\{c \in \mathcal{C} : P_c^{\text{go}} \ge 1-\delta\}$，容许集合为 $\mathcal{A}=\{c \in \mathcal{C} : P_c^{\text{adm}} \ge 1-\delta\} \supseteq \mathcal{G}$（至少存在通行或 $T_p=0.4\text{ s}$ 后刹停之一安全），定义三元组键 $k(c)$ 并按字典序取最小：

$$
k(c) = \big(\mathbf{1}[c \notin \mathcal{A}],\; \mathbf{1}[c \notin \mathcal{G}],\; d(c, c_\pi)\big), \qquad
c^* = \begin{cases} \operatorname*{lex\,min}_{c \in \mathcal{C}} k(c), & \mathcal{A} \neq \emptyset \\ \arg\min_{c \in \mathcal{C}} v_c(T_p), & \text{otherwise} \end{cases}
$$

这一目标完全不含新的可学习权重：当原规划器首选 $c_\pi \in \mathcal{G}$ 时直接保持原样（$d(c_\pi, c_\pi) = 0$）；当协同证据表明 $c_\pi$ 不安全时，优先在 $\mathcal{G}$ 内、次之在 $\mathcal{A}$ 内挑选偏离 $c_\pi$ 最小的安全替代；最底层回退直接最小化 $T_p=0.4\text{ s}$ 处的速度 $v_c(T_p)$，保证在可行集全空时也不会输出无界动作。

### 训练与推理

CoSel 的核心设计在于**仅冻结单车规划器不做协同重训，同时单独训练轻量协同轨迹预测器 $q_\theta$**：单车规划器（SparseDriveV2）仅使用 V2Xverse Towns 1–4 与 Town 6 的单车训练数据训练，并在 Towns 7、10 验证，测试阶段完全冻结（未在 Town05 测试城训练）；协同预测器 $q_\theta$ 则是一个仅 `0.53M` 参数的 3 层 Transformer（宽度 `128`，Section 3.2 与 Suppl. Section E），在 V2Xverse（Towns 1–4、6）共 `63k` 帧协同检测输出上训练 `4` 个 epoch，训练期引入反事实源丢弃/遮挡（以 `0.5` 概率丢弃自车框、`0.2` 丢弃 RSU 框、`0.3` 丢弃 CAV 框），采用 smooth-L1 轨迹回归 + 模态交叉熵 + 存在性 BCE 联合损失。推理时无参数选择器完全在 CPU 上运行，中位耗时仅 `27–48 ms`，远低于 `200 ms`（5 Hz）的控制周期预算。论文还检验了跨规划器移植：直接将 CoSel 挂载到已有的 CoDriving 规划头以及 Bench2Drive 的 SparseDriveV2 上，均不改动原规划器参数。当前论文未公开代码仓库与预训练权重。

## 关键图与可视化结果

![Figure 2：CoSel 整体架构与协同选择机制](../../assets/papers/cosel-cooperation-as-selection-driving-figure-1.png)

原论文 Figure 2（`fig/overview_v20.pdf`）按“左上单车规划器（a–c）+ 左下协同预测器（d–e）→ 右侧无参数选择器（f–g）”布局呈现完整流程：左上为冻结的单车端到端规划器，基于自车视觉输出路径×速度候选词表及首选 $c_\pi$；左下汇聚自车、RSU 与 CAV 三类稀疏检测 token，由协同预测器输出多模态未来轨迹与存在置信度；右侧展示选择器如何对候选评估 Go/Stop 续行无碰撞概率，在速度/路径分支上筛选最小偏离安全轨迹并交由底层控制执行。

![Suppl. Figure 5：V2Xverse-85 与 MDrive Interaction 违规事件分布对比](../../assets/papers/cosel-cooperation-as-selection-driving-figure-2.png)

原论文补充材料 Figure 5（`fig/fig4_failure_bars_v4.pdf`）以水平堆叠条形图对比各方法在两套基准上的各类违规计数：(a) **V2Xverse-85** 对比单车规划器（DS `57.6`）、CoDriving（DS `59.1`）与 CoSel（DS `70.7`）；(b) **MDrive Interaction** 对比单车规划器（DS `76.9`）与 CoSel（DS `80.5`）。图中可见 CoSel 在压低车辆与行人碰撞的同时有效控制了堵塞与路沿违规（注意 TCP 仅出现在主表统计中，并未绘制在该图内；且统计均来自理想 V2X 通道下的 CARLA 仿真）。

## 实验结论与证据

### 设置与指标

论文在三个闭环仿真基准与一个专项压力测试上评估 CoSel：
- **V2Xverse-85**：基于 CARLA 的协同端到端测试集，全部 85 条测试路线位于未见测试城 Town05（训练城 Towns 1–4, 6；验证城 Towns 7, 10）。指标包括 Driving Score（DS，$\uparrow$，路由完成度与违规惩罚乘积）、Route Completion（RC，$\uparrow$，%）、Infraction Score（IS，$\uparrow$）、每公里行人/车辆/静态布局碰撞次数（Ped / Veh / Lay coll/km，$\downarrow$）与路线卡死次数（Blocked，$\downarrow$）。
- **MDrive**：包含 InterDrive、Interaction、V2XPnP 三个多车协同闭环套件，报告 DS（$\uparrow$）与 Success Rate（SR，$\uparrow$，%）。
- **72 场景遮挡压力测试**：人为构造自车传感器行人遮挡（pedestrian sensor mask）以检验单车完全不可见时 RSU 信息的真实安全收益，统计总碰撞次数（$\downarrow$）。
- **泛化验证**：将同一选择机制挂载到 CoDriving（V2Xverse-85）与 Bench2Drive 45 条路线上的 SparseDriveV2，报告 DS 变化及置信区间。

### 主要结果与比较

| 评测设置与原表位置 | 方法/配置 | 关键指标及单位 | 比较条件与边界 |
| --- | --- | ---: | --- |
| V2Xverse-85（Town05，主表） | CoDriving（特征融合） | DS `59.1` | 原生端到端 BEV 特征融合协同基线 |
| V2Xverse-85（Town05，主表） | CoDriving Late | DS `63.2` | 晚期融合变体 |
| V2Xverse-85（Town05，主表） | TCP | DS `66.7` / Blocked `41` | 较保守，堵塞卡死次数偏高 |
| V2Xverse-85（Town05，主表） | 仅单车规划器（SparseDriveV2） | DS `57.6` | 冻结单车规划器，无选择器与 RSU |
| V2Xverse-85（Town05，主表） | CoSel（仅自车输入） | DS `62.9` | 无 RSU；较单车规划器提升 `+5.3` DS |
| V2Xverse-85（Town05，Table 1） | **CoSel（完整 RSU+自车）** | DS **`70.7`** / RC `88.7` / IS `0.79` / Blocked `18` | 较 CoDriving `+11.6`（`[+3.7, +19.6]`），较最强协同基线 CoDriving Late `+7.5`（`[+0.3, +14.7]`），较仅自车选择器 `+7.8`（`[+0.3, +15.5]`）；碰撞 Ped/Veh/Lay 为 `3.04 / 1.45 / 1.88` 次/km |
| MDrive 三套件平均（Table 2） | Planner-only / CoLMDriver / CoDriving | DS `82.2 / 77.2 / 82.7`；SR `72% / 68.1% / 73.2%` | 理想 V2X 通信下的多车协同闭环 |
| MDrive 三套件平均（Table 2） | **CoSel** | DS **`85.8`** / SR **`78.1%`** | InterDrive `89.6 / 81.1%`、Interaction `80.5 / 68.2%`、V2XPnP `87.3 / 84.9%` |
| 72 场景遮挡压力测试 | Planner-only / CoDriving（无遮挡→行人遮挡） | 总碰撞场景 `50` / `19 → 32` | 遮挡自车行人观测以放大盲区风险（全传感基准 `17` 含 13 行人 + 4 车辆碰撞） |
| 72 场景遮挡压力测试 | **CoSel（无遮挡→行人遮挡）** | 总碰撞场景 **`17 → 19`** | 依靠 RSU 语义输入把遮挡引发的新增碰撞场景压至仅 +2 个 |

除上述主表外，CoSel 挂载到 CoDriving 规划头时将 V2Xverse-85 的 DS 从 `59.1` 推至 `65.6`（`+6.5`；注：此处配合了 CoSel 控制器，该控制器下 CoDriving 单独仅在 77 条完成路线上得 `39.4`，Suppl. Section I），挂载到 Bench2Drive 45 条路口/交叉路线的 SparseDriveV2（每条跑 2 次，仅自车检测、早期简化选择器且限速，Suppl. Section J）时提升 `+9.2` DS（95% CI `[+2.0, +17.0]`）。

### 消融与证据边界

- **拆分“选择器收益”与“路侧协同收益”**：在 V2Xverse-85 上，单车规划器（`57.6`）加装自车选择器升至 `62.9`（`+5.3`），再接入 RSU 语义信息升至 `70.7`（`+7.8`，95% CI `[+0.3, +15.5]`）。这说明大约四成收益来自用显式概率安全层修正单车规划头的打分失准，其余六成确由 RSU 视角补充带来。
- **制动因果审计的解释边界**：V2Xverse 上 `97.7%` 制动事件在起始帧对自车可见、且 `0` 次持续前向事件由 RSU 单独决定，这一结论高度依赖 V2Xverse 现有路线布局；当作者在 72 场景压力测试中人为制造行人遮挡后，RSU 的不可替代性立刻凸显（CoDriving 碰撞场景从 `19` 增至 `32`，而 CoSel 仅从 `17` 增至 `19`）。
- **未覆盖的现实通信边界**：全套闭环实验均在理想 V2X 通信（零时延、零丢包、精确外参/位姿同步）下完成。虽然物体级通信天然带宽极低，但感知定位误差或 100–200 ms 传输时延对 $s_c(i,m)$ 碰撞判定和 $e_i$ 融合置信度的敏感度尚未实测。

## 应用场景与启发

CoSel 对工程落地最大的启发在于**解耦单车迭代与车路协同部署**。量产或测试车队往往已有经过大规模单车数据打磨的端到端规划器，若为了接入 RSU 信息必须重训整个 BEV 骨干与规划头，不仅成本高昂，还会在无 RSU 覆盖路段引入特征域偏移。将协同改造成挂载于多模态候选输出之上的轻量概率选择器（CPU 延迟 `27–48 ms`），使同一辆车可以在“单车自选”和“有 RSU 时并入路侧物体约束”之间平滑切换，且当上游规划器升级（例如从 SparseDriveV2 换为其他词表规划器）时无需重新做协同联合训练。

从研究问题看，一个值得直接检验的延伸问题是：在引入真实异步时延、丢包与位姿噪声（如本站往期 [LAST-V2X](../last-v2x-communication-failure-testing/) 或 [SIGN-MAPPO](../sign-mappo-imperfect-v2x/) 考察的不完美 V2X 场景）时，基于物体级概率包络的 CoSel 与基于特征层融合的 CoDriving 究竟谁的退化更平缓？这取决于物体级外推误差与存在概率校准在延迟下的失真速度。

## 局限与阅读风险

- **理想通信假设**：论文明确设定无通信时延、无丢包与无定位误差；真实 V2X 链路中的时间戳错位、定位漂移与检测漏报可能直接导致 $P_c^{\text{go}}$ 误拒可行轨迹（引发急刹/卡死）或漏判遮挡目标。
- **候选词表覆盖上限**：CoSel 只能从冻结规划器给出的候选集合 $\mathcal{C}$ 中挑选轨迹。虽然 SparseDriveV2 在 V2Xverse 训练集上的词表覆盖误差很小，但在极窄避障或罕见倒车脱困等词表外场景，仅靠选择无法凭空构造全新轨迹。
- **代码与权重未公开**：截至 `2026-11-30`，论文首页与正文均未提供代码仓库或预训练权重（尽管补充材料 Section E 已披露大部分几何与选择器常量），复现仍需自行重新工程实现协同预测器与评测管线。
- **仿真局限**：全部实验在 CARLA 衍生基准（V2Xverse、MDrive、Bench2Drive）上进行，缺乏实车或硬件在环数据验证。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-11-30`）**：论文 `arXiv:2611.30918v1` 全文及 LaTeX 源码可访问；代码、配置文件与预训练权重均未公开。
- **最小实验**：前置条件为在现有开源规划器（如 SparseDrive / Bench2Drive 公开模型）上导出 Top-K 候选轨迹及物体预测；先在不改动规划器的条件下实现 Eq. (4)–(5) 的机会约束与字典序最小偏离选择器，在 Bench2Drive 45 条路线或 V2Xverse-85 子集上复测单车版（ego-selector）相对规划器本体的 DS/碰撞变化，再人为注入 `100 ms / 200 ms` 通信时延与 `0.3 m` 位姿噪声测试带 RSU 输入的鲁棒性曲线。
- **成功信号**：单车选择器能在不增加明显堵塞卡死（Blocked 不显著上升）的前提下复现正 DS 增益（参考论文 `+5.3` 到 `+9.2` DS 量级），且在 `100 ms` 通信延迟下 RSU 协同仍显著优于仅自车选择器。
- **停止/转向条件**：若轻微位姿噪声（$\le 0.3\text{ m}$）或检测虚警即导致 $\mathcal{G}$ 频繁为空、触发过度回退与堵塞卡死，则需转向在 $s_c(i,m)$ 中引入时空不确定性膨胀或自适应校准 $e_i$，而非直接照搬静态阈值 $\delta=0.3$。

### 来源与核验记录

- 依据版本：`arXiv:2611.30918v1`（2026-11-23 提交），核验日期 `2026-11-30`。
- 全文核验范围：完整 LaTeX 源码与 PDF 全文（含 Section 1 与 Suppl. Section A 制动因果审计、Eq. 1 & 4–6、V2Xverse-85 / MDrive / 72 场景压力测试主表、Bench2Drive 泛化与延迟统计）；已逐张打开核验 `public/assets/papers/cosel-cooperation-as-selection-driving-figure-1.png`（原 Figure 2）与 `figure-2.png`（原 Suppl. Figure 5）。
- 相关工作一手入口：CoDriving [arXiv:2404.09496](https://arxiv.org/abs/2404.09496)、CoLMDriver [arXiv:2503.08683](https://arxiv.org/abs/2503.08683)、SparseDriveV2 [arXiv:2603.29163](https://arxiv.org/abs/2603.29163)、When2Go（本站已有全文报告）。
- 未执行部分：因代码未公开，本次仅完成文献与数据核对，未运行 CARLA 仿真复现。
