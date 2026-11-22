---
{
  "id": "molarx-vlm-domain-shift-repair",
  "tag": "agentic-driving",
  "tags": [
    "agentic-driving",
    "end-to-end-autonomous-driving",
    "autonomous-driving-testing"
  ],
  "title": "Locating and Repairing Domain Shift in VLM Trajectory Planning",
  "source": "NeurIPS 2026 主会已录用（Camera-Ready LaTeX 声明） / arXiv:2611.10720v1 / https://arxiv.org/abs/2611.10720v1 / 固定全文 https://arxiv.org/html/2611.10720v1 / 官方代码 https://github.com/ZhihongCui/MoLaRx",
  "authors": [
    "Zhihong Cui",
    "Hengyu Liu",
    "Michael Alexander Riegler",
    "Guandong Xu",
    "Amir Taherkordi",
    "Tor Skeie"
  ],
  "affiliations": [
    "Department of Informatics, University of Oslo",
    "Department of Computer Science, Aalborg University",
    "Simula Metropolitan Center for Digital Engineering (SimulaMet)",
    "The Education University of Hong Kong",
    "Simula Research Laboratory"
  ],
  "comment": "MoLaRx 先消除 VLM 规划提示中的数值文本捷径以恢复视觉依赖（ImgDep 达 +172% 至 +442%），再用运动学配对样本的因果激活修补（CIS）按模态与层划分对齐区、微调区和冻结区，实施仅浅层注意力 MMD、中层 LoRA 的靶向无监督域适应（CISR）。在 nuScenes 与 Argoverse 2 的三款 VLM 上取得最低迁移误差与 50%–60% 可训练参数缩减，但主实验采用直推式无标签目标域对齐，且反向迁移对比结果并不占优。"
}
---

## 一句话定位

