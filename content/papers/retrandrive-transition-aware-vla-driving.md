---
{
  "id": "retrandrive-transition-aware-vla-driving",
  "tag": "end-to-end-autonomous-driving",
  "tags": [
    "end-to-end-autonomous-driving"
  ],
  "title": "ReTranDrive: A Reinforced Transition-Aware Framework for Vision-Language-Action Autonomous Driving",
  "source": "ICLR 2027 accepted | arXiv:2612.38559v1 (2026-12-23) | https://arxiv.org/abs/2612.38559 | Code: https://github.com/AFARI-Research/ReTranDrive",
  "authors": [
    "Rongjing Wang",
    "Ji Song",
    "Hao Chen",
    "Yanghui Lin",
    "Liang Zheng",
    "Chong Zhao",
    "Feiyang Tan"
  ],
  "affiliations": [
    "East China University of Science and Technology",
    "Afari Intelligent Drive"
  ],
  "comment": "针对端到端与 VLA 驾驶模型按单帧孤立评分训练导致连续重规划间出现无场景诱因的轨迹跳变、而推理期时序平滑又拖慢紧急避险的难题，提出并开源基于参考轨迹的转移感知框架 ReTranDrive：在全局展开的相邻规划物理重叠段上度量四项运动学均方根偏差，于第二阶段模仿学习中注入可微 SmoothL1 铰链损失，并于第三阶段扩散策略强化学习（GRPO）中以冻结前序参考轨迹配停止梯度（sg[Y_{k-1}]）的非对称信用分配直接优化仿真可核验的扩展舒适度转移奖励。在 NAVSIM navtest 上取得 94.40 PDMS（达人类表现的 99.58%）与 90.94 EPDMS（交通灯合规率 100.0），在稳定帧提升一致性 +5.00 分的同时将前序不安全规划的安全推翻准确率从 56.5% 提至 76.2%，并在 HUGSIM 闭环突发险情检验中证实避险响应率与延迟无统计退化而乘坐舒适度显著提升（p < 0.001）。"
}
---

## 一句话定位

无论是回归式端到端网络、截断扩散规划器还是引入视觉—语言模型（VLA）与强化学习后训练的最新系统（如 `ReCogDrive`、`DiffusionDriveV2`），其优化目标始终建立在“孤立评估单帧预测轨迹”之上，完全不约束当前规划 $Y_k$ 与上一步已提交规划 $Y_{k-1}$ 在重叠时间窗内的衔接质量——结果模型在路况未变时仍频繁在多个模态间摇摆抖动；而如果在推理期强加时序指数平滑或迟滞阈值（hysteresis），又会把新规划死死拽向旧轨迹，牺牲突发险情下的果断改道避险能力。本文提出并开源 ICLR 2027 录用框架 **`ReTranDrive`**，将优化目标从单步孤立质量升级为**顺序执行连贯性（sequential execution coherence）**：把相邻两帧规划通过仿真器展开至统一绝对坐标系并截取物理重叠段，度量加速度幅值、加加速度（jerk）、横摆角速度与横摆角加速度四项运动学均方根（RMS）偏差；在第二阶段锚点残差扩散模仿学习中将其松弛为仅惩罚超限抖动的 `SmoothL1` 铰链损失 $\mathcal{L}_{\mathrm{tc}}$，在第三阶段扩散策略群相对强化学习（GRPO）中直接把仿真器原生可核验的二值**扩展舒适度（Extended Comfort, EC）**作为转移奖励，并引入“冻结第二阶段前序参考规划 + 停止梯度 $\mathrm{sg}[Y_{k-1}]$”的**非对称信用分配**，将无谓跳变严格归责于当前步决策（避免双向惩罚诱发迟钝保守塌缩）。在 **NAVSIM `navtest`** 上，`ReTranDrive` 取得 **`94.40` PDMS**（主表一位小数记 `94.4`，达人类驾驶 `94.8` 的 **`99.58%`**，超越 `RAP-DINO` `93.8` 与 `LatentVLA` `92.4`）和 **`90.94` EPDMS**（主表记 `90.9`，自车进度 `EP 93.4`、交通灯合规率 `100.0`，超越 `CoWorld-VLA` `90.0` 与 `Latent-WAM` `89.3`）；同一奖励迁移至无 VLM 轻量规划器 `DiffusionDrive` 亦将其 `PDMS` 从 `88.1` 提至 `91.8`、`EC` 提至 `92.6`；在 **HUGSIM** `204` 组配对闭环突发危险测试中，避险响应率（`66.2%` vs `65.4%`, `p = 0.79`）与中位响应延迟（`2.75 s` vs `2.88 s`, `p = 0.58`）均无统计退化，而闭环乘坐舒适度从 `0.900` 显著提升至 **`0.938`（`p < 0.001`）**。

## 论文要解决的问题

### 问题与假设

自动驾驶车辆通过高频连续重规划（receding-horizon replanning）与环境交互：上一步提交的规划 $Y_{k-1}$ 刚执行了一个观测周期 $\Delta t_{\mathrm{obs}}$，下一步规划 $Y_k$ 就接踵而至，二者的尾部与头部覆盖着完全相同的未来物理时间段。作者指出，现有训练与修正手段在这段重叠窗口上面临三重两难困境（Section 1–2.3）：

