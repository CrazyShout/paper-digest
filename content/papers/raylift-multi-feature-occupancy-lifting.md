---
{
  "id": "raylift-multi-feature-occupancy-lifting",
  "tag": "dynamic-scene-representation",
  "tags": [
    "dynamic-scene-representation"
  ],
  "title": "RayLift: Beyond Rank-One Lifting for 3D Occupancy Prediction",
  "source": "arXiv:2612.26376v1 (2026-12-16) | https://arxiv.org/abs/2612.26376",
  "authors": [
    "Hongjung Lee",
    "Jaewon Lee",
    "Jihong Park",
    "Jeongwoo Oh",
    "Songhwai Oh"
  ],
  "affiliations": [
    "Seoul National University",
    "Hanyang University",
    "Sequor Robotics"
  ],
  "comment": "从理论上证明标准 Lift-Splat-Shoot（LSS）标量深度加权将单条相机射线上的体素前特征限制为秩 1 矩阵（实测有效秩 1.00，s2/s1=0），迫使被遮挡远距异类目标依赖邻近射线提供正交特征变化。提出的 RayLift 通过几何条件 Sinkhorn 最优传输路由的多头特征提升将单射线有效秩提高至 3.44（s2/s1=0.423），配合极坐标由近及远因果径向卷积与可见性条件时序融合，在无相机可见掩码监督下于 Occ3D-nuScenes 取得 45.4 RayIoU / 39.2 mIoU（5.2 FPS，超越 ALOcc 的 43.7 / 38.0），并在 SurroundOcc（35.5 IoU / 24.3 mIoU）和 Occ3D-Waymo（36.6 mIoU，较 ALOcc 提升 +6.5）一致领先。"
}
---

## 一句话定位

在纯相机三维语义占据预测中，同一条相机射线往往先后穿过前景物体与被部分遮挡的后方异类物体（如近处轿车遮挡后方卡车），但沿用至今的标准 `Lift-Splat-Shoot (LSS)` 机制仅给单个二维像素特征乘以不同标量深度权重，导致单条射线上所有深度箱的提升特征矩阵秩至多为 `1`（方向完全共线）。本文先从理论上给出共享局部 Lipschitz 三维骨干下实现跨深度语义翻转的特征分离下界，证明标量提升在单射线子空间分离不足时只能被动依赖周围射线补足正交差异；进而提出 **`RayLift`**，基于 `ALOcc` 框架引入**几何条件 Sinkhorn 最优传输（OT）路由的多头特征提升（MFL）**、**极坐标因果射线径向卷积（CRRC）**与**首达透射率可见性条件时序融合**。在相同 `ResNet-50` 骨干与输入配置下，`RayLift` 将 `138,323` 条多类别遮挡射线上的平均有效秩从 `1.00` 提升至 **`3.44`**（前两大奇异值比 $s_2/s_1$ 从 `0` 增至 **`0.423`**），在无相机可见掩码训练的 **Occ3D-nuScenes** 上以 `5.2 FPS`（单卡 A100 FP32）取得 **`45.4%` RayIoU 与 `39.2%` mIoU**（较 `ALOcc` 提升 `+1.7` RayIoU / `+1.8` $\mathrm{RayIoU}_{1\mathrm{m}}$），在 **SurroundOcc** 上取得 **`35.5%` IoU / `24.3%` mIoU**，在 **Occ3D-Waymo** 上更以 **`36.6%` mIoU** 超越同协议 `ALOcc`（`30.0%`）达 **`+6.5` 个百分点**。目前论文未公开源码仓库。

## 论文要解决的问题

### 问题与假设

环视相机三维语义占据预测需要在自车周围三维体素网格（如 $200\times 200\times 16$）上同时恢复可见表面与被遮挡区域的几何占据和语义类别。以 `BEVDetOcc`、`FB-Occ` 到近期 `ALOcc` 为主流的 `LSS` 视角变换管线，对二维特征图位置 $(u,v)$ 处的特征向量 $\mathbf{f}_{u,v} \in \mathbb{R}^C$ 预测 $D$ 个深度箱的非负提升权重 $w_{u,v,d} \ge 0$，构造视锥特征 $\mathbf{L}_{u,v,d} = w_{u,v,d}\mathbf{f}_{u,v}$（Eq. 3.1）。尽管 `ALOcc` 等工作已经学会把深度权重质量向表面后方的遮挡区重新分配，但把整条射线上的 $D$ 个特征堆叠成矩阵 $\mathbf{L}_{u,v,:} = \mathbf{w}_{u,v}\mathbf{f}_{u,v}^\top \in \mathbb{R}^{D\times C}$ 后，其数学秩恒不超过 `1`：

