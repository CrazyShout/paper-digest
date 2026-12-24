---
{
  "id": "fmc-hrw-open-vocabulary-occupancy",
  "tag": "dynamic-scene-representation",
  "tags": [
    "dynamic-scene-representation"
  ],
  "title": "Rectifying Class-Agnostic Supervision for Open-Vocabulary 3D Occupancy Prediction",
  "source": "arXiv:2612.30791v1 (2026-12-18) / https://arxiv.org/abs/2612.30791",
  "authors": [
    "Minwoo Kim",
    "Sanghyeok Choi",
    "Woosang Jeon",
    "Taehyun Jung",
    "Taehyeong Kim"
  ],
  "affiliations": [
    "Seoul National University"
  ],
  "comment": "针对无人工 3D 标注的类别无关开放词汇三维占据预测中，仅靠自车运动做多帧激光雷达聚合会引发运动目标重影拖尾（ghosting）并加剧长尾稀有特征失衡（导致四款网络在朴素多帧聚合下的长尾类 Tail mIoU 全部低于单帧训练）的问题，提出纯离线且零推理开销的基于场景流逐跳运动补偿（FMC）与粗细两级球面原型特征重加权（HRW）。在 Occ3D-nuScenes 零样本评测中，该方法一致提升四种纯相机与相机—激光雷达网络，其中 Ours-DAOcc（ResNet-50，无任何 3D 标注）以单卡 RTX 4090 11.24 FPS 取得 28.78% mIoU 与 72.45% 几何 IoU，较依赖双视觉基础模型与 3D 框标注的最强类别无关基线 ShelfGaussian C+L 高出 4.44 个百分点且推理提速约 20 倍。"
}
---

## 一句话定位

自监督开放词汇三维语义占据预测力求摆脱昂贵的人工三维体素标注与封闭类别集合限制，其中**类别无关（Class-agnostic）连续特征蒸馏**在训练期完全不指派离散语义标签，仅将视觉基础模型（如 `DINOv2`）的二维图像连续特征投射至三维空间，到推理期再与任意文本查询比对。然而单帧激光雷达点云过于稀疏，若在不借助人工 3D 跟踪框或预定义类别语义分割掩码的前提下仅靠自车运动对齐聚合多帧点云（朴素时序聚合），会同时诱发两大退化：一是移动车辆与行人在跨帧间留下长条状**运动重影拖尾（Ghosting）**，污染几何占据与绑定的视觉特征；二是多帧累积大量填充路面等大面积高频背景，进一步挤压稀有目标特征在均匀蒸馏损失中的权重，致使 `BEVDet`、`TPVFormer`、`ALOcc-3D` 与 `DAOcc` 四款网络在朴素 40 帧聚合后的**长尾三类（自行车、摩托车、交通锥）`Tail mIoU` 全部倒退至单帧训练以下**（Figure 1 & Figure 4）。首尔国立大学团队提出的这套纯离线监督矫正框架在不引入任何人工 3D 标注、语义类别指派或在线推理开销的前提下双管齐下：**基于场景流的运动补偿（FMC）**融合相邻帧双向残差场景流构造稠密候选场，通过 `1 m` 半径逆距离加权 $k$-NN 插值（无邻近流支撑则直接丢弃防漂移）将前后 `40` 帧移动点连同其原始观测时刻的 `DINOv2` 特征逐跳（Hop-by-hop）搬运对齐至当前参考帧；**分层原型特征重加权（HRW）**在冻结教师特征空间构建 `100 × 10` 粗细两级球面 $k$-means 原型并独立控制粗细重平衡强度（$\lambda_{\mathrm{c}}=0.5, \lambda_{\mathrm{f}}=2$），精准放大群内稀有细粒度模式。在 **Occ3D-nuScenes** 零样本评测中，矫正监督全面提升全部四款异构网络；其中轻量级相机—激光雷达模型 **`Ours-DAOcc`**（`ResNet-50` 骨干、无任何 3D 标注）取得 **`28.78%` mIoU 与 `72.45%` 几何 IoU**（较朴素聚合总 `mIoU +4.08`、动态八类 `+7.05`、长尾三类 `+7.18` 个百分点），超越依赖双视觉基础模型与 3D 框标注的最强类别无关基线 `ShelfGaussian C+L`（`24.34%`）达 **`+4.44` 个百分点**，同时单张 RTX 4090 FP32 推理帧率达 **`11.24 FPS`**（较 `ShelfGaussian C+L` 的 `0.57 FPS` 快约 **`20×`**）；论文当前为 arXiv 预印本，暂未公开源码。

## 论文要解决的问题

### 问题与假设

给定自车周围多视角相机序列与激光雷达扫描序列（nuScenes 降采样至 `10 Hz` 点云与 `5 Hz` 六路环视图像），目标是在**完全不使用人工三维占据标签、3D 边界框或跟踪 ID，且不在训练期用预定义词表对像素/体素做伪类别指派**的条件下，离线构造三维体素网格（$200\times 200\times 16$，体素尺寸 `0.4 m`，覆盖 $[-40, 40]\times[-40, 40]\times[-1, 5.4]\text{ m}$）上的稠密几何占据靶标与视觉特征靶标 $\mathbf{t}_v \in \mathbb{R}^D$，用于训练任意现成三维占据学生网络，使其在推理期支持任意文本查询的零样本语义占据预测（Section 1 & Section 3.1）。

论文通过跨四种架构的对照实验（Figure 1, Figure 4 & Appendix Table B2）揭示了现有无标签监督构造的两难困境：

