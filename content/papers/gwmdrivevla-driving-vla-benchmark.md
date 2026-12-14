---
{
  "id": "gwmdrivevla-driving-vla-benchmark",
  "tag": "autonomous-driving-testing",
  "tags": [
    "autonomous-driving-testing",
    "end-to-end-autonomous-driving",
    "agentic-driving"
  ],
  "title": "GWMDriveVLA: A Comprehensive Benchmark for Driving Vision-Language-Action Models",
  "source": "arXiv:2611.40897v1 (2026-11-30) | https://arxiv.org/abs/2611.40897 | Code: https://github.com/GWM-Drive-Research/GWMDriveVLA",
  "authors": [
    "Pinhan Fu",
    "Xianda Guo",
    "Qian Zhou",
    "Ruijie Luo",
    "Jian Liang",
    "Yanlun Peng",
    "Mang Ye"
  ],
  "affiliations": [
    "Wuhan University",
    "Great Wall Motor"
  ],
  "comment": "构建并开源了原生集成 10 类主流驾驶 VLA 与 1 个世界动作模型的多基准统一训练评测代码库（覆盖 NAVSIM、nuScenes、Bench2Drive 及 9 类相机退化），用 5,000 次日志级配对自助法置信区间给出四条硬核审计结论：6 采样真值挑选虚增 0.90–1.34 PDMS（达评测种子噪声的 6.6–10.1 倍）；干净图像排名无法预测退化鲁棒性（积雪下 Kendall τ_b 仅 0.38，17/55 模型对名次反转）；扩散/流匹配动作头远优于 MLP（-5.89）与离散词表（-13.47）；标准 GRPO 虽拉高干净 PDMS 却侵蚀增强鲁棒性并使 NAVSIM v2 扩展舒适度从 85+ 暴跌至 20–28。据此提出的 DriveBase+（先在退化增强下 LoRA 联合适配 8B VLM 与扩散头、再冻结做 GRPO）在 NAVSIM navtest 取得 91.27 干净 PDMS 与 90.78 五退化均值双料第一。"
}
---

## 一句话定位

过去一年驾驶视觉—语言—动作（VLA）模型在 NAVSIM 榜单上前五名分差已缩窄至 `0.83` PDMS 以内，但各家输入模态、采样挑选协议与训练配方各行其是，究竟哪项设计真正带来精度与相机退化鲁棒性一直是一笔糊涂账。武汉大学与长城汽车开源的 `GWMDriveVLA` 将 **10 个主流驾驶 VLA 家族**与 1 个非 VLA 世界动作参考（`DriveWAM`）通过原生适配器接入同一套预处理前图像退化层与固定评估器，横跨 **NAVSIM、nuScenes 与 Bench2Drive** 复现并受控拆解各设计要素（`36` 个受控消融模型、`111` 次评测，全程附 `5,000` 次日志级配对 bootstrap 95% 置信区间）。审计揭示：**用真值从 6 次采样中挑最优轨迹会凭空虚增 `0.90–1.34` PDMS（其中 `42%` 来自轨迹相差不足 `1 m` 却从 0 分跳到高分的 PDMS 乘性跳变）**；干净分数不代表退化可靠性（积雪下排名相关性 $\tau_b$ 仅 `0.38`，`AutoVLA` 在雾雪天气下平均掉分达 `19.02` PDMS）；动作头选型影响最大（MLP 与离散词表比扩散头分别暴跌 `-5.89` 与 `-13.47` PDMS）；而**基于干净 PDMS 奖励的 GRPO 不仅会反噬模仿阶段学到的退化鲁棒性，还会让奖励未覆盖的 NAVSIM v2 扩展舒适度（EC）从 `85+` 断崖跌至 `19.7–27.5`**。基于“鲁棒性必须在 RL 之前写进视觉语言表征”的结论，作者提出先在模糊/暗光增强下用 LoRA 联合适配 `8B` VLM 与扩散头、再冻结表征执行 GRPO 的 **`DriveBase+`**，在 NAVSIM `navtest` 上以 **`91.27` 干净 PDMS** 与 **`90.78` 五项主退化均值**夺得全部主指标第一，单帧推理耗时（H20 上 `583 ms`）与未适配 `ReCogDrive-8B`（`598 ms`）相当。

