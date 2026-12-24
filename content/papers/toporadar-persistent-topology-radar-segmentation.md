---
{
  "id": "toporadar-persistent-topology-radar-segmentation",
  "tag": "radar-occupancy-representation",
  "tags": [
    "radar-occupancy-representation"
  ],
  "title": "TopoRadar: Learning Persistent Topological Structure for Multi-View Radar Semantic Segmentation",
  "source": "ICLR 2027 (accepted; formal proceedings pending) / arXiv:2612.34784v1 (2026-12-21) / https://arxiv.org/abs/2612.34784",
  "authors": [
    "Ali Zia",
    "Muhammad Umer Ramzan",
    "Usman Ali",
    "Abdelwahed Khamis",
    "Abdul Rehman",
    "Wei Xiang"
  ],
  "affiliations": [
    "School of Computing, Engineering and Mathematical Sciences, La Trobe University",
    "School of Engineering and Applied Sciences, GIFT University",
    "Commonwealth Scientific and Industrial Research Organisation (CSIRO)"
  ],
  "comment": "针对车载毫米波雷达在距离—角度（RA）、距离—多普勒（RD）与角度—多普勒（AD）多视图张量投影下回波稀疏碎裂、而逐像素与跨视图损失无法区分“像素 IoU 相同但目标完整连通 vs 碎裂成孤立斑块与杂波伪分量”的结构缺陷，提出 ICLR 2027 录用的拓扑结构恢复框架 TopoRadar，在推理期通过双向立方持续同调层（DuoPerLay）注入子水平集/超水平集 0 维连通与 1 维孔洞特征，并在训练期利用熵正则非平衡最优传输（Sinkhorn UOT）对齐持续前景连通分量摘要。在 CARRADA 上取得 64.87% 最高 RD mIoU / 76.14% mDice（RA mIoU 45.26%，较重训 TransRadar 主干在双视图减少约 30% 连通分量计数误差与 35% 伪分量），并在 RADIal 自由空间占据与目标检测基准上以 9.31 FPS 取得 83.17% mIoU 与 98.27% AP。"
}
---

## 一句话定位

车载毫米波雷达在雨雾、逆光与夜间仍能提供稳定回波，但其在距离—角度（`RA`）、距离—多普勒（`RD`）与角度—多普勒（`AD`）规则栅格投影上的能量分布高度稀疏且受散斑、多径与多普勒弥散干扰；现有多视图雷达语义分割模型依赖逐像素交叉熵、`Dice` 与跨视图特征对齐，无法区分**像素级 `IoU` 完全相同（例如同为 `76.8%`）但一个保持目标完整连通、另一个将同一行人/车辆劈裂成多个断片或混入孤立杂波岛**的两张预测图（Section 1，Figure 1）。这篇已被 **ICLR 2027** 录用的论文将稀疏多视图雷达语义分割形式化为**持续拓扑结构恢复（Topological Structural Recovery）**问题，提出 **`TopoRadar`**，在中间表征与输出监督两层同时引入持续同调（Persistent Homology）：一是在推理期保持激活的**双向立方持续同调层（`DuoPerLay`）**，在融合多视图特征上学习 $M=8$ 组子水平集（sublevel）与超水平集（superlevel）双重滤流，提取 $0$ 维连通分量（$PD_0$）与 $1$ 维环孔（$PD_1$）持续向量对特征做门控调制；二是仅在训练期启用、零推理开销的**结构一致性损失（`Structural Consistency Loss`, $\mathcal{L}_{\mathrm{SC}}$）**，在每个输出视图内各自抽取前 $K=5$ 个最高持续度前景连通分量的“软质心 + 前景支撑质量 + 持续度”摘要，并用**熵正则非平衡最优传输（Unbalanced Optimal Transport, `UOT`）**在允许分量数不等与质量松弛的前提下惩罚断裂与杂波伪影（Section 3.1–3.4）。在 `CARRADA` 上，`TopoRadar` 以 **`64.87%` RD mIoU / `76.14%` mDice** 超越 `TransRadar`（`63.9%`）、`HyperRadar`（`63.8%`）与 `MARSS`（`63.26%`），并在 `RD` 与 `RA` 双视图相对同协议重训 `TransRadar` 主干将连通分量计数误差（`B0Err`）降低约 **`30%`**、伪前景分量（`Spur.`）削减约 **`35%`**（`RA` 视图因类别无关结构损失难以切分极稀疏骑行者与行人，总体 `45.26%` mIoU 高于 `HyperRadar` 的 `44.4%` 但低于已发表 `TransRadar` 的 `47.5%` 与 `MARSS` 的 `46.97%`）；在 `RADIal` 自由空间占据与目标联合基准上取得 **`83.17%` mIoU**（较 `TransRadar` `+2.07` 个百分点）与 **`98.27%` AP / `0.10 m` 测距误差**，单帧推理仅从 `9.60 FPS` 微降至 **`9.31 FPS`**。代码承诺后续开源，截至核验日尚未上线。