- **二维渲染监督存在射线深度歧义，而既有稠密三维靶标暗藏框或类别依赖**：`SelfOcc`、`OccNeRF`、`LangOcc`、`GaussTR` 等基于可微体渲染的方法仅通过二维图像投影监督三维体素，沿相机射线易残留深度模糊（几何 IoU 仅 `22.81%–51.59%`，Table 1）；直接用激光雷达构造三维靶标虽能消除深度歧义，但单帧点云如 `POP-3D` 般极度稀疏（运动目标靶标召回率仅 `16.44%`，Table 4），而近期多帧聚合方案如 `VEON`、`LOcc`、`ShelfGaussian` 依赖真值或预标注 **3D 边界框**对齐动态物体，`ShelfOcc` 则依赖 `Grounding DINO + SAM` 针对 8 个预定义可移动类别生成**二维语义掩码**来剔除非参考帧动态点，重新引入了人工 3D 标注或封闭类别先验（Section 1 & Section 2.1）。
- **纯自车运动朴素聚合引发“动态重影”与“长尾特征淹没”双重恶化**：若彻底去掉 3D 框与语义掩码、仅按自车位姿变换叠加前后 `40` 帧（约 `3.9 s`）点云：（1）行驶中的车辆与行人在不同时刻落在不同体素，使运动目标区域几何靶标精确率从单帧的 `99.28%` 暴跌至 `56.79%`（Table 4），且同一体素混入了错位时刻的物体与背景特征；（2）多帧扫描不断重复命中高覆盖率的路面、建筑与植被表面，使自行车、摩托车等小体积稀有目标在均匀余弦蒸馏损失中的样本占比被严重稀释——Appendix Table B2 定量显示，朴素多帧聚合虽把总 `mIoU` 拉高了 `1.52–5.11` 个百分点，却使全部四款网络的 `Tail mIoU` 一致下跌（如 `BEVDet` 从 `2.44%` 跌至 `1.49%` 且 `bicycle` 归零，`ALOcc-3D` 的 `bicycle` 与 `motorcycle` 双双归零，`DAOcc` 的 `bicycle` 从单帧 `9.04%` 跌至 `1.06%`），同时使四款网络中有三款的动态类 `Dynamic mIoU` 出现倒退。