- **单帧孤立评分纵容无诱因模态跳变，而纯模仿学习无法区分“该坚持”与“该推翻”**：单帧强化学习奖励（如 `ReCogDrive`、`AlphaDrive`、`RAD`）只考核 $Y_k$ 自身是否碰撞或推进，即便相邻两帧在静止路况下左右横跳也不会受到任何惩罚；而专家驾驶日志只记录了人类实际走出的唯一轨迹，从未记录“当上一步规划在当前新路况下突然变得危险时该如何果断推翻”，因此单纯模仿学习天然缺失学习改道判据的反事实监督。
- **推理期平滑启发式与历史轨迹条件输入均无法兼顾平稳与敏捷**：作者在同架构下实测证明（Appendix A.3 Table 9–10），像机器人动作分块 `ACT` 那样做推理期时序集成（temporal ensembling）会不分青红皂白地压制所有帧的变化，导致必须改道的 `Revised` 帧碰撞时间分 `TTC` 从 `98.49` 跌至 `96.49`、总 `EPDMS` 从 `90.45` 跌至 `89.10–87.10`；而仅把上一帧规划作为额外输入喂给网络却不改变单帧训练目标（类似历史条件化方案），网络根本学不会主动约束转移，`EC` 纹丝不动（`65.10` vs `65.13`，Table 9）。
- **成对转移奖励中的对称信用分配陷阱（Section 4.3 & Section 5.3 Table 5）**：一旦奖励函数 $r(Y_{k-1}, Y_k)$ 同时关联前后两步规划，出现不一致时若允许梯度双向更新（同时压低前一步和当前步轨迹的似然），策略就会找到一条危险的偷懒捷径——把所有规划都压缩成动作幅度极小、迟钝不转弯的保守轨迹以换取极高的表面自洽（消融 `ID 3` 中去掉停止梯度后 `EC` 虽虚高至 `72.12`，但 `EP` 跌至 `92.27`，在路口左转时直接冲向对向车道，Figure 4）。

