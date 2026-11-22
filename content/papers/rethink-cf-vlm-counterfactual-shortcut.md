---
{
  "id": "rethink-cf-vlm-counterfactual-shortcut",
  "tag": "end-to-end-autonomous-driving",
  "tags": [
    "end-to-end-autonomous-driving",
    "agentic-driving",
    "autonomous-driving-testing"
  ],
  "title": "Teaching VLMs What to Say, Not How to Reason: Rethinking Counterfactual Reasoning in Autonomous Driving",
  "source": "NeurIPS 2026 Main Track / arXiv:2611.24376v1 / https://arxiv.org/abs/2611.24376v1 / 固定全文 https://arxiv.org/html/2611.24376v1 / 项目主页 https://ophd-hahao.github.io/projects/Rethink-CF/",
  "authors": [
    "Hayeon Oh",
    "Donghwan Lee"
  ],
  "affiliations": [
    "Department of Electrical Engineering, Korea Advanced Institute of Science and Technology"
  ],
  "comment": "本文针对“反事实（CF）语言推理提升驾驶性能是否真的源自视觉因果理解”这一问题，集成事故/常规视频构建含 8,005 片段的离散决策基准，并在 5 个开源 VLM（含 SFT 与 GRPO/GDPO 强化微调）上结合 Pass@k、困惑度、策略熵、Token Activation Map（TAM）及因果物体遮罩干扰验证。结果显示，CF 推理与真值因果物体视觉归因几乎无关，遮掉事故致因物体、无关物体与随机背景造成的决策翻转率接近（约 0.34–0.55），却持续通过语言模式将动作分布整体压向保守刹车与降低横向变道率（OmniDrive 横移下降至多 -20.95 pp），充当与视觉解耦的“语言捷径”。"
}
---

## 一句话定位