作者据此提出两项核心设计假设：（1）仅利用相邻帧无类别激光雷达**场景流（Scene Flow）**做逐跳插值传播，即可在不识别“这是什么物体”的情况下把前后数十帧的移动点精确搬运回参考帧时刻；（2）在无类别标签可统计词频的情况下，用冻结教师特征空间的**粗细两级分层原型**替代单层平坦聚类，可在不过度压制主干大类的前提下单独放大群内稀有细粒度特征模式的蒸馏梯度。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| POP-3D（Vobecky et al.，NeurIPS 2023，[arXiv:2401.09413](https://arxiv.org/abs/2401.09413)）、LangOcc（Boeder et al.，3DV 2025，[DOI:10.1109/3DV66043.2025.00024](https://doi.org/10.1109/3DV66043.2025.00024)）与 GaussTR（Jiang et al.，CVPR 2025） | 均采用**类别无关特征监督**：`POP-3D` 利用单帧激光雷达—图像投影对应蒸馏连续视觉语言特征；`LangOcc` 与 `GaussTR` 通过三维体渲染或三维高斯泼溅将二维基础模型特征蒸馏至三维空间。 | `POP-3D` 受限于单帧稀疏点云（15 类重算 `mIoU` 仅 `9.31%`），`LangOcc` 与 `GaussTR` 受限于二维渲染深度歧义与均匀特征蒸馏（`mIoU` 分别为 `12.04%` 与 `13.89%`）；本文通过 40 帧场景流运动补偿三维体素靶标与分层原型重加权，在纯相机 `Ours-TPVFormer` 上即达 `19.10%` mIoU（`7.15 FPS`），在相机—激光雷达 `Ours-DAOcc` 上达 `28.78%` mIoU。 |
| ShelfGaussian（Zhao et al.，CVPR 2026 Findings，[arXiv:2512.03370](https://arxiv.org/abs/2512.03370)） | 当前最强的类别无关特征蒸馏占据基线，在二维图像与三维场景双层蒸馏离架视觉基础模型特征，并通过多模态高斯 Transformer 支持纯相机（`C`）与相机—激光雷达（`C+L`）输入，但多帧动态目标对齐依赖 3D 框标注且在线推理需运行双视觉基础模型。 | 本文全程不使用任何 3D 框或跟踪标注，学生网络仅用轻量 `ResNet-50`（$256\times 704$）而无需在线运行视觉基础模型；在同为 `C+L` 输入下，`Ours-DAOcc` 比 `ShelfGaussian C+L` 几何 IoU 高 `+3.21` 点（`72.45%` vs `69.24%`）、`mIoU` 高 **`+4.44` 点**（`28.78%` vs `24.34%`），且单卡 RTX 4090 帧率快约 **`20×`**（`11.24` vs `0.57 FPS`，Table 1）。 |
| ShelfOcc（Boeder et al.，CVPR 2026，[CVF OpenAccess](https://openaccess.thecvf.com/content/CVPR2026/html/Boeder_ShelfOcc_Native_3D_Supervision_beyond_LiDAR_for_Vision-Based_Occupancy_Estimation_CVPR_2026_paper.html)）与 LOcc（Yu et al.，ICCV 2025，[arXiv:2411.16072](https://arxiv.org/abs/2411.16072)） | 均属**类别依赖（Class-dependent）稠密三维监督**：训练前先用开放集检测/分割大模型为像素或点云分配离散类别标签；处理多帧运动时，`LOcc` 使用 3D 框标注，而 `ShelfOcc` 用 `Grounding DINO + SAM` 分割 8 个可移动类掩码并直接删去非参考帧落入掩码的点云。 | 本文保持特征靶标与任何预定义词表解耦；且受控对比（Appendix Table B1）证实，`ShelfOcc` 式语义掩码直接丢弃非参考帧动态点损失了时序补全召回（运动区域靶标 IoU 仅 `44.70%`），而本文 `FMC` 将非参考帧动态点搬运对齐至参考帧，把运动区域靶标 IoU 推至 **`55.08%`**，弥合了距真值 3D 框上界（`58.29%`）约 **`82%`** 的差距。 |
| ALOcc（Chen et al.，ICCV 2025，[arXiv:2411.07725](https://arxiv.org/abs/2411.07725)）、RayLift（[本站报告](../raylift-multi-feature-occupancy-lifting/)，arXiv:2612.26376）与 SelectOccFlow（[本站报告](../selectoccflow-occupancy-scene-flow/)，arXiv:2610.04356） | 聚焦占据网络架构与特征提升/时空聚合设计（如 `ALOcc` 遮挡感知自适应提升、`RayLift` 多头最优传输解除单射线秩 1 约束、`SelectOccFlow` 状态条件时序聚合），训练均依赖 `Occ3D` / `OpenOcc` 人工闭集三维语义占据真值。 | 本文与具体三维学生网络架构完全正交，专注矫正无人工标注的离线自监督靶标；直接将 `ALOcc-3D` 的预测头替换为二值几何头 + `256` 维特征头并用本文离线靶标训练（`Ours-ALOcc-3D`），无需任何人工 3D 标签即可取得 `74.72%` 几何 IoU 与 `24.93%` 零样本开放词汇 `mIoU`（Table 1）。 |

## 方法和系统设计

### 输入输出与流程

如原论文 Figure 2 所示，系统严格解耦为**离线监督构造**、**学生网络训练**与**开放词汇推理**三个阶段（Section 3.1–3.3 & Appendix A.1–A.3）：

- **阶段 1（a）多帧窗口与教师特征提取（Appendix A.2）**：对参考时刻 $t$ 的每一帧训练样本，截取同一场景内包含过去 `20` 帧、当前帧与未来 `19` 帧共 $S_{\mathrm{tgt}} = 40$ 帧 `10 Hz` 激光雷达扫描（跨度约 `3.9 s`，靠近片段首尾时平移窗口保持 `40` 帧）。每帧扫描与 `100 ms` 内最近的 `5 Hz` 六路环视相机图配对，由冻结的带寄存器 **`DINOv2 ViT-B/14`** 在 $882\times 1568$ 高分辨率下提取 $63\times 112$ 补丁特征图（`768` 维），并通过在训练集图像补丁上一次性拟合的 **PCA 降维至 $D = 256$ 维**。
- **阶段 1（b）`FMC` 场景流逐跳运动补偿（Section 3.2，Figure 3）**：先用预训练自监督地面分割器 `TerraSeg` 分离各帧地面点；对每一对相邻扫描 $(s, s+1)$，将两帧非地面点统一变换到第 $s+1$ 帧自车坐标系得到自车运动补偿后坐标 $\widetilde{\mathbf{x}}_i$，调用冻结预训练场景流模型 `DeltaFlow`（来自 `SynFlow`）双向预测前向残差流 $\mathbf{f}_i \in \mathbb{R}^3$ 与后向残差流 $\mathbf{b}_j \in \mathbb{R}^3$。凡前向或后向流幅值 $\ge \tau = 0.05\text{ m}$ 的点即标为移动点：第一跳直接使用该点自身的预测流，从第二跳起由于传播后的点不再落在实测激光点上，系统在每一跳融合直接前向流与反转后向流形成稠密流候选池，在半径 $r = 1\text{ m}$ 内用最多 $k = 3$ 个最近候选做逆距离加权插值，逐跳推进至参考帧 $t$（未来帧则交换前/后向流反向传播至 $t$；**若半径 $1\text{ m}$ 内无任何流候选支撑，直接丢弃该点而非留在未补偿原位**，从根源阻断远距多跳漂移累积）。静态点与地面点仅按自车运动对齐。关键细节在于：**每个移动点的视觉特征是在它所属原始扫描帧 $s$ 的图像投影位置处双线性采样的（即物体当时真正被相机拍到的外观，相机遮挡点不赋特征），再随补偿后的三维坐标一起放入参考帧 $t$ 的目标体素中**。
- **阶段 1（c）体素化与自由空间射线投射（Appendix A.2）**：落入同一体素的点特征先在单帧内求平均、再跨不同扫描帧等权平均并做 $\ell_2$ 归一化得到特征靶标 $\mathbf{t}_v \in \mathbb{R}^{256}$（防止近距点密的帧垄断体素特征）。几何靶标方面，含聚合点的体素标为占据（`occupied`）；自由空间（`free`）则**严格沿各扫描传感器原点向原始实测终点投射射线**（绝不向运动补偿后的虚拟位置投射伪射线），占据优先级高于自由，两者皆非的未观测体素不参与监督。
- **阶段 1（d）`HRW` 粗细两级原型重加权（Section 3.3 & Appendix A.2）**：从全训练集均匀随机抽取 `500` 万个特征靶标，运行 `25` 轮球面 $k$-means 先聚出 $K_{\mathrm{c}} = 100$ 个粗粒度原型，再在每个粗簇内部细分为 $K_{\mathrm{f}} = 10$ 个细粒度原型（共 `1,000` 个叶原型）；统计全训练集所有特征靶标（含同一表面的重复观测）落入各粗细原型对 $(c, f)$ 的经验频次，按双层独立指数计算出固定重要性权重 $w_v = w_{cf}$。
- **阶段 2：任意架构学生网络训练（Section 3.1 & Appendix A.1）**：保留现有三维占据网络主干（本文验证纯相机 `BEVDet`、`TPVFormer` 与相机—激光雷达 `ALOcc-3D`、`DAOcc`，全部统一使用 `ResNet-50` 编码 6 路 $256\times 704$ 图像，`DAOcc` 另用 `SECOND` 编码最近 $S_{\mathrm{in}} = 10$ 帧点云并移除原框监督检测分支），仅将原语义分类头替换为轻量的**二值几何占据头**与**$\ell_2$ 归一化 `256` 维特征头**，联合优化占据/自由平衡二元交叉熵 $\mathcal{L}_{\mathrm{geo}}$ 与 `HRW` 加权余弦特征蒸馏损失 $\mathcal{L}_{\mathrm{feat}}$。
- **阶段 3：免基础模型在线运行的开放词汇推理（Section 3.1 & Appendix A.3）**：由于 `DINOv2` 原生未对齐文本，使用 **`Talk2DINO`** 将任意文本查询词映射至 `DINOv2` 特征空间，执行与教师完全相同的 `768 -> 256` PCA 投影与 $\ell_2$ 归一化；对固定或自定义的查询词表（评测 15 类共使用 `38` 个查询词，Appendix Table A1），文本嵌入可一次性预计算缓存，因此**在线推理既不运行 `DINOv2` 也不运行 `Talk2DINO`**，仅需学生网络一次前向传播，对占据概率 $\ge 0.5$ 的体素按最大查询余弦相似度 $s_m(v) = \max_{\mathbf{e}\in\mathcal{E}_m}\cos(\mathbf{z}_v, \mathbf{e})$（Eq. A1）直接读出类别。

### 关键公式与直觉

**双向场景流候选融合与防漂移逆距离插值（Eq. 3–4）**：在从扫描 $s$ 向 $s+1$ 推进的一跳中，若仅用第 $s$ 帧点 $\widetilde{\mathbf{x}}_i$ 的前向流 $\mathbf{f}_i$ 作为插值源，在遮挡新露出的物体表面容易稀疏缺流。`FMC` 注意到第 $s+1$ 帧点 $\widetilde{\mathbf{x}}_j$ 的后向流 $\mathbf{b}_j$ 描述的是同一运动反向回到 $s$ 帧终点 $\widetilde{\mathbf{x}}_j + \mathbf{b}_j$ 的位移，遂将其反转为起点在 $\widetilde{\mathbf{x}}_j + \mathbf{b}_j$、位移为 $-\mathbf{b}_j$ 的候选向量，与直接前向流合并为双倍稠密候选集 $\{(\mathbf{p}_n, \mathbf{u}_n)\}$，并对从更早帧传播至此的查询点 $\mathbf{q}$ 在半径 $r=1\text{ m}$ 内的至多 $k=3$ 个最近邻集合 $\mathcal{N}(\mathbf{q})$ 上做逆距离加权插值（Eq. 3–4）：

$$
(\mathbf{p}, \mathbf{u}) = \begin{cases} (\widetilde{\mathbf{x}}_i,\; \mathbf{f}_i) & \text{direct}, \\ (\widetilde{\mathbf{x}}_j + \mathbf{b}_j,\; -\mathbf{b}_j) & \text{inverted}, \end{cases} \qquad \widehat{\mathbf{f}}(\mathbf{q}) = \sum_{n \in \mathcal{N}(\mathbf{q})} \alpha_n \mathbf{u}_n, \quad \alpha_n = \frac{\lVert \mathbf{q} - \mathbf{p}_n \rVert_2^{-1}}{\sum_{m \in \mathcal{N}(\mathbf{q})} \lVert \mathbf{q} - \mathbf{p}_m \rVert_2^{-1}}
$$

这里候选池仅提供速度场插值支持而**不往聚合点云里塞入额外新点**；当 $\mathcal{N}(\mathbf{q}) = \emptyset$ 时直接剔除该传播点，确保跨越最多 20 跳（`2.0 s`）传播后运动车辆依然紧致不发散。

**粗细解耦的分层原型重要性重加权与加权余弦蒸馏（Eq. 1–2 & Eq. 5–7）**：记全训练集总特征靶标数为 $N$，落入粗簇 $c$ 的总数为 $n_c = \sum_f n_{cf}$、落入该粗簇下细原型 $f$ 的数量为 $n_{cf}$，经验边缘概率与条件概率分别为 $p_c = n_c / N$ 与 $p_{f \mid c} = n_{cf} / n_c$（Eq. 5）。`HRW` 对粗、细两个层级分别施加独立的幂次重平衡指数 $\lambda_{\mathrm{c}}$ 与 $\lambda_{\mathrm{f}}$，构造目标分布 $q_c, q_{f \mid c}$ 与重要性权重 $w_{cf}$（Eq. 6–7）：

$$
q_c = \frac{p_c^{\,1 - \lambda_{\mathrm{c}}}}{\sum_{c'} p_{c'}^{\,1 - \lambda_{\mathrm{c}}}}, \qquad q_{f \mid c} = \frac{p_{f \mid c}^{\,1 - \lambda_{\mathrm{f}}}}{\sum_{f'} p_{f' \mid c}^{\,1 - \lambda_{\mathrm{f}}}}, \qquad w_{cf} = \frac{q_c\, q_{f \mid c}}{p_c\, p_{f \mid c}}
$$

将体素 $v$ 所属原型的权重 $w_v = w_{cf}$ 代入当前时刻相机可见占据体素集 $\mathcal{V}_{\mathrm{feat}}$ 上的特征蒸馏损失与总训练目标（Eq. 1–2，$\beta = 2$）：

$$
\mathcal{L}_{\mathrm{feat}} = \frac{\sum_{v \in \mathcal{V}_{\mathrm{feat}}} w_v \big(1 - \cos(\mathbf{z}_v, \mathbf{t}_v)\big)}{\sum_{v \in \mathcal{V}_{\mathrm{feat}}} w_v}, \qquad \mathcal{L} = \mathcal{L}_{\mathrm{geo}} + \beta\,\mathcal{L}_{\mathrm{feat}}
$$

为什么“粗层温和（$\lambda_{\mathrm{c}} = 0.5$）+ 细层强力（$\lambda_{\mathrm{f}} = 2$）”远胜于同样 `1,000` 个原型的单层平坦重加权（Table 3：`Tail mIoU` `+7.16` vs `+2.56` 点）？直觉非常深刻：在无监督 `DINOv2` 特征空间中，粗簇大致对应“道路背景、植被、交通工具/人”等宏观大类，若像平坦重加权那样对所有 `1,000` 个簇一刀切施加强重平衡，大面积路面/建筑内部偶然出现的阴影或纹理噪声细簇也会被赋予极端高权重，反过来损伤主体语义（Table 3 显示 `Flat 100` 总 `mIoU` 甚至倒退 `-0.15` 点）；而 `HRW` 用 $\lambda_{\mathrm{c}} = 0.5 < 1$ 在宏观大类间仅做温和折中保留高频背景稳定性，同时用 $\lambda_{\mathrm{f}} = 2 > 1$ 在每个粗簇内部强烈提拔真正的稀有细粒度子模式（如挂在“交通工具/骑行者”粗簇下但频次远低于轿车的自行车与摩托车），使非长尾 12 类的平均 `Non-Tail mIoU` 几乎毫发无损（波动不超过 `0.8` 个百分点，Appendix Table B4）。

### 训练与推理

- **统一训练超参数与架构公平性（Section 4.2 & Appendix A.1）**：全部四款网络均在 4 张 NVIDIA RTX PRO 6000 GPU 上用 AdamW（有效 batch size `8`，weight decay `0.01`，$\beta = 2$）训练 `12` 个 epoch；同一网络架构下的单帧、朴素聚合与本文监督共享完全相同的网络结构、学习率调度与训练预算。注意 `BEVDet` 与 `TPVFormer` 在此均不使用额外深度监督，`DAOcc` 关闭了原本依赖 3D 框标注的检测辅助分支（纯靠本文自监督体素靶标训练）。
- **推理测速硬件与严格计时口径（Appendix A.1）**：所有 `FPS` 均在**单张 NVIDIA RTX 4090** 上以 `batch size = 1`、**原生 `FP32`（未开混合精度或 TensorRT）**实测，丢弃前 `50` 帧预热后对连续 `200` 帧计时并取 3 次运行均值，计时范围完整覆盖学生网络前向推理与开放词汇文本查询矩阵乘法读出（不含磁盘数据加载）。

## 关键图与可视化结果

![原论文 Figure 2：类别无关监督离线矫正与开放词汇三维占据预测三阶段总览——(1) 离线 FMC 运动补偿与 HRW 分层原型重加权，(2) 学生网络双头训练，(3) Talk2DINO 开放词汇推理](../../assets/papers/fmc-hrw-open-vocabulary-occupancy-figure-1.png)

阅读原论文 Figure 2 可按黑箭头（数据流）、橙箭头（仅训练期损失流）与紫箭头（仅推理期流向）区分信息边界：上半部 `1 Offline Supervision Construction` 中，多视角图像经带雪花标记的冻结 `DINO` 提取特征，多帧激光雷达扫描经蓝色提议模块 `Flow-Based Motion Compensation (FMC)`（`Moving Point Identification -> Scene Flow Propagation -> Temporal Aggregation`）消除动态拖尾（注意 `Feature Aggregation` 缩略图内品红色公交车点云轮廓清晰锐利、无前后残影），体素化产出 `Geometry & Feature Targets`；右侧蓝色模块 `Hierarchical Prototype-Based Reweighting (HRW)` 直观给出了两级树状原型赋权实例——同一粗节点 `coarse c` 下的三个细节点 `fine f` 经验频率 $p_{c,f}$ 分别为 `0.32`、`0.11`、`0.41`，中间频率最低（`0.11`）的稀有细模式被赋予高达 **`3.21`** 的蒸馏权重 $w_{c,f}$（其余两个高频细节点权重压至 `0.72` 与 `0.63`）；左下半部 `2 Student Network & Training` 展示任意纯相机或带可选 `LiDAR Encoder` 的学生网络分支出 `Geometry Head`（受 BCE $\mathcal{L}_{\mathrm{geo}}$ 监督）与 `Feature Head`（受带 $w_{c,f}$ 的加权余弦损失 $\mathcal{L}_{\mathrm{feat}}$ 监督）；右下半部 `3 Open-Vocabulary Inference` 仅沿紫色路径将学生输出与经 `Talk2DINO` 编码的文本查询（`"car"`, `"truck"`, `"motorcycle"`, `"vegetation"`, `"pedestrian"` 等）做内积生成三维语义占据图。

![原论文 Figure 5：Occ3D-nuScenes 验证集三组场景定性对比——朴素时序聚合的运动重影（红虚线框）与长尾类漏检误判（黄虚线框）及本文矫正效果](../../assets/papers/fmc-hrw-open-vocabulary-occupancy-figure-2.png)

原论文 Figure 5 按 `Image / GT / Naive aggregation / Ours` 四列对比了三组典型街头场景（右侧色卡列出颜色定义，红虚线椭圆标示动态类 `Dynamic classes`，黄虚线椭圆标示长尾类 `Tail classes`）：第一行十字路口左转驶来的黑色 SUV（红虚线框），`Naive aggregation` 因跨帧位置未对齐将其拉长成一块塞满车道的巨大蓝色 `car` 体素长方体并混入棕色 `trailer` 伪影，`Ours` 则恢复出与 `GT` 紧凑一致的车身三维体积；第二行画面中央一辆紧贴深色皮卡行驶的骑行者（大黄虚线框，`GT` 为浅粉色 `bicycle` 叠在紫色 `truck` 前侧）以及最右侧车头旁的一辆摩托车（小黄虚线框，`GT` 为橄榄黄 `motorcycle`），`Naive aggregation` 将两处长尾目标彻底吞没、全部误标成红色 `pedestrian`、蓝色 `car` 与紫色 `truck`，而 `Ours` 同时准确找回了皮卡侧前方的浅粉色 `bicycle` 体素团和右侧的橄榄黄 `motorcycle`；第三行左侧树荫下的外卖骑手（黄虚线框）与正前方远道驶来的轿车（红虚线框），`Naive aggregation` 把摩托车整块误判为红色 `pedestrian` 且把远车横向膨胀成宽扁重影，`Ours` 则清晰还原出橄榄黄 `motorcycle`（顶部带少量红色骑手体素）及车道中央紧凑的蓝色对向来车。

## 实验结论与证据

### 设置与指标

- **评测数据集与协议（Section 4.1 & Appendix A.3）**：在 **Occ3D-nuScenes**（`700` 个训练场景 / `28,130` 帧样本用于无标注离线构造监督，`150` 个验证场景的人工三维占据真值**仅用于评估**）上开展零样本评测。严格遵循官方相机可见性掩码（Camera visibility mask）内评估协议：（1）**几何 IoU（`Geom. IoU`）**：所有非空占据体素的二值交并比；（2）**15 类语义 `mIoU`**：与 `OccNeRF`、`AGO`、`ShelfOcc` 等前作一致，排除语义定义含糊的 `others` 与 `other flat` 后对 15 个标准类别求平均（原报 17 类的方法均由其公布逐类 IoU 在相同 15 类上精确重算，表中标 `*`）；（3）两个诊断子集指标——8 个可移动类均值 **`Dynamic`**（`pedestrian` + `bicycle, bus, car, construction vehicle, motorcycle, trailer, truck`）与 3 个最稀有长尾类均值 **`Tail`**（`bicycle, motorcycle, traffic cone`）。

### 主要结果与比较

| 评测分组与原表位置 | 方法与输入模态（骨干 / 3D 标注） | 核心占据指标（%）与 RTX 4090 帧率 | 比较条件与边界 |
| --- | --- | ---: | --- |
| 类别依赖语义监督参考（Table 1 上半，纯相机 C） | AGO（R101, 无框）/ ShelfOcc-STCOcc（R50, 无框）/ LOcc-BEVDet（R50, **用 3D 框**） | Geom. IoU：`--` / `56.14` / `--`；mIoU：`21.39` / `22.87` / `23.00*`；FPS：`--` / `--` / `10.14` | 训练期均预先用开放词汇大模型分配离散语义伪标签，在纯相机下语义路面类占优 |
| 类别无关特征监督基线（Table 1 下半，纯相机 C） | POP-3D†（R101, 无框）/ LangOcc（R50, 无框）/ GaussTR（2×VFM, 无框）/ ShelfGaussian C（2×VFM, **用 3D 框**） | Geom. IoU：`--` / `51.59` / `44.54` / `63.25`；mIoU：`9.31*` / `12.04*` / `13.89*` / `21.58*`；FPS：`--` / `3.21` / `0.43` / `0.62` | 无 3D 框的纯相机类别无关前作最高仅 `13.89%` mIoU（`GaussTR`，`0.43 FPS`） |
| **本文类别无关监督（纯相机 C，Table 1 & Table B2）** | **Ours-BEVDet** / **Ours-TPVFormer**（均 R50，$256\times 704$，**无 3D 标注**） | Geom. IoU：**`54.51`** / **`55.99`**；mIoU：**`18.10`** / **`19.10`**；FPS：**`6.28`** / **`7.15`** | 超越全部无框类别无关纯相机基线逾 **`+4.2`–`+5.2` 点**，仅低于用了双 VFM + 3D 框的 `ShelfGaussian C` |
| 类别无关特征监督对比（Table 1 下半，相机+激光雷达 C+L） | ShelfGaussian C+L（2×VFM，$378\times 672$，**用 3D 框**）vs **Ours-ALOcc-3D** / **Ours-DAOcc**（均 R50，$256\times 704$，**无 3D 标注**） | Geom. IoU：`69.24` vs **`74.72`** / `72.45`；mIoU：`24.34*` vs `24.93` / **`28.78`**；FPS：`0.57` vs `4.16` / **`11.24`** | `Ours-DAOcc` 在零 3D 标注与轻量 R50 下反超 `ShelfGaussian C+L` **`+4.44` mIoU**（速度 **`19.7×`**），亦高于所有类别依赖基线 |
| 跨四款网络架构一致性验证（Figure 4 & Appendix Table B2） | 单帧 `Single` $\to$ 朴素聚合 `Naive` $\to$ **本文 `Ours`**（BEVDet / TPVFormer / ALOcc-3D / DAOcc） | 总 mIoU：`14.36->15.88->`**`18.10`** / `14.45->16.47->`**`19.10`** / `18.03->21.37->`**`24.93`** / `19.59->24.70->`**`28.78`**；Tail mIoU：`2.44->1.49->`**`5.82`** / `4.00->2.64->`**`6.78`** / `2.85->1.80->`**`6.87`** / `10.20->6.67->`**`13.85`** | 朴素聚合在四款网络上全部令 `Tail` 恶化；本文在四款网络上一致逆转退化（较朴素聚合 `Dynamic +3.89~+7.05`、`Tail +4.13~+7.18`） |
| 模块解耦与超可加协同消融（Table 2，DAOcc） | 朴素聚合 vs 仅 `+FMC` vs 仅 `+HRW` vs **`+FMC + HRW`（本文）** | Dynamic：`15.92` vs `20.31 (+4.39)` vs `18.31 (+2.39)` vs **`22.97 (+7.05)`**；Tail：`6.67` vs `6.69 (+0.02)` vs `12.52 (+5.85)` vs **`13.85 (+7.18)`**；mIoU：`24.70` vs `27.14 (+2.44)` vs `26.08 (+1.38)` vs **`28.78 (+4.08)`** | 联合增益在三项指标上**全部大于两模块单独增益之和**（`4.08 > 2.44 + 1.38`），证实先消除动态错位重影能让稀有特征重加权更精准发力 |
| 运动处理策略靶标与预测几何对比（Table 4 & Appendix Table B1） | 单帧 / 朴素聚合 / `ShelfOcc` 语义掩码滤除 / **`FMC`（本文）** / 真值 3D 框上界（Oracle） | 训练集运动区域（$\ge 1\text{ m/s}$）几何靶标 IoU：`16.42` / `40.81` / `44.70` / **`55.08`** / `58.29`（精确率 P：`99.28` / `56.79` / `80.06` / **`91.16`** / `93.11`）；验证集网络预测运动区域几何 IoU：`28.38` / `52.80` / `--` / **`70.70`** / `--` | 全量 `28,130` 样本统计：`FMC` 无需类别或框即弥合距真值框上界 `81.6%`（约 `82%`）的差距，并将验证集运动目标预测几何 IoU 推高 **`+17.90` 点** |

### 消融与证据边界

- **分层原型对单层平坦原型的决定性优势与超参敏感度（Table 3 & Appendix Tables B3–B5）**：在已启用 `FMC` 的 `DAOcc` 上（Uniform 基线 `Tail = 6.69%`, `mIoU = 27.14%`），单层 `100` 原型与 `1,000` 原型平坦重加权（$\lambda = 1$）仅将 `Tail` 提至 `8.82%` 与 `9.25%`（查看 Table B3 逐类明细，`Flat 1000` 的 `bicycle` 与 `motorcycle` 仅恢复到 `6.83%` 与 `10.45%`），而同样总计 `1,000` 个叶原型的 `100 × 10` 分层 `HRW` 将 `Tail` 大幅推高至 **`13.85%`**（`bicycle 10.77%`、`motorcycle 18.62%`、`traffic cone 12.15%`）。超参数扫描进一步明确了适用边界：（1）细层强度 $\lambda_{\mathrm{f}}$ 是主驱动力（仅开粗层 $\lambda_{\mathrm{f}}=0$ 时 `Tail` 仅升 `+0.83` 点，而固定 $\lambda_{\mathrm{f}}=2$ 时 $\lambda_{\mathrm{c}} \in \{0, 0.5, 1\}$ 总 `mIoU` 稳定在 `28.40%–28.78%`，Table B4）；（2）细原型数翻倍至 $K_{\mathrm{f}}=20$ 依然稳健（`Tail 14.17%`, `mIoU 28.26%`），但粗簇数 $K_{\mathrm{c}}$ 改为 `50` 或 `200` 且**不重新调节 $(\lambda_{\mathrm{c}}, \lambda_{\mathrm{f}})$** 时，总 `mIoU` 会回落至 `26.87%` 与 `26.95%`（Table B5），提示迁移至特征多样性差异较大的新数据集时应校核粗聚类簇数 $K_{\mathrm{c}}$。
- **纯相机静态路面类与实验方差边界**：需要客观对比的是，在**纯相机（Camera-only）**模态下，`Ours-TPVFormer`（`19.10%` mIoU）虽大幅领先同类无框类别无关方法，但在可行驶路面（`59.27%`）与人行道（`29.94%`）等大面积静态背景类上仍明显低于预先用视觉语言大模型赋离散语义伪标签的类别依赖方法（如 `AGO` 路面 `71.48%`、`ShelfOcc-STCOcc` 总 `mIoU 22.87%`，Table 1）。此外，论文未汇报多次独立随机种子训练的均值与标准差，跨四种截然不同网络架构的一致正增益（`+2.22` 至 `+4.08` mIoU）是支撑其方法稳健性的主要证据。

## 应用场景与启发

对于拥有大规模无标注实车路测回传数据（含环视相机与激光雷达）的自动驾驶团队，本文提供了一套**几乎零部署改造成本的自监督三维表征生产线**：

- **离线榨干重型基础模型算力，线上保持纯轻量网络实时推理**：离线阶段可以尽情调用高分辨率 `DINOv2`（$882\times 1568$）、地面分割 `TerraSeg`、双向场景流 `DeltaFlow` 以及未来后视帧（`+1.9 s`）构造高纯净度的 `40` 帧稠密体素靶标与 `HRW` 权重；而一旦靶标落盘，线上部署的学生网络既不需要修改骨干算子，也不需要在车端挂载任何视觉/语言基础模型，仅靠一个 `ResNet-50 + SECOND` 的轻量 `DAOcc` 就能以 `11.24 FPS`（FP32，若做半精度/TensorRT 量化还有进一步提速空间）输出可随时更换查询词的 `256` 维开放词汇占据场。
- **细粒度自由文本三维体素检索及其对开放集罕见物感知的参考边界（Appendix C.3 Figure C3）**：除标准 15 类占据分割外，作者在 Appendix Figure C3 展示了 `Ours-DAOcc` 对训练与标准评测词表之外的细粒度自由文本查询——包括具体车型（`"jeep"`, `"hatchback"`）、颜色材质属性组合（`"silver sedan"`, `"white trailer"`）以及建筑局部构件（`"glass door"`, `"brick facade"`）——均能在三维体素空间定位出高余弦相似度响应。这种不绑定封闭词表的连续三维特征场可为开放集罕见物体检索与长尾场景挖掘提供有价值的邻域表征参考；但阅读时必须严守任务与证据边界：**本文主任务是给定查询文本的开放词汇三维语义占据预测，并未设计无文本提示的未知物离群打分函数，也未在 [STU](../stu-road-anomaly-dataset/)、`KnUT` 等道路未知障碍物异常分割基准上评测点级或实例级 `FPR@95` 与 `AUPRC`（`AP`）**，不能将其自由文本检索演示直接等同于已验证的道路未知异常障碍物报警能力。

## 局限与阅读风险

- **高速目标长时多跳流传播的累积误差与失配丢弃（Section 5）**：作者明确指出，`FMC` 依靠相邻 `10 Hz` 扫描间的场景流做最多 `20` 跳的 $k$-NN 逆距离插值；当目标车速极快、点云极度稀疏或中途被大型车辆遮挡数帧时，传播查询点可能超出 `1 m` 邻域半径 $r$ 而被防漂移规则直接丢弃（表现为召回损失），或在连续多跳插值中累积位置偏移。
- **依赖 `Talk2DINO` 跨模态映射导致的细粒度静态路面混淆（Section 5 & Appendix C.2 Figure C2）**：由于视觉教师采用的是无语言监督的 `DINOv2` 而非原生图文对齐模型，推理期完全依赖外部桥接器 `Talk2DINO` 将文本嵌入投射回 `DINOv2` PCA 子空间；作者在正文中指出并在 Appendix Figure C2 全景俯视图中直观展示了其在 `sidewalk`（人行道）与 `terrain`（草地/地形）之间仍存在明显语义混淆，这也是其道路相关静态类别 IoU 低于显式伪标签方法的核心原因。
- **训练期必须配备多帧激光雷达序列，且当前仅在单一数据集验证**：即便最终训练的是纯相机学生网络（`Ours-BEVDet` / `Ours-TPVFormer`），离线构造监督阶段仍然必须依赖时间同步的多帧激光雷达扫描序列运行 `TerraSeg` 与 `DeltaFlow`；同时全文实验仅在 `Occ3D-nuScenes` 单一基准（`0.4 m` 体素网格）上完成，尚未在激光雷达线束分布不同的 `Waymo` 或更细粒度体素（如 `0.2 m`）上检验 `FMC` 插值半径 $r=1\text{ m}$ 与 `HRW` 粗簇数 $K_{\mathrm{c}}=100$ 的跨传感器迁移性。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-24`）**：论文 `arXiv:2612.30791v1`（含正文与完整补充材料 Appendices A–C）已公开，但论文中未附官方代码仓库或预计算靶标下载链接；好在其依赖的全部上游预训练组件——`Occ3D-nuScenes` 数据集、`DINOv2 ViT-B/14 with registers`、[Talk2DINO](https://github.com/lorebianchi98/Talk2DINO)、`TerraSeg`、`SynFlow / DeltaFlow` 以及 `BEVDet / TPVFormer / ALOcc / DAOcc` 学生网络实现——均为公开开源资产，具备独立复现离线靶标生成流水线的前置条件。
- **最小实验**：无需先跑满全量 `700` 个场景与 4 款网络，可在 `nuScenes` 官方 `mini` 或抽样 `100` 个含丰富动态车流与两轮车的训练场景上独立复现 **`FMC` 靶标构造 + `HRW` 两级球面聚类脚本**：按论文超参数（`10 Hz` 40 帧、$\tau = 0.05\text{ m}, k = 3, r = 1\text{ m}$；$K_{\mathrm{c}}=100, K_{\mathrm{f}}=10, \lambda_{\mathrm{c}}=0.5, \lambda_{\mathrm{f}}=2$）生成离线靶标，先零训练成本直接复核 Table 4 / Table B1 的**运动目标区域（速度 $\ge 1\text{ m/s}$）几何靶标精确率 `P`、召回率 `R` 与 `IoU`**，再训练单个 `DAOcc` 学生网络 12 个 epoch，对比朴素聚合、单层 `1,000` 原型平坦加权与两级 `HRW` 在留出验证场景上的 `Dynamic` 与 `Tail` mIoU。
- **成功信号**：在无需任何 3D 框或语义掩码的前提下，离线生成的运动区域几何靶标精确率较朴素聚合提升 **`30` 个百分点以上**（从 `< 60%` 升至 `> 88%`）且召回率损失不超过 `3` 个百分点；同配置学生网络训练后，两级 `HRW` 的长尾三类 `Tail mIoU` 较朴素聚合翻倍且高于单层 `1,000` 原型平坦重加权至少 **`3` 个百分点**。
- **停止/转向条件**：若在高速场景（如目标车速 `> 15 m/s`，相邻 `10 Hz` 帧位移超 `1.5 m`）或更稀疏的雷达点云上观察到大量远帧动态点在多跳传播中途因落空 `1 m` 邻域而被提前丢弃、导致运动目标靶标召回率跌破 `45%`，则应停止固定静态半径 $r=1\text{ m}$ 的逐跳局部近邻插值，转向按首跳流速度幅值自适应放大搜索半径 $r(\lVert\mathbf{u}\rVert)$ 或引入多帧连续流轨迹平滑器（如 `TeFlow`）。

### 来源与核验记录

- **依据版本与核验日期**：严格依据 `arXiv:2612.30791v1`（`2026-12-18` 提交，共 16 页，含正文 Sections 1–5 与补充材料 Sections A–C），实际核验日期 `2026-12-24`。
- **核心公式、表格与图片位置**：方法公式逐项核对自编译后 PDF 的 Section 3.1–3.3 Eq. (1)–(7) 及 Appendix A.3 Eq. (A1)；全部定量结果与逐类明细逐项核对自编译后 PDF 的正文 Table 1（Occ3D-nuScenes 零样本主对比与 FPS）、Table 2（`FMC` 与 `HRW` 正交消融）、Table 3（分层 vs 平坦原型对比）、Table 4（运动目标区域靶标与预测几何 P/R/IoU）、Figure 1、Figure 3、Figure 4，以及补充材料 Table A1（38 条文本查询词表）、Table B1（对比 `ShelfOcc` 语义掩码与真值 3D 框 Oracle）、Table B2–B3（跨四款架构与消融的 15 类逐类 IoU）、Table B4–B5（$\lambda_{\mathrm{c}}, \lambda_{\mathrm{f}}$ 与 $K_{\mathrm{c}}, K_{\mathrm{f}}$ 敏感度）和 Figure C1–C3；已亲自打开并核对 `public/assets/papers/fmc-hrw-open-vocabulary-occupancy-figure-1.png`（对应编译后 PDF 原文 Figure 2）与 `figure-2.png`（对应编译后 PDF 原文 Figure 5）的全部数值、颜色图例与虚线标注框。
- **相关工作一手入口**：POP-3D（Vobecky et al.，NeurIPS 2023，[arXiv:2401.09413](https://arxiv.org/abs/2401.09413)）、LangOcc（Boeder et al.，3DV 2025，[DOI:10.1109/3DV66043.2025.00024](https://doi.org/10.1109/3DV66043.2025.00024)）、ShelfGaussian（Zhao et al.，CVPR 2026 Findings，[arXiv:2512.03370](https://arxiv.org/abs/2512.03370)）、ShelfOcc（Boeder et al.，CVPR 2026，[CVF OpenAccess](https://openaccess.thecvf.com/content/CVPR2026/html/Boeder_ShelfOcc_Native_3D_Supervision_beyond_LiDAR_for_Vision-Based_Occupancy_Estimation_CVPR_2026_paper.html)）、LOcc（Yu et al.，ICCV 2025，[arXiv:2411.16072](https://arxiv.org/abs/2411.16072)）、Talk2DINO（Barsellotti et al.，ICCV 2025，[arXiv:2411.19331](https://arxiv.org/abs/2411.19331)）、SynFlow（Zhang et al.，ECCV 2026，[arXiv:2604.09411](https://arxiv.org/abs/2604.09411)）、ALOcc（Chen et al.，ICCV 2025，[arXiv:2411.07725](https://arxiv.org/abs/2411.07725)），以及本站关联报告 [RayLift](../raylift-multi-feature-occupancy-lifting/)、[SelectOccFlow](../selectoccflow-occupancy-scene-flow/) 与 [STU](../stu-road-anomaly-dataset/)。
- **未执行部分**：因论文暂未附官方开源代码链接，本次未在本地运行 `Occ3D-nuScenes` 离线场景流传播与学生网络重训实验。
