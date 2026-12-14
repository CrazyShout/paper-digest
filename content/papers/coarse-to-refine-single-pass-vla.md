---
{
  "id": "coarse-to-refine-single-pass-vla",
  "tag": "end-to-end-autonomous-driving",
  "tags": [
    "end-to-end-autonomous-driving",
    "agentic-driving"
  ],
  "title": "Coarse-to-Refine: Trajectory Self-Refinement in Single Autoregressive Pass for Driving VLA",
  "source": "NeurIPS 2026 Poster | arXiv:2612.04922v1 (2026-12-03) | https://arxiv.org/abs/2612.04922 | Project: https://mashiroln.github.io/coarse2refine/ | Code: https://github.com/Mashiroln/Coarse2Refine",
  "authors": [
    "Canyu Chen",
    "Yuguang Yang",
    "Jianing Pang",
    "Zhewen Tan",
    "Cheng Chi",
    "Chunyang Liu",
    "Kehua Sheng",
    "Linlin Yang",
    "Xiaoyan Luo",
    "Bo Zhang",
    "Yan Wang",
    "Baochang Zhang"
  ],
  "affiliations": [
    "Beihang University",
    "Institute for AI Industry Research, Tsinghua University",
    "Renmin University of China",
    "DiDi",
    "Communication University of China",
    "Beihang University Hangzhou Innovation Research Institute"
  ],
  "comment": "发表于 NeurIPS 2026 并已开源代码：将自回归驾驶 VLA 的输出顺序从“前缀推理→轨迹”重构为单次自回归内的“粗轨迹→精修推理→精修轨迹”（C2R），配合引导式自精修数据合成（GSRS）与分段加权软自适应策略优化（SWSAPO）强化学习。通过空白暂停 token 对照与逐层激活归零干预证明：模仿学习增益主要源于粗到精轨迹修正结构，而强化学习则必须依赖具语义的显式推理 token（暂停 token 在 RL 下会坍缩失效）。仅用单前视相机与 Qwen3-VL-4B 即在 NAVSIM v1（92.1 PDMS）、NAVSIM v2（90.4 修正 EPDMS / 87.2 原始 EPDMS）及 NavHard（无额外数据 34.0、结合 SimScale 达 42.8 EPDMS）全面刷新最优记录。"
}
---

## 一句话定位

现有显式推理驾驶视觉—语言—动作（VLA）模型几乎清一色采用“先写场景推理、再输出轨迹”的前缀推理（Prefix Reasoning），但在教师强制（teacher forcing）监督微调下，轨迹 token 直接窥见真值推理前缀容易形成捷径，推理与轨迹生成实则松散解耦。已被 NeurIPS 2026 接收（Poster）并开源的 `Coarse-to-Refine (C2R)` 在不引入外部规划头或多轮反馈循环的前提下，把文本路径点 VLA 的单次自回归序列改写为 **`粗轨迹草稿 -> 精修推理 -> 精修轨迹`**，通过交错式引导自精修数据合成（GSRS）与分段加权软自适应策略优化（Segment-Weighted SAPO）完成“模仿学习→可验证奖励强化学习（RLVR）”训练。论文更用两组对照拆清了一个长期争议：**在模仿学习阶段，用无语义暂停（pause）token 替代推理文本几乎不掉分（`88.69` vs `88.28` EPDMS$^\dagger$），说明 SFT 增益来自“先出草稿再修正”的自回归结构本身；但一旦进入 RLVR 阶段，暂停 token 模型彻底坍缩，唯独显式精修推理能把语义转化为梯度优化空间**。仅凭单路前视相机与 `4B` 主干（`Qwen3-VL-4B`），C2R 在 NAVSIM v1 拿到 **`92.1` PDMS**（同主干前缀推理基线仅 `86.5`）、NAVSIM v2 拿到 **`90.4` EPDMS$^\dagger$**（原始聚合口径 `87.2`），并在两阶段分布偏移基准 NavHard 上刷新无额外数据 VLA 记录（**`34.0` EPDMS**，叠加 SimScale 达 **`42.8`**，外接免训练 DrivoR 打分器达 **`49.6`**）。

## 论文要解决的问题

### 问题与假设