- **同射线语义共线坍缩（Rank-Collapse Obstruction，Section 3 & Appendix A.1–A.2）**：在任意权重为正的深度箱上，归一化特征方向完全相同（Corollary 2），与任意共享线性分类器权重做内积得到的特征相关类别排序也在整条射线上固定不变（Proposition 2）。当一条穿过前景轿车车顶边缘的射线在深度 $d_1$ 处命中 `car`、在后方深度 $d_2$ 处命中被半遮挡的 `truck` 时（Figure 3），仅靠标量缩放本身无法为两个深度提供指向不同语义类别的特征方向。
- **跨射线上下文负担与单帧遮挡历史混淆**：作者推导证明（Section 3.1–3.2），若单射线一维子空间内的补丁差异不足以跨越分类置信度裕度下界，三维骨干就必须完全指望邻近未遮挡射线向远端传播正交特征变化；此外，在多帧时序体素融合中，历史帧体素同样包含当时被遮挡的猜测特征，若不区分该体素在历史源帧中“究竟是被直接看见还是被遮挡”，错误的历史猜测就会污染当前融合。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| ALOcc（Chen et al.，ICCV 2025，[arXiv:2411.07725](https://arxiv.org/abs/2411.07725)）与 EvoOcc（[本站报告](../evoocc-fast-slow-occupancy-evolution/)，arXiv:2611.02499） | `ALOcc` 引入含深度去噪的遮挡感知自适应提升（向遮挡区分配非零提升质量）与 2D–3D 语义一致性原型；`EvoOcc` 在冻结快慢 `ALOcc` 输出 logits 间异步演化残差。 | `ALOcc` 正是本文直接继承的基座框架，但其提升步仍对单一图像特征乘标量质量 $\sigma_{u,v,d}\mathbf{f}_{u,v}$（单射线秩 $\le 1$，冻结特征探针在后方异类目标上把 `38.97%` 样本误判为前景类）；`RayLift` 在体素泼溅前用几何条件 OT 路由混合 $G$ 个特征头解除秩 1 约束，在 Occ3D-nuScenes 与 Occ3D-Waymo 上分别较 `ALOcc` 提升 `+1.7` RayIoU 与 `+6.5` mIoU。 |
| Lift, Splat, Shoot（Philion & Fidler，ECCV 2020，[arXiv:2008.05711](https://arxiv.org/abs/2008.05711)）与 FB-BEV / FB-Occ（Li et al.，ICCV 2023） | `LSS` 用离散深度分布与单像素特征做外积提升至视锥并泼溅到自车网格；`FB-Occ` 在前向 LSS 后叠加反向三维体素到二维图像投影查询补全空洞。 | 前向标量外积把单射线特征锁定在一维子空间 $\operatorname{span}\{\mathbf{f}_{u,v}\}$；`RayLift` 不靠昂贵的密集三维反向交叉注意力，仅用轻量 $1\times 1$ 多头投影 + `5` 步对数域 Sinkhorn 路由即在视锥阶段赋予不同深度非共线的语义表征（单 A100 保持 `5.2 FPS`，较 `FB-Occ` 提升 `+6.4` RayIoU）。 |
| SparseOcc（Liu et al.，ECCV 2024，[arXiv:2312.17118](https://arxiv.org/abs/2312.17118)）与 OPUS（Wang et al.，NeurIPS 2024，[arXiv:2409.09350](https://arxiv.org/abs/2409.09350)） | 放弃稠密三维特征体，通过由粗到细稀疏体素修剪或稀疏点集查询降低计算开销，并提出沿轨迹多起点投射射线的 `RayIoU` 指标评估被遮挡表面。 | 稀疏查询方法在当前帧不可见的遮挡表面容易因缺乏视锥支撑而漏检（`SparseOcc` 与 `OPUS` 的 RayIoU 分别为 `35.1%` 与 `41.2%`）；`RayLift` 沿用该 `RayIoU` 无可见掩码评测标准，通过多特征视锥提升与极坐标由近及远径向传播将 `RayIoU` 推至 `45.4%`。 |
| STCOcc（Liao et al.，CVPR 2025，[arXiv:2504.19749](https://arxiv.org/abs/2504.19749)）与 RoadOcc（[本站报告](../roadocc-persist-transport-refresh/)，arXiv:2609.27677） | `STCOcc` 通过稀疏时空级联更新融合历史体素与流；`RoadOcc` 在路侧固定相机下用运动与同类支持监督历史记忆的保持、搬运或刷新路由。 | `RayLift` 面向移动车载环视相机，无需额外训练复杂的历史门控路由监督，直接从立体几何分支已有的首达深度分布解析计算出无梯度回传的体素透射可见性标量 $v_t$ 拼入 16 帧历史特征，单模块即带来 `+0.5` RayIoU 与 `+0.6` $\mathrm{RayIoU}_{1\mathrm{m}}$ 增益（Table 3）。 |

## 方法和系统设计

### 输入输出与流程

`RayLift` 建立在 `ALOcc` 环视纯相机架构之上（`ResNet-50` + `FPN` 提取多相机二维特征图 $\mathbf{f}_{u,v} \in \mathbb{R}^C$，立体几何分支从图像特征与时序立体代价体预测首达深度概率分布 $\boldsymbol{\rho}_{u,v} \in \Delta^{D-1}$ 及遮挡转移后的非负提升质量 $\boldsymbol{\sigma}_{u,v} \in \mathbb{R}_+^D$，在 Occ3D-nuScenes 上深度范围 $[1, 45)\text{ m}$、间隔 `0.5 m` 共 $D=88$ 个深度箱）。如图 2 所示，数据从二维像素流向三维语义体素依次经过三大核心模块（Section 4.1–4.3 & Appendix B.1–B.3）：

- **几何条件最优传输路由的多头特征提升（MFL，Section 4.1 & Appendix B.1）**：在每个特征图网格 $(u,v)$ 处，先用单个分组 $1\times 1$ 卷积把 $\mathbf{f}_{u,v}$ 变换为 $G$ 个 $C$ 维特征头 $\mathbf{F}_{u,v}^{(1)}, \dots, \mathbf{F}_{u,v}^{(G)}$（nuScenes 与 SurroundOcc 取 $G=8$，Waymo 取 $G=4$），并映射为 64 维头查询向量 $\mathbf{q}_{u,v,g}$；同时从几何分支阻断梯度（detach）提取每个深度箱的深度 logit $\ell_{u,v,d}$、31 维射线级遮挡转移几何特征以及相对期望深度 $z_d - \bar{z}_{u,v}$ 的 16 维傅里叶位置编码，经两层 $1\times 1$ GELU 网络编码为 64 维深度键向量 $\mathbf{k}_{u,v,d}$。由缩放内积得到头—深度亲和矩阵 $\mathbf{A}_{u,v} \in \mathbb{R}^{G\times D}$ 后，执行 **`5` 次对数域 Sinkhorn 迭代**求解以“均匀头边缘分布 $1/G$”与“归一化提升质量深度边缘分布 $\boldsymbol{\nu}_{u,v}$”为双边约束的最优传输计划 $\boldsymbol{\Gamma}_{u,v}$，归一化每列得到条件路由权重 $p_{u,v}(g \mid d)$，加权求和各特征头并乘以深度质量 $\sigma_{u,v,d}$ 产出秩上限为 $G$ 的视锥特征 $\mathbf{L}_{u,v,d}$，再泼溅聚合为自车笛卡尔体素特征体 $\mathbf{V} \in \mathbb{R}^{C\times X\times Y\times Z}$（$200\times 200\times 16$，体素尺寸 `0.4 m`）。
- **极坐标因果射线径向卷积（CRRC，Section 4.2 & Appendix B.2）**：在三维骨干网络的第 2 和第 3 阶段之后，把自车中心的笛卡尔体素特征按高度层逐层双线性重采样到水平极坐标网格 $\mathbf{P} \in \mathbb{R}^{C\times N_R\times N_\theta\times Z}$（方位角均匀划分为 $N_\theta = 180$ 个扇区，径向从自车原点向外采样 $N_R$ 格）。在每个固定方位角与高度上，执行**仅读取当前及更小半径**的一维空洞因果卷积（核大小 $K=5$，膨胀率 $\delta=2$），将前景近处上下文单向传播至被遮挡的远端，再双线性重采样回笛卡尔网格并通过零初始化可学习标量 $\alpha$ 做残差相加。
- **可见性条件时序体素融合（Section 4.3 & Appendix B.3）**：在每帧 $t$，利用几何分支的首达深度分布 $\boldsymbol{\rho}_{u,v}$ 计算射线到达深度 $d$ 前未被近处表面截断的透射概率 $T_{u,v,d}$，将落入同一体素的所有相机采样点均值聚合成体素级可见性线索 $v_t \in [0, 1]^{X\times Y\times Z}$（无投影点的体素置 `0`），阻断梯度后作为单通道拼接到当前体素特征上得到 $\widetilde{\mathbf{V}}_t = [\mathbf{V}_t; \operatorname{stopgrad}(v_t)]$，随自车运动与过去 `16` 帧同样携带源帧可见性通道的历史体素一起对齐扭曲（warp）并送入时序融合模块，最终输出三维语义占据预测。

### 关键公式与直觉

**秩坍缩跨射线补偿定理（Proposition 1 & Corollary 1，Eq. 3.5 & Eq. 3.8）**：设泼溅后以射线 $(u,v)$ 深度 $d$ 处体素为中心的局部体素块 $P_d = P_d^{\mathrm{ray}} + P_d^{\mathrm{off}} \in \mathbb{R}^{M\times C}$（拆分为目标射线自身贡献与周围其他射线贡献），经共享 $L_g$-Lipschitz 局部三维骨干 $\phi$ 与共享线性分类器输出类别得分 $s_{u,v,d,k} = \langle \phi(P_d), \mathbf{c}_k \rangle + b_k$。若要求模型在前景深度 $d_1$ 以至少 $+\gamma$ 的对偶分类裕度判为类 $a$、在后方遮挡深度 $d_2$ 以至少 $-\gamma$ 的裕度翻转为类 $b$，则输入补丁差必须满足 $\lVert P_{d_1} - P_{d_2}\rVert_F \ge \Delta_{\mathrm{req}}$；而在标量提升下，目标射线贡献在 $\mathbf{f}_{u,v}$ 的正交补空间投影恒为零（$P_d^{\mathrm{ray}}\Pi_{u,v}^\perp = 0$），故一旦沿 $\mathbf{f}_{u,v}$ 方向的差异 $\Delta_\parallel = \lVert (P_{d_1}-P_{d_2})\Pi_{u,v}\rVert_F < \Delta_{\mathrm{req}}$，周围其他射线必须强行补足正交分离量（Eq. 3.5 & Eq. 3.8）：

$$
\left\lVert \big(P_{d_1}^{\mathrm{off}} - P_{d_2}^{\mathrm{off}}\big)\,\Pi_{u,v}^\perp \right\rVert_F \ge \sqrt{\big[\Delta_{\mathrm{req}}^2 - \Delta_\parallel^2\big]_+}, \qquad \Delta_{\mathrm{req}} = \frac{2\gamma}{L_g\,\lVert \mathbf{c}_a - \mathbf{c}_b \rVert_2}
$$

这一不等式清晰解释了两个设计动机：增大单射线自身的秩可以减小对外部射线的依赖，而增强由近及远的空间传播则能帮遮挡区更容易从邻近射线获取上下文。

**熵正则化最优传输（OT）多头路由提升（Eq. 4.2–4.5）**：为什么不能直接在每个深度箱上对 $G$ 个特征头各自做一次独立 Softmax？Table 3–4 的实验表明，逐深度独立 Softmax 没有约束各个头在整条射线上的总使用量，训练中极易坍缩到少数几个占优特征头（实测 `RayIoU` 停留在 `44.2%`，与秩为 1 的全深度共享 Softmax 完全持平）。`RayLift` 因此对亲和矩阵 $\mathbf{A}_{u,v} \in \mathbb{R}^{G\times D}$ 施加双边边缘分布约束求解熵正则化最优传输（Eq. 4.3，温度 $\tau = 1.0$）：

$$
\boldsymbol{\Gamma}_{u,v} = \arg\max_{\boldsymbol{\Gamma} \ge 0} \langle \boldsymbol{\Gamma}, \mathbf{A}_{u,v} \rangle + \tau H(\boldsymbol{\Gamma}) \quad \text{s.t.} \quad \boldsymbol{\Gamma}\mathbf{1}_D = \boldsymbol{\mu}, \quad \boldsymbol{\Gamma}^\top \mathbf{1}_G = \boldsymbol{\nu}_{u,v}
$$

其中头边缘分布强制取均匀分布 $\mu_g = 1/G$（逼迫整条射线均衡动用全部 $G$ 个语义头），深度边缘分布取归一化提升质量 $\nu_{u,v,d} = \sigma_{u,v,d} / \sum_{d'}\sigma_{u,v,d'}$。经 `5` 步对数域 Sinkhorn 迭代并按列归一化得到条件路由 $p_{u,v}(g \mid d) = \Gamma_{u,v,g,d} / (\sum_{g'}\Gamma_{u,v,g',d} + \epsilon)$ 后，深度 $d$ 处的提升特征与单射线秩上界为（Eq. 4.2 & Eq. 4.5）：

$$
\mathbf{L}_{u,v,d} = \sigma_{u,v,d} \sum_{g=1}^{G} p_{u,v}(g \mid d)\,\mathbf{F}_{u,v}^{(g)}, \qquad \operatorname{rank}\!\big(\mathbf{L}_{u,v,:}\big) \le G
$$

**极坐标因果径向卷积与首达透射可见性（Eq. 4.7–4.9）**：在极坐标体素张量 $\mathbf{P}$ 上沿半径索引 $r$ 做单向因果聚合后再带零初始化系数 $\alpha$ 残差回写笛卡尔网格（Eq. 4.7–4.8），同时由首达深度概率累加得到射线未受遮挡透射度 $T_{u,v,d}$（Eq. 4.9）：

$$
\mathbf{P}'_{:,r,\theta,z} = \psi\!\left(\sum_{k=0}^{K-1} \mathbf{W}_k\,\mathbf{P}_{:,r-k\delta,\theta,z}\right), \qquad \mathbf{V}_{\mathrm{out}} = \mathbf{V} + \alpha\,\mathcal{S}_{\mathrm{cart}}(\mathbf{P}'), \qquad T_{u,v,d} = 1 - \sum_{i < d} \rho_{u,v,i}
$$

### 训练与推理

- **视锥级语义辅助监督（Section 4.1 & Appendix C.2，Eq. 4.6 & Eq. C.1）**：仅有秩上限 $G$ 并不自动保证不同头学到不同深度语义，作者因此在体素泼溅**之前**将占据真值体素中心投影回各相机特征图网格，用与主占据头相同的分类掩码与 Dice 损失构造视锥级语义损失 $\mathcal{L}_{\mathrm{frust}} = \mathcal{L}_{\mathrm{mask}}^{\mathrm{frust}} + \mathcal{L}_{\mathrm{dice}}^{\mathrm{frust}}$（Eq. 4.6），总训练损失为 $\mathcal{L} = \mathcal{L}_{\mathrm{occ}} + \mathcal{L}_{\mathrm{depth}} + \lambda_{\mathrm{img}}\mathcal{L}_{\mathrm{img}} + \lambda_{\mathrm{frust}}\mathcal{L}_{\mathrm{frust}}$（nuScenes 与 SurroundOcc 上 $\lambda_{\mathrm{img}}=\lambda_{\mathrm{frust}}=0.1$；Waymo 因无语义激光雷达投影标签设 $\lambda_{\mathrm{img}}=0, \lambda_{\mathrm{frust}}=0.1$）。注意**主实验全程不使用真值相机可见性掩码（camera-visible mask）参与训练**，视锥监督仅存在于训练期，推理期零开销移除。
- **解耦梯度与推理帧率（Appendix B.1, B.3 & C.3–C.4）**：训练中使用 8 张 NVIDIA A100（总 batch size `16`，AdamW 初始学习率 $2\times 10^{-4}$，EMA 衰减 `0.999`；nuScenes 与 Waymo 训 `12` 个 epoch，SurroundOcc 训 `24` 个 epoch）；送入 OT 路由器的几何特征与送入时序融合的可见性标量 $v_t$ 均做了 `stopgrad` 梯度截断，防止路由或时序分支干扰立体深度几何学习。在单张 A100（PyTorch FP32 后端）上，Occ3D-nuScenes 16 帧配置推理速度为 **`5.2 FPS`**（基线 `ALOcc` 为 `6.0 FPS`）。

## 关键图与可视化结果

![原论文 Figure 2：RayLift 总体管线与三大模块结构（几何条件最优传输多头特征提升、极坐标由近及远因果径向卷积、可见性条件时序融合）](../../assets/papers/raylift-multi-feature-occupancy-lifting-figure-1.png)

原论文 Figure 2 顶部展示了从环视图像到三维语义占据的完整主干流，下方分三栏拆解核心机制：左下 `(a) Multi-feature lifting` 中，单像素特征 $\mathbf{f}$ 先经多组学习变换 $\Phi_1, \Phi_2, \Phi_3$ 生成代表不同潜在语义的特征头 $\mathbf{F}^{(1)}, \mathbf{F}^{(2)}, \mathbf{F}^{(3)}$（橙、青、紫三色条），`Geometry-conditioned OT` 结合几何分支输入生成深度箱 $d_1, d_2, d_3$ 上的不同头混合权重 $p(g \mid d)$，加权混合后再乘标量提升质量 $\sigma_d$，使同一条射线上的 $d_1, d_2, d_3$ 获得颜色比例截然不同的非共线特征 $\mathbf{L}_d$；右上 `(b) Spatial context` 将笛卡尔特征 $\mathbf{V}$ 重采样至扇形极坐标网格，沿 `Near -> Far` 箭头做单向径向因果卷积得到 $\mathbf{P}'$ 后重采样并以系数 $\alpha$ 残差加回；右下 `(c) Temporal context` 为当前帧 $\widetilde{\mathbf{V}}_t$ 与历史帧 $\widehat{\mathbf{V}}_{t-k}$ 各自拼接橙色可见性通道 $v_t$，一起经自车运动 `Warp` 对齐后融合为 $\mathbf{V}_t^{\mathrm{fused}}$。

![原论文 Figure 3：Occ3D-nuScenes 多类别遮挡射线的定性对比（近处轿车遮挡远处卡车时 ALOcc 重复前景轿车标签 vs RayLift 恢复远端卡车语义）](../../assets/papers/raylift-multi-feature-occupancy-lifting-figure-2.png)

原论文 Figure 3 给出了极具说服力的单射线深度剖面对照：左上方 `Camera` 原图中，前景深色 Jeep 轿车（$d_1 \approx 6.7\text{ m}$）部分遮挡了后方深蓝色重型卡车（$d_2 \approx 13.9\text{ m}$），品红色准星标出穿过前景车顶边缘并射向后方卡车的目标相机射线；中间 `Zoom` 放大视图（紫色横线为同一相机射线）与最下方 `Ray profile (Depth along selected camera ray)` 一维深度条带显示，真值 `GT` 在 $d_1$ 处为橙色 `car`、跨越中间自由空间后在 `11.8–16.6 m`（含 $d_2$）处为珊瑚红色 `truck`；标量提升基线 `ALOcc` 在后方卡车前半段（约 `11.8–14.8 m`，覆盖 $d_2$）错误地重复预测了前景的橙色 `car` 类别；而 `RayLift` 在 $d_1$ 预测橙色 `car` 的同时，在 `11.8–17.5 m` 连续完整地恢复出珊瑚红色 `truck` 语义（此图为典型多类遮挡射线定性个例，全集定量证据见下表 `150` 个验证场景与 `6,019` 对冻结特征探针统计）。

## 实验结论与证据

### 设置与指标

- **三大环视纯相机基准与严格对齐配置（Section 5.1–5.2 & Appendix C.1 Table 6）**：
  - **Occ3D-nuScenes**（`700` 训练 / `150` 验证场景，6 相机，$704\times 256$ 分辨率，$[-40,40]^2\times[-1,5.4]\text{ m}$ 范围、`0.4 m` 体素即 $200\times 200\times 16$，16 帧时序，$G=8$ 头）：主表（Table 1）**不使用相机可见掩码监督训练**，主指标为沿场景轨迹多起点投射射线评估首达深度与类别的 **`RayIoU`**（`1 m / 2 m / 4 m` 深度容差均值，能有效评测当前视角被遮挡表面）及官方可见掩码内的 17 类体素 **`mIoU`**；另在 Appendix D.1（Table 7）单独提供启用相机可见掩码训练的对照（$\mathrm{mIoU}^m$ 与 8 个动态类均值 $\mathrm{mIoU}_D^m$）。
  - **SurroundOcc**（nuScenes 6 相机，$1600\times 896$ 分辨率，$[-50,50]^2\times[-5,3]\text{ m}$、`0.5 m` 体素即 $200\times 200\times 16$，按基准惯例**关闭时序融合与可见性融合**，$G=8$ 头，24 epochs，Appendix D.2 Table 8）：报告几何占据 `IoU`、16 类语义 `mIoU` 与 8 动态类 `mIoU_D`。
  - **Occ3D-Waymo**（5 相机，$960\times 640$ 分辨率，$[-40,40]^2\times[-1,5.4]\text{ m}$、`0.4 m` 体素，16 帧时序，$G=4$ 头，12 epochs，Appendix D.3 Table 9）：与 `ALOcc` 保持完全一致的骨干、分辨率、帧数与训练协议，在相机可见掩码与视场交集内报告 14 类语义 `mIoU`（按惯例不含 motorcycle）。

### 主要结果与比较

| 评测基准与原表位置 | 方法与骨干配置 | 核心几何 / 语义占据指标（%） | 帧率或比较边界 |
| --- | --- | --- | --- |
| Occ3D-nuScenes 无可见掩码训练（Table 1，R50，$704\times 256$） | FB-Occ / SparseOcc / Panoptic-FlashOcc / OPUS | mIoU：`31.1` / `30.6` / `31.6` / `36.2`；RayIoU：`39.0` / `35.1` / `38.5` / `41.2` | 单 A100 FP32：`10.3` / `12.5` / `35.6` / `7.2 FPS` |
| Occ3D-nuScenes 无可见掩码训练（Table 1，R50，$704\times 256$） | STCOcc / HBEVOcc / ALOcc（最强基线） | mIoU：`-` / `36.5` / `38.0`；RayIoU：`41.7` / `41.5` / `43.7`（`1m/2m/4m`：`37.8 / 44.7 / 48.8`） | `ALOcc` 速度为 `6.0 FPS`（16 帧时序） |
| Occ3D-nuScenes 无可见掩码训练（Table 1，R50，$704\times 256$） | **RayLift（本文，16 帧，8 头 OT）** | mIoU：**`39.2`**（`+1.2`）；RayIoU：**`45.4`**（`+1.7`）；`1m/2m/4m`：**`39.6 / 46.4 / 50.2`**（`+1.8 / +1.7 / +1.4`） | `5.2 FPS`（较 `ALOcc` 慢 `0.8 FPS`，高精度 1m 容差增益最大） |
| Occ3D-nuScenes 含相机可见掩码训练（Appendix Table 7，R50） | COTR / STCOcc / ALOcc vs **RayLift（本文）** | 动态类 $\mathrm{mIoU}_D^m$：`38.6` / `39.0` / `38.9` vs **`39.7`**；全类 $\mathrm{mIoU}^m$：`44.5` / `44.6` / `45.5` vs **`46.2`** | 在传统只评当前可见体素的协议下仍稳定领先 `ALOcc` `+0.7` mIoU |
| SurroundOcc 单帧高分辨率评测（Appendix Table 8，$1600\times 896$） | GaussianFormer2（R101）/ ALOcc（R50）vs **RayLift（R50）** | 几何 IoU：`31.7` / `34.7` vs **`35.5`**；16 类 mIoU：`20.8` / `24.0` vs **`24.3`**；动态 $\mathrm{mIoU}_D$：`18.7` / `21.7` vs **`22.0`** | 无时序融合纯单帧设置，以 R50 超越 R101 高斯方法与 R50 `ALOcc` |
| Occ3D-Waymo 5 相机跨数据集评测（Appendix Table 9，R50，$960\times 640$） | BEVFormer / CVT-Occ / ALOcc vs **RayLift（本文，4 头）** | 14 类 mIoU：`24.58` / `27.37` / `30.03` vs **`36.58`**（正文记 **`36.6`**） | 完全对齐 `ALOcc` 训练协议，全 14 个类别全面反超，总 mIoU 跃升 **`+6.55`（`+6.5`）点** |
| 138,323 条多类射线特征秩与路由消融（Table 3 & Table 4） | 共享 Softmax vs 逐深度独立 Softmax vs **RayLift (OT)** | RayIoU：`44.2` vs `44.2` vs **`45.4`**；mIoU：`38.4` vs `38.4` vs **`39.2`**；有效秩：`1.00` vs `2.21` vs **`3.44`**；$s_2/s_1$：`0.000` vs `0.232` vs **`0.423`** | 全部固定 8 头与相同监督；证明无均匀头边缘约束的独立 Softmax 无法转化秩容量为精度 |
| 6,019 对冻结提升特征线性/MLP 语义探针（Table 5，异类 vs 同类射线对） | ALOcc vs **RayLift**（两层 MLP 探针，体素泼溅前单特征分类） | 异类远端准确率 `Far`：`42.65%` vs **`48.97%`**（`+6.32`）；异类前后全对 `Both`：`13.74%` vs **`18.15%`**；误判为前景类 `FG`↓：`38.97%` vs **`32.01%`**（`-6.96`）；同类远端 `Far`：**`80.76%`** vs `80.01%` | 线性探针异类远端亦提升 `+2.52`（原文未舍入差记 `2.53`）；诚实披露同类深浅对准确率微降 `0.75–1.32` 点 |

### 消融与证据边界

- **各组件增益的严格正交拆分（Table 2 & Table 3）**：在保留可见性时序融合的基础上，纯标量提升（无 MFL、无 CRRC）基线取得 `43.9` RayIoU / `38.2` mIoU；单独开启 `CRRC` 极坐标近远传播升至 `44.4` RayIoU / `38.8` mIoU（`+0.5` RayIoU）；单独开启 `MFL`（含视锥损失）升至 `44.8` RayIoU / `38.8` mIoU（`+0.9` RayIoU）；二者结合达 **`45.4` RayIoU / `39.2` mIoU**（Table 2）。进一步在完整模型上单独剥离视锥监督 $\mathcal{L}_{\mathrm{frust}}$（Table 3 `w/o frustum loss`），仍取得 `45.0` RayIoU，证明对比标量提升 + CRRC（`44.4`），**纯粹由多头 OT 路由结构自身贡献了 `+0.6` RayIoU，视锥语义监督再贡献额外 `+0.4` RayIoU**（粉碎了“增益全靠加辅助损失”的疑虑）。剥离时序可见性通道（`w/o visibility fusion`）则使 RayIoU 从 `45.4` 降至 `44.9`。
- **为何在 Occ3D-Waymo 上增幅高达 `+6.55` mIoU 而 SurroundOcc 上为 `+0.3` mIoU**：对比三个数据集设置（Table 6、Table 8、Table 9）可见，SurroundOcc 关闭了 16 帧时序融合与可见性模块且分辨率极高（$1600\times 896$，周围射线极密，部分缓解了单射线秩瓶颈），故单帧增益相对温和（`+0.8` 几何 IoU / `+0.3` mIoU）；而在 Occ3D-Waymo 上无法使用二维语义激光雷达辅助损失（$\lambda_{\mathrm{img}}=0$），`ALOcc` 依赖的图像语义原型分支受限（例如 Bicycle 类仅 `12.22%`、Construction Cone 仅 `17.95%`），此时 `RayLift` 直接从三维占据真值投影提供视锥深度级多头监督与时序可见性线索，令 Bicycle（`24.34%`，`+12.12`）、Construction Cone（`28.20%`，`+10.25`）、Walkable（`70.62%`，`+10.71`）和 Vehicle（`47.11%`，`+7.50`）全线大幅跃升。
- **未报告项与探针权衡**：主表与消融表为单次确定性训练的 EMA 权重评估，未报告多随机种子方差；同时 Table 5 揭示了一个真实的表征权衡——当同一射线前后两个深度恰好属于**同一类别**（如同一辆长卡车的前后部或连续路面）时，强制深度间特征头混合变化的 `RayLift` 在单点冻结探针上的同类远端准确率比恒定复制特征的 `ALOcc` 略低 `1.32`（线性）与 `0.75`（MLP）个百分点（余弦相似度统计中同类深度对均值为 `0.717`、异类深度对为 `0.676`）。

## 应用场景与启发

`RayLift` 对所有依赖二维到三维前向提升（LSS 族）的视觉三维感知、四维占据预测及端到端世界模型具有很强的模块化迁移价值：

- **给现有 LSS 占据/BEV 管线打一个“5 步 Sinkhorn 多头提升补丁”**：工业界大量量产视觉占据网络仍在使用 `BEVDet / FlashOcc / ALOcc` 式的标量深度外积 $\sigma_d \mathbf{f}$。本文最有启发性的发现不是简单“把 1 个头变成 8 个头”，而是揭示了**没有均匀头边缘约束的逐深度 Softmax 会发生头坍缩（`44.2` vs `44.2` RayIoU 零收益），必须通过 Sinkhorn 最优传输强制整条射线均衡分配各个头的容量**，才能把有效秩推到 `3.44` 并减少近 `7` 个百分点的前景类别粘贴误判（`38.97% -> 32.01%`）。该模块仅在二维视锥张量上运行 `5` 次 log-sum-exp 迭代，极易嵌入现有算子。
- **零额外标注成本的透射可见性时序通道**：把立体/单目深度网络原本就要预测的首达深度概率分布 $\rho_{u,v,i}$ 直接换算成射线累积透射率 $T_{u,v,d} = 1 - \sum_{i<d}\rho_{u,v,i}$，并作为 `stopgrad` 置信度通道跟随历史体素一起做自车运动扭曲，是一种几乎零计算增量却能有效防止“历史盲区幻觉体素覆盖当前观测”的简洁工程技巧，可直接复用到流式占据记忆与路侧/车载时空融合中。

## 局限与阅读风险

- **推理帧率离实时高分辨率上车仍有距离**：在单张服务器级 A100 GPU（FP32）上，`704×256` 分辨率的 `RayLift` 推理帧率为 **`5.2 FPS`**（每帧约 `192 ms`，较 `ALOcc` 的 `6.0 FPS` 进一步下降约 `13%`，远慢于 `Panoptic-FlashOcc` 的 `35.6 FPS`）；论文未报告半精度（FP16/TensorRT）或车载 SoC 上的延迟与显存占用（存储 $H_f\times W_f\times D\times C$ 视锥级多头混合张量在更高图像分辨率下显存开销可观）。
- **时序融合仅做自车刚体运动对齐，未显式建模动态物体运动流**：`Visibility-conditioned temporal fusion`（Appendix B.3 Eq. B.19）仅通过自车位姿变换 $\mathcal{W}_{t-k\to t}$ 扭曲过去 16 帧的体素与可见性通道；对于高速行驶的其他移动车辆与行人，历史源帧的可见位置在当前帧已发生位移，静态自车对齐仍依赖后续三维卷积隐式消解重影，且本文未联合评估三维占据流（Occupancy Flow）指标。
- **极坐标重采样插值损耗与代码缺失**：`CRRC` 需要在笛卡尔体素与 `180` 方位角极坐标网格之间往返做两次双线性插值重采样，在远离自车的边缘体素处扇区弧长变宽（在 `40 m` 处每 `2°` 方位角跨度约 `1.4 m`，超过 `0.4 m` 体素尺寸），方位角分辨率会随距离稀释；截至核验日论文尚未公开代码与预训练权重。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-19`）**：论文 `arXiv:2612.26376v1`（含完整理论证明 Appendix A、模块公式 Appendix B、训练配置 Appendix C 与全基准补充表 Appendix D）已公开；所基于的基座代码框架 `ALOcc`、评测基准 **Occ3D-nuScenes**、**SurroundOcc** 与 **Occ3D-Waymo** 均为公开资源，但 `RayLift` 官方实现代码与检查点尚未开源。
- **最小实验**：论文 Appendix B.1–B.3 已完整给出所有投影维度（$G=8, C_q=64$，16 维相对深度傅里叶特征、31 维遮挡转移投影）、5 步对数域 Sinkhorn 更新式（Eq. B.11–B.13）及极坐标双线性采样公式（Eq. B.14–B.16）。可在公开的 `ALOcc`（ResNet-50，$704\times 256$，Occ3D-nuScenes 无可见掩码设置）代码库上**先行独立复现 `MFL`（5 步对数域 Sinkhorn 多头提升）与 `stopgrad` 透射可见性通道 $v_t$**，对比：（1）原始 `ALOcc` 标量提升、（2）8 头逐深度独立 Softmax、（3）8 头 Sinkhorn OT 路由（测试 $G \in \{2, 4, 8\}$ 与 FP16 推理耗时），在验证集上复测 `RayIoU`、`138k` 多类射线有效秩 $r_{\mathrm{eff}}$ 与单卡延迟。
- **成功信号**：在不加 `CRRC` 时，复现的 8 头 Sinkhorn OT 提升较标量基线取得 **`+0.8` 点以上 `RayIoU` 提升**（且明显优于几乎无增益的逐深度独立 Softmax），多类射线有效秩突破 `3.0`，且开启 FP16 后推理帧率达到 `10 FPS` 以上。
- **停止/转向条件**：若实验发现 $G=4$（Waymo 所用头数）甚至 $G=2$ 已能覆盖绝大多数前后两层遮挡射线（单条射线穿过的真实独立物体层数极少超过 3 层）并取得与 $G=8$ 持平的 `RayIoU`、而 $G=8$ 徒增视锥显存与带宽，则应将默认头数收敛至 $G=3\text{--}4$；若在高速动态目标类别上发现 16 帧静态自车扭曲出现拖影制约 $\mathrm{RayIoU}_{1\mathrm{m}}$，则应结合 `ALOcc` 原有的代价体场景流对历史体素与可见性通道 $v_t$ 同步做动态流对齐。

### 来源与核验记录

- **依据版本与核验日期**：依据 `arXiv:2612.26376v1`（`2026-12-16` 提交，含正文 Sections 1–6 与补充材料 Appendices A–D），实际核验日期 `2026-12-19`。
- **核心公式、表格与图片位置**：秩坍缩与跨射线分离下界核对自 Section 3 Proposition 1（Eq. 3.5）、Corollary 1（Eq. 3.8）及 Appendix A.1–A.5 完整证明；三大方法模块公式核对自 Section 4（Eq. 4.1–4.10）及 Appendix B.1–B.3（Eq. B.1–B.20）；实验与消融数据逐项核对自 Table 1（`tab:results_occ3d`）、Table 2（`tab:ablation_components`）、Table 3（`tab:ablation_auxiliary`）、Table 4（`tab:routing_analysis`）、Table 5（`tab:lift_probes`）以及补充材料 Table 6（三基准超参数）、Table 7（`tab:results_occ3d_mask` 含可见掩码结果）、Table 8（`tab:results_surroundocc` SurroundOcc 完整结果：`35.5` IoU / `24.3` mIoU）与 Table 9（`tab:results_waymo3d` Occ3D-Waymo 14 类明细：`36.58` mIoU）；已逐张打开核验 `public/assets/papers/raylift-multi-feature-occupancy-lifting-figure-1.png`（原论文 Figure 2）与 `figure-2.png`（原论文 Figure 3）。
- **相关工作一手入口**：ALOcc（Chen et al.，ICCV 2025，[https://arxiv.org/abs/2411.07725](https://arxiv.org/abs/2411.07725)）、Lift, Splat, Shoot（Philion & Fidler，ECCV 2020，[https://arxiv.org/abs/2008.05711](https://arxiv.org/abs/2008.05711)）、SparseOcc（Liu et al.，ECCV 2024，[https://arxiv.org/abs/2312.17118](https://arxiv.org/abs/2312.17118)）、OPUS（Wang et al.，NeurIPS 2024，[https://arxiv.org/abs/2409.09350](https://arxiv.org/abs/2409.09350)）、STCOcc（Liao et al.，CVPR 2025，[https://arxiv.org/abs/2504.19749](https://arxiv.org/abs/2504.19749)），以及本站关联报告 [EvoOcc](../evoocc-fast-slow-occupancy-evolution/) 与 [RoadOcc](../roadocc-persist-transport-refresh/)。
- **未执行部分**：论文未公开官方代码与模型权重，本次未在本地 A100 集群上重新训练三套占据基准模型。