MoLaRx 面向视觉语言模型（VLM）轨迹规划器的跨城市域偏移（如波士顿$\to$新加坡、匹兹堡$\to$迈阿密），首先发现标准单帧加数值文本提示会使规划器完全忽略图像通道（图像依赖度 $\mathrm{ImgDep}$ 为 $-0.60\%$ 至 $-0.32\%$），为此提出三帧时序输入+去数值提示的视觉接地微调（恢复 $\mathrm{ImgDep}$ 至 $+172\%$ 至 $+442\%$）；随后基于 100 对运动学匹配跨域样本执行因果激活修补，计算跨模态—跨层的因果重要性得分（CIS），按各架构注意力掩码特性自动切分浅层对齐区 $\Phi_{\mathrm{align}}$、中层微调区 $\Phi_{\mathrm{tune}}$ 和深层冻结区 $\Phi_{\mathrm{freeze}}$，并施以解耦的注意力 MMD + 任务 LoRA + 冻结组合修复（CISR）。在 nuScenes 与 Argoverse 2 的三款 VLM 上，MoLaRx 相比全层 LoRA 节省 50%–60% 可训练参数（$3.8\text{M–}5.0\text{M}$ vs $7.6\text{M–}12.5\text{M}$）、比最强 LoRA 基线快 8.4–10.9 ms，并在线路与域差指标上全部占优；实验基于开环轨迹评测，主表使用直推式无标签目标输入，且附录补充的反向迁移复现显示其与全层 LoRA 尚无稳定胜负排序。[§1–5，附录 A–C](https://arxiv.org/html/2611.10720v1#S1)

## 论文要解决的问题

### 文本数值捷径与全层均匀域对齐为什么会失效

将 VLM 微调为端到端轨迹规划器并部署到新城市时面临两个结构性障碍。第一，主流提示格式常把历史自车速度、跟车距离和前车速度直接写入文本，仅配单帧前视图像；附录 B 反事实灰度图替换检验表明，该配置下 VLM 几乎完全依赖文本数字拟合轨迹，将整张相机画面置为常量灰图后的轨迹误差不升反降（$\mathrm{ImgDep}$ 在 $-0.60\%$ 至 $-0.32\%$ 之间）。此时任何针对视觉表征的域适应诊断都失去意义。第二，在真正依赖视觉的规划器上，经典跨域方法把域偏移视作单一标量目标：在所有层均匀施加最大均值差异（MMD）等特征拉平会破坏负责运动推理和坐标生成的深层表征，导致规划彻底崩溃；常规相关性探针（如域判别准确率 DPA）则在所有层均超过 95% 而缺乏可操作的分区信息。[§1–2，附录 B](https://arxiv.org/html/2611.10720v1#S1)

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| [ROME](https://arxiv.org/abs/2202.05262)（Kevin Meng 等，NeurIPS 2022） | 利用因果中介分析与激活修补定位自回归语言模型中的单个关键 MLP 站点并做闭式秩一知识编辑。 | 将激活修补拓展至连续 6 航路点回归的多模态 VLM 规划器，构造运动学配对跨域样本计算（模态 $\times$ 层）二维 CIS 张量，支撑分布级而非单条事实级修复。 |
| [Surgical Fine-Tuning](https://arxiv.org/abs/2210.11466)（Yoonho Lee 等，ICLR 2023） | 针对输入/特征/输出偏移启发式手动选择微调特定层段，单一有监督微调策略作用于选定层块。 | 用 CIS 自动划分最多三个互斥层区，并为视觉对齐区匹配无监督注意力 MMD、为中层微调区匹配源域有监督 LoRA，在前缀双向注意力 VLM 上自动退化为二区两算子组合。 |

## 方法和系统设计

### 前置视觉接地微调：消除数值文本捷径

在开展任何因果诊断前，MoLaRx 必须先消除纯文本捷径（[附录 B，式 (23)–(24)](https://arxiv.org/html/2611.10720v1#A2)）：从提示词中删除自车速度、跟车距离与前车速度等数值文本特征，仅保留高层任务指令 $\mathbf{c}_{\mathrm{task}}$，并将单帧图像扩充为时间间隔 $\Delta t = 0.5\text{ s}$ 的连续 3 帧前视图像 $\{\mathcal{I}_{t-1}, \mathcal{I}_t, \mathcal{I}_{t+1}\}$（按各 VLM 原生处理器分辨率（native processor size）输入以提供估算位置、速度与二阶加速度所需的最少视觉观测量），随后在源域标注集 $\mathcal{S}_s$ 上用标准自回归损失微调（式 (24)）。定义图像依赖度 $\mathrm{ImgDep}(f) = (E_s(f \circ \text{blank}) - E_s(f)) / E_s(f)$（将全部相机图像替换为常量灰图后源域轨迹误差的相对增幅，附录 A.3 式 (22)）：经过该改造，三款 VLM 在两个数据集上的 $\mathrm{ImgDep}$ 从负值跃升至 **`+172%` 至 `+442%`**（表 7 / 附录表 `tab:tvg`）。[附录 A.3，附录 B](https://arxiv.org/html/2611.10720v1#A2)

### 因果重要性得分（CIS）与功能分区公式

基于视觉接地后的源域模型 $f_{\Theta'}$，论文构造由 $N = 100$ 对运动学最邻近配对（按自车速度、跟车距离与前车速度三维内容向量 $\mathbf{k}(\cdot)\in\mathbb{R}^3$ 匹配，[§3.1 定义 3](https://arxiv.org/html/2611.10720v1#S3.SS1)）组成的跨域样本分布 $\mathcal{P}_{\mathrm{paired}}$，使每对样本共享近似动力学而仅城市视觉风格与交通布局不同。对每种模态 $m \in \{\mathrm{img}, \mathrm{txt}\}$ 与第 $l \in \{0, \dots, L-1\}$ 层，在前向推理目标域输入 $\mathbf{x}_t^i$ 时，将第 $l$ 层隐状态中属于模态 $m$ 的行向量块 $\mathbf{H}^{(l)}_{\mathcal{M}_m}(\mathbf{x}_t^i)$ 替换为源域配对样本的对应激活 $\mathbf{H}^{(l)}_{\mathcal{M}_m}(\mathbf{x}_s^i)$，并继续执行后续 $l+1 \dots L-1$ 层推理得到反事实轨迹 $\widetilde{\mathbf{Y}}^{(l,m)}$，据此计算 $K=6$ 个航路点（未来 0.5 s 至 3.0 s）的平均 $\ell_2$ 位移变化作为 **CIS 张量元素 $\widehat{\boldsymbol{\Psi}}[m,l]$**（单位：米，[§4.1 式 (8)–(9)](https://arxiv.org/html/2611.10720v1#S4.SS1)）：

$$
d_i^{(l,m)} = \frac{1}{K}\sum_{k=1}^{K}\big\|\widetilde{\mathbf{Y}}^{(l,m)}(\mathbf{x}_s^i, \mathbf{x}_t^i)_k - f_{\Theta'}(\mathbf{x}_t^i)_k\big\|_2, \qquad
\widehat{\boldsymbol{\Psi}}[m,l] = \frac{1}{N}\sum_{i=1}^{N} d_i^{(l,m)}.
$$

按 Hoeffding 不等式（式 (10)），取样本数 $N=100$ 与单点最大上界 $R\approx 20\text{ m}$ 时，95% 置信半宽 $\varepsilon \le 0.6\text{ m}$（实测经验标准误 $0.55\text{ m}$），远小于跨区 $0$ 至 $2.3\text{ m}$ 的 CIS 分化幅度。进一步通过各自模态排序 CIS 曲线拐点阈值 $\tau_{\mathrm{img}}$（三架构分别取 $0.31 / 0.42 / 0.30\text{ m}$）与 $\tau_{\mathrm{txt}} = 2.0\text{ m}$，将全部 $L$ 层自动切分为三个互不相交的集合（式 (11)–(13)）：

$$
\Phi_{\mathrm{align}} = \{ l : \widehat{\boldsymbol{\Psi}}[\mathrm{img}, l] > \tau_{\mathrm{img}} \},\quad
\Phi_{\mathrm{tune}} = \{ l : \widehat{\boldsymbol{\Psi}}[\mathrm{txt}, l] > \tau_{\mathrm{txt}} \} \setminus \Phi_{\mathrm{align}},\quad
\Phi_{\mathrm{freeze}} = \{0,\dots,L-1\} \setminus (\Phi_{\mathrm{align}} \cup \Phi_{\mathrm{tune}}).
$$

### CIS 引导的选择性分层修复（CISR）

依据诊断出的三区边界，CISR 将不同算子与梯度流精准路由到对应层区（[§4.2 式 (14)–(16)，附录 D](https://arxiv.org/html/2611.10720v1#S4.SS2)）：

$$
\mathcal{L}_{\mathrm{total}}(\Theta', \Delta) = \mathcal{L}_{\mathrm{task}}(\Theta', \Delta_{\Phi_{\mathrm{tune}}}) + \lambda_{\mathrm{MMD}} \cdot \frac{1}{|\Phi_{\mathrm{align}}|}\sum_{l \in \Phi_{\mathrm{align}}} \mathrm{MMD}^2\!\left(\bar{\mathbf{H}}^{(l)}_{\mathrm{img}}(\mathcal{B}_s; \Theta'),\, \bar{\mathbf{H}}^{(l)}_{\mathrm{img}}(\mathcal{B}_t; \Theta');\, k\right).
$$

- **浅层对齐区 $\Phi_{\mathrm{align}}$**：仅在注意力投影矩阵 $(Q,K,V,O)$ 上挂载 LoRA 适配器，以多尺度 RBF 核 MMD（带宽集合 $\{0.5\mu_d, \mu_d, 2\mu_d\}$）对齐源域和无标签目标域批样本的图像 token 均值池化特征，保留点对点 MLP 特征变换不被破坏；
- **中层微调区 $\Phi_{\mathrm{tune}}$**：在全部线性层（注意力加前馈/卷积投影）上挂载秩 $r=16, \alpha=32$ 的 LoRA，仅利用**带标签源域数据 $\mathcal{S}_s$** 上的轨迹自回归损失 $\mathcal{L}_{\mathrm{task}}$ 更新，避免使用任何目标域轨迹标签；
- **深层冻结区 $\Phi_{\mathrm{freeze}}$**：零梯度冻结、不挂载任何适配器。当模型采用前缀双向图像注意力（如 PaliGemma2）导致 $\Phi_{\mathrm{tune}} = \varnothing$ 时，系统自动退化为仅包含“$\Phi_{\mathrm{align}}$ 注意力 MMD + $\Phi_{\mathrm{freeze}}$ 冻结”的二算子形态（$\lambda_{\mathrm{MMD}} = 0.5$）。[§4.2，附录 D.3](https://arxiv.org/html/2611.10720v1#S4.SS2)

## 关键图与可视化结果

![原论文图 2：MoLaRx 两阶段框架——基于因果重要性得分（CIS）的模态分层定位与分区域选择性修复（CISR）及三款 VLM 的分层对比](../../assets/papers/molarx-figure-2.png)

图 2 上半部分 `(a) LOCATE: Causal Importance Score (CIS)` 展示通过波士顿（源域）与新加坡（目标域）配对样本做跨层图像/文本激活替换并按拐点阈值 $\tau_{\mathrm{img}}, \tau_{\mathrm{txt}}$ 生成层区映射；下半部分 `(b) REPAIR: CISR` 展示对齐区施加 MMD、微调区施加任务 LoRA、冻结区保持参数不变的总损失结构，底部则给出实测各架构分区——单向因果解码器 **LFM2-VL-1.6B**（16 层：`0–1 / 2–9 / 10–15`）与 **Qwen2-VL-2B**（28 层：`0–3 / 4–10 / 11–27`）均呈清晰三区结构，而前缀双向注意力 **PaliGemma2-3B**（26 层：`0–24 / 25`）因持续重注入视觉特征令对齐区扩展到前 25 层，$\Phi_{\mathrm{tune}}=\varnothing$。[官方图 2](https://arxiv.org/html/2611.10720v1#S4.F2)

![原论文附录图 4：LFM2-VL 在 nuScenes BS 到 SG（scene-0015）与 AV2 PIT 到 MIA（scene 0b97f5dd）上的前视轨迹预测对比](../../assets/papers/molarx-figure-4.png)

附录图 4（图像文件对应 `molarx-figure-4.png`）展示真实测试场景的前向轨迹投影对比：在 `(a) nuScenes scene-0015` 中，Source-only 低估前向距离（12.5 m vs 真值 15.3 m），MoLaRx 最接近真值虚线（FDE 仅 0.59 m）；在 `(b) AV2 scene 0b97f5dd` 中，MoLaRx 绿线几乎与真值黑色虚线重合（FDE 仅 0.11 m，而 Full LoRA 与 Surgical FT 的 FDE 达 7.3 m）。[附录图 `fig_case_baseline_real`](https://arxiv.org/html/2611.10720v1#A3.SS1)

## 实验结论与证据

### 设置与指标

评测在两个跨城市开环规划迁移基准上进行（5 个随机种子均值）：**nuScenes**（波士顿$\to$新加坡，约 26.6k 训练 / 3,569 源域测试 / 3,500 目标域测试）与 **Argoverse 2 Sensor（AV2）**（匹兹堡$\to$迈阿密，858 训练 / 284 ID 测试 / 1,393 OOD 测试），覆盖 LFM2-VL-1.6B、Qwen2-VL-2B 与 PaliGemma2-3B。指标包括未来 3.0 s 的 **ADE**（m $\downarrow$）、**FDE**（m $\downarrow$）、跨域误差增量 **$\Delta_{\mathrm{ADE}} = \mathrm{ADE}_{\mathcal{S}_t} - \mathrm{ADE}_{\mathcal{S}_s}$**（m $\downarrow$），以及 **规划推理延迟 PE**（ms/样本 $\downarrow$），对比包括未适应参照 Source-only 和 9 类域适应基线。[§5.1，附录 A.2–A.3](https://arxiv.org/html/2611.10720v1#S5.SS1)

### 主要结果与比较

| 原表与 VLM 骨干 | 适应方法 | nuScenes BS$\to$SG (ADE / FDE / $\Delta_{\mathrm{ADE}}$ m $\downarrow$) | AV2 PIT$\to$MIA (ADE / FDE / $\Delta_{\mathrm{ADE}}$ m $\downarrow$) | 可训练参数（与 Full-LoRA 比） | 单样本推理延迟 PE (ms $\downarrow$) |
| --- | --- | ---: | ---: | ---: | ---: |
| 表 1（LFM2-VL-1.6B） | Source-only / Full-LoRA | 4.510 / 7.890 / 2.550 ； 4.275 / 7.480 / 3.340 | 5.120 / 8.650 / 3.252 ； 4.770 / 8.250 / 2.150 | Full-LoRA: 7.6 M (0% 节省) | 68.3（源）/ 66.5–76.5（F-LoRA） |
| 表 1（LFM2-VL-1.6B） | MMD-only / Surgical FT | 9.657 / 16.542（崩溃）；4.266 / 7.462 / 3.205 | 10.270 / 17.587（崩溃）；4.485 / 7.760 / 1.945 | — | 48.3（崩溃）/ 58.3 |
| 表 1（LFM2-VL-1.6B） | **MoLaRx (CISR)** | **4.251 / 7.422 / 3.150** | **4.420 / 7.680 / 1.880** | **3.8 M（节省 50%）** | **47.4**（比 Surg-FT 快 10.9 ms） |
| 表 1（Qwen2-VL-2B） | Source-only / Full-LoRA | 5.020 / 8.760 / 2.850 ； 4.730 / 8.430 / 2.965 | 4.953 / 8.960 / 3.141 ； 5.150 / 8.910 / 1.395 | Full-LoRA: 8.9 M | 71.2（源）/ 79.8（F-LoRA） |
| 表 1（Qwen2-VL-2B） | MMD-only / Surgical FT | 10.156 / 18.130（崩溃）；4.700 / 8.380 / 2.935 | 10.179 / 17.640（崩溃）；5.045 / 8.730 / 1.295 | — | 51.2（崩溃）/ 61.2 |
| 表 1（Qwen2-VL-2B） | **MoLaRx (CISR)** | **4.634 / 8.242 / 2.906** | **4.983 / 8.639 / 1.249** | **4.1 M（节省 54%）** | **50.5**（比 Surg-FT 快 10.7 ms） |
| 表 1（PaliGemma2-3B） | Source-only / Full-LoRA | 4.450 / 7.620 / 2.630 ； 4.620 / 7.980 / 2.580 | 4.715 / 8.130 / 2.315 ； 4.700 / 8.020 / 2.500 | Full-LoRA: 12.5 M | 82.7（源）/ 81.4（F-LoRA） |
| 表 1（PaliGemma2-3B） | MMD-only / Surgical FT | 10.054 / 17.498（崩溃）；4.320 / 7.460 / 2.385 | 8.349 / 14.700（崩溃）；4.560 / 7.860 / 2.155 | — | 62.7–82.7（崩溃）/ 70.5–72.7 |
| 表 1（PaliGemma2-3B） | **MoLaRx (CISR)$^{\dagger}$** | **4.190 / 7.355 / 2.337** | **4.507 / 7.787 / 2.112** | **5.0 M（节省 60%）** | **62.1**（比 Surg-FT 快 8.4–10.6 ms） |

表格与附录表 10（资源对比 `tab:resources`）揭示了三项核心实证：
1. **全局均匀 MMD 破坏深层推理，选择性路由则稳定受益**：全层均匀 MMD（MMD-only）在全部 6 个单元上引发轨迹预测崩溃（ADE 劣化至 $8.349\text{–}10.270\text{ m}$），即使 Full-LoRA + MMD 也在 18 项精度格子中的 17 项上劣于单独 Full-LoRA（0.01–0.09 m）；而 MoLaRx 仅在 $\Phi_{\mathrm{align}}$ 对齐图像 token 分布，在全部 6 个单元的 4 项指标（ADE、FDE、$\Delta_{\mathrm{ADE}}$、PE）均居适应方法最优。[§5.2，表 1]
2. **分区具有架构内不变性与零样本迁移性**：同款架构在 nuScenes 与 AV2 间诊断出的三区一致性得分（PCS，随机基准为 0.18）在 LFM2-VL 与 PaliGemma2 上达 **1.00**、Qwen2-VL 上达 **0.92**（表 2）；将 nuScenes 上诊断出的分区与阈值直接零样本复用至 AV2（表 3 `Zero-shot` vs `AV2-local`），两者的 $\Delta_{\mathrm{ADE}}$ 仅差 $0.01\text{–}0.02\text{ m}$（LFM2: `2.6603 vs 2.6508`；Qwen2: `2.6525 vs 2.6332`），省去新城市约 0.65 小时（单张 A10 GPU）的 CIS 探测开销。[§5.3，表 2–3]
3. **参数与延迟同步压降**：在单张 NVIDIA A10（22 GB）上，MoLaRx 相对 Full-LoRA 减少 50%–60% 可训练参数（PaliGemma2 上避免全部 MLP 适配器使参数由 12.5 M 降至 5.0 M，单 epoch 训练由 5.4 h 略降至 5.3 h，单样本推理延迟由 81.4 ms 降至 62.1 ms），同时相对最快的 LoRA 基线（Surgical FT）提速 8.4–10.9 ms。[附录 C.3 表 10]

### 消融、归纳控制与边界结果

nuScenes 消融（表 4，`tab:ablation`）证明不仅需要选对层，还必须选对算子：用随机或 DPA 相关性分区替代 CIS 会使 $\Delta_{\mathrm{ADE}}$ 增加 $0.2\text{–}0.4\text{ m}$；将 $\Phi_{\mathrm{align}}$ 与 $\Phi_{\mathrm{tune}}$ 的 MMD 和 LoRA 互换（`Swap operators`）带来最大单步退化（$\Delta_{\mathrm{ADE}}$ 从 `2.3687 / 2.6287 / 2.4521` 升至 `2.7912 / 2.9412 / 2.8923`），而取消 $\Phi_{\mathrm{freeze}}$ 冻结仅引起微弱波动（`2.3714 / 2.6523 / 2.4612`）。敏感性分析显示 $\lambda_{\mathrm{MMD}}=0.5$ 在 $[0.25, 1.0]$ 内平稳，$N_{\mathrm{frame}}=3$ 兼顾加速度观测与显存（8.1 GB vs 5 帧 16.3 GB）。[§5.4，附录 C.2]

三项边界检验揭示了使用前提与外推上限：
- **归纳式（Inductive）无重叠对齐池控制（附录表 11）**：在 LFM2-VL / nuScenes BS$\to$SG 上改用与 3,500 条测试集零重叠的 9,183 条独立关键帧作对齐池，CIS 分区与直推式完全一致（PCS 1.0），300 样本测试集上的目标域 OOD ADE 仅变化 $0.007\text{ m}$（`4.266 -> 4.273 m`），表明主实验效果来自城市分布级统计而非测试样本记忆。
- **极端长尾零样本压力测试（附录表 12，KITScenes-LongTail）**：将 nuScenes 训练模型零样本迁移到德国 100 个长尾场景时，MoLaRx 整体优于 Source-only（`13.85 vs 14.95 m` ADE），但整体误差依然很高（如夜间子集 ADE 达 `41.12 m`），与 Full-LoRA（`13.58 m`）相近，尚不足以声称解决极端长尾泛化。
- **反向跨城迁移检验（附录表 15–16）**：SG$\to$BS 与 MIA$\to$PIT 反向运行中，LFM2 分区保持 16/16 层一致（PCS 1.00），但因反向源域规模小约 4.7 倍且复现仅用单种子、部分运行截断至 2 epoch，MoLaRx 与 Full-LoRA 之间未呈现稳定一致的胜负排序（如不同硬件复现时 OOD ADE 排位发生反转）。

## 应用场景与启发

对于开发基于开源 VLM（如 Qwen2-VL 家族）的端到端驾驶规划器与域适应工程团队，MoLaRx 提供了两套可直接复用的轻量化实践：第一，上线评估前务必用恒灰图替换检查 $\mathrm{ImgDep}$，排查模型是否暗中退化成读速度数字文本的“伪多模态模型”；第二，针对同一 VLM 架构，只需在初始基准上运行一次 ~0.65 小时的 CIS 激活修补诊断，即可将其浅/中/深分层对齐—微调—冻结模板跨城市零样本复用，在节省超过一半可训练参数与可观推理延迟的前提下替换全层 LoRA + MMD。

## 局限与阅读风险

1. **全流程依赖开环航路点 L2 误差，缺乏闭环仿真验证**：所有主实验及规划代理指标（侧向误差、3 阶加加速度 Jerk，附录表 14）均在开环离线数据上测算，尚未接入 CARLA/NAVSIM 等闭环环境检验跨左右通行规则切换下的碰撞与压线率。[§6，附录 C.5]
2. **层区边界与小样本反向迁移存在敏感性**：虽然全架构在正向设定下一致领先，但在反向小样本、不同硬件复现中临界层可能漂移 1 层（如 Qwen2-VL 在 SG$\to$BS 上均值 PCS 降至 0.52），且反向单种子运行并未确立相对 Full-LoRA 的绝对优势。[附录 C.6]

## 后续跟进

### 最小验证与停止条件

- **当前资源**：论文官方代码（`https://github.com/ZhihongCui/MoLaRx`）已公开并随附 KITScenes 转换及规划代理评测脚本，LFM2-VL-1.6B、Qwen2-VL-2B、PaliGemma2-3B 与 nuScenes 数据公开可用（核验日期 2026-11-14）。
- **最小实验**：使用开源 `MoLaRx` 脚本在 Qwen2-VL-2B 上按固定 3 帧去数值输入格式运行 `ImgDep` 检查并复现表中正向跨城分区分组（$\Phi_{\mathrm{align}}=\{0\dots 3\}, \Phi_{\mathrm{tune}}=\{4\dots 10\}, \Phi_{\mathrm{freeze}}=\{11\dots 27\}$），在归纳式（零测试重叠）对齐池下对比全层 LoRA 与 CISR 在 nuScenes BS$\to$SG 的 ADE 与推理毫秒数。
- **成功信号**：先确认三帧输入下 $\mathrm{ImgDep} > 150\%$（排除文本捷径）；再在零样本复用同架构分区时观测到相比全层 LoRA 参数量下降 $\ge 50\%$、推理延迟下降 $>15\%$ 且目标域 ADE 持平或更优。
- **停止/转向条件**：若迁移主要来自夜间光照或雨雪传感衰减而非城市交通几何差异（见 KITScenes 夜间 41 m 误差），则需先通过视觉编码器增强或天气鲁棒表征适配处理图像底层输入，再应用语言主干的分层 CISR。

### 来源与核验记录

- **主来源**：NeurIPS 2026 主会录用版本（Camera-Ready LaTeX 源码含 `[main, final]{neurips_2026}` 声明）/ arXiv 预印本 `arXiv:2611.10720v1`（摘要页：`https://arxiv.org/abs/2611.10720v1`，HTML 全文：`https://arxiv.org/html/2611.10720v1`，官方代码库：`https://github.com/ZhihongCui/MoLaRx`，核验日期 2026-11-14）。
- **关键数据核对**：核心定义（$\mathrm{ImgDep}$、$\mathrm{ADE/FDE}/\Delta_{\mathrm{ADE}}/\mathrm{PE/PCS}$）与式 (1)–(33)（含附录式 (22)–(24) 及附录 D）核对自 `preliminary.tex`、`method.tex`、`appendix/A2_metrics.tex` 与 `appendix/B_finetune.tex`；主性能、分区稳定性、零样本分区迁移与消融数值逐项核对自 `experiments.tex` 表 1–4；计算开销、归纳控制、KITScenes 长尾及反向迁移核对自附录表 `tab:resources`、`tab:inductive`、`tab:longtail_ade`、`tab:reverse_partition` 及 `tab:reverse_repair`；原图已打开 `molarx-figure-2.png` 与 `molarx-figure-4.png` 核验图示内容与对应场景名称。
- **关联文献一手核验**：[ROME](https://arxiv.org/abs/2202.05262)（NeurIPS 2022）与 [Surgical Fine-Tuning](https://arxiv.org/abs/2210.11466)（ICLR 2023）已核对原始出处。本次未下载大模型权重运行训练或评测。