论文的核心设计假设是：只有把“与前序冻结参考规划在物理重叠段上的四维动力学一致性”直接纳入强化学习奖励、与单步安全/进度门控乘法耦合，并通过**非对称停止梯度**把不一致的代价严格单向归责给当前决策，策略才能学会“场景稳定时严守前序承诺、前序规划危险时果断推翻避险”。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| ReCogDrive（Xiong et al.，ICLR 2026，[arXiv:2506.08052](https://arxiv.org/abs/2506.08052)）与 DiffusionDrive / V2（Liao et al.，CVPR 2025，[arXiv:2411.15139](https://arxiv.org/abs/2411.15139)；Zou et al.，2025，[arXiv:2512.07745](https://arxiv.org/abs/2512.07745)） | `DiffusionDrive` 用多模态轨迹锚点截断扩散去噪步；`ReCogDrive` 与 `DiffusionDriveV2` 进一步引入基于单帧仿真器指标的扩散策略群相对强化学习（DiffGRPO / 锚点内外 GRPO）。 | 上述方法的 RL 奖励均在单帧孤立轨迹 $Y_k$ 上计算，优化器对跨帧重规划跳变完全失明；`ReTranDrive` 在锚点残差 DiT + VLA 框架上引入跨帧物理重叠段的模仿铰链损失 $\mathcal{L}_{\mathrm{tc}}$ 与非对称转移奖励 `EC`，在 `NAVSIM navtest` 上将 `PDMS` 从 `ReCogDrive` 的 `90.8` 提至 `94.4`，并将同一转移奖励无缝迁移至无 VLM 的 `DiffusionDrive`（`PDMS 88.1 -> 91.8`，`EC 87.7 -> 92.6`，Table 11）。 |
| MomAD / Don't Shake the Wheel（Song et al.，CVPR 2025，[arXiv:2503.03125](https://arxiv.org/abs/2503.03125)）与 ACT 时序集成（Zhao et al.，RSS 2023，[arXiv:2304.13705](https://arxiv.org/abs/2304.13705)） | `MomAD` 通过 Hausdorff 距离拓扑轨迹匹配与历史查询交叉注意力（动量感知输入条件）稳定 nuScenes 开环长时域预测；`ACT` 在推理期对重叠预测段做指数加权平均。 | 本文受控对比（Appendix A.3 Table 9–10）直接验证了两类思路的局限：推理期时序平均在提高稳定帧一致性的同时压制了必要避险（`EPDMS` 跌 `-1.35` 至 `-3.35` 分），而仅在输入侧引入历史规划不改训练目标几乎不改善 `EC`（`65.10` vs `65.13`）；`ReTranDrive` 在推理期保持**单帧独立前向无历史状态依赖**，完全靠训练目标内化何时坚守或推翻前序规划。 |
| Commit2Drive（[本站报告](../commit2drive-language-commitments-vla/)，[arXiv:2611.34614](https://arxiv.org/abs/2611.34614)）与 R-CSD（[本站报告](../rcsd-closed-loop-flow-matching-driving/)，[arXiv:2612.29249](https://arxiv.org/abs/2612.29249)） | `Commit2Drive` 用反事实一致性损失将单步规划内部的“语言—轨迹差”压至 `1.8%`，但指出连续重规划引发的跨帧“言—执差”仍高达 `52.4%`；`R-CSD` 在单个闭环时刻独立做 Bernstein 轨迹微扰自蒸馏，亦明确将跨重规划周期一致性列为未决问题。 | `ReTranDrive` 恰好切中二者留下的跨重规划周期衔接空白：不依赖语言元动作查表或单轮车梯度修复器，直接以仿真器四维动力学重叠段 `EC` 指标与非对称扩散 GRPO 约束相邻重规划转移。 |
| CoWorld-VLA（Huang et al.，2026，[arXiv:2605.10426](https://arxiv.org/abs/2605.10426)）与 Latent-WAM（Wang et al.，2026，[arXiv:2603.24581](https://arxiv.org/abs/2603.24581)） | 通过多专家潜空间世界推理思维链或潜世界动作模型增强单步时空表征，此前在 `NAVSIM-v2` 扩展指标上分别保持 VLA 类（`90.0 EPDMS`）与世界模型类（`89.3 EPDMS`）最高分。 | `ReTranDrive` 不额外堆叠潜世界预测模块，仅通过改变序列决策优化目标即在 `navtest` 上以 `90.9 EPDMS`（精确值 `90.94`）刷新两类基线，且自车进度 `EP` 高出 `+5.6` 至 `+5.7` 分（`93.4` vs `87.8 / 87.7`，Table 2）。 |

## 方法和系统设计

### 输入输出与流程

在每个规划时刻 $k$（帧间隔 $\Delta t_{\mathrm{obs}}$），系统接收多视角相机图像 $\mathcal{I}_k$、自车状态 $S_k$（车速、加速度等）与导航指令 $\ell_k$ 组成的观测 $O_k = (\mathcal{I}_k, S_k, \ell_k)$，输出间隔为 $\Delta t_{\mathrm{sample}}$ 的未来 $T$ 步平面位姿与航向序列 $Y_k = \{y_k^0, \dots, y_k^{T-1}\}$（$y_k^t \in \mathbb{R}^3$，Eq. 1）。整套架构由**VLA 条件化锚点残差扩散动作专家**与**三阶段渐进训练管线**构成（Section 3–4，Figure 1）：

- **第一阶段：VLA 多模态语义—几何表征预适配（Section 4.1 Stage 1）**：视觉骨干从多视角图像 $\mathcal{I}_k$ 提取几何与外观特征；前视图与文本提示送入驾驶领域视觉—语言模型（基于 `ReCogDrive` 释放的驾驶 VLM 微调 `5` 个 epoch，随后**彻底冻结并离线缓存其隐状态**）；自车状态 $S_k$ 经 MLP 嵌入后与导航指令 $\ell_k$、视觉特征融合为条件上下文 token $c_k$。
- **第二阶段：带可微转移铰链损失的锚点残差扩散模仿学习（Section 4.1–4.2 Stage 2）**：在冻结 VLM 隐状态与上下文 $c_k$（视觉骨干挂载 LoRA 微调）条件下，自回归（AR）提议模块先生成一组多模态轨迹锚点，再由 $L$ 层扩散 Transformer（`DiT`，每层含以时间/噪声步与 $c_k$ 调制的 `AdaLN`、自注意力、对 VLM 隐状态的交叉注意力及 `FFN`）在**残差空间**去噪修正锚点与专家轨迹的差值，并由 `PDM Scorer` 对候选打分。此阶段除常规去噪误差 $\mathcal{L}_{\mathrm{diff}}$、赢家通吃锚点回归 $\mathcal{L}_{\mathrm{reg}}$ 与打分器损失 $\mathcal{L}_{\mathrm{sc}}$ 外，将当前预测与离线缓存的上一帧专家日志规划对齐至重叠物理时段，叠加可微运动学一致性损失 $\mathcal{L}_{\mathrm{tc}}$ 训练 `40` 个 epoch，获得具备转移平滑初值的第二阶段策略 $\pi_{\bar{\theta}}$。
- **第三阶段：基于非对称参考转移奖励的扩散策略强化学习（Section 4.3 Stage 3）**：冻结 VLM、AR 锚点以及一份第二阶段解码器副本 $\pi_{\bar{\theta}}$，仅在线微调 `DiT` 解码器与 `PDM Scorer` `4` 个 epoch。对每个观测 $O_k$，从当前扩散策略在线采样一组 $K=8$ 条轨迹 $\{Y_k^{(g)}\}_{g=1}^K$ 送入 `NAVSIM` 仿真器；仿真器一方面评估每条轨迹自身的无主责碰撞（`NC`）、可行驶区域合规（`DAC`）、自车进度（`EP`）、碰撞时间（`TTC`）与单帧舒适度（`C`），另一方面将 $Y_k^{(g)}$ 与**由冻结第二阶段模型在上一帧 $O_{k-1}$ 部署产出的前序参考规划 $\mathrm{sg}[Y_{k-1}]$** 共同展开至绝对坐标系，在物理重叠段上核验二值扩展舒适度 $\mathrm{EC}_g \in \{0, 1\}$，汇总为复合标量奖励 $r_g$ 与组内零均值优势 $A_g = r_g - \bar{r}$，沿扩散去噪链几何加权更新策略并辅以针对 $\pi_{\bar{\theta}}$ 的行为克隆锚定项 $\mathcal{L}_{\mathrm{BC}}$。

### 关键公式与直觉

**相邻规划物理重叠段对齐与四维动力学一致性度量（Section 3 & Section 4.2，Eq. 2–3, Eq. 9–12）**：相邻两次规划相隔 $s = \Delta t_{\mathrm{obs}} / \Delta t_{\mathrm{sample}}$ 个采样步（Eq. 2），故 $Y_k$ 的头部前 $T-s$ 步 $Y_k^{\mathrm{ov}} = \{y_k^t\}_{t=0}^{T-s-1}$ 与 $Y_{k-1}$ 的尾部后 $T-s$ 步 $Y_{k-1}^{\mathrm{ov}} = \{y_{k-1}^t\}_{t=s}^{T-1}$ 描述完全相同的物理时刻（Eq. 3）。仿真器将两条轨迹积分展开至全局绝对坐标系消除自车坐标系移动偏差后，在重叠时间步集 $\mathcal{T}_{\mathrm{ov}}$ 上提取四项动力学特征 $\phi = \{a, j, \dot{\psi}, \ddot{\psi}\}$（加速度幅值、加加速度、横摆角速度、横摆角加速度，Eq. 9），计算逐项均方根偏差 $d_q$ 与容差阈值 $\theta_q$ 的二值指示量 $\mathrm{EC}$（Eq. 10–11，式中 $\mathbb{I}[\cdot]$ 对应原文指示函数）：

$$
d_q(Y_{k-1}, Y_k) = \sqrt{\frac{1}{\lvert \mathcal{T}_{\mathrm{ov}} \rvert} \sum_{t \in \mathcal{T}_{\mathrm{ov}}} \left(q_t(Y_k) - q_t(Y_{k-1})\right)^2}, \qquad \mathrm{EC}(Y_{k-1}, Y_k) = \prod_{q \in \phi} \mathbb{I}\!\left[d_q(Y_{k-1}, Y_k) \le \theta_q\right]
$$

在第二阶段模仿学习中，不可微的 $\mathrm{EC}$ 被松弛为**仅惩罚超出容差阈值部分**的平滑铰链损失（Eq. 12，权重 $\lambda_{\mathrm{tc}} = 0.01$）：

$$
\mathcal{L}_{\mathrm{tc}} = \frac{1}{\lvert \phi \rvert} \sum_{q \in \phi} \mathrm{SmoothL1}\!\left(\max\!\left(0,\, \frac{d_q}{\theta_q} - 1\right)\right)
$$

容差带以内（$d_q \le \theta_q$）梯度恒为零，绝不强求相邻规划机械重合，只削平超出舒适度容差的无谓尖峰。

**乘法安全门控复合奖励、非对称归责与几何折扣扩散 GRPO（Section 3 & Section 4.3，Eq. 5–6, Eq. 13–16）**：第三阶段对组内第 $g$ 条采样轨迹构造复合奖励（Eq. 13）：

$$
r_g = m_g \cdot \frac{5\,\mathrm{EP}_g + 5\,\mathrm{TTC}_g + 2\,\mathrm{C}_g + 2\,\mathrm{EC}_g}{5 + 5 + 2 + 2}, \qquad m_g = \mathrm{NC}_g \cdot \mathrm{DAC}_g
$$

当首帧不存在前序规划时，从分子与分母中同步移除 $2\,\mathrm{EC}_g$ 项而非记零分。注意这里的**安全优先结构**：一旦前序参考规划 $\mathrm{sg}[Y_{k-1}]$ 在当前新观测下会导致碰撞或越界（若盲目跟随会使 $m_g = 0$，整条奖励瞬间归零），推翻前序规划虽然会损失 $2/14$ 的 $\mathrm{EC}_g$ 奖励，却能保住 $m_g = 1$ 及占 $10/14$ 权重的进度与 `TTC` 高分——这就从奖励设计上自然教会了模型“安全无虞时拿满 `EC` 分，险情出现时果断弃 `EC` 保 `NC/DAC/TTC`”。配合前序停止梯度 $\mathrm{sg}[Y_{k-1}]$ 的单向归责（$A_g = r_g - \bar{r} < 0$ 仅压低当前规划对数似然 $\log \pi_\theta(Y_k^{(g)} \mid O_k)$，Eq. 14），并利用 $N$ 步高斯去噪链对数似然分解 $\log \pi_\theta(x_{0:N} \mid c) = \log p(x_N) + \sum_{i=1}^N \log \pi_\theta(x_{i-1} \mid x_i, c)$（Eq. 4–5），第三阶段总损失为（Eq. 15–16）：

$$
\mathcal{L}_{\mathrm{GRPO}} = -\frac{1}{KN} \sum_{g=1}^{K} \sum_{i=1}^{N} w_i \, A_g \, \log \pi_\theta\!\left(x_{i-1}^{(g)} \mid x_i^{(g)}, c_k\right), \qquad \mathcal{L}_{\mathrm{Stage3}} = \mathcal{L}_{\mathrm{GRPO}} + \lambda_{\mathrm{BC}} \, \mathcal{L}_{\mathrm{BC}}
$$

其中去噪步权重 $w_i$ 按几何比率 $\gamma = 0.6$ 对早期高噪声、高方差去噪步做降权折扣，$\mathcal{L}_{\mathrm{BC}} = -\mathbb{E}_{\tilde{x} \sim \pi_{\bar{\theta}}}[\log \pi_\theta(\tilde{x} \mid c_k)]$（$\lambda_{\mathrm{BC}} = 0.1$）锚定冻结第二阶段策略分布；由于每个 batch 均从当前策略新鲜重采样且只走一步梯度更新，行为策略与目标策略严格一致，无需重要性采样比率裁剪。

### 训练与推理

- **训练配置（Section 5.1）**：使用 `16` 张 NVIDIA A800 GPU，AdamW 优化器，单卡 batch size 为 `8`（全局 `128`），`10%` 线性预热后余弦退火；三阶段基础学习率分别为 $2\times 10^{-5}$（`5` epochs）、$2\times 10^{-4}$（`40` epochs，$\lambda_{\mathrm{reg}}=\lambda_{\mathrm{sc}}=1, \lambda_{\mathrm{tc}}=0.01$）与 $2\times 10^{-5}$（`4` epochs，$K=8, \gamma=0.6, \lambda_{\mathrm{BC}}=0.1$）。
- **推理零历史耦合开销（Section 4.2 & Section 5.1）**：部署推理采用 **`12` 步 DDIM** 并行采样 **`M = 64` 条**候选轨迹，由 `PDM Scorer` 选出最高分轨迹执行。需要特别留意训练与推理的优雅解耦：前序参考轨迹、重叠段仿真展开与 `EC` 计算**仅存在于训练阶段**；推理期模型在每一帧都是纯单步独立前向（既不需要缓存上一帧轨迹喂入网络，也不在输出端做任何启发式平滑滤波）。论文未在正文中报告单帧推理毫秒耗时。

## 关键图与可视化结果

![原论文 Figure 1：ReTranDrive 三阶段训练架构、DiT 残差去噪块及基于冻结前序参考轨迹的非对称转移奖励计算流](../../assets/papers/retrandrive-transition-aware-vla-driving-figure-1.png)

原论文 Figure 1 下半部分从左至右展示了带火焰（可训练）与雪花（冻结传递）标识的三阶段流水线：左框 `Stage 1 VLA Representation` 训练视觉骨干、VLM 与自车状态 MLP 产出 `VLM hidden states` 并冻结传递 `Context` $c_k$；中框 `Stage 2 Diffusion Action Expert` 由 `Autoregressive Module` 生成轨迹锚点，经 $L \times \text{DiT Blocks}$（左上放大框展示时间/噪声步嵌入经 $c_k$ 调制的 `AdaLN`、自注意力、读取 `VLM hidden states` 的交叉注意力与 `FFN`）在残差空间精化并连同 `PDM Scorer` 以 $\mathcal{L}_{\mathrm{Stage2}} = \mathcal{L}_{\mathrm{diff}} + \lambda_{\mathrm{reg}}\mathcal{L}_{\mathrm{reg}} + \lambda_{\mathrm{sc}}\mathcal{L}_{\mathrm{sc}} + \lambda_{\mathrm{tc}}\mathcal{L}_{\mathrm{tc}}$ 训练，随后冻结 `AR anchor`；右框 `Stage 3 Diffusion-Policy Reinforcement` 由 `DiT decoder` 与 `PDM Scorer` 采样 $K$ 条轨迹 $\{Y_k^{(g)}\}$ 送入 `NAVSIM Simulator` 获取子项分汇总为 `r_g (Eq.13)`，计算组内优势 $A_g = r_g - \bar{r}$ 更新扩散策略。右上黄色放大框 `Reference-Based Transition Reward` 精准刻画了非对称归责机制：当前采样红线 $Y_k^{(g)}$ 与带雪花标识的上一帧冻结二阶段蓝线 $\mathrm{sg}[Y_{k-1}]$ 错开步长偏移 $s$ 后截取 `overlapping head` $Y_k^{\mathrm{ov}}, Y_{k-1}^{\mathrm{ov}}$，提取 $\phi = \{a, j, \dot{\psi}, \ddot{\psi}\}$ 计算 `RMS deviation` $d_q$ 对照容差 $\theta_q$ 输出二值 $\mathrm{EC} \in \{0, 1\}$。

![原论文 Figure 5：NAVSIM 稳定帧（log EC = 1，最大偏差 0.62 m）与需改道帧（log EC = 0，最大偏差 13.57 m）的重叠轨迹及四维归一化动力学偏差对比](../../assets/papers/retrandrive-transition-aware-vla-driving-figure-2.png)

原论文 Figure 5（Appendix A.1）直观展示了二值 `EC` 指标在单帧层面的物理判别力：首行为俯视平面重叠段轨迹对比（红矩形为原点自车轮廓，橙虚线为前序 $Y_{k-1}^{\mathrm{ov}}$，蓝实线为当前 $Y_k^{\mathrm{ov}}$），下方四行依次为重叠 `0.0–3.5 s` 窗口内按各自容差 $\theta_q$ 归一化的逐时刻差值曲线 $\Delta a, \Delta j, \Delta \dot{\psi}, \Delta \ddot{\psi}$（灰色阴影带 $\pm 1$ 即为容差区间 $\pm\theta_q$）。左列 `Stable frame (log EC = 1)` 处于无突发干扰的右转弯道，模型前后两帧重叠轨迹紧密贴合（`max gap 0.62 m`），四项归一化均方根偏差 $d_q/\theta_q$ 分别为 `0.17`、`0.31`、`0.45` 与 `0.39`，全程平稳落在灰色容差带内（$\mathrm{EC}=1$）；右列 `Revised frame (log EC = 0)` 中人类专家日志自身发生了大幅度加速变道（横向偏移从 `0.9 m` 增至 `4.84 m`），模型果断推翻较短的前序橙虚线（终点约 `22 m`），切换为向前延伸至近 `35 m`、横向右偏 `-7.8 m` 的蓝实线（`max gap 13.57 m`），四项 $d_q/\theta_q$ 同步跃升至 `1.49`、`1.13`、`1.59` 与 `1.80`（全部突破灰色带，$\mathrm{EC}=0$），证明改道是由四维运动学协同驱动的果断机动而非单一通道随机噪声。

## 实验结论与证据

### 设置与指标

- **主基准 NAVSIM `navtrain / navtest` 双版本协议（Section 5.1 & Appendix A.1）**：在非反应式真实驾驶日志闭环回放基准 `NAVSIM` 上，同时汇报 **v1 `PDMS`**（含 `NC`、`DAC`、`EP`、`TTC`、`Comf.`）与 **v2 扩展指标 `EPDMS`**（新增行驶方向合规 `DDC`、交通灯合规 `TL`、车道保持 `LK`、历史舒适度 `HC` 与跨帧扩展舒适度 `EC`）。注：作者在 Section 5.1 明确说明，Table 1 与 Table 3 的 `EP/TTC` 由 v1 计分器算出（如 `EP 91.93`），而 Table 2 及 Table 4–6 的 `EP/TTC` 由 v2 扩展计分器算出（同一最终检查点在扩展计分器下 `EP` 为 `93.40`）；此外 Appendix A.1 Table 7 按人类日志自身是否满足 $\mathrm{EC}(Y^{\mathrm{log}}_{k-1}, Y^{\mathrm{log}}_k) = 1$，将 `navtest` 中具备有效前序帧的全部 `10,040` 帧客观划分为 **`Stable` 稳定子集（`9,044` 帧，占 `90.08%`）**与 **`Revised` 需改道子集（`996` 帧，占 `9.92%`）**。
- **跨仿真器 HUGSIM 闭环突发危险检验（Section 5.4 & Appendix A.5）**：为检验转移一致性训练是否会拖慢真实闭环中的突发避险反应，将单帧奖励检查点（`w/o`）与转移奖励检查点（`w/`）直接放入三维高斯闭环仿真器 **HUGSIM**，在注入匀速冲突目标的 `204` 对 `Medium+Hard` 配对场景以及注入预测自车对抗目标的 `Extreme` 场景上，以风险目标首次进入原路径 `20 m` 内为起点，统计规划持续偏离基线至少 2 步的**响应率（McNemar 精确检验）**、**中位响应延迟（配对 Wilcoxon 符号秩检验及 95% 置信区间）**、无碰撞分 `NC` 与闭环乘坐舒适度 `Comfort`。

### 主要结果与比较

| 评测设置与原表位置 | 方法/配置 | 关键指标及单位 | 比较条件与边界 |
| --- | --- | ---: | --- |
| NAVSIM `navtest` v1 主榜（Table 1 & Table 3） | Human / 最强端到端 RAP-DINO（ICLR'26） / DrivoR（CVPR'26） / 最强世界模型 DriveLaW（CVPR'26） | PDMS：`94.8` / `93.8` / `93.7` / `89.1`；EP：`87.5` / `90.3` / `90.0` / `81.3` | 非 VLA 赛道当前最高发表结果 |
| NAVSIM `navtest` v1 主榜：VLA 方法对比（Table 1 & Table 3） | ReCogDrive（ICLR'26） / SGDrive / LatentVLA / **ReTranDrive（本文）** | PDMS：`90.8` / `91.1` / `92.4` / **`94.4`**（精确 **`94.40`**）；NC：`99.1`、DAC：`99.0`、EP：**`91.9`**（`91.93`）、TTC：`96.4`、Comf.：**`100.0`** | 达人类 `94.8` 的 **`99.58%`**，较同源 VLM 基座 `ReCogDrive` 提升 **`+3.6` PDMS**（`EP +4.6`），超 `LatentVLA` **`+2.0`** |
| NAVSIM `navtest` v2 扩展指标榜（Table 2） | DiffusionDriveV2 / Latent-WAM / CoWorld-VLA / **ReTranDrive（本文）** | EPDMS：`87.5` / `89.3` / `90.0` / **`90.9`**（精确 **`90.94`**）；TL：`99.8` / `99.8` / `99.9` / **`100.0`**；EP：`88.9` / `87.7` / `87.8` / **`93.4`**；TTC：`97.2` / `97.3` / `98.5` / **`98.7`**；EC：`91.0` / `87.3` / `86.2` / `69.8` | `EPDMS`、`EP`、`TTC` 与 `100%` 红绿灯合规均列全场第一；全局 `EC` 较低与高出 `+4.5~+5.7` 的积极推进 `EP` 相关（同架构受控提升见下） |
| 组件逐级累加消融（Table 3） | `ID 0 Base` $\to$ `ID 1 +VLA` $\to$ `ID 2a +DiT` $\to$ `ID 2b +L_tc` $\to$ **`ID 3 +扩散 RL`** | PDMS：`84.42` $\to$ `90.92` $\to$ `94.06` $\to$ `94.17` $\to$ **`94.40`**；EPDMS：`84.71` $\to$ `87.89` $\to$ `90.10` $\to$ `90.35` $\to$ **`90.94`**；EC：`58.66` $\to$ `60.21` $\to$ `62.15` $\to$ `65.10` $\to$ **`69.80`** | 模仿期 $\mathcal{L}_{\mathrm{tc}}$ 先提 `+2.95` EC，强化期非对称转移奖励再提 **`+4.70` EC** 且 `EP` 同步从 `90.76` 升至 `91.93` |
| 奖励形式与非对称信用分配消融（Table 4 & Table 5） | 单帧无转移奖励 vs 连续惩罚 vs **`ID 1 冻结参考+sg（本文）`** vs `ID 2 自参考+sg` vs `ID 3 自参考无 sg` | EC：`65.13` vs `66.73` vs **`69.80`** vs `68.98` vs `72.12`；EP（v2）：`93.39` vs `93.57` vs **`93.40`** vs `93.51` vs `92.27`；EPDMS：`90.45` vs `90.63` vs **`90.94`** vs `90.78` vs `90.71` | 二值 `EC` 优于连续平滑奖励；去掉停止梯度（`ID 3`）虽刷高 `EC` 至 `72.12`，却引发保守直行塌缩使 `EP` 跌 `-1.13` 分（Figure 4） |
| 稳定帧 / 需改道帧拆解与 154 个不安全前序规划审计（Table 6 & App. Table 8） | 单帧奖励 `None` vs **本文 `Binary EC`** | Stable（90.08%）：EC `70.98 ->` **`75.98`**（`+5.00`），EP `93.24 -> 93.23`；Revised（9.92%）：EC `12.05 -> 13.64`（仍保持 **`86.36%`** 改道率），TTC `98.49 ->` **`98.59`**；154 不安全前序帧：安全推翻数 `35 ->` **`64`**，安全推翻准确率 `56.5% ->` **`76.2%`** | 证明增益来自“稳定帧少抖动 + 前序危险帧更准推翻（遗留错误从 `53` 降至 `38`）”，绝非盲目守旧 |
| 时序平滑基线对照与轻量无 VLM 规划器迁移（App. Table 9 & Table 11） | 时序集成（$\alpha=0.3$） / 迟滞（$\delta=0.01$） / 历史规划输入 vs **本文**；**DiffusionDrive + 本文 RL** | 同架构 EPDMS：`89.10` / `89.87` / `90.35` vs **`90.94`**；`DiffusionDrive`（原版 $\to$ +单帧 RL $\to$ **+转移奖励**）：PDMS `88.1 -> 91.2 ->` **`91.8`**，EPDMS `84.5 -> 85.5 ->` **`85.8`**，EC `87.7 -> 91.0 ->` **`92.6`** | 三种传统时序方案均拉低 `EPDMS`；转移奖励脱离 VLM 在高 `EC` 轻量规划器上同样一致涨分 |
| HUGSIM 闭环突发险情响应统计检验（Sec. 5.4 & App. Table 12–13） | 单帧奖励 `w/o` vs **转移奖励 `w/`**（204 对 Medium+Hard 场景） | 响应率：`66.2%` vs `65.4%`（`McNemar p = 0.79`）；中位延迟：`2.75 s` vs `2.88 s`（配对差 `+0.12 s`，95% CI `[-0.25, +0.50] s`，`Wilcoxon p = 0.58`）；NC：`0.521` vs `0.517`（`p = 0.78`）；**Comfort：`0.900` $\to$ `0.938`（`p < 0.001`）** | 统计检验证实突发避险敏捷性与防撞能力无退化，同时闭环乘坐舒适度取得统计显著提升 |

### 消融与证据边界

- **直面并拆解 Table 2 中的“跨模型全局 `EC` 悖论”（Section 5.2 & Appendix A.1–A.4）**：阅读 Table 2 最容易产生的疑问是——既然本文主打转移连贯性，为何 `ReTranDrive` 的绝对 `EC`（`69.8`）低于 `DiffusionDriveV2`（`91.0`）和 `CoWorld-VLA`（`86.2`）？作者给出了三层严谨的归因证据：（1）不同模型的基准推进激进度不同，高 `EC` 基线的 `EP` 普遍停留在 `86.0–88.9`，而 `ReTranDrive` 的 `EP` 高达 **`93.4`**（更积极的超车、变道与速度调整天然伴随更多跨帧轨迹修正）；（2）在控制完全相同的高进度基座架构内，本文目标将全局 `EC` 从 `58.66 / 65.13` 稳步推升至 `69.80`（稳定帧 `70.98 -> 75.98`），且未牺牲半点进度；（3）当把完全相同的转移奖励移植到原本就是高 `EC` 基线的 `DiffusionDrive` 上时，其 `EC` 立刻从 `87.7`（单帧 RL `91.0`）进一步推高到全场最高的 **`92.6`**（Table 11），彻底排除了“方法本身上限只有 70”的误读。
- **为什么冻结二阶段参考比在线自参考更稳（Section 5.3 Table 5）**：在 `ID 2` 中若改用当前正在更新策略上一帧产出的规划做参考（保留停止梯度），`EC`（`68.98`）与 `EPDMS`（`90.78`）略逊于使用冻结第二阶段参考的 `ID 1`（`69.80 / 90.94`）。作者追踪 Stage 3 全部 4 个 epoch 的策略偏移 $\bar{d}_{\mathrm{ref}}$ 发现，当前策略相对冻结二阶段参考的偏差全程有界（从 `0.2522` 最多微增 `< 15%` 至 `0.2784`），固定参考提供了不随 RL 早期波动漂移的稳定标尺，且学到的一致性完整传递到了模型自身的连续推理帧上（$\mathrm{EC}_{\mathrm{ref}} = 65.47 \to \mathrm{EC} = 69.80$）。
- **方差与耗时披露边界**：虽然 HUGSIM 闭环突发危险实验提供了完整的配对非参数检验 `p` 值与 95% 置信区间（Tables 12–13），但 `NAVSIM navtest` 主表与消融表（Tables 1–11）均为单次训练检查点结果，未报告多随机种子均值标准差；同时全文未测量 `12` 步 DDIM $\times$ `64` 候选采样加 `PDM Scorer` 在车载硬件上的实时推理延迟。

## 应用场景与启发

`ReTranDrive` 对所有采用连续重规划（receding-horizon）的生成式端到端驾驶与机器人策略具有直接的方法论启发：

- **“训练期成对转移优化 + 推理期零状态无记忆前向”优于在线滤波与历史输入依赖**：量产规控工程师常在端到端模型输出后挂接轨迹低通滤波或把上一帧轨迹喂回模型输入，结果前者在紧急鬼探头时产生致命相位滞后，后者一旦上一帧出错就会形成自激锁死（Table 8 中单帧基线有 `53/154` 帧盲目沿用错误前序规划）。`ReTranDrive` 证明：只需在离线训练期把物理重叠段的四维运动学容差做成带安全门控的强化学习奖励、并用停止梯度单向约束当前步，模型自己就能把“平稳路况不乱晃、危险路况敢推翻”刻进单帧映射权重，推理期无需维护任何跨帧轨迹状态。
- **直接复用评测器二值指标做扩散 GRPO 奖励，胜过手工设计连续代理损失**：Table 4 显示，在模仿阶段必须用连续可微的 `SmoothL1` 铰链 $\mathcal{L}_{\mathrm{tc}}$ 预热，但进入强化学习阶段后，直接用不可微的二值容差乘积 `Binary EC` 做奖励（`69.80 EC / 90.94 EPDMS`）反而明显优于继续使用连续 `SmoothL1` 惩罚（`66.73 EC / 90.63 EPDMS`）——因为二值容差带精确放开了阈值内的一切合法微调自由度，不与进度和避障梯度争抢容差带内的优化空间。

## 局限与阅读风险

- **主训练与主评测依赖非反应式回放，闭环测试尚未覆盖生成式多智能体博弈（Section 6）**：`NAVSIM` 的 `4 s` 展开评测虽然把自车轨迹放入仿真动力学积分，但观测图像本身来自固定真实日志且背景车辆不响应自车动作；作者补充的 `HUGSIM` 闭环测试（Section 5.4）虽验证了突发危险响应延迟无退化，但该评测仅针对重放场景叠加匀速或自车预测注入目标（且整体 `HDScore` 处于未针对 HUGSIM 重训的 `0.312` 水平，Table 13），尚未在完全生成式反应交通流或实车路测中闭环训练与检验。
- **`M=64` 候选 `12` 步 DDIM 的实时计算成本未量化**：模型在推理期需要运行 `12` 步 DDIM 采样 `64` 条候选轨迹再经 `PDM Scorer` 排序选优（训练第二、三阶段虽可离线缓存冻结 VLM 的隐状态，但实际车载在线推理时每帧仍需实时运行视觉骨干与驾驶 VLM 编码当前多视角图像），论文未披露端到端单帧推理延迟；结合本站收录的 [GlanceDrive](../glancedrive-realtime-driving-vla/) 结论，若单帧推理耗时跨过数百毫秒，相邻重规划间隔 $\Delta t_{\mathrm{obs}}$ 本身将被拉长，可能改变重叠窗口 $Y_k^{\mathrm{ov}}$ 的实际物理占比。
- **仅约束相邻两步（一阶马尔可夫转移）**：当前转移目标仅比较 $Y_{k-1}$ 与 $Y_k$ 这一对相邻规划，尚未显式防止跨 `5–10` 步的慢速周期性左右摆动（每次微变均卡在容差 $\theta_q$ 边缘内但多步累积形成长周期画龙）。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-24`）**：论文 `arXiv:2612.38559v1`（ICLR 2027 录用版，共 18 页，含正文 Sections 1–6 与完整附录 Appendix A.1–A.5）及官方代码仓库 [github.com/AFARI-Research/ReTranDrive](https://github.com/AFARI-Research/ReTranDrive) 均已公开可访问，仓库已包含三阶段训练与评测完整源码、配置脚本及检查点说明；底层 `NAVSIM`（`navtrain / navtest`）、`DiffusionDrive` 与 `ReCogDrive` 基座亦全部公开可用。
- **最小实验**：无需动用 16 张 A800 从头跑重度 VLM 第一阶段，可直接在已开源的 `AFARI-Research/ReTranDrive` 与单机 `2–4` 张 GPU 上，复现并扩展 **Appendix A.4 Table 11 的轻量无 VLM `DiffusionDrive` 迁移实验**：基于公开的 `DiffusionDrive` 模仿预训练权重，仅运行 4 个 epoch 的第三阶段扩散策略强化学习，对比（1）单帧奖励无转移项、（2）本文一阶冻结参考非对称 `Binary EC` 奖励（$\mathrm{sg}[Y_{k-1}]$）、（3）**移除停止梯度双向惩罚版**（在轻量 `DiffusionDrive` 上复核 Table 5 `ID 3` 的保守塌缩现象），同时用单张消费级 GPU 实测 `M=64` vs `M=8` 候选下的单帧毫秒级推理延迟。
- **成功信号**：在 `DiffusionDrive` 上复现一阶非对称 `Binary EC` 较单帧 RL 提升 **`+0.5` 以上 PDMS 与 `+1.5` 以上 EC**（达 `~91.8 PDMS / ~92.6 EC`），且移除停止梯度版本同样复现出 `EC` 虚高而 `EP` 明显下跌的塌缩特征，验证非对称信用分配跨架构成立。
- **停止/转向条件**：若在计入真实 GPU 推理耗时（例如 VLM + 12 步 DDIM 总耗时 `> 300 ms`）的异步闭环仿真（如 `AlpaSim` 真实时间模式）中测试发现，因推理延迟导致相邻两次规划的重叠时间窗缩短且自车实际执行位姿偏离预测起点、使得基于离线固定步偏移 $s = \Delta t_{\mathrm{obs}} / \Delta t_{\mathrm{sample}}$ 训练的策略在闭环交接处重新出现横向跳变，则应停止使用固定帧步偏移 $s$，转向按实测动态推理延迟对齐物理时间戳并在训练期对偏移步数 $s$ 做随机抖动增强。

### 来源与核验记录

- **依据版本与核验日期**：依据 `arXiv:2612.38559v1`（`2026-12-23` 提交，ICLR 2027 录用相机就绪版，共 18 页，含正文 Sections 1–6 与附录 Appendix A.1–A.5），实际核验日期 `2026-12-24`。
- **核心公式、表格与图片位置**：连续重规划重叠段定义、扩散策略去噪链分解、GRPO 优势、锚点残差模仿目标、四维动力学均方根偏差与二值 `EC`、`SmoothL1` 铰链损失、复合奖励、非对称停止梯度信用分配及几何折扣扩散 GRPO 目标逐项核对自编译后 PDF 的 Section 3–4 `Eq. (1)`–`Eq. (16)`；全部实验数据严格按编译后 PDF 实际表号核对自 Table 1（`navtest` v1 主榜）、Table 2（`navtest` v2 扩展主榜）、Table 3（组件累加消融）、Table 4（转移奖励形式对比）、Table 5（信用分配与停止梯度消融）、Table 6（`Stable / Revised` 子集效果），以及附录 Table 7（`10,040` 帧子集统计）、Table 8（`154` 帧不安全前序规划推翻审计）、Table 9–10（时序集成、迟滞与历史条件基线及超参扫描）、Table 11（轻量规划器 `DiffusionDrive` 迁移）和 Table 12–13（`HUGSIM` 闭环突发险情响应率、延迟与舒适度统计检验）；已逐张打开核验 `public/assets/papers/retrandrive-transition-aware-vla-driving-figure-1.png`（原论文 Figure 1，含右上角 $\mathrm{sg}[Y_{k-1}]$ 与 `r_g (Eq.13)` 标注）与 `figure-2.png`（原论文 Figure 5，含 `0.62 m` vs `13.57 m` 及四通道 $d_q/\theta_q$ 数值）；已核验官方代码仓库 `https://github.com/AFARI-Research/ReTranDrive` 包含完整源码与检查点说明。
- **相关工作一手入口**：ReCogDrive（Xiong et al.，ICLR 2026，[https://arxiv.org/abs/2506.08052](https://arxiv.org/abs/2506.08052)）、DiffusionDrive（Liao et al.，CVPR 2025，[https://arxiv.org/abs/2411.15139](https://arxiv.org/abs/2411.15139)）、DiffusionDriveV2（Zou et al.，2025，[https://arxiv.org/abs/2512.07745](https://arxiv.org/abs/2512.07745)）、MomAD（Song et al.，CVPR 2025，[https://arxiv.org/abs/2503.03125](https://arxiv.org/abs/2503.03125)）、ACT（Zhao et al.，2023，[https://arxiv.org/abs/2304.13705](https://arxiv.org/abs/2304.13705)）、CoWorld-VLA（Huang et al.，2026，[https://arxiv.org/abs/2605.10426](https://arxiv.org/abs/2605.10426)）、Latent-WAM（Wang et al.，2026，[https://arxiv.org/abs/2603.24581](https://arxiv.org/abs/2603.24581)），以及本站关联报告 [Commit2Drive](../commit2drive-language-commitments-vla/)、[R-CSD](../rcsd-closed-loop-flow-matching-driving/) 与 [GlanceDrive](../glancedrive-realtime-driving-vla/)。
- **未执行部分**：本次已完成论文源码、编译后 PDF 全文、官方原图与开源代码仓库交叉核验，未在本地 16×A800 集群上运行 `NAVSIM` 三阶段训练或 `HUGSIM` 闭环评测。