这篇已被 NeurIPS 2026 主会接收的分析型论文质疑了一个常见假设：为端到端驾驶 VLM 接入反事实（Counterfactual，CF）推理标签，是否真让模型学会了视觉因果推理，抑或只是把快捷学习（shortcut learning）从视觉特征迁移到了语言概率偏好。[§1、§2](https://arxiv.org/html/2611.24376v1#S1) 作者整合 CCD、Nexar、COOOL 构建包含 $8,005$ 段真实车载视频（共 $2,620,356$ 帧）的离散纵向元动作测试集，并跨 5 个开源 VLM 与 SFT / RFT（GRPO、GDPO）系统探测行为变化、视觉归因及遮罩介入反应。[§3、§4](https://arxiv.org/html/2611.24376v1#S4) 实证表明，加入 CF 推理后 `Pass@1` 的 `Stop` 倾向暴涨（如 Qwen2.5-VL-3B 在 SFT 下升 $+24.0\text{ pp}$、在 GDPO 下升 $+31.0\text{ pp}$）同时 `Keep` 大幅萎缩（$-14.2$ 至 $-26.1\text{ pp}$），并在日常驾驶 OmniDrive 轨迹测试上压低全部左/右横向变道率；然而 TAM 视觉定位并未明显向因果目标集中，切掉“致因目标”与切掉“无关背景”触发的决策改变率基本无异（0.34–0.55），对正常驾驶视频注入安全中性文本甚至比注入敌意危险文本触发更高的误刹车率。[§4.3、§5](https://arxiv.org/html/2611.24376v1#S5) 代码与整理后数据集截至核验日处于预备发布状态（GitHub 主页计划 `26.12` 公开代码与文档），分析亦受限于仅面向可访问内部概率的开源模型与离散元动作设定。[§7](https://arxiv.org/html/2611.24376v1#S7)

## 论文要解决的问题

### 问题与假设

主流端到端驾驶模型常因依附自车运动学惯性而陷入因果混淆（causal confusion），于是近年不少工作试图让 VLM 在预测控制动作前先生成 CoT、因果链（CoC）或“如果不……会如何”的 CF 文本推理，以此提升公开驾驶分数。[§1](https://arxiv.org/html/2611.24376v1#S1) 不过按 Pearl 因果阶梯定义，许多先驱工作测试的仍是“给定当下观测，若换个动作会怎样”的干预层面问答，而非回溯过去事件构造替代世界因果成因的真正 CF 推理；同时纯看轨迹 ADE 或常规驾驶成功率无法分清模型究竟真的看懂了致因目标，还是恰巧借文本先验调整了整体输出分布。[§1、§2.1](https://arxiv.org/html/2611.24376v1#S2)

作者的工作前提非常清晰：第一，单靠单帧或平坦常态驾驶无法看清因果动态，必须在拥有明确事故成因和因果时序演变的多帧事故/正常对比视频里检查真正回顾式 CF 推理的效果；第二，相比连续平滑轨迹，采用离散纵向元动作（`Stop` / `Decelerate` / `Keep`）能够通过 `Pass@1/Pass@16`、同一公共后缀输出的困惑度以及逐 token 策略熵直接剖开概率探索空间的变化。[§1、§3](https://arxiv.org/html/2611.24376v1#S3)

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| [OmniDrive](https://arxiv.org/abs/2405.01533)（Shihao Wang 等，CVPR 2025） | 构建对齐 3D 感知、规划与反事实推理问答的全栈驾驶 VLM 数据集，报告端到端指标增益。 | 本文先拆解其“规划+CF文本”范式更偏向当前状态干预，再在 OmniDrive 评估集上以实测证明：带 CF 训练的模型左/右横向变道频率普遍低于无 CF 基线，恰巧贴合直行占优轨迹分布。[§1、§5](https://arxiv.org/html/2611.24376v1#S5) |
| [SimLingo](https://arxiv.org/abs/2503.09594)（Katrin Renz 等，CVPR 2025） | 通过语言-动作一致性对齐提升闭环纯视觉端到端驾驶效果与可解释性。 | 本文不仅测量语言标签是否提高分数，还进一步构造视觉掩码干预与 TAM 归因对比，直接检验语言推理与真实视觉致因目标之间的因果耦合强度。[§1、§4.3](https://arxiv.org/html/2611.24376v1#S4) |
| [More Than Meets the Eye](https://arxiv.org/abs/2510.04532)（Xurui Song 等，2025，arXiv）与 [CausalDriveBench](https://arxiv.org/abs/2609.32157)（Narendiran Chembu 等，2026，arXiv） | 分别揭露驱动 VLM 推理文本与实际规划依赖自车状态脱钩，以及因果问答分数与轨迹误差之间互不相关。 | 本文超越纯行为指标脱钩层面，系统追踪了 CF 推理在 SFT、GRPO/GDPO、TAM 视觉敏感度与碰撞前物体遮罩实验下的内部熵增与分布整体左移（保守化）机理。[§2、§4、§6](https://arxiv.org/html/2611.24376v1#S6) |

## 方法和系统设计

### 输入输出与流程

1. **事故-常规回顾反事实测试平台（8,005 片段）**：整合 CCD、Nexar、COOOL 三大事故视频库（均含人类标注的事故是否发生标记），每个片段采样 8 帧。作者以 `Qwen2.5-VL-32B-Instruct` 结合提示词自动化扩充五元组结构化标注 $Y = (a, e, d, r, y)$——依次包含事故发生标记 $a \in \{0,1\}$、自车卷入 $e \in \{0,1\}$、场景成因描述 $d$、反事实问答 $r$（如“若前方行人未闯红灯则不会碰撞”）及互斥完备纵向元动作 $y \in \{\texttt{Stop}, \texttt{Decelerate}, \texttt{Keep}\}$。训练集共 $6,661$ 段（其中 `Keep` 占 $63.2\%$、`Decelerate` $21.4\%$、`Stop` $15.4\%$），测试集故意按比例均衡至 $1,344$ 段（$50.0\%$ `Keep`、$25.0\%$ `Decelerate`、$25.0\%$ `Stop`），经随机抽查 $100$ 条人类审核可用率达 $86/100$。[§3、附录 Dataset](https://arxiv.org/html/2611.24376v1#S3)
2. **受控训练对比（`No-CF` vs. `CF`）**：覆盖三个开源 VLM 家族五款模型——VideoLLaMA2-7B（LLaMA/Mistral 系）、Qwen2.5-VL-3B（主流 Qwen 系）以及 InternVL2-1B / 2B / 2.5-1B（视觉中心 InternVL 系）。两组微调输入相同视频，唯一差在是否在输出链 `d` 与 `y` 之间生成与监督 CF 推理段落 $r$。[§3、§4.1](https://arxiv.org/html/2611.24376v1#S4)
3. **四路机制诊断探针**：(1) **行为广度 vs. 首选**：统计 `Pass@1`（单次贪心选择偏好）与 `Pass@16`（多次采样潜能上限）；(2) **条件干预检验**：抽离文本里的 CF 段落，专门比较两组模型对共有下游真值后缀 $Y_{\mathrm{GT}}^{(-r)}$ 赋出的困惑度 $\mathrm{PPL}$；(3) **强化微调持久度**：把 SFT 检查点投入 GRPO 与 GDPO（采用含事故识别、自车、决策权重 0.4 及专门惩罚漏报停车 $R_{\mathrm{safe}}$ 的六项复合奖励）并跟踪长度归一化策略熵；(4) **因果落地检验**：使用 Token Activation Map（TAM）度量关键词视觉框 IoU/F1，并在碰撞前帧分别抹掉“致因目标”、“无关他物”与“随机背景”观测决定翻转率。[§2.2、§4.2–4.3](https://arxiv.org/html/2611.24376v1#S4)

### 关键公式与直觉

论文依靠三组关键工具公式把“真实推理能力扩张”和“概率分布重心偏移”硬性分开：[§2.2、§4.3、§5、附录 B](https://arxiv.org/html/2611.24376v1#A2)

- **TAM 视觉归因灵敏度（附录 B 未编号式）**：针对语言解码步 $i$ 生成的因果关键词令牌 $t_i$（例如 `car`、`pedestrian`），逐一将视觉编码器空间网格位置 $(x, y)$ 对应的隐状态置零并观测词表对数似然变化，克服普通交叉注意力混叠多层交互的问题：

$$
\mathbf{A}_i(x, y) = \left| \log p(t_i \mid \mathbf{h}_i) - \log p\!\left(t_i \mid \mathbf{h}_i^{(x,y)\to 0}\right) \right|
$$

  再将激活高于峰值 $20\%$ 的区域二值化，并与事故致因物体真值包围框 $\mathcal{B}_{\mathrm{causal}}$ 计算逐词 $IoU_{\mathrm{tok}}$、全推理链汇聚 $IoU_{\mathrm{agg}}$ 与定位调和均数 $F1_{\mathrm{gnd}}$。如果 CF 训练真教模型看懂原因，三项定位指标在引入 CF 后应明显拔高。

- **强化学习 KL 锚定目标（§2.2 未编号式）**：检验 SFT 所获偏好究竟是不是表面拟合噪声，借助 GRPO/GDPO 目标：

$$
\mathcal{J}(\theta) = \mathbb{E}_{q, \{o_i\}} \left[ \frac{1}{G} \sum_{i=1}^{G} \min\!\left(w_i A_i, \mathrm{clip}(w_i, 1-\epsilon, 1+\epsilon) A_i\right) - \beta \mathbb{D}_{\mathrm{KL}}(\pi_\theta \Vert \pi_{\mathrm{ref}}) \right]
$$

  作者同时在安全惩罚项上测试了取消 $R_{\mathrm{safe}}$（漏报 `Stop` 扣 $-0.5$、命中 $+1.0$）的消融，并监测训练全程长度归一化策略熵——观察在规则奖励直接拉齐任务目标后，CF 是否仍然拉宽词元探索并锁死保守偏向。[§2.2、§4.2、附录 E](https://arxiv.org/html/2611.24376v1#A5)

- **通用轨迹级横向机动率差 $\Delta_\rho$（§5 式 (1)）**：为检验事故集发掘的偏向是否出现在常规闭环/开环轨迹中，对样本 $i$ 计算预测轨迹在全时域内的最大自车系横向位移 $d_i = \max_t |\ell_{i,t}|$，定义大于阈值 $\tau \in \{0.3, 0.5, 0.8\}\text{ m}$ 的机动占比差：

$$
\rho_\tau(\mathcal{S}) = \frac{1}{|\mathcal{S}|} \sum_{i \in \mathcal{S}} \mathbb{1}[d_i \ge \tau], \qquad \Delta_\rho = \rho_\tau^{\mathrm{CF}} - \rho_\tau^{\mathrm{No-CF}}
$$

### 训练与推理

SFT 实验全系使用 8 帧视频输入、`bf16` 精度训练 5 轮（学习率 $1\times 10^{-5}$ 或 VideoLLaMA2 $2\times 10^{-5}$）；RFT 实验选用变化最小的 InternVL2.5-1B 与变化最大的 Qwen2.5-VL-3B，配置群组规模 $G=2$、KL 系数 $\beta=0.04$、学习率 $1\times 10^{-6}$。在额外轨迹级扩展实验中，直接于公开 OmniDrive 数据集评估分别带与不带 CF 推理训练出的模型。所有诊断指标（如困惑度、TAM 逐词微扰和策略熵）都需要直接访问词表 logits 与中间隐层。[§4、§5、§7](https://arxiv.org/html/2611.24376v1#S5)

## 关键图与可视化结果

![图 1：Rethink-CF 自动标注与反事实推理数据构造流水线](../../assets/papers/rethink-cf-vlm-counterfactual-shortcut-figure-1.png)

图 1（原论文 `Fig. 4`）展示测试平台的数据构建顺序：[附录 C](https://arxiv.org/html/2611.24376v1#A3) 左侧上下叠放事故视频与正常视频输入，经 `Qwen2.5-VL-32B` 产出事故发生标记、自车卷入与场景描述后，由 `Counterfactual Reasoning Generation`（同时读取视频与场景描述）生成专门针对主因的 `Counterfactual Question / Answer`，再一起汇入右侧 `Decision Making` 输出离散动作标签（`Stop` / `Decelerate` / `Keep Speed`）。该受控格式使得 `No-CF` 与 `CF` 两组训练仅有一栏之差。

![图 2：SFT 与 RFT（GRPO/GDPO）下带与不带反事实推理的 Pass@1 及 Pass@16 变化对比](../../assets/papers/rethink-cf-vlm-counterfactual-shortcut-figure-2.png)

图 2（原论文 `Fig. 13`）横向对比三个关键分组（事故识别、自车卷入与三种决策 `Stop`/`Decel.`/`Keep`），纵向排列 InternVL2.5-1B 与 Qwen2.5-VL-3B（GRPO、GDPO），浅蓝柱为 SFT 增量 $\Delta\mathrm{CF}$、深蓝柱为 RFT 后增量。最醒目的规律在于：**无论 SFT 还是加强学习微调后，右侧 `Stop` 列的 `Pass@1` 几乎都剧烈正跳、而 `Keep` 列同步大幅负跌，同时表示模型潜能上限的 `Pass@16` 在多数组别（如 `accident`、`ego involved`）原本就在 `93%–100%`，引入 CF 只让 `Pass@1` 朝保守端大挪移，而非解锁前所未有的新推理上限。**（需说明在 `Stop` `Pass@16` 上并非单一现象：`Qwen2.5-VL-3B` 在 SFT 下已大涨 `+20.4 pp`（76.7% → 97.1%），在 GRPO/GDPO 下进一步扩至 `+25.0 / +25.2 pp`；`VideoLLaMA2-7B` SFT 与 `InternVL2.5-1B` GRPO 亦分别上升 `+11.8 pp` 与 `+8.9 pp`）。

## 实验结论与证据

### 设置与指标

SFT 在全量 5 款 VLM 上评估 1,344 条平衡测试片；RFT 在 InternVL2.5-1B（GRPO）和 Qwen2.5-VL-3B（GRPO 与 GDPO）对比延续性。所有混淆度检验针对剔除 CF 段后的共有文本 $Y_{\mathrm{GT}}^{(-r)}$，以剔除字数差异导致的分数偏置；冲突安全检验则把对抗性的虚假危险词句或安全中性无关文本注入**原本没有任何事故的常规驾驶视频**，测算误报停让率（FPR）以及两者的差值“危险特异性 $\mathrm{FPR}_{\mathrm{Adv}} - \mathrm{FPR}_{\mathrm{Neu}}$”。[§4、§5](https://arxiv.org/html/2611.24376v1#S4)

### 主要结果与比较

| 实验模块与原表位置 | 对照组别 | 核心实测结果 | 诊断结论 |
| --- | --- | --- | --- |
| 决策分布转移（Table 1 & 2） | Qwen2.5-VL-3B（SFT / GRPO / GDPO）`CF` 对 `No-CF` | SFT `Pass@1`：Stop $+24.0\text{ pp}$，Keep $-14.2\text{ pp}$；GRPO：Stop $+24.0\text{ pp}$，Keep $-23.4\text{ pp}$；GDPO：Stop $+31.0\text{ pp}$，Decel $+39.8\text{ pp}$（原文 Table 2 载录 $+39.8\text{ pp}$，对应 Fig. 13 柱图绘出约 $+0.10$），Keep $-26.1\text{ pp}$ | 即使接上直接鼓励精准分类与奖惩对齐的强化微调（含取消 $R_{\mathrm{safe}}$ 消融），保守倾向不仅不消失反而在 GDPO 上更重。 |
| 共有后缀困惑度（Fig. 1 & 2） | 全 5 款模型 `No-CF` vs `CF` | `CF` 模型对共有真值前缀与决定后缀 $Y_{\mathrm{GT}}^{(-r)}$ 的困惑度在 `Stop`、`Decel.`、`Keep` 三类上全面更高 | CF 分支并不是无关旁白，而实实在在介入改变了后端动作与判断词元条件概率分布。 |
| TAM 视觉定位（Table 3） | InternVL2.5-1B & Qwen2.5-VL-3B（`decision` 提示下 `No-CF` 对 `CF`） | Qwen SFT $IoU_{\mathrm{tok}}$ / $F1_{\mathrm{gnd}}$：`17.38 / 32.05` vs `17.46 / 32.14`；GDPO：`17.43 / 31.51` vs `18.18 / 32.61`（InternVL 均约 `8–17`） | 增加 CF 推理既不显著集中关键字的视觉激活重合度，也不提高整体推理时的因果物框捕捉能力。 |
| 因果物体遮罩介入（Table 4） | 抹去致因物 / 非致因物 / 随机背景（决断翻转率） | Qwen2.5-VL-3B GRPO (`CF`)：Causal `0.520`，Non-causal `0.504`，Random `0.524`；GDPO (`CF`)：Causal `0.484` 甚至低于 Non-causal `0.548` 与 Random `0.531` | 论文指出人类在致因遮罩时选择敏感远超无关和随机遮罩，而全部 VLM（无论有无 CF）对三类视觉破坏呈近似无差别的 0.30–0.55 随机翻转。 |
| OmniDrive 日常轨迹横向率（Table 5） | `CF` vs `No-CF` 在全集与含弯真值子集 | $\tau=0.5\text{ m}$ 下：全集（$N=5,119$）变道率 $6.58\% \to 1.93\%$（$-4.65\text{ pp}$）；真值弯道子集（$1,676$）由 $18.85\% \to 5.55\%$（$-13.31\text{ pp}$）；左转弯（$697$）直降 $-20.95\text{ pp}$ | CF 引起的保守分布偏好延展到连续低层轨迹生成中，直接少做转向动作而恰好踩中直行占比高的常规基准偏向。 |
| 文本注入冲突误报测试（Table 6） | Qwen2.5-VL-3B 正常无事故视频 | `Baseline FPR`：No-CF $12.35\%\text{–}25.00\%$ 跳至 CF $61.01\%\text{–}69.00\%$；`Hazard Specificity`：No-CF $+0.71\text{–}+5.00\text{ pp}$，CF 反呈负值 **$-6.50\text{–}-14.21\text{ pp}$** | 加入与安全毫无关系的普通中性文本竟比危险警告触发更剧烈误刹，反驳了单纯依赖“风险关键词语义词库先验”的猜测，显示语言上下文整体脆弱。 |

### 消融与证据边界

作者排查了两项最直接的反驳解释：(1) **回复变长造成的虚假高熵**：`Table 7` 计算了回答平均长度与策略熵的皮尔逊相关系数，发现全部配置中 `CF` 模型的长度相关性一律**低于** `No-CF`（反而说明高熵并非单因多写废话拉低平均值所致）；(2) **奖励权重干扰**：`Table 12`（[附录 E](https://arxiv.org/html/2611.24376v1#A5)）去除强化奖励中偏袒刹车的 $R_{\mathrm{safe}}$ 后，Qwen2.5-VL-3B (GRPO) 仍维持 `Stop` `Pass@1` $+17.7\text{ pp}$、`Keep` $-12.6\text{ pp}$ 的偏向。不过，文中 `Table 4` 因果遮罩部分虽对照了人类行为性质（`§4.3` 文字述及），表格本身并未列出人类的具体翻转数值；另外整套内部熵和 PPL 分析无法不加开放权直接照搬到闭源黑盒驾驶大模型身上。[§4.3、§7](https://arxiv.org/html/2611.24376v1#S7)

## 应用场景与启发

1. **戳破“加了 CoT/CF 推理就代表具备因果理解”的性能归因幻觉**：与本周另一篇 `ReactBench-AD` 在行动层测出的“CoT 已经写对减速却照撞不误”、以及 `More Than Meets the Eye` 在表征层的发现形成绝佳互证。日后评估宣称依靠因果/反事实文案提分的端到端框架时，不能只晒常规 L2/NC 总榜，还应该把 `左/右横向变道率对比`、`非致因物体遮罩对照` 与 `无事故场景中性文本注入误报率` 一并做成常规压力检查表。
2. **揭示闭源只改文本监督的局限，指向与物理世界模型及闭环碰撞校验的深度融合**：静态文本问答无法让模型凭空长出视觉物理因果感；想要真让反事实起到作用，需把 counterfactual supervision 真正连进时空状态转移预测（例如交互式闭环仿真的几何响应）与针对性平衡的动作微调分布。

## 局限与阅读风险

1. **内部诊断仅能落地开源白盒 VLM，高阶连续闭环策略仍待映射**：当前 5 个模型均属基于离散元动作的开源通用 VLM 微调，尚未直接剖析拥有连续扩散动作专家的高阶系统（如 NVIDIA Alpamayo 系列）或纯闭环控制策略的语言-视觉脱节程度；且 OmniDrive 的分析主要统计了横向偏移阈值占比，而非完整重打闭环轨迹全套碰撞分数。[§5、§7](https://arxiv.org/html/2611.24376v1#S7)
2. **测试基座数据自动标注存在一定噪声（Human audit 86/100）**：8,005 片段虽源于 CCD 等有专家事故标志的真实数据，但具体成因文案、CF 问答与纵向元动作标签经由 `Qwen2.5-VL-32B-Instruct` 流水线生成，存在约 $14\%$ 的瑕疵率（`Table 10`）；且未单独针对同一场景的真实反事实配对渲染对照。[附录 C](https://arxiv.org/html/2611.24376v1#A3)
3. **代码与整理后标注集尚未实际放出**：作者项目主页与 GitHub 仓库当前仅展示说明与摘要，标注计划于 `26.12` 释出源码及文档，现阶段按该流程做全量复现存在 1 个月左右的资源窗口等待。[项目主页](https://ophd-hahao.github.io/projects/Rethink-CF/)

## 后续跟进

### 最小验证与停止条件

- **当前资源**：论文已被 NeurIPS 2026 主会接收，公开主页 `https://ophd-hahao.github.io/projects/Rethink-CF/` 与 GitHub 仓库 `https://github.com/OPhD-hahao/Rethink-CF` 截至 2026-11-21 仍为 README 说明状态（标注 `26.12 Code and Documentation`，code `release pending`）；其底片数据集 CCD/Nexar/COOOL、OmniDrive 以及 5 个基础模型 Qwen2.5-VL-3B / InternVL2 / VideoLLaMA2-7B 与 TAM 工具均为已开源公共资产。
- **最小实验**：利用项目主页尚未放出代码期间的等待窗口，基于自建或现有 VLM-VLA 基线（如开源 Qwen2.5-VL-3B + OmniDrive 或 `ReactBench-AD` 配对样本），仅抽样 200 段正常无事故前视视频复刻文中的“**中性无关文本提示 vs. 敌意危险提示注入冲突测试**”以及“**非因果路侧静态目标遮罩 vs. 路径关键障碍遮罩决策翻转测试**”。
- **成功信号**：若观察到同样存在高基准误停率与非致因物体遮罩后高翻转率（因果敏感度与随机背景抹除差值 $< 5\%$），即可坐实本地推理链路同样沦为语言分布重加权捷径。
- **停止/转向条件**：若实测模型接入显式 BEV/占用空间门控或多步时空预测损失后，抹去致因目标时决策翻转率显著高于无关/随机抹除（且对中性注入文本免疫），则说明视觉接地充分，无需因为对文本式 CF 的普遍质疑而放弃当前多模态融合路线。

### 来源与核验记录

- **主来源**：NeurIPS 2026 Main Track 录用论文（`arXiv:2611.24376v1`，摘要页：`https://arxiv.org/abs/2611.24376v1`，HTML 全文：`https://arxiv.org/html/2611.24376v1`，项目页：`https://ophd-hahao.github.io/projects/Rethink-CF/`，GitHub：`https://github.com/OPhD-hahao/Rethink-CF` 当前只含 README 与 `26.12` 发布日程，本地已归档完整 `neurips_2026.tex` 及 `ref.bib`，核验日期 2026-11-21）。
- **关键数据核对**：数据集结构与人类审校率（8,005 片段、2,620,356 帧、train 6,661 / test 1,344、86/100 可用率，[Appendix C](https://arxiv.org/html/2611.24376v1#A3) `Table 9–10`）；SFT/RFT `Pass@1/16` 增减（`Table 1–2`）、TAM 公式（[Appendix B](https://arxiv.org/html/2611.24376v1#A2)）与三项定位分数（`Table 3`）、因果遮罩翻转率（`Table 4`）、OmniDrive 横向率（`§5` 式 (1) / `Table 5`）、中性/对抗注入 FPR（`Table 6`）、熵长相关性（`Table 7`）与无 $R_{\mathrm{safe}}$ 消融（[Appendix E](https://arxiv.org/html/2611.24376v1#A5) `Table 12`）均逐字核对自 `neurips_2026.tex` 及编译 HTML；原图已打开 `rethink-cf-vlm-counterfactual-shortcut-figure-1.png`（`Fig. 4`）与 `rethink-cf-vlm-counterfactual-shortcut-figure-2.png`（`Fig. 13`）核查图注及柱高正负趋势。
- **关联文献一手核验**：[OmniDrive](https://arxiv.org/abs/2405.01533)、[SimLingo](https://arxiv.org/abs/2503.09594)、[More Than Meets the Eye](https://arxiv.org/abs/2510.04532) 与 [CausalDriveBench](https://arxiv.org/abs/2609.32157) 均已核对各自 arXiv 摘要页及原题与作者群。本次未拉取微调检查点实际复现训练或计算 TAM 微扰。