## 论文要解决的问题

### 问题与假设

同一物理道路目标在雷达不同投影平面上呈现出截然不同的拓扑形态：例如两辆并排同速行驶的轿车在 `RD`（距离—多普勒）平面上可能聚合成单一高响应团块，而在 `RA`（距离—方位角）平面上则分离为两个独立连通域；反之，单个步行行人的躯干与摆动四肢因多普勒速度不同，极易在预测掩码中被撕裂为两三个互不相连的峰值斑块（Section 1 & Section 3.1）。传统雷达分割与既有拓扑损失在此遭遇两难：

- **逐像素重叠与跨视图对齐损失对“连通性断裂”盲视**：像素级软 `Dice` 或交叉熵对局部边界凹陷与拓扑断裂施加近似相同的梯度惩罚，而跨视图一致性损失只鼓励不同投影间的边缘特征响应对齐，无法约束单个输出视图内部的前景连通组织。
- **传统持续同调分割损失的刚性一对一匹配在稀疏杂波雷达上失灵**：医学图像分割常用的持续同调损失（如 `Clough et al.` 强制匹配预设 Betti 数或条形码一对一配对）隐含“预测与真值分量总数相等且严格一一对应”的强假设；但在雷达图中，杂波与多径会频繁催生额外伪分量，微弱远距回波又会导致部分真值分量漏检，强行平衡匹配（Balanced OT）会把杂波强拉向真实目标，反而污染梯度。