自回归驾驶 VLA 将未来 4 秒（`2 Hz` 共 8 个自车坐标系路径点 $w_k=(x_k, y_k, \psi_k)$）直接序列化为普通文本 token 生成。主流显式推理方法遵循前缀分解 $p_\theta(R,\tau\mid\mathcal{X}) = p_\theta(R\mid\mathcal{X})p_\theta(\tau\mid\mathcal{X},R)$：一方面，在没有任何具体候选轨迹时让模型凭空用文字规划连续几何运动十分抽象；另一方面，SFT 阶段生成 $\tau$ 时上下文里摆着离线大模型标注的真值推理 $R^*$，导致后续激活干预时把前缀推理层的隐藏状态直接清零，最终轨迹的对数似然在早中层非但没降反而微升（`+0.05 / +0.07`），暴露出模型并未在因果上有效利用自生成推理。而隐式推理或无推理路线（如 `NoRD`、`LaST-VLA`）直接删掉或压缩语言推理，又丧失了语言空间在强化学习阶段的可探索抓手。

作者提出假设：若让策略先仅凭视觉与状态输入 $\mathcal{X}$ 独立给出一段粗轨迹 $\tau^c$，再让显式推理 $R^{\mathrm{ref}}$ 专门审视“这段具体草稿相对当前交通要素哪里过快、过慢或偏离车道”，最后在同一次自回归传递末尾输出修正后的精修轨迹 $\tau^f$，就能把“抽象空想规划”降维成职责分明的“草稿评估与残差修订”，既在 SFT 阶段消除真值前缀泄漏，又为后续 RLVR 提供真正挂钩最终轨迹质量的推理 token。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| DriveFine（[arXiv:2602.14577](https://arxiv.org/abs/2602.14577)）与 ELF-VLA（CVPR 2026，[arXiv:2603.01063](https://arxiv.org/abs/2603.01063)） | DriveFine 基于 8B 掩码扩散模型做迭代去噪精修；ELF-VLA 依托 8B 主干从历史失败轨迹中构建显式反馈修正学习。 | 二者或依赖非自回归扩散规划架构、或依赖 8B 级模型与外部反馈回路；C2R 保持纯文本路径点架构，在 `4B` 单前视相机单次自回归前向内内化完成 `草稿→反思→精修`，NAVSIM v1 以 `92.1` PDMS 超越 `8B` 的 DriveFine（`91.8`）与 ELF-VLA（`91.0`）。 |
| LaST-VLA（[arXiv:2603.01928](https://arxiv.org/abs/2603.01928)）与 NoRD（CVPR 2026，[arXiv:2602.21172](https://arxiv.org/abs/2602.21172)） | 认为显式文本思维链存在感知—符号冲突或标注昂贵，分别改为潜时空连续推理或彻底移除推理文本。 | C2R 用受控消融澄清了隐式/无推理在 SFT 有效却在 RL 受限的根源：无语义暂停 token 虽能在 SFT 追平显式推理，但在 RLVR 下直接崩溃无法产出合法轨迹；保留显式精修推理才能支撑 RLVR 将 EPDMS$^\dagger$ 从 `88.28` 推高至 `90.4`。 |
| ReCogDrive（ICLR 2026，[arXiv:2506.08052](https://arxiv.org/abs/2506.08052)）与 DEFT-RLVR（[本站报告](../deft-rlvr-verifiable-driving-reasoning/)，arXiv:2608.01755） | ReCogDrive 用 VLM 特征条件化独立扩散规划器并做去噪链 GRPO；DEFT-RLVR 针对前缀推理 VLA 设计解耦探索与可验证奖励强化学习。 | C2R 不挂载独立扩散规划头，直接输出文本路径点，且把推理从前缀位置挪到粗/精轨迹之间，针对三段式序列提出仅对 $\tau^f$ 计奖、按距离递增赋权 $(0.25, 0.70, 1.60)$ 的分段加权 SAPO。 |
| Rethink-CF（NeurIPS 2026，[本站报告](../rethink-cf-vlm-counterfactual-shortcut/)，arXiv:2611.24376） | 揭示驾驶 VLM 常学到脱离图像的语言表面捷径，未真正建立视觉证据到决策的因果依赖。 | C2R 用逐层激活归零干预与 EAGLE 图像遮挡充分区域分析直接度量因果依赖，证实精修推理对视觉输入的影响力得分（`0.099`）较前缀推理（`0.047`）翻倍，关键目标识别所需最小可见图像面积从 `40%` 缩至 `16%`。 |

## 方法和系统设计

### 单次自回归三段式建模与交错数据合成（GSRS）

给定单前视相机图像、高层导航指令与 `1.5 s` 自车运动历史组成的观测 $\mathcal{X}$，C2R 在同一条自回归输出序列中依次生成粗轨迹 $\tau^c$、三字段精修推理 $R^{\mathrm{ref}}$（依次为 `critical_objects` 12 类关键要素核查、`meta_behaviour` 速度与操纵类别、`explanation` 粗到精修订理由）以及精修轨迹 $\tau^f$（论文 Eq. 2）：

$$
p_\theta(\tau^c, R^{\mathrm{ref}}, \tau^f \mid \mathcal{X}) = p_\theta(\tau^c \mid \mathcal{X})\, p_\theta(R^{\mathrm{ref}} \mid \mathcal{X}, \tau^c)\, p_\theta(\tau^f \mid \mathcal{X}, \tau^c, R^{\mathrm{ref}})
$$

由于公开驾驶数据集只有单一真值轨迹 $\tau$，无法直接提供 $(\tau^c, R^{\mathrm{ref}}, \tau^f)$ 三元组，作者设计了数据构建（G1/G2）与监督微调（I1/I2）交错推进的四步管线（Figure 2c–d）：

- **G1 前缀引导标注 $\to$ I1 预热微调（Warmup SFT）**：在约 `103K` 个 `navtrain` 训练场景上，先根据人类轨迹速度变化与导航指令生成简单规则提议，交由离线大模型 `Qwen3-VL-235B` 结合前视图核验修正（绝非照抄：规则提议中 `64.64%` 的匀速标签经核验调整为 `48.86%`，Table 7），得到前缀数据 $(R, \tau)$；在 `Qwen3-VL-4B` 上全参微调 3 个 epoch（Eq. 3 标准助手 token 交叉熵损失），产出预热策略 $\pi_{\mathrm{warmup}}$。
- **G2 自精修轨迹与推理由来合成 $\to$ I2 C2R 微调**：用 $\pi_{\mathrm{warmup}}$ 在每个训练场景上采样多条候选轨迹，经标准 NAVSIM 评分器选出最高分轨迹作为精修目标 $\tau^f$（训练集配对统计显示，$\tau^f$ 的平均 PDMS 达 `96.41`、`>=95` 分占比达 `87.99%`，显著高于人类原始日志轨迹的 `94.10` 与 `54.58%`，Table 6），同时将人类轨迹置于序列首段作为 $\tau^c$（受控实验 Table 4a 证明把 $\tau^c$ 换成 $\pi_{\mathrm{warmup}}$ 贪心生成轨迹效果同样达 `89.83` PDMS），再由 `Qwen3-VL-235B` 对照图像与 $(\tau^c, \tau^f)$ 差异标注精修解释 $R^{\mathrm{ref}}$，最后从 $\pi_{\mathrm{warmup}}$ 初始化全参训练 3 个 epoch 得到 C2R SFT 模型。

### 分段加权软自适应策略优化（SWSAPO）与单遍推理

进入 RLVR 阶段后，模型先利用自适应多样性感知采样（ADAS）筛出组内奖励方差非退化的信息量训练场景。对每个输入采样一组 $G$ 条完整自回归响应 $y=(\tau^c, R^{\mathrm{ref}}, \tau^f)$，**仅解析末尾精修轨迹 $\tau^f$ 计算可验证奖励** $\mathcal{R}(\mathcal{X}, y)=\mathcal{S}_{\mathrm{nav}}(\tau^f; \mathcal{X})$（无法解析则记 `0` 分，避免对中间文本做奖励投机），组内标准化得到相对优势 $A$。

为克服 GRPO 硬截断在长三段序列上的不稳定性，并使梯度更新幅度匹配各段与受奖轨迹 $\tau^f$ 的因果距离，作者在软门控策略优化 SAPO（以平滑 Sigmoid 门控 $g_\alpha(r_t)=\frac{4}{\alpha}\sigma(\alpha(r_t-1))$ 替代似然比 $r_t$ 硬裁剪）基础上引入分段权重 $w_{s(t)}$（Eq. 4）：

$$
\mathcal{L}_{\mathrm{SWSAPO}} = -\frac{1}{\sum_t m_t}\sum_t m_t \, A \, g_\alpha(r_t)\, w_{s(t)}, \qquad w_{\mathrm{coarse}} < w_{\mathrm{reasoning}} < w_{\mathrm{refined}}
$$

实际训练中三段权重设为 $(w_c, w_r, w_f) = (0.25, 0.70, 1.60)$（Table 10）。算力开销十分克制：在单台 $8\times\text{H100}$ 节点上，两轮 SFT 合计约 `62 H100 GPU-h`，RLVR 约 `144 H100 GPU-h`。推理阶段完全不需要 `Qwen3-VL-235B`、外部评分器或多轮循环：输入单帧前视图、导航指令与 `1.5 s` 历史，`4B` 模型一次自回归吐出平均约 `576` 个 token，解析末尾 $\tau^f$ 即为最终控制轨迹。

## 关键图与可视化结果

![原论文 Figure 2：Coarse-to-Refine 单次自回归序列、因果掩码对比、GSRS 交错合成与 SWSAPO 强化学习总览](../../assets/papers/coarse-to-refine-single-pass-vla-figure-1.png)

原论文 Figure 2 汇总了方法全貌：(a) 展示推理期单次自回归依次输出粗轨迹 $\tau^c$、三要素精修推理 $R^{\mathrm{ref}}$ 与精修轨迹 $\tau^f$；(b) 的注意力掩码矩阵点明了与前缀推理（I1）的本质差异——在 I2 中首段 $\tau^c$ 仅能看到场景输入 $\mathcal{X}$（无任何人工文本标签泄漏），而末段 $\tau^f$ 同时汇聚了 $\mathcal{X}$、$\tau^c$ 与 $R^{\mathrm{ref}}$ 的完整上下文；(c)–(d) 展示 G1/I1/G2/I2 交错构造 $(\tau^c, R^{\mathrm{ref}}, \tau^f)$ 监督数据的闭环；(e) 展示 RLVR 阶段仅对 $\tau^f$ 赋予 NAVSIM 验证奖励并按三段递增权重回传 SWSAPO 梯度。

![原论文 Figure 4：前缀推理与 C2R 在不同解码层区间对各前序字段的激活归零因果干预对比](../../assets/papers/coarse-to-refine-single-pass-vla-figure-2.png)

原论文 Figure 4（源码 `figure-05.pdf`）给出了全文最有说服力的机制诊断：(a) 对比两种模板在最终轨迹前的字段顺序；(b) 在教师强制下将 `Qwen3-VL-4B` 的 36 层解码器分为早层（`L0–11`）、中层（`L12–23`）和晚层（`L24–35`），分别把前序某字段的隐藏状态置零，测量最终轨迹平均对数概率变化 $\Delta\mathrm{logprob}$（越负代表依赖越强，左上三角为 C2R，右下三角为 Prefix Reasoning）。可以直观看到：在 `reasoning` 列中，将 C2R 的精修推理置零会导致最终轨迹对数似然在早/中/晚层分别显著下跌 **`-0.47 / -0.16 / -0.11`**；而对 Prefix Reasoning 做同样置零在早/中层竟出现 **`+0.05 / +0.07`** 的正变化、晚层仅 `-0.02`，直接证明前缀推理下的轨迹预测几乎绕开了推理文本，而 C2R 真正把推理纳为了轨迹修订的因果中介。

## 实验结论与证据

### 三大基准主要结果

作者在非反应式闭环基准 **NAVSIM v1**（PDMS）、扩展舒适度与规则合规的 **NAVSIM v2**（同时汇报原始 EPDMS 与官方修复下游聚合缺陷后的 EPDMS$^\dagger$）以及两阶段分布偏移伪闭环基准 **NavHard**（Stage 1 真实图像 + IDM 反应式背景车，Stage 2 自车位姿扰动合成渲染视图，最终分为两阶段 EPDMS 乘积）上评测同一套单前视相机 `Qwen3-VL-4B` 架构：

| 评测基准与原表位置 | 代表对照方法（主干与传感器） | 核心子项表现 | 综合总分 |
| --- | --- | --- | ---: |
| NAVSIM v1 NavTest（Table 1） | DiffusionDriveV2（`3×C+L`）/ ReCogDrive（`8B, 3×C`）/ DriveFine（`8B, 1×C`） | NC `98.3 / 97.9 / 98.8`，EP `87.5 / 87.3 / 86.9` | PDMS：`91.2 / 90.8 / 91.8` |
| NAVSIM v1 NavTest（Table 1） | ELF-VLA（`8B, 1×C`）/ LaST-VLA（`8B, 1×C`）/ FLARE（`4B, 1×C`） | NC `98.9 / 98.7 / 98.5`，EP `85.3 / 86.8 / 86.0` | PDMS：`91.0 / 91.3 / 91.4` |
| NAVSIM v1 NavTest（Table 1） | Prefix Reasoning 同主干基线 vs **C2R（`Qwen3-VL-4B, 1×C`）** | NC `97.8` $\to$ **`98.8`**，DAC `95.1` $\to$ **`97.9`**，EP `80.4` $\to$ **`89.0`** | PDMS：`86.5` $\to$ **`92.1`** |
| NAVSIM v2 NavTest（Table 2） | DriveVLA-W0 / LaST-VLA / DriveFine（均 `8B`） | DriveFine：EP `88.2`，TTC `97.8`，EC `84.7` | EPDMS：`86.5 / 87.1 / 87.1`（DriveFine $^\dagger$`89.7`） |
| NAVSIM v2 NavTest（Table 2） | **C2R（`Qwen3-VL-4B, 1×C`）**（人类真值参考：`90.3` / $^\dagger$`95.5`） | NC `98.9`、DAC `97.9`、TLC **`99.9`**、EP **`91.1`**、TTC **`98.3`**、EC `83.2` | EPDMS：**`87.2`**（$^\dagger$**`90.4`**） |
| NavHard 无额外数据（Table 3） | ReCogDrive / DriveFine / Curious-VLA | Stg.1 EPDMS：`68.9 / 74.4 / 67.8`；Stg.2：`37.8 / 41.0 / 39.4` | Final：Curious-VLA `27.6`（前二者未报合并分） |
| NavHard 无额外数据（Table 3） | **C2R（仅 `navtrain`）** | Stg.1 **`80.1`**，Stg.2 `41.6`（Stg.2 EP **`92.5`**） | Final：**`34.0`** |
| NavHard 含合成扩展 / 打分器（Table 3） | DiffusionDrive + SimScale / RAP-DINO（`+500k` 栅格）/ **C2R + SimScale** | C2R+SimScale：Stg.1 **`80.9`**，Stg.2 **`53.3`**（外接 16 候选 DrivoR 打分器达 `49.6`） | Final：`32.8 / 39.6` / **`42.8`** |

值得注意的是，与许多使用 PDMS 强化学习后在 NAVSIM v2 扩展舒适度（EC）上暴跌至 `20–30` 分的方法不同，C2R 在 RLVR 后的 EC 依然稳定保持在 **`80.2–83.2`**（Table 2 & Table 14），使得同一模型在 v1 与 v2 两套协议下同时登顶。

### 机制解耦消融与推理延迟边界

- **SFT 靠修订结构、RLVR 靠显式推理语义（Section 5.1–5.2，Figure 3 & Table 5 & Table 12–15）**：
  - 在 SFT 阶段，固定相同的 G2 精修轨迹目标 $\tau^f$，前缀推理 `Prefix-Refined` 仅得 `85.97` EPDMS$^\dagger$（`87.06` PDMS），而 `C2R-Guided` 跳升至 `88.28` EPDMS$^\dagger$（`89.87` PDMS），排除了“高分只是因为 G2 挑了更好的目标轨迹”的替代解释。
  - 更令人意外的是，在 SFT 阶段直接删掉推理的 `Coarse-Refine (CR)`（`88.72`）或用等长空白暂停 token 替换推理的 `Coarse-Pause-Refine (CPR)`（`88.69`）与完整 `C2R-Guided`（`88.28`）难分高下，且跨 `Qwen3-VL-4B / 8B / InternVL3.5-8B` 三种主干 C2R 均比前缀推理稳定高出 `+1.04 / +1.32 / +2.66` EPDMS$^\dagger$（Table 5a）。
  - 但一旦从各自 SFT 起点启动 RLVR（Table 5b），**`CPR` 直接坍缩为无限重复输出暂停 token、产不出任何合法轨迹**；唯有携带真实语义推理的 C2R 能经 GRPO（`89.60`）$\to$ SAPO（`89.69`）$\to$ **SWSAPO（`90.4`）** 持续跃升（且领先同样经过 RLVR 的 `Prefix-Refined` `90.40` vs `88.25`，Table 15）。
- **推理期的真实自纠偏能力与串行解码耗时（Table 4b、Appendix I Figure 10 & Appendix M Table 19 / Table 21）**：在 NavTest 标准推理中，C2R 自己首段吐出的粗轨迹 $\tau^c$ 已达 `89.8` PDMS，经中间推理自修订后的 $\tau^f$ 进一步提升 `+2.3` 分至 `92.1`（且按粗轨迹初始质量四分位拆解，修正幅度集中在最差 `0–25%` 分位样本上，而把人类 GT 轨迹预填为 $\tau^c$ 时模型非但不会胡改破坏，还将 `94.4` 微升至 `94.8`）。**阅读时必须留意的代价是推理时延**：由于单次自回归需输出约 `576.3` 个文本 token（前缀基线为 `365.6` 个），在单张 NVIDIA H20（vLLM 0.26.0 + n-gram 投机解码，batch=1）上，单场景串行端到端耗时为 **`1.98 s`**（其中解码占 `1.87 s`；启用语言层静态 FP8 W8A8 + CUDA Graphs 后降至 **`1.54 s`**，Table 21）。虽然快于 `AutoVLA` 文本路径（`9.31 s`）和 `OneVL AR CoT`（`6.58 s`），但目前尚不能直接满足 `10 Hz` 车载实时闭环控制。

## 应用场景与启发

C2R 为驾驶 VLA 与具身智能决策提供了一个极具普遍性的序列建模洞察：**不要让语言推理在动作尚未成形前“空对空”写作文，而应先让模型快速给出一个零语言依赖的直觉动作草稿，再把语言放到“审稿人”的位置上做有据可依的残差纠偏**。这种重排无需更改任何底层 VLM 架构或外挂扩散头，就能同时拿走动作克隆的高起点与 RLVR 显式思维链的可优化性，非常适合用作离线高精伪标签挖掘器、困难场景重打分教师或慢系统规划参考源。

若将本文与同期的 [GlanceDrive](../glancedrive-realtime-driving-vla/) 对照阅读，还能看到一条清晰的研究汇合点：C2R 在 `1.54–1.98 s` 的文本路径点自回归里证明了“先草稿后反思”的决策上限（`92.1` PDMS），但受制于逐字符吐出两次 8 点坐标文本与长段落解释；若能将 C2R 的草稿与修订压缩进连续流匹配动作头或前缀树结构化修订短语中，就有望在不牺牲实时性的前提下保留单遍自纠偏能力。

## 局限与阅读风险

- **秒级串行文本解码延迟未在实时闭环检验**：如 Appendix M（Table 19 & Table 21）如实披露，C2R 在单张 H20 上经 FP8 优化后单次决策仍需 `1.54 s`（BF16 为 `1.98 s`）。NAVSIM v1/v2 与 NavHard 均为固定时刻状态推进的离线/伪闭环评分，不惩罚模型推理期间的车辆盲行延迟；若直接放入计入真实推理延迟的实时闭环（如 AlpaSim real-time 协议），秒级延迟将构成严重部署障碍。
- **训练目标与奖励同源依赖 NAVSIM 规则评分器**：GSRS 的 G2 样本筛选与 RLVR 的在线奖励均直接调用 NAVSIM 规则评分器 $\mathcal{S}_{\mathrm{nav}}$，尚未接入可学习的通用交互打分器，也尚未在 CARLA / Bench2Drive / AlpaSim 等完全独立的第三方多相机闭环仿真器上验证跨基准迁移性。
- **离线数据构建依赖百亿/千亿级教师 VLM**：虽然部署推理只需 `4B` 模型，但离线构造 `103K` 场景的 G1 与 G2 推理标签需调用两轮 `Qwen3-VL-235B`，迁移到百万级私域车队日志时存在一定的离线标注算力成本；此外主表与消融均未汇报多次独立随机种子训练的置信区间。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-15`）**：NeurIPS 2026 论文全文 `arXiv:2612.04922v1`（全文共 36 页，含正文与详尽附录）、项目主页 [mashiroln.github.io/coarse2refine](https://mashiroln.github.io/coarse2refine/) 与官方代码仓库 [github.com/Mashiroln/Coarse2Refine](https://github.com/Mashiroln/Coarse2Refine) 均已公开在线，且底层基准 [autonomousvision/navsim](https://github.com/autonomousvision/navsim) 公开可用。
- **最小实验**：利用开源仓库与 `C2R` 检查点，测算一条低延迟压缩变体——保留 $\tau^c \to R^{\mathrm{ref}} \to \tau^f$ 因果顺序，但在 G2 / I2 / RLVR 中裁掉占解码耗时一半（`0.98 s`）的长自然语言 `explanation` 字段，仅保留紧凑结构化的 `critical_objects + meta_behaviour`（约 15–20 个 token）甚至将其替换为前缀树单次并行打分，在 NAVSIM v2 与 NavHard 上对比完整 C2R 的 EPDMS$^\dagger$、RLVR 收敛稳定性与 H20 端到端时延。
- **成功信号**：精简结构化精修推理在 RLVR 阶段不发生类似 `CPR` 暂停 token 的坍缩，NAVSIM v2 EPDMS$^\dagger$ 保持在 `89.8` 以上（损耗 `<0.6` 分），同时将单次自回归总 token 数压缩 60% 以上、端到端推理延迟压入 `400 ms` 以内。
- **停止/转向条件**：若去掉自由文本 `explanation` 后 RLVR 增益大幅缩水（接近 SFT 的 `88.3` EPDMS$^\dagger$），则说明细粒度空间修订语言对文本坐标梯度分配不可或缺，应转向把文本坐标序列化改为单步潜向量投影接轻量流匹配残差头，而非单纯裁剪推理字数。

### 来源与核验记录

- 依据版本：`arXiv:2612.04922v1`（`2026-12-03` 提交发布，备注 `Accepted at NeurIPS 2026 as Poster`），核验日期 `2026-12-15`。
- 全文核验范围：已完整核对正文 Sections 1–6 与附录 Sections A–F, I–N（原 LaTeX 跳过 G/H 节号），包括 Eq. 1–4、Table 1（`tab:v1`）、Table 2（`tab:v2`）、Table 3（`tab:navhard`）、Table 4（`tab:coarse_source`）、Table 5（`tab:formulation`），以及附录数据质量统计 Table 6–7、超参与算力 Table 8–11、子项拆解 Table 12–16、打分器与 Best-of-N Table 17–18 及延迟剖析 Table 19–21；已逐张打开核验 `public/assets/papers/coarse-to-refine-single-pass-vla-figure-1.png`（原论文 Figure 2）与 `figure-2.png`（原论文 Figure 4 / `figure-05.pdf`）；已在线核验项目页与 GitHub 仓库 [Mashiroln/Coarse2Refine](https://github.com/Mashiroln/Coarse2Refine) 公开可用。
- 相关工作一手入口：DriveFine [arXiv:2602.14577](https://arxiv.org/abs/2602.14577)、ELF-VLA [arXiv:2603.01063](https://arxiv.org/abs/2603.01063)、LaST-VLA [arXiv:2603.01928](https://arxiv.org/abs/2603.01928)、NoRD [arXiv:2602.21172](https://arxiv.org/abs/2602.21172)、ReCogDrive [arXiv:2506.08052](https://arxiv.org/abs/2506.08052)、DEFT-RLVR（[本站报告](../deft-rlvr-verifiable-driving-reasoning/)，arXiv:2608.01755）、Rethink-CF（[本站报告](../rethink-cf-vlm-counterfactual-shortcut/)，arXiv:2611.24376）。
- 未执行部分：本次未在本地集群调用 `Qwen3-VL-235B` 重建 GSRS 数据集或重跑 `206` H100 GPU 小时的 SFT + SWSAPO 训练。