## 论文要解决的问题

### 三大评测盲区与受控拆解动机

作者指出当前驾驶 VLA 文献存在三处严重干扰技术判断的结构性缺口：
- **协议不一致与“挑样虚高（Best-of-N inflation）”**：不同工作混用单样本评估与“采样 $N$ 条轨迹再用测试集真值挑最高分”（如部分论文汇报 Best-of-6 甚至增幅达 `3.00` PDMS），虚增幅度本身就超过了前五名方法之间的全部分差（`0.83` PDMS）。
- **干净榜单掩盖退化脆弱性**：车载相机上线后不可避免遭遇运动模糊、夜间暗光、ISP 压缩伪影与雨雾积雪，现有退化基准（如 `DriveDegrade`、`Bench2Drive-Robust`）仅评测已发布静态权重，无法回答“哪种训练阶段与表征更新方式能学出真鲁棒性”。
- **架构、增强与 RL 收益混杂**：一篇新 VLA 论文往往同时更换 VLM 基座、动作头（扩散、流匹配、MLP 或离散词表）、输入（导航指令、自车状态）以及 RL 后训练，无法单独归因，更忽视了 RL 对奖励函数之外指标（如连续帧规划一致性）的副作用。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| Bench2Drive-Robust（[本站报告](../bench2drive-robust-deployment-perturbations/)，arXiv:2605.18059）与 DriveDegrade（WACV 2027，[arXiv:2608.29005](https://arxiv.org/abs/2608.29005)） | 分别在 CARLA 闭环与纯视觉端到端规划器上对**已发布预训练模型**施加相机/部署扰动，测量性能退化容忍度。 | GWMDriveVLA 不止于黑盒评测已发布权重，还在同一训练与退化管线内原生复训 6 大 VLA 家族并设计 $2\times 2$ 表征适配因子实验，首次厘清了 IL 退化增强、VLM LoRA 适配与 RL（GRPO）之间的正负交互机理。 |
| ReCogDrive（ICLR 2026，[arXiv:2506.08052](https://arxiv.org/abs/2506.08052)） | 冻结 InternVL 2B/8B 提取视觉语言特征，用扩散规划头做模仿学习并在去噪链上跑带 BC 正则的 GRPO。 | 本文将其作为受控拆解底座，发现冻结 VLM 特征上无论继续多训 IL 还是直接跑 GRPO 都无法从重度退化中持续获益（且标准 GRPO 会显著侵蚀增强 IL 鲁棒性 `+0.46` 掉分）；`DriveBase+` 在 RL 前加入 3 轮带退化增强的 VLM+规划头联合 LoRA 适配，较 `ReCogDrive-8B RL` 削减 `71.6%` 已见退化掉分与 `32.6%` 未见退化掉分。 |
| Qwen-Drive-1.0（[本站报告](../qwen-drive-foundation-model/)，arXiv:2609.00111）、NoRD（CVPR 2026，[arXiv:2602.21172](https://arxiv.org/abs/2602.21172)）与 DriveWAM（NeurIPS 2026，[本站报告](../drivewam-world-action-model/)） | 分别代表流匹配基础模型（发布 SFT 与 RL 双权重）、无推理轻量 VLA 与非 VLA 视频生成先验世界动作模型。 | 在统一协议下横向揭示：RL 让 `Qwen-Drive` 退化掉分显著减少（雨雪天气下达全场最低 `1.00` 掉分），却让 `NoRD` 退化掉分显著恶化（`+0.60 / +0.47`），同时让 `Qwen-Drive` 与 `ReCogDrive` 的扩展舒适度 EC 从 `63.7 / 86.2` 暴跌至 `19.7 / 27.5`，而无 RL 的 `OneVL` 与 `DriveWAM` 保持 `85.9 / 88.3` 高舒适度。 |
| Don't Test Where You Trained（[本站报告](../geographic-overlap-inflates-e2e-driving/)，arXiv:2611.28177）与 When the Score Becomes the Target（[本站报告](../metric-validity-driving-execution/)，arXiv:2609.34440） | 分别从训练/测试地理泄漏与闭环指标刷分失真角度审计端到端驾驶评测效度。 | 本文从另外三个正交维度补全了驾驶 VLA 评测去魅拼图：多采样真值挑选虚高、干净—退化排名失锁，以及单帧 PDMS 强化学习对跨帧舒适度的隐蔽破坏。 |

## 方法和系统设计

### 统一基准架构与三大公平评测准则

如图 2(a) 所示，`GWMDriveVLA` 不强行用简化代码重写各家网络，而是通过 `455–3,154` 行原生适配器（Table 1）将各模型原始网络、依赖与训练后端接入统一的 `Canonical Sample -> Adapter -> Manifest (含配置、源码 commit 与权重 SHA) -> Fixed Evaluator` 流水线：
- **训练+推理全集成（6 类）**：`ReCogDrive`（2B/8B 扩散）、`AutoVLA`（离散动作词元）、`OpenDriveVLA`（2D/3D 自回归词元）、`UniDriveVLA`（MoT 多专家）、`DriveMoE`（场景/技能 MoE）、`MindDrive`（在线语言 RL）。
- **官方权重统一推理集成（5 类）**：`WAM-Flow`（离散流匹配）、`NoRD`、`Qwen-Drive`（SFT & RL）、`OneVL`（一步潜推理）以及非 VLA 世界动作参考 `DriveWAM`。
- **三条硬性公平规则**：(1) 评估器按基准版本独立读取真值，严禁预测侧接触真值，**强制单次采样（single sample）计分**；(2) **九类图像退化层直接作用于任何模型特定预处理之前的原始相机帧**（包括多帧多视角模型的全部历史帧）：`2` 类训练可见中度退化 $\mathcal{S}=\{\texttt{blur4}\text{（高斯模糊半径 4）}, \texttt{dim050}\text{（亮度}\times 0.5\text{）}\}$、`3` 类训练未见主退化 $\mathcal{T}=\{\text{15 像素水平运动模糊}, \text{JPEG 质量 10}, \texttt{noise25}\text{（}\sigma=25/255\text{）}\}$ 以及 `4` 类扩展天气光照退化 $\{\text{雾、雨、雪、过曝}\}$（外加 `12` 档跨强度外推测试）；(3) 所有方法差异均在 NAVSIM `navtest` 的 `12,146` 个锚点（来自 `136` 段日志）上逐样本配对，用 **`5,000` 次日志级（log-level）自助重采样**计算 95% 置信区间（多随机种子先按样本取均值再配对），杜绝把随机种子抖动误判为方法领先。

### 受控强化学习变体与 DriveBase+ 两阶段配方

为探明能否在 RL 阶段修补退化鲁棒性，作者在 `ReCogDrive-2B`（组大小 $G=8$，含系数 $\lambda_{\mathrm{BC}}=0.1$ 的干净特征行为克隆锚定项，共 `14,530` 步更新）上对比了四种 GRPO 机制（Appendix L）：
- **标准 GRPO**：仅在干净特征 $c_0$ 上采样去噪链并按 PDMS 奖励更新。
- **Scene-GRPO / Pair-GRPO / RA-GRPO**：分别按 `0.5 / 0.25 / 0.25` 概率为每场抽取单一条件、在同一组内配对半数干净 $c_0$ 与半数退化 $c_k$ 轨迹并统一标准化优势，以及在 `Pair-GRPO` 上额外向最高正奖励干净轨迹 $x^\star$ 蒸馏退化输入似然 $\mathcal{L}_{\mathrm{distill}} = -\lambda_{\mathrm{d}}\tilde{\ell}_\theta(x^\star \mid c_k)$（$\lambda_{\mathrm{d}}=0.1$）。

受控实验揭示“冻结 VLM 上的 RL 无法在增强 IL 之上进一步构建鲁棒性”后，作者在 `4,000` 个独立开发集样本（`119` 段留出日志）上预先锁定入选判据，推出 **`DriveBase+`**（补充材料 Fig. 9）：
1. **阶段一：退化增强下的联合表征—规划器模仿适配（Joint IL with augmentation）**：从经 `clean / blur4 / dim050` 等比例增强训练的 `8B` IL 检查点出发，在 `8B` VLM 的视觉与语言注意力投影层插入 **秩-16 LoRA**（缩放 32，共 `12.45M` 可训参数，BF16），与扩散规划头（`35M` 参数，FP32）在相同三条件退化增强下联合训练 **3 个 epoch（`2,181` 步更新）**，迫使视觉语言表征本身学会抵抗模糊与暗光（实测干净—退化特征余弦距离平均缩小 `3.7%–5.1%`，Appendix O Tab. 33）。
2. **阶段二：冻结适配表征的纯规划器强化学习（Planner-only GRPO）**：完全冻结适配后的 `8B` VLM + 未合并 LoRA 路径并提取特征，以原始发布 `8B` IL 为 BC 参考，在干净输入上用标准 GRPO 优化扩散规划头 `14,530` 步；推理期采用 **3 步去噪**（Table 3 证实 3 步与 5 步精度无异，规划头耗时从 `80 ms` 降至 `45 ms`），单张 H20 端到端耗时 `583 ms`、峰值显存 `17.6 GB`。为彻底排除“多训了 3 个 epoch”的混淆，作者专门设置了保持 VLM 冻结、仅用完全相同增强数据与步数多训规划头 3 个 epoch 再跑 GRPO 的**等更新量对照（Equal-update control）**以及 $2\times 2$（冻结/适配 $\times$ 干净/增强）因子实验。

## 关键图与可视化结果

![原论文 Figure 2：GWMDriveVLA 跨三基准统一模型库架构与 NAVSIM 干净—未见退化 PDMS 散点分布](../../assets/papers/gwmdrivevla-driving-vla-benchmark-figure-1.png)

原论文 Figure 2 展示了平台架构与全局评测态势：(a) 底层将 NAVSIM、nuScenes 与 CARLA Bench2Drive 三大基准（Section 4.1 给出对应规模分别为 NAVSIM `92,944` 训练 + `12,146` 测试锚点、nuScenes ST-P3 `6,019` 验证样本与 Bench2Drive `220` 条闭环路线）统一映射为标准样本，中部通过原生适配器驱动扩散、离散词元、流匹配与专家混合四大类共 11 个模型，顶层衔接干净/九类退化开闭环指标；(b) 左下散点图绘制了各模型在 NAVSIM `navtest` 上的干净 PDMS（横轴）对 **7 类从未用于增强的退化平均 PDMS**（纵轴），直观显示右上角 `DriveBase+`（干净 `91.27`、七项未见退化均值 `89.66`）同时压过 `ReCogDrive-8B RL`、`Qwen-Drive RL`、`WAM-Flow` 与严重左坠的 `AutoVLA`；右下则给出了同一前视图在干净及五类主退化下的实际输入视觉效果。

![原论文补充材料 Fig. 9：DriveBase+ 两阶段训练管线（退化增强下 VLM LoRA + 扩散头联合模仿适配，随后冻结表征执行规划器 GRPO）](../../assets/papers/gwmdrivevla-driving-vla-benchmark-figure-2.png)

原论文补充材料 Fig. 9（Part IV Appendix M）清晰对比了 `DriveBase+` 两阶段的冻结与更新边界：(a) 在联合模仿适配阶段，输入等比例混合的 `Clean / Blur4 / Dim050` 图像，冻结 `8B` VLM 主干、同时放开视觉与语言注意力层的 `LoRA`（`12.45M`）和 `Diffusion planner`（`35M`）在专家轨迹模仿损失下更新 3 个 epoch；(b) 进入强化学习阶段后，把已注入退化不变性的 `Adapted VLM`（含 LoRA）彻底上锁，仅在干净输入与干净 PDMS 奖励下用 GRPO 微调扩散规划头，从而既拿到 RL 的 `+4–5` 分可行驶区域与进度红利，又避免 RL 冲刷掉表征层的退化稳定性。

## 实验结论与证据

### 三基准复现核验与 NAVSIM 退化主表

框架首先在三大基准上验证了复现保真度（Table 1）：自训 `ReCogDrive-2B` 达 `91.03` PDMS（原论文 `90.80`），nuScenes 上 `OpenDriveVLA-0.5B` 与 `UniDriveVLA` 复训 L2 误差在 `0.01 m` 以内（`0.34 / 0.53 m`），Bench2Drive 上 `DriveMoE` 复训得 `73.84` DS（原论文 `74.22`；唯独 `AutoVLA` 因官方未开源 SFT 检查点，框架自训混合 CoT SFT 仅 `77.95` PDMS，故退化主表采用其官方开源 RL 权重 `89.48/89.57` PDMS 进行公平配对测试）。NAVSIM `navtest`（`12,146` 场景）上的核心横向与受控对比如下：

| 组别与原表位置 | 模型 / 配方 | 干净 Clean$\uparrow$ | 五主退化均值 Mean$\uparrow$ | 已见掉分 $\bar{D}^{\mathcal{S}}\downarrow$ / 未见掉分 $\bar{D}^{\mathcal{T}}\downarrow$ | 四类天气平均 / 掉分$\downarrow$（Tab. 8） | NAVSIM v2 干净 EPDMS / 扩展舒适度 EC（Tab. 15 & Tab. 17） |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 既有 VLA（Table 2） | ReCogDrive-2B（IL $\to$ RL） | `86.36` $\to$ `90.71` | `84.42` $\to$ `88.76` | `2.02 / 1.90` $\to$ `1.94 / 1.95` | `83.73 / 2.63` $\to$ `87.97 / 2.73` | `86.39 / 86.18` $\to$ `81.28 / 27.50` |
| 既有 VLA（Table 2） | ReCogDrive-8B（RL） | `90.91` | `89.93` | `1.09` / `0.89` | `88.37` / `2.53` | `80.65` / `21.45`（8B IL 为 `86.74 / 85.40`） |
| 既有 VLA（Table 2） | WAM-Flow / AutoVLA | `90.35` / `89.48` | `88.49` / `83.92` | `2.25 / 1.60`；`7.18 / 4.48` | `83.57 / 6.78`；`70.46 / 19.02` | `83.55 / 32.45`；`88.80 / 83.22` |
| 既有 VLA（Table 2） | Qwen-Drive（SFT $\to$ RL） | `87.95` $\to$ `90.50` | `84.92` $\to$ `88.62` | `2.49 / 3.39` $\to$ `1.44 / 2.18` | `86.57 / 1.38` $\to$ **`89.51` / `1.00`** | `85.75 / 63.69` $\to$ `81.96 / 19.67` |
| 既有 VLA / 非 VLA（Table 2） | OneVL（无 RL）/ DriveWAM（非 VLA） | `88.93` / `90.08` | `87.96` / `88.86` | `1.35 / 0.72`；`1.84 / 0.82` | `87.08 / 1.84`；未单列 | **`88.85` / `85.91`**；**`90.33` / `88.33`** |
| 受控 2B（Table 2） | Base-IL + GRPO / + Scene-GRPO | `91.02` / `90.98` | `88.99` / `90.00` | `2.42 / 1.77`；`1.08 / 0.91` | `88.41 / 2.61`（RA-GRPO `1.83`） | `81.03 / 24.29`；`83.34 / 36.56` |
| 受控 2B（Table 2） | Aug-IL（仅模仿）$\to$ DriveBase（+GRPO） | `86.82` $\to$ `91.05` | `86.18` $\to$ `90.07` | `0.38 / 0.80` $\to$ `0.84 / 1.07` | `84.95 / 1.87` $\to$ `88.64 / 2.41` | `86.81 / 86.64` $\to$ `81.11 / 24.64` |
| 受控 8B（Table 2） | DriveBase-8B / 等更新量冻结对照 | `91.24` / `91.23` | `90.62` / `90.64` | `0.52 / 0.68`；`0.48 / 0.67` | `88.85 / 2.39`；未单列 | `81.29 / 23.12`；`81.22 / 23.02` |
| **本文基线（Table 2）** | **DriveBase+（8B 联合增强 LoRA + GRPO）** | **`91.27`** | **`90.78`** | **`0.31` / `0.60`**（重度已见 **`1.31`** vs 对照 `1.97`） | `88.91` / `2.36`（过曝第一 **`91.06`**） | `81.24` / `22.75` |

### 五项核心机制发现与归因边界

1. **多采样真值挑选虚高机制（Section 4.2 & Appendix G Tab. 11 & Appendix M）**：在 `Tab. 11` 中，对 `ReCogDrive-2B RL`、`WAM-Flow`、`DriveWAM` 与 `DriveBase` 四款扩散/流匹配规划器各跑 6 个评估种子，跨种子平均分最大波动（噪声底）仅 `0.11–0.18` PDMS，但用真值挑 Best-of-6 却凭空抬高 **`0.90–1.34` PDMS**（达各自噪声底的 `6.6–10.1` 倍；低温解码离散词元 `AutoVLA` 噪声底 `0.06`、虚高 `0.15` / `2.3` 倍）；单独在 Appendix M 复测 `DriveBase+` 时，其跨种子噪声底仅 `0.08` PDMS，Best-of-6 较六次采样均值同样虚高 `1.16` PDMS。根源在于 PDMS 乘性门控 $\mathrm{NC}\cdot\mathrm{DAC}$ 的不连续跳变：在 `DriveBase+` 的 `12,146` 个测试场景中，仅 `143` 个场景（占 `1.18%`）里最好与最差采样轨迹全程 8 个点相差不到 `1 m`（中位仅 `0.43 m`，只因压到路沿一步就从 `87` 分归零），却贡献了全部 `1.16` 分虚高中的 **`42%`**。
2. **动作头与输入受控消融（Section 4.3.2，Table 3，3 粒 IL 种子均值）**：固定同一 `2B` VLM 特征与训练轮数，**动作头是决定干净精度与抗模糊能力的头号变量**——相比 5 步扩散头（`86.827` PDMS），流匹配仅微降 `-0.303*`（`86.524`），而 MLP 直接回归暴跌 **`-5.885*` PDMS** 且模糊退化掉分恶化 `+7.719*`，离散动作词表更暴跌 **`-13.466*` PDMS** 且模糊掉分恶化 `+23.282*`。输入侧删去自车状态会同时显著拉低干净分（`-0.629*`）和抗模糊表现（`-0.609*`），而删去高层导航指令仅非显著微变 `-0.204`。此外，IL 阶段的退化增强跨架构普适：迁移到三相机离散词元 `AutoVLA` 和 nuScenes 上的 `OpenDriveVLA`，在不损干净分下分别显著减少 `1.31` PDMS 与 `0.53 cm` L2 退化掉分（Section 5.3）。
3. **强化学习的双刃剑效应（Section 4.3.3，Figure 3 & Appendices I–K）**：加法分解显示 GRPO 的 `+4.14` 至 `+4.84` 干净 PDMS 增益有 `52%–57%` 来自把可行驶区域门控从 0 救回正分；但从已具备鲁棒性的 `Aug-IL` 出发跑标准 GRPO，由于策略在模糊图像上仍激进追求进度（EP `+0.29`）而牺牲碰撞时间裕度（TTC `-0.58`、NC `-0.28`），已见退化掉分反而显著恶化 `+0.46*` PDMS（天气退化亦恶化 `+0.54*`）。更尖锐的是，因 PDMS 奖励不含跨帧一致性，所有经 PDMS-GRPO 微调的扩散/流匹配模型（包括本文 `DriveBase+`）在 NAVSIM v2 的扩展舒适度 EC 上均从 `85+` 跌至 `19.7–27.5`，导致 v2 EPDMS 反而比各自的 IL 起点低 `3.79–6.08` 分（Tab. 15 & Tab. 17）。
4. **$2\times 2$ 因子实验证明“唯有带退化增强的表征适配才有效”（Section 5.2，Figure 5、Table 4 & Appendix O Tab. 28 / Tab. 30–31）**：在 3 个额外 IL epoch 中，若冻结 `8B` VLM 仅多训规划头（等更新量对照），与直接跑 GRPO 的 `DriveBase-8B` 差异仅 `+0.01 [-0.04, 0.05]`；**若放开 VLM LoRA 却只喂干净图像，重度模糊/暗光（半径 6 / 亮度 0.25）下的退化掉分反而比冻结基线显著恶化 `+0.33 [0.13, 0.53]`**！只有在放开 LoRA 的同时喂入退化增强图像（`DriveBase+`），重度掉分才大幅下降 `-0.66 [-0.83, -0.48]`（交互项达 **`-0.99 [-1.24, -0.75]`**，跨 2 IL $\times$ 2 GRPO 种子池化后对等更新对照的十条件增益 `+0.157 [0.088, 0.229]`、重度掉分削减 `-0.600 [-0.759, -0.438]` 全部排除零）。若在 3 轮适配中进一步纳入运动模糊、JPEG 与噪声，强未见退化掉分继续再降 `-0.46`、未增强的天气掉分亦连带下降 `-0.23`（Appendix O 扩展适配双种子均值及单种子 Tab. 32），而冻结特征对此毫无反应。

## 应用场景与启发

`GWMDriveVLA` 对自动驾驶评测与模型研发有两项立竿见影的工程价值：第一，任何在 NAVSIM 等乘性门控基准上比较规划器的团队，都应直接采用其“单样本固定种子 + 136 日志级配对 bootstrap 置信区间 + 预处理前统一图像退化层”协议——当两模型干净分只差 `0.3–0.8` 分时，不锁死单样本评估和配对区间根本分不清是算法进步还是采样/种子噪声，更看不出像 `AutoVLA` 那样干净分近 `90`、一遇雨雾雪就跌去 `19` 分的部署隐患。

第二，对于正在用 `IL -> RL (GRPO)` 范式训练量产 VLA 的团队，本文给出了明确的分阶段职责切分：**多模态连续轨迹输出优先选扩散或流匹配头（避开离散动作词表），抗恶劣画质的鲁棒性必须在 RL 之前通过“带退化增强的 VLM LoRA 联合模仿适配”固化进视觉语言特征里，而绝不能指望在冻结干净特征上靠后期的 RL 修补；同时，线上 RL 的奖励函数必须显式补入跨帧轨迹一致性（Extended Comfort）惩罚**，否则模型会为刷单帧进度而学会高频抖动策略。

## 局限与阅读风险

- **DriveBase+ 自身同样承受单帧 PDMS 奖励导致的舒适度退化**：如作者在补充材料 Appendix J（Tab. 15）中坦诚汇报的那样，`DriveBase+` 沿用了标准干净 PDMS 作为 GRPO 奖励，因此其 NAVSIM v2 扩展舒适度 EC 同样从增强 IL 阶段的 `86.6` 跌至 `22.75`（v2 EPDMS `81.24`，低于无 RL 的 `OneVL` `88.85` 及同期的 [Coarse-to-Refine](../coarse-to-refine-single-pass-vla/) `87.2`），切勿因其在 v1 PDMS 夺冠就误以为已解决帧间轨迹平滑性。
- **退化鲁棒性主要局限于所增强的物理退化族内部**：$2\times 2$ 归因与天气扩展表（Tab. 8 & Tab. 30–31）表明，仅用模糊与暗光做表征适配虽能外推到更强半径（radius 8）和同类的运动模糊，但对物理机制迥异的积雪（`DriveBase+` `86.02` 低于原生多分辨率预训练的 `Qwen-Drive RL` `88.72`）与重度 JPEG 压缩并无跨族泛化，需在适配期显式覆盖相应退化族（Appendix O / Tab. 32）。
- **受控归因集中在合成图像退化与 NAVSIM 开环/非反应式评分**：虽然代码库集成了 Bench2Drive 闭环适配器，但 `36` 个受控消融模型与 `DriveBase+` 的合成退化评测全部在 NAVSIM 非反应式协议下完成，尚未在真实夜间/雨雪相机采集日志或计入 `583 ms` 推理延迟的交互式闭环中检验。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-15`）**：论文 `arXiv:2611.40897v1`（全文共 35 页，含 Parts I–V 详尽补充材料与逐种子统计表）及统一代码库 [github.com/GWM-Drive-Research/GWMDriveVLA](https://github.com/GWM-Drive-Research/GWMDriveVLA) 均已公开开源。
- **最小实验**：基于开源 `GWMDriveVLA` 代码库中的 `DriveBase+` 流程，仅修改阶段二 `Planner-only GRPO` 的奖励函数——在干净 PDMS 奖励中按 NAVSIM v2 定义加入上一帧预测轨迹与当前帧预测轨迹的一致性奖励项（或对同一场景相邻两帧联合采样施加平滑惩罚），运行 `14,530` 步更新，在 `navtest` 上配对检验干净 PDMS、五项退化均值与 NAVSIM v2 扩展舒适度 EC / EPDMS 的变化。
- **成功信号**：在不改动阶段一退化适配 VLM 表征的前提下，将 `DriveBase+` 的 NAVSIM v2 扩展舒适度 EC 从 `22.75` 恢复至 `75` 以上、v2 EPDMS 从 `81.24` 提升至 `88+`，且 v1 干净 PDMS 与五退化均值掉分不超过 `0.3` 分。
- **停止/转向条件**：若单帧独立推理架构仅靠奖励惩罚无法在不大幅牺牲规划进度（EP）的前提下消除相邻帧去噪跳变，则应在扩散规划头输入侧显式引入上一帧历史规划轨迹作为时序锚点（warm-start conditioning），再配合舒适度奖励联合优化。

### 来源与核验记录

- 依据版本：`arXiv:2611.40897v1`（`2026-11-30` 提交，12 月初公告，含正文与 Parts I–V 完整补充材料），核验日期 `2026-12-15`。
- 全文核验范围：已完整核对正文 Sections 1–7 与补充材料 Appendices A–U（Tab. 5–44），包括复现表 Table 1（`tab:repro`）与 `tab:repro_full`、退化主表 Table 2（`tab:main`）、动作头与输入消融 Table 3（`tab:ablation`）与全精度表 `tab:table3fp`、适配归因 Table 4（`tab:adaptation-seeds`）、模型库时延显存 `tab:zoo`、天气扩展 `tab:weather`（Tab. 8）、挑样虚高 `tab:inflation`（Tab. 11）、排名翻转 `tab:ranking`、RL 拆解与 NAVSIM v2 `tab:rlgain` / `tab:erosion` / `tab:navsimv2`（Tab. 15）/ `tab:addmetrics`（Tab. 17）及 $2\times 2$ 因子与外推 `tab:attr_severity`（Tab. 28）/ `tab:f_endpoints`（Tab. 30）/ `tab:f_contrasts`（Tab. 31）/ `tab:x4`（Tab. 32）/ `tab:x3`（Tab. 33）；已逐张打开核验 `public/assets/papers/gwmdrivevla-driving-vla-benchmark-figure-1.png`（原论文 Figure 2）与 `figure-2.png`（原论文补充材料 Fig. 9）；已在线核验 GitHub 仓库 [GWM-Drive-Research/GWMDriveVLA](https://github.com/GWM-Drive-Research/GWMDriveVLA) 公开可用。
- 相关工作一手入口：Bench2Drive-Robust（[本站报告](../bench2drive-robust-deployment-perturbations/)，arXiv:2605.18059）、DriveDegrade [arXiv:2608.29005](https://arxiv.org/abs/2608.29005)（WACV 2027）、ReCogDrive [arXiv:2506.08052](https://arxiv.org/abs/2506.08052)（ICLR 2026）、Qwen-Drive-1.0（[本站报告](../qwen-drive-foundation-model/)，arXiv:2609.00111）、NoRD [arXiv:2602.21172](https://arxiv.org/abs/2602.21172)（CVPR 2026）、DriveWAM（[本站报告](../drivewam-world-action-model/)）、Geographic Overlap（[本站报告](../geographic-overlap-inflates-e2e-driving/)，arXiv:2611.28177）、Metric Validity（[本站报告](../metric-validity-driving-execution/)，arXiv:2609.34440）。
- 未执行部分：本次未在本地 H20 集群重跑 10 类 VLA 的训练与 12,146 场景全套九类退化推理。