作者由此提出两项核心设计假设：（1）在中间特征层同时沿**子水平集（低值优先激活）**与**超水平集（高值优先激活）**提取 $0$ 维与 $1$ 维立方持续同调描述子，无需人为规定特征幅值的物理回波含义即可为下游注意力提供互补的非局部形状上下文；（2）在输出层按视图独立构造前景连通分量的离散测度，固定离散支撑集与持续度排序、仅通过**非平衡最优传输（`UOT`）**对软质心和前景支撑质量反传梯度，既能柔和吸收数量不等的漏检/伪影质量惩罚，又能避免直接优化二值真值持续度把多个碎裂预测块各自“固化”而拒绝合并（Section 3.1 *From objective to method*）。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| TransRadar（Dalbah et al.，WACV 2024，[CVF Open Access](https://openaccess.thecvf.com/content/WACV2024/html/Dalbah_TransRadar_Adaptive-Directional_Transformer_for_Real-Time_Multi-View_Radar_Semantic_Segmentation_WACV_2024_paper.html)）与 MARSS（Chen et al.，CVPR 2026） | `TransRadar` 编码 `RA/RD/AD` 三视图并通过自适应方向注意力解码 `RD/RA` 掩码；`MARSS` 引入模块化注意力与状态空间模型增强长程感受野，训练仍由逐像素与多视图一致性损失主导。 | 本文以 `TransRadar` 多视图编码与 8 层级联自适应注意力为宿主主干，在其间插入 `DuoPerLay`（仅增加 `+7.75 GFLOPs` 与 `+0.09 GB` 显存），配合训练期 `UOT` 结构损失将重训主干在 `CARRADA` 上的 `RD/RA` mIoU 从 `62.10% / 43.10%` 提升至 `64.87% / 45.26%`（Table 3 & Table 10）。 |
| HyperRadar（Zia et al.，ECCV 2026，pp. 359–376） | 通过可学习超图建模高阶雷达特征关系，并用非平衡最优传输（UOT）做**跨视图特征关系对齐**。 | `HyperRadar` 的 `UOT` 作用于中间特征跨视图关联，未显式约束输出掩码的持续连通分量、断裂率或伪前景岛；本文在同视图内用 `UOT` 对齐预测与标注的持续连通分量测度，在 `CARRADA` 的 `RD`（`64.87%` vs `63.8%`）和 `RA`（`45.26%` vs `44.4%`）双视图均超越 `HyperRadar`（Table 1）。 |
| CuMPerLay（Korkmaz et al.，ICCV 2025，[CVF Open Access](https://openaccess.thecvf.com/content/ICCV2025) / pp. 27084–27094）与 Clough et al.（IEEE TPAMI 2022，[DOI:10.1109/TPAMI.2020.3013679](https://doi.org/10.1109/TPAMI.2020.3013679)） | `CuMPerLay` 提出网格数据上的可微多参数立方持续层与三角形点变换向量化；`Clough et al.` 在分割输出端施加固定拓扑先验持续同调损失。 | `TopoRadar` 将 `CuMPerLay` 扩展为子水平集/超水平集**双向互补滤流**做多视图雷达特征调制，并在输出端用质量松弛的组件级 `UOT` 替代刚性持续同调损失（受控消融 Table 9 证实本文 $\mathcal{L}_{\mathrm{SC}}$ 优于在同一雷达主干上直接套用 `Clough et al.` 拓扑损失）。 |

## 方法和系统设计

### 输入输出与流程

在多视图车载雷达设置（如 `CARRADA`，输入连续 `5` 帧雷达序列）中，记输入为三路规则网格投影 $\mathcal{X} = \{X^{\mathrm{RA}}, X^{\mathrm{RD}}, X^{\mathrm{AD}}\}$（其中 `RA` 分辨率为 $1\times 256\times 256$，`RD` 与 `AD` 为 $1\times 256\times 64$），目标是输出监督视图 $v \in \{\mathrm{RA}, \mathrm{RD}\}$ 的多类语义概率掩码 $\hat{Y}^v \in [0, 1]^{C\times H_v\times W_v}$（`CARRADA` 含背景、行人、骑行者、汽车共 $C=4$ 类；单视图 `RADIal` 输入 $32\times 512\times 256$ 雷达张量，联合输出自由空间/车辆占据分割与目标检测，Section 3.1 & Appendix C）。前向与训练管线分三步运行（Section 3.2–3.4，Figure 2）：

- **多视图编码与 `DuoPerLay` 双向持续拓扑提取（Section 3.2–3.3）**：三视图编码器先将输入融合为中间特征张量 $X \in \mathbb{R}^{C_X \times H \times W}$。`DuoPerLay` 用带 Sigmoid 与归一化的轻量解码器从 $X$ 生成 $M=8$ 张紧凑分辨率（$H_z \times W_z = 64 \times 64$）的可学习滤流响应图 $Z = [Z_1, \dots, Z_M]^\top \in [0, 1]^{M\times 64\times 64}$，按 $N=16$ 个离散阈值同时构造子水平集与超水平集立方复形序列，分别计算 $0$ 维（连通块 $PD_0$）与 $1$ 维（环孔 $PD_1$）持续图，经可学习三角形点变换与行聚合 MLP 压缩为 $D=256$ 维双向拓扑描述子 $v^{\mathrm{dual}} = [v^{\mathrm{sub}}; v^{\mathrm{sup}}]$。
- **拓扑门控特征调制与自适应注意力解码（Section 3.2，Eq. 3）**：门控融合块（`FB`）用 $v^{\mathrm{dual}}$ 对编码特征 $X$ 执行通道门控重加权与加性结构偏置注入得到 $X^{\mathrm{topo}}$，再送入 `8` 个级联自适应方向注意力块解码出 $\hat{Y}^{\mathrm{RD}}$ 与 $\hat{Y}^{\mathrm{RA}}$。
- **训练期组件级 `UOT` 结构一致性监督（Section 3.4）**：训练时，对每个视图分别构造类别无关前景支撑概率图 $P_{\mathrm{fg}}^v = 1 - \hat{Y}^{v,\mathrm{bg}}$ 与真值前景图 $Y_{\mathrm{fg}}^v = 1 - Y^{v,\mathrm{bg}}$，沿子/超水平集提取 $0$ 维持续分量并保留持续度最高的前 $K=5$ 个组件，构造包含“归一化二维软质心 + 归一化前景支撑质量 + 归一化持续度”的组件测度，通过 `30` 步熵正则 `Sinkhorn UOT` 迭代计算结构一致性损失 $\mathcal{L}_{\mathrm{SC}}$ 反传更新网络。**推理期无需提取输出组件或运行 `UOT` 求解器**，仅保留轻量 `DuoPerLay` 分支。

### 关键公式与直觉

**`DuoPerLay` 双向离散立方滤流、持续图向量化与门控调制（Section 3.2–3.3，Eq. 3–5）**：对第 $r \in \{1, \dots, M\}$ 张学习响应图 $Z_r \in [0, 1]^{64\times 64}$，子水平集与超水平集按 $N=16$ 级阶梯量化（反向传播采用直通估计器 Straight-Through Estimator）：

$$
Z_r^{\mathrm{sub}} = \lfloor N Z_r \rfloor, \qquad Z_r^{\mathrm{sup}} = \lfloor N(1 - Z_r) \rfloor, \qquad \mathcal{K}_{r,t}^{\xi} = \{u \in \Omega_z \mid Z_r^{\xi}(u) \le t - 1\}
$$

其中 $t = 1, \dots, N+1$，$\xi \in \{\mathrm{sub}, \mathrm{sup}\}$。对同调维数 $q \in \{0, 1\}$ 的持续图 $PD_{q,r}^{\xi}$（每个生灭对 $p=(b,d)$ 的持续度为 $\pi(p)=d-b$），通过可学习权重 $w_q^{\xi}(p)$ 与带可学习采样锚点的三角形向量化变换 $\phi_q^{\xi}(p)$ 求和，拼接聚合出 $v^{\mathrm{dual}} \in \mathbb{R}^{256}$ 后按门控线性单元风格调制雷达特征 $X$（Eq. 3–5）：

$$
\Psi_q^{\xi}\!\left(PD_{q,r}^{\xi}\right) = \sum_{p \in PD_{q,r}^{\xi}} w_q^{\xi}(p)\,\phi_q^{\xi}(p), \qquad X^{\mathrm{topo}} = X + X \odot \sigma\!\left(W_1 v^{\mathrm{dual}}\right) + W_2 v^{\mathrm{dual}}
$$

注意二维立方网格上 $Z_r$ 的超水平集 $PD_0$ 与子水平集 $PD_1$ 存在Alexander/Lefschetz 拓扑对偶关联，但可学习的非线性滤流切片与独立参数化变换使双分支能够同时捕捉强回波核心峰与弱连接支撑桥。

**持续前景组件测度与熵正则非平衡最优传输损失（Section 3.1 & 3.4，Eq. 1–2, 6–10）**：在视图 $v$ 与滤流方向 $\xi$ 下，每个保留的前 $K$ 持续连通分量 $c=(b_c, d_c)$ 取其合并前一刻 $d_c - 1$ 的连通网格支撑集 $\Omega_c$（永生分量赋终端死亡层级 $d_c = N+1$），由前景权重 $w(u)$（预测取软概率 $P_{\mathrm{fg}}^v(u)$，真值取 $Y_{\mathrm{fg}}^v(u)$）计算软质心 $\mathbf{m}(c) = \sum_{u\in\Omega_c} w(u)\mathbf{u} / (\sum_{u\in\Omega_c} w(u) + \kappa)$（$\kappa=10^{-8}$，按视图宽高归一化至 $[0,1]^2$）、前景质量 $a(c) = \sum_{u\in\Omega_c} w(u)$（按 $H_v W_v$ 归一化）及持续度 $\pi(c) = (d_c - b_c)/N \in [0, 1]$。预测分量 $c_{P,i}^{v,\xi}$ 与真值分量 $c_{Y,j}^{v,\xi}$ 间的成对结构代价为（Eq. 6，$\alpha=\beta=\gamma=1$，送入传输前除以脱离计算图的 $\max_{ij} C_{ij}^{v,\xi} + \kappa$ 做数值稳定归一化）：

$$
C_{ij}^{v,\xi} = \alpha \left\lVert \mathbf{m}(c_{P,i}^{v,\xi}) - \mathbf{m}(c_{Y,j}^{v,\xi}) \right\rVert_1 + \beta \left\lvert a(c_{P,i}^{v,\xi}) - a(c_{Y,j}^{v,\xi}) \right\rvert + \gamma \left\lvert \pi(c_{P,i}^{v,\xi}) - \pi(c_{Y,j}^{v,\xi}) \right\rvert
$$

记保留分量的归一化质量边际向量为 $\mu^{v,\xi} \in \mathbb{R}_+^{K_P}$ 与 $\nu^{v,\xi} \in \mathbb{R}_+^{K_Y}$，熵正则非平衡最优传输目标与总训练损失为（Eq. 7–10）：

$$
\mathcal{T}^{v,\xi} = \min_{T \ge 0}\; \langle T, C^{v,\xi} \rangle + \varepsilon \sum_{i,j} T_{ij}(\log T_{ij} - 1) + \tau\,\mathrm{KL}\!\left(T\mathbf{1}\,\|\,\mu^{v,\xi}\right) + \tau\,\mathrm{KL}\!\left(T^\top\mathbf{1}\,\|\,\nu^{v,\xi}\right)
$$

$$
\mathcal{L}_{\mathrm{total}} = \alpha_1 \mathcal{L}_{\mathrm{CA}} + \alpha_2 \mathcal{L}_{\mathrm{SD}} + \alpha_3 \mathcal{L}_{\mathrm{MV}} + \lambda_{\mathrm{sc}} \sum_{v \in \{\mathrm{RA},\mathrm{RD}\}}\sum_{\xi \in \{\mathrm{sub},\mathrm{sup}\}} \mathcal{T}^{v,\xi} + \beta_1 \mathcal{L}_{\mathrm{reg}} + \beta_2 \mathcal{L}_{\mathrm{LE}}
$$

梯度流设计极具巧思（Section 3.4 *Gradient Flow*）：离散的组件提取、Top-$K$ 排序与持续度 $\pi(c)$ 在反向传播中**保持固定不求导**，梯度完全经由 `30` 步 Sinkhorn 传输计划流向每个预测支撑集 $\Omega_c$ 内部的软质心 $\mathbf{m}(c)$、前景总质量 $a(c)$ 及边际质量 $\mu^{v,\xi}$——漏检目标触发 $\mathrm{KL}(T^\top\mathbf{1}\|\nu)$ 惩罚，杂波伪分量触发 $\mathrm{KL}(T\mathbf{1}\|\mu)$ 压制其前景概率质量，而碎裂断片则在位置与质量传输代价牵引下向真实质心聚拢合并。

### 训练与推理

所有实验在单张 **`NVIDIA RTX 5090`** 上使用 `PyTorch` 训练（Appendix C）：`CARRADA` 采用官方训练/验证/测试划分，输入连续 `5` 帧序列，批大小 `6`，`Adam` 优化器（初始学习率 $1\times 10^{-4}$，每 10 轮按 `0.9` 指数衰减，共训练 `300` 轮，固定随机种子 `40`，随机水平/垂直翻转概率 `0.5`，按最高 `RD` 验证集 mIoU 选取测试权重）。损失权重固定沿用 `TransRadar` 的像素项系数 $(\alpha_1, \alpha_2, \alpha_3) = (1, 10, 5)$，结构项 $\lambda_{\mathrm{sc}} = 1$，滤流正则项 $(\beta_1, \beta_2) = (10^{-2}, 10^{-4})$；`UOT` 默认超参数为 $\varepsilon = 0.05, \tau = 0.8$、Sinkhorn 迭代 `30` 步。单视图 `RADIal` 实验禁用跨视图一致性项 $\mathcal{L}_{\mathrm{MV}}$，保留分割头与检测头做联合训练评测。推理时批大小设为 `1`，保持 `5` 帧时序上下文。

## 关键图与可视化结果

![Figure 2：TopoRadar 耦合 DuoPerLay 双向持续拓扑特征调制与 UOT 组件级结构一致性损失的总体架构](../../assets/papers/toporadar-persistent-topology-radar-segmentation-figure-1.png)

原文 **Figure 2** 清晰展示了拓扑信息在网络内部与输出端的双重注入路径：左上三路稀疏雷达视图 $X^{\mathrm{RA}}, X^{\mathrm{RD}}, X^{\mathrm{AD}}$ 经编码器 $E$ 融合为 $X$ 后，进入中央米色框 **`DuoPerLay`**——同一学习切片 $Z_r$ 分裂为上方绿色 `Sublevel` 与下方紫色 `Superlevel` 两条立方滤流（示意 $t=2, 4, 6$ 阈值演进及对应的 $H_0$ 连通条形码与 $H_1$ 孔洞条形码），向量化拼接为 $v^{\mathrm{dual}}$；左下紫框 `Topology-Guided Conditioning` 按 $X + X \odot \sigma(W_1 v^{\mathrm{dual}}) + W_2 v^{\mathrm{dual}}$ 生成 $X^{\mathrm{topo}}$ 送入注意力主干与双解码器 $D$ 输出 $\hat{Y}^{\mathrm{RD}}, \hat{Y}^{\mathrm{RA}}$；右下紫框 **$\mathcal{L}_{\mathrm{SC}}$ `Structural consistency loss`** 则直观展示了非平衡最优传输（`Unbalanced OT`）如何把预测图中分裂的两个紫色碎片共同传输合并至真值中的完整连通目标（`fragments merge`），同时将无真值对应的孤立虚线圆点作为未匹配伪影质量加以抑制。

![Figure 3：CARRADA 测试集两个代表场景（含雪地路况）在 RD 与 RA 双视图上的多方法定性分割对比](../../assets/papers/toporadar-persistent-topology-radar-segmentation-figure-2.png)

原文 **Figure 3** 对比了两个典型 `CARRADA` 测试场景（左为晴天双车场景，右为雪地路侧行人+远车场景；每景上方为旋转对齐后的 `RD` 输出，下方为 `RA` 输出；列 `(a)` 至 `(f)` 依次为雷达输入、真值、`TopoRadar`、`TransRadar`、`TMVA-Net` 与 `MVNet`；蓝色为汽车、绿色为骑行者、红色为行人）。绿色放大框与红色错误框形成鲜明对照：在左景汽车回波与右景雪地行人回波上，`TMVA-Net (e)` 与 `MVNet (f)` 在上排 `RD` 视图中或把单一车辆打碎成离散斑块（`fragmented output`）、或将行人误判为骑行者类别（`missed class`），在下排 `RA` 视图中又漏掉目标区段（`missed segment`），而 `TopoRadar (c)` 在 `RD` 与 `RA` 中均保持了紧致、连贯的前景连通支撑（`coherent support` / `less fragmented`），与附录结构指标定量下降近三成的趋势完全吻合。

## 实验结论与证据

### 设置与指标

- **数据集规模**：`CARRADA` 含 `12,666` 帧同步雷达—相机城市驾驶标注帧（4 类语义，直接标注于 `RA` 与 `RD` 雷达域）；`RADIal` 含 `8,252` 帧高分辨率车载雷达标注帧（由对齐 RGB 投影标注自由空间与车辆占据，同时评测车辆测距/测角检测，Appendix C）。
- **双维度评价体系**：除常规像素级 `mIoU`、`mDice`（及 `RADIal` 检测 `AP / AR`、距离误差 $R$、角度误差 $A$）外，Appendix D.1 在 `CARRADA` 测试集上定义了独立于训练损失的四项硬阈值拓扑结构指标（预测概率按 $\theta=0.5$ 二值化、8 邻域连通、组件 `IoU >= 0.10` 建立多对多关联）：**连通分量计数绝对误差 `B0Err`**（$\lvert N_P - N_G \rvert$）、**每真值组件额外分裂碎片数 `Frag.`**、**跨真值粘连合并误差 `Merge`**、**无真值关联的伪前景分量数 `Spur.`**（均越低越好），并辅以训练对齐诊断量 `SCost`。

### 主要结果与比较

| 评测基准与原表位置 | 方法 / 配置 | 核心像素/检测指标 | 结构质量或细分类别表现 | 比较条件与效率边界 |
| --- | --- | ---: | ---: | --- |
| CARRADA RD 视图（Table 1） | TransRadar / MARSS / HyperRadar | `63.9%` / `63.26%` / `63.8%` mIoU（mDice `75.6% / 75.18% / 75.2%`） | `TransRadar` Ped `57.7%`、Cycl `36.1%`、Car `61.9%`；`HyperRadar` Ped `59.2%`、Car `63.8%` | 引用各自已发表数值；`TransRadar` 在 `RD` 骑行者单类最高（`36.1%`） |
| CARRADA RD 视图（Table 1） | **TopoRadar（本文）** | **`64.87%` mIoU / `76.14%` mDice** | Ped **`59.80%`**、Cycl `33.10%`、Car **`66.80%`** IoU（Car Dice **`80.10%`**） | 刷新 `CARRADA RD` 最高 mIoU 与 mDice（超 `TransRadar` `+0.97`、超 `HyperRadar` `+1.07`、超 `MARSS` `+1.61` 点） |
| CARRADA RA 视图（Table 1） | TransRadar / MARSS / HyperRadar | **`47.5%`** / `46.97%` / `44.4%` mIoU（mDice **`59.3%`** / `58.78%` / `54.3%`） | `TransRadar` Ped `30.3%`、Cycl **`21.5%`**、Car `38.2%`；`HyperRadar` Ped **`31.8%`**、Cycl `8.4%`、Car `37.5%` | `RA` 骑行者面积极小且多普勒弥散类似行人，是拉开总分差距的主因 |
| CARRADA RA 视图（Table 1） | **TopoRadar（本文）** | `45.26%` mIoU / `55.63%` mDice | Ped `31.60%`、Cycl `9.50%`、Car **`40.04%`** IoU（Car Dice **`57.18%`**） | 汽车单类最高、总体超 `HyperRadar` `+0.86` 点，但受骑行者（`9.50%` vs `21.5%`）拖累低于已发表 `TransRadar` 与 `MARSS` |
| CARRADA 前景结构质量（同协议受控对比，Table 5 & Table 10） | 重训 TransRadar 主干 $\to$ **TopoRadar** | RD mIoU `62.10% -> 64.87%`；RA mIoU `43.10% -> 45.26%` | RD `B0Err` `2.46 -> 1.71`（`-30.5%`）、`Spur.` `1.84 -> 1.19`（`-35.3%`）；RA `B0Err` `3.18 -> 2.22`（`-30.2%`）、`Spur.` `2.27 -> 1.48`（`-34.8%`） | 同一训练协议公平对比；GFLOPs `1138.57 -> 1146.32`（`+0.68%`），FPS `9.60 -> 9.31`，显存 `3.25 -> 3.34 GB` |
| RADIal 单视图联合分割与检测（Table 2） | FFTRadNet / TransRadar / HyperRadar / **TopoRadar** | 分割 mIoU：`74.0% / 81.1% / 83.4% /` **`83.17%`** | **TopoRadar** 检测：`98.27%` AP、`98.67%` AR、**`0.10 m`** 测距误差、**`0.08°`** 测角误差 | 单视图迁移较 `TransRadar` 提升 **`+2.07` 个百分点 mIoU** 并追平 `HyperRadar` 的最优测距/测角精度 |

### 消融与证据边界

作者在正文 Table 3 与附录 Tables 4–9 中设计了一套极其严密的受控消融，逐一排除了“收益只是因为加了参数或普通连通域后处理”的替代解释：

- **组件互补性、双向滤流与 `UOT` 匹配优势（Table 3）**：在同协议重训 `TransRadar` 主干（RD `62.10%` / RA `43.10%`）上，单独加 `DuoPerLay` 升至 `63.48% / 44.18%`，单独加 $\mathcal{L}_{\mathrm{SC}}$ 升至 `63.21% / 43.86%`，两者结合达 **`64.87% / 45.26%`**；双向滤流优于单子水平集（`63.72% / 44.31%`）或单超水平集（`63.58% / 44.05%`）；匹配策略上，**非平衡 OT（`64.87% / 45.26%`）** 显著优于平衡 OT（`64.19% / 44.79%`）与直接组件匹配（`63.76% / 44.46%`），印证了质量松弛对稀疏不等量雷达组件的关键作用。
- **剥离参数容量与非持续连通域的持续同调专项对照（Appendix D.4，Table 9）**：
  - 将 `DuoPerLay` 替换为**参数量、双分支结构、256 维描述子与门控融合公式完全匹配的非拓扑空间池化 MLP**，RD / RA mIoU 仅达 `62.82% / 43.54%`，低于仅用 $H_0$ 的 `DuoPerLay`（`63.24% / 43.91%`），更低于完整 $H_0 + H_1$ 的 `DuoPerLay`（`63.48% / 44.18%`），证明 0 维连通与 1 维环孔持续性本身提供了不可替代的结构信号；
  - 在输出端，用固定阈值 $\theta=0.5$ 提取普通连通域按面积排序做相同的 `UOT` 监督（不含持续度排序），仅达 `62.96% / 43.61%`；直接套用 `Clough et al.` 经典持续同调分割损失为 `63.08% / 43.72%`，均低于本文按持续度排序的 $\mathcal{L}_{\mathrm{SC}}$（`63.21% / 43.86%`）。
- **逐类结构拆解暴露的诚实边界（Appendix D.1，Table 6）**：虽然前景并集、行人、汽车以及 `RD` 骑行者的全部结构误差均大幅下降（例如 `RA` 汽车伪分量从 `0.96` 降至 `0.52`），但在 **`RA` 骑行者（Cyclist）单类**上，`TopoRadar` 的 `B0Err`（`0.92 -> 0.97`）、`Frag.`（`0.12 -> 0.13`）与 `Spur.`（`0.64 -> 0.68`）反而轻微退步——作者一针见血地指出：由于 $\mathcal{L}_{\mathrm{SC}}$ 计算在**类别无关的前景并集** $P_{\mathrm{fg}}^v = 1 - \hat{Y}^{v,\mathrm{bg}}$ 上，它能把前景连通块收拢完整，却无法帮分类头把 `RA` 平面上仅占几个网格的骑行者同相邻行人区分开。此外，所有主实验均基于固定随机种子 `40` 的单次训练运行（Appendix C），未报告多随机种子方差。

## 应用场景与启发

对于车载毫米波雷达与 4D 成像雷达感知/占据网络设计，`TopoRadar` 提供了两条极具迁移价值的低开销模块思路：

- **训练期零推理成本的 `UOT` 持续组件损失可直接嫁接到雷达 BEV / 三维占据网格**：在恶劣天气雷达或雷达—相机占据预测（如本站上期收录的 [RCGOcc](../rcgocc-scale-adaptive-radar-camera-occupancy/) 或纯雷达占据网络）中，车辆与护栏常因回波稀疏而在 BEV 占据图上断成虚线或冒出多径鬼影；由于 $\mathcal{L}_{\mathrm{SC}}$ 仅在训练反向传播时对低分辨率软前景图运行 `30` 步 `2D/3D` Sinkhorn `UOT`，完全不增加车端部署延迟，非常适合作为通用结构正则项接入现有雷达占据头。
- **从“类别无关前景拓扑”迈向“类别条件化持续传输”**：针对本文暴露出的 `RA` 骑行者—行人混淆边界，下一步自然演进是将单一前景并集测度拆分为按粗语义族（如刚体大车 vs 弱散射弱势交通参与者 VRU）分组的持续组件 `UOT` 对齐，防止拓扑聚拢掩盖细粒度类别边界。

## 局限与阅读风险

- **协议可比性注意——受控重训主干与已发表 `TransRadar` 存在基线差**：在 `CARRADA` 上，原论文发表的 `TransRadar` 为 `63.9% RD / 47.5% RA` mIoU（Table 1），而在作者统一硬件与训练协议下重训的 `TransRadar` 主干为 `62.10% RD / 43.10% RA` mIoU（Table 3 & Table 5）。阅读时须注意：`30%` 连通分量误差下降与 `35%` 伪分量削减是相对于**同协议重训主干**测得的受控增益，且 `TopoRadar` 的 `RA` 总体 mIoU（`45.26%`）仍低于已发表 `TransRadar`（`47.5%`）与 `MARSS`（`46.97%`）。
- **物理信号极弱、强多径与近距多目标粘连仍是天花板（Section 5 & Appendix F，Figure 5）**：当远距小目标仅占 `1–2` 个雷达格或受强多径杂波淹没时，持续度排序可能将微弱真目标排在 Top-$K$（$K=5$，Table 8 显示 $K>7$ 引入低持续度噪声反而降分）之外；多目标在 `RA` 或 `RD` 中紧挨时，其支撑集也可能合并为同一持续分量。
- **固定单随机种子与二维投影范围**：实验基于单随机种子（`seed=40`），且评测停留在二维/伪三维雷达投影分割（`CARRADA` 与 `RADIal`），尚未在完整四维 `RAED`（距离—方位—俯仰—多普勒）三维体素占据基准（如 `OmniHD-Scenes` 或 `K-Radar`）及下游闭环规划控制链路上验证。

## 后续跟进

### 最小验证与停止条件

- **当前资源**：论文已被 `ICLR 2027` 录用，Reproducibility Statement 承诺公开实现与评测代码，截至 `2026-12-24` 核验尚未上线公开仓库；但数据集 `CARRADA`、`RADIal`、宿主架构 `TransRadar` 与立方持续同调算子（如 `gudhi` / `torch-topological` / `CuMPerLay`）均公开可得，且论文在 Appendix C–D 中完整给出了全部超参数（$M=8, N=16, 64\times 64, D=256, K=5, \varepsilon=0.05, \tau=0.8$, 30 步 Sinkhorn，$\alpha_1=1, \alpha_2=10, \alpha_3=5, \lambda_{\mathrm{sc}}=1, \beta_1=10^{-2}, \beta_2=10^{-4}$）。
- **最小实验**：待官方代码发布（或基于公开 `TransRadar` 主干复现仅训练期生效的 $\mathcal{L}_{\mathrm{SC}}$ 模块，无需改动推理网络），在 `CARRADA` 测试集上用 `3` 个独立随机种子对比三种输出结构监督：（a）无 $\mathcal{L}_{\mathrm{SC}}$ 基线；（b）本文类别无关前景并集 $\mathcal{L}_{\mathrm{SC}}$（$K=5$）；（c）**分组类别条件化 $\mathcal{L}_{\mathrm{SC}}$**（分别对 `Car` 通道与 `Pedestrian + Cyclist` 通道各自独立提取前 $K=3$ 持续分量做 `UOT` 对齐），同时观测 `RA` 视图 `Cyclist IoU`、总体 `RA mIoU` 与 `B0Err / Spur.`。
- **成功信号**：分组类别条件化 $\mathcal{L}_{\mathrm{SC}}$ 在保持 `RD mIoU >= 64.5%` 以及 `B0Err / Spur.` 约 `30%` 降幅（跨 3 种子均值显著优于基线）的同时，将 `CARRADA RA Cyclist IoU` 从 `9.50%` 拉升至 `>= 15%`，消除 `RA` 骑行者结构指标的反向退化（Table 6）。
- **停止/转向条件**：若按类别拆分通道后因 `Cyclist` 单帧网格极度稀疏（多数帧仅数个像素）导致 `0` 维持续分量长期退化为空集或噪声点、`RA Cyclist IoU` 改善不足 `1.5` 个百分点，说明瓶颈在于 `RA` 投影自身缺乏多普勒径向速度分辨力而非输出损失类别混叠，应停止在输出损失上细分语义，转向在 `AD/RD` 到 `RA` 的跨视图注意力中显式引入多普勒速度门控。

### 来源与核验记录

- **核验版本与日期**：依据 `ICLR 2027` 录用版 `arXiv:2612.34784v1`（提交日期 `2026-12-21`，核验日期 `2026-12-24`）完整 PDF（22 页，含正文与技术附录 A–F）及解包 LaTeX 源码（`iclr2027_conference.tex`、`iclr2027_conference.bib`）逐项核对（注：源码中包含作者定稿前注释掉的早期草稿表格，本报告所有数值均严格以未注释的编译后正式 PDF 表格为准）。
- **核心公式、表格与图片位置**：持续组件测度、`UOT` 结构差异、`DuoPerLay` 双向立方滤流与总目标函数 Eq. (1)–(10) 核对自 Section 3.1–3.4（及 Appendix B Eq. 11–22）；`CARRADA` 主表、`RADIal` 主表与主消融核对自 Section 4（Tables 1–3）；`UOT` 参数敏感度、测试集拓扑结构指标（前景并集与逐类）、损失项消融、Top-$K$ 消融、参数匹配非拓扑/非持续专项消融及推理时延显存开销全部核对自 Appendix C–E（Tables 4–10）；已亲自打开核验提取自源码 `graphics/toporadar_arch.pdf`（Figure 2）与 `graphics/Carrada_qualitative_results_annotated.pdf`（Figure 3）的两张原图。
- **相关工作一手核验**：`TransRadar`（WACV 2024）、`MARSS`（CVPR 2026）、`HyperRadar`（ECCV 2026）、`CuMPerLay`（ICCV 2025）及 `Clough et al.`（IEEE TPAMI 2022）均按原论文/会议记录核对。本次未在本地运行 `CARRADA` / `RADIal` 训练。
