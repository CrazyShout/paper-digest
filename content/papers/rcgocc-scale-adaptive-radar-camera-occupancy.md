---
{
  "id": "rcgocc-scale-adaptive-radar-camera-occupancy",
  "tag": "radar-occupancy-representation",
  "tags": [
    "radar-occupancy-representation",
    "dynamic-scene-representation"
  ],
  "title": "RCGOcc: Scale-Adaptive Gaussian Splatting for Radar-Camera 3D Occupancy Prediction",
  "source": "AAAI 2027 (Accepted) | arXiv:2612.21626v1 (2026-12-14) | https://arxiv.org/abs/2612.21626",
  "authors": [
    "Geunju Baek",
    "Geonho Bang",
    "Dongyoung Lee",
    "Eunho Lee",
    "Wonjun Jeong",
    "Jun Won Choi"
  ],
  "affiliations": [
    "Seoul National University"
  ],
  "comment": "针对雷达—相机三维语义占据中固定基元按占据体积而非物体几何尺度分配、且历史特征难以紧凑对齐动态目标的问题，提出尺度感知高斯分裂（SGS）、由粗到细多尺度泼溅（MSS）与运动对齐分组时序合并（GTM）。论文已被 AAAI 2027 录用（正式论文集链接与代码暂未公开），在环视 4D 成像雷达基准 OmniHD-Scenes 测试集上以 7.4 FPS 取得 38.4 SC IoU 与 25.8 mIoU，在常规毫米波雷达 Occ3D-nuScenes 验证集上取得 47.0 mIoU。"
}
---

## 一句话定位

现有雷达—相机三维语义占据方法大多沿用稠密体素或鸟瞰图（BEV）时序融合，计算与显存开销随空间分辨率和历史帧数增长，且缺乏针对动态目标的显式运动补偿；而新兴三维高斯占据表征则普遍使用固定数量基元或按占据置信度均匀分配容量，导致体积小但几何边界精细的行人、骑行者获得的基元不足。`RCGOcc` 在 4 层解码器中结合三项机制重塑雷达—相机高斯占据表征：**尺度感知高斯分裂（SGS）**将泼溅体素按目标尺度划分为小前景、大前景和背景三组，仅对前景主贡献高斯执行偏向小目标的差异化分裂（$K_s \ge K_l$）；**多尺度泼溅（MSS）**沿粗到细体素分辨率迭代执行 SGS 与非活跃高斯剪枝，并通过三维稀疏卷积融合跨层特征；**分组时序合并（GTM）**利用自车运动与预测高斯二维速度对齐过去 8 帧高斯，在同尺度组体素内按特征余弦与 Bhattacharyya 空间重叠度将历史高斯从平均 `36,879` 个合并压缩至 `7,514–7,757` 个。在环视 4D 成像雷达基准 `OmniHD-Scenes` 测试集上，`RCGOcc` 以 `7.4 FPS`（单张 RTX 4090）取得 `38.4 SC IoU` 与 `25.8 mIoU`，较此前最高雷达—相机方法 `Doracamom` 分别提高 `+4.4` 与 `+4.0` 个百分点（雨夜场景领先 `+3.8 mIoU`）；在常规毫米波雷达 `Occ3D-nuScenes` 验证集（使用官方相机可见性掩码评测）上取得 `47.0 mIoU` 与 `76.5 IoU`。论文已被 AAAI 2027 录用，代码与模型权重截至核验日尚未公开。

## 论文要解决的问题

### 问题与假设

任务输入为环视多相机图像（`6` 路）与环视雷达点云（`OmniHD-Scenes` 为 `6` 颗含俯仰角、多普勒速度、功率与信噪比的 4D 成像雷达；`Occ3D-nuScenes` 为 `5` 颗无俯仰角的常规毫米波雷达），输出为当前时刻自车周围三维体素网格（分别为 $240\times160\times16$ @ `0.5 m` 与 $200\times200\times16$ @ `0.4 m`）的几何占据状态及语义类别标签。该任务输出的是当前时刻三维空间占据，不包含未来时间轴预测或下游规划控制闭环。

作者针对现有两类技术路线的结构性矛盾展开设计：

- **空间容量分配与几何细节需求错位**：稠密体素方法在大面积自由空间上消耗算力；现有三维高斯或稀疏查询占据方法虽然压缩了自由空间开销，但通常维持固定基元总数或仅按占据不透明度筛选。大面积道路、植被占据大量体素却结构平缓，而行人、自行车占据体积小却边界曲率变化快，按体积或统一分裂数分配基元会稀释紧凑动态目标的局部表达能力。
- **时序记忆规模与动态目标对齐难以兼顾**：稠密 BEV/体素历史卷积极易随历史长度膨胀且对运动物体仅做隐式融合，部分遮挡或移动车辆容易产生历史拖影；若像流式稀疏高斯方法那样仅保留少量高不透明度查询并施加距离间隔，又会丢失被短暂遮挡的背景与周边结构。论文由此假设：按语义物理尺度先验（小前景 / 大前景 / 背景）引导高斯分裂和跨帧分组归并，配合雷达多普勒与三维框速度监督的高斯级运动补偿，可在压缩约八成历史基元的同时保留全场景上下文。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| Doracamom（Zheng et al., IEEE TCSVT 2026，[DOI:10.1109/TCSVT.2026.3657111](https://doi.org/10.1109/TCSVT.2026.3657111)，[arXiv:2501.15394](https://arxiv.org/abs/2501.15394)） | 用 4D 雷达几何先验与图像语义初始化粗体素查询，经并行 BEV 与体素双分支时序编码器及跨模态交互联合预测 3D 检测与当前语义占据。 | Doracamom 在稠密 BEV/体素空间累积历史特征且无显式目标速度对齐，在 OmniHD-Scenes 上帧率仅 `4.2 FPS`；RCGOcc 改用尺度自适应三维高斯与速度对齐分组时序合并，在同骨干同分辨率下将测试集 mIoU 从 `21.8` 提升至 `25.8`、速度提至 `7.4 FPS`。 |
| MetaOcc（Yang et al., 2025，[arXiv:2501.15384](https://arxiv.org/abs/2501.15384)） | 面向环视 4D 雷达与相机设计雷达高度自注意力（Radar Height Self-Attention）及分层多尺度时空稠密融合，并支持开放集伪标签半监督训练。 | MetaOcc 聚焦特征融合与半监督标签扩充，底层仍为稠密多尺度体素状态；RCGOcc 在全监督协议下将空间表征替换为粗到细分裂的三维高斯集合，在 OmniHD-Scenes 全量测试集（`25.8` vs `21.7 mIoU`）与雨夜子集（`24.1` vs `20.6 mIoU`）均取得更高精度。 |
| GaussianFormer-2（Huang et al., CVPR 2025，[DOI:10.1109/CVPR52734.2025.02559](https://doi.org/10.1109/CVPR52734.2025.02559)）与 S2GO（Park et al., ICLR 2026，[arXiv:2506.05473](https://arxiv.org/abs/2506.05473)） | GaussianFormer-2 以固定数量三维高斯的概率乘法叠加建模纯视觉占据；S2GO 在线传播少量稀疏查询并解码为语义高斯以加速流式推理。 | 二者均为纯视觉方法，且每层使用固定基元数或仅靠 Top-$k$ 高不透明度筛选历史信息（本文 Table 5 复现 Top-$k$ 保留 `256` 高斯时 mIoU 下降 `0.8`）；RCGOcc 引入雷达—相机双模态可变形交叉注意力，按物体尺度动态分裂前景高斯并在尺度组内归并 8 帧历史高斯。 |
| REOcc（Song et al., IROS 2025，[DOI:10.1109/IROS60139.2025.11246246](https://doi.org/10.1109/IROS60139.2025.11246246)，[arXiv:2511.06666](https://arxiv.org/abs/2511.06666)）与 TEOcc（Lin et al., ECAI 2024，[DOI:10.3233/FAIA240480](https://doi.org/10.3233/FAIA240480)） | REOcc 用雷达增密器与放大器强化常规稀疏雷达特征；TEOcc 在训练期引入长短期时序增强解码分支（推理期移除）。 | REOcc 与 TEOcc 均基于常规稠密网格处理 `Occ3D-nuScenes` 稀疏雷达；RCGOcc 在推理期保留紧凑的运动对齐高斯记忆库，在相同 ResNet-50（$256\times704$）设定下将 `Occ3D-nuScenes` mIoU 从 TEOcc 的 `42.9`、REOcc 的 `45.3` 推高至 `47.0`。 |

## 方法和系统设计

### 输入输出与流程

围绕 `Method` 与补充材料 `Sections S1–S4`，单帧前向传播按以下数据流运行：

- **双模态特征编码与高斯初始化**：`N=6` 路环视图像经 `ResNet-50 + FPN` 提取多尺度视觉特征 $\{\mathbf{F}^{\mathrm{img}}_s\}_{s=1}^S$（$\mathbf{F}^{\mathrm{img}}_s \in \mathbb{R}^{N \times C_I \times H_s \times W_s}$）；环视雷达点云（在 OmniHD-Scenes 中包含三维坐标、多普勒速度、功率与信噪比 SNR）经基于柱体（pillar）的雷达编码器提取 BEV 特征后提升为三维雷达体素特征图 $\mathbf{F}^{\mathrm{rad}} \in \mathbb{R}^{C_R \times X \times Y \times Z}$。场景状态初始化为 $N_g$ 个可学习三维高斯 $\mathcal{G} = \{G_j\}_{j=1}^{N_g}$（OmniHD-Scenes 设 `9,600` 个，Occ3D-nuScenes 设 `10,000` 个），每个高斯 $G_j = (\boldsymbol{\mu}_j, \mathbf{s}_j, \mathbf{r}_j, \alpha_j, \mathbf{f}_j, \mathbf{v}_j)$ 包含三维均值 $\boldsymbol{\mu}_j \in \mathbb{R}^3$、尺度 $\mathbf{s}_j \in \mathbb{R}^3$、旋转四元数 $\mathbf{r}_j \in \mathbb{R}^4$、不透明度对数几率 $\alpha_j \in \mathbb{R}$、特征向量 $\mathbf{f}_j \in \mathbb{R}^D$ 以及水平二维速度 $\mathbf{v}_j \in \mathbb{R}^2$。
- **高斯编码器层内更新（Gaussian Encoder，Section S3 & Figure S1）**：在 $L=4$ 层解码器的第 $l$ 层，每个高斯先从 $\mathbf{f}_j^{(l)}$ 预测 $P$ 个三维采样偏移（9 头、每头 1 点，Eq. 1），分别投影至雷达体素网格（三线性插值）与有效相机多尺度特征图（跨视角平均）执行模态专用可变形交叉注意力（Eq. 2），再以当前高斯为 Query、GTM 输出的合并历史高斯集合为 Key/Value 执行时序交叉注意力。随后按均值将高斯量化到体素网格，经三维子流形稀疏卷积（3D submanifold sparse convolution）聚合邻域高斯特征，并用 MLP 残差更新均值、尺度、旋转、不透明度与速度。
- **尺度感知高斯分裂（SGS）与多尺度泼溅（MSS）**：每层更新后的高斯泼溅到分辨率逐层细化的体素网格 $X_l \times Y_l \times Z_l$（OmniHD-Scenes 四层体素尺寸为 `[4, 2, 1, 1] m`，Occ3D-nuScenes 为 `[3.2, 1.6, 0.8, 0.8] m`），渲染出类别无关占据概率 $o^{(l)}(\mathbf{x})$ 与活跃体素特征 $\mathbf{V}^{(l)}(\mathbf{x})$。轻量级尺度分组头将占据体素分为**小前景（Small FG）**、**大前景（Large FG）**或**背景（Background）**。对于前景体素，挑出加权贡献最大的主导父高斯 $j^\star(\mathbf{x})$（被多个体素选中时投票决定组别，且每个父高斯单层最多分裂一次），按组别生成 $K \in \{K_s, K_l\}$ 个子高斯（四层配置 $K_l=[2,3,5,5]$、$K_s=[2,4,6,6]$）：子高斯继承父节点速度，尺度缩小为 $\mathbf{s}_{j^\star}/\sqrt{K}$（使协方差缩小 $K$ 倍），均值、旋转、不透明度与特征由 MLP 预测残差后并入高斯集合；背景高斯不分裂。进入下一层前，在所有占据体素（$o^{(l)}(\mathbf{x}) > \tau_o=0.3$）上贡献均低于 $\tau_a=0.3$ 的非活跃高斯被剪枝。4 层结束后，各层稀疏体素特征 $\{\mathbf{V}^{(l)}\}_{l=1}^4$ 对齐投射到最细泼溅网格上求和取并集，经两层子流形稀疏卷积与步长为 2 的稀疏转置卷积上采样至目标占据网格（Section S4 & Figure S2），由轻量占据头输出最终体素占据与语义类别。
- **分组时序合并（GTM）**：第 4 层输出的最终高斯再过一次尺度分组头（不再分裂），连同组标签存入容量为 $N_f=8$ 帧的先进先出（FIFO）队列。读取历史帧时，先利用自车位姿变换与各高斯自身预测速度 $\mathbf{v}_j$ 将历史高斯对齐到当前帧坐标系，再在每个尺度组内部独立按 `2.0 m` 分辨率体素化；每个体素选不透明度最高的高斯作代表元 $G_r$，将同体素内综合亲和度 $A_{jr} > \tau_m=0.3$ 的冗余高斯按矩匹配公式合并进 $G_r$，最后经稀疏卷积与参数残差微调后供当前帧各解码层做时序交叉注意力。

以雨夜十字路口被灌木半遮挡的慢速轿车与旁侧骑行者为例：第 1–2 层在 `4 m -> 2 m` 粗网格上借雷达直接测距快速锁定占据区域；SGS 对骑行者父高斯每层分裂出 `4–6` 个细粒度子高斯刻画轮廓、对轿车分裂 `3–5` 个子高斯、对大面积路面与灌木不分裂以节省算力；当轿车驶入灌木遮挡区导致当前帧视觉特征缺失时，GTM 将前 `8` 帧经速度补偿推演过来的轿车高斯合并保留下来，补齐被遮挡车身。

### 关键公式与直觉

**概率高斯泼溅与主导父高斯选择（Eq. 3–7）**：设高斯 $G_j$ 由旋转矩阵 $\mathbf{R}_j$ 与尺度对角阵 $\mathbf{S}_j=\operatorname{diag}(\mathbf{s}_j)$ 构成协方差 $\boldsymbol{\Sigma}_j = \mathbf{R}_j \mathbf{S}_j \mathbf{S}_j^\top \mathbf{R}_j^\top$（Eq. 3），其在体素中心 $\mathbf{x}$ 处的空间核权重为 $g_j(\mathbf{x}) = \exp\bigl(-\tfrac{1}{2}(\mathbf{x}-\boldsymbol{\mu}_j)^\top \boldsymbol{\Sigma}_j^{-1}(\mathbf{x}-\boldsymbol{\mu}_j)\bigr)$（Eq. 4）。类别无关占据概率与局部特征渲染分别为（Eq. 5–7）：

$$
o(\mathbf{x}) = 1 - \prod_{j=1}^{N_g}\bigl(1 - \sigma(\alpha_j)g_j(\mathbf{x})\bigr), \qquad \mathbf{V}(\mathbf{x}) = \sum_{j \in \mathcal{A}(\mathbf{x})} g_j(\mathbf{x})\mathbf{f}_j, \qquad j^\star(\mathbf{x}) = \arg\max_{j} \, \sigma(\alpha_j)g_j(\mathbf{x})
$$

其中 $\sigma(\cdot)$ 为 Sigmoid 函数，$\mathcal{A}(\mathbf{x}) = \{j \mid \sigma(\alpha_j)g_j(\mathbf{x}) \ge \tau_a\}$ 为局部活跃高斯集。$o(\mathbf{x})$ 采用独立占据事件的概率求并形式，使任意一个高置信度邻近高斯即可点亮该体素的占据状态；而 $j^\star(\mathbf{x})$ 仅挑选对该前景体素占据贡献最大的单一父高斯做尺度分裂，配合多体素投票避免了同一表面重叠高斯重复爆炸式增殖。

**GTM 特征—几何双重亲和度与分布保持协方差合并（Eq. 9–10）**：在同尺度组、同一 `2.0 m` 历史归并体素内，候选高斯 $G_j$ 与最高不透明度代表元 $G_r$ 的合并亲和度定义为（Eq. 9）：

$$
A_{jr} = \frac{1}{2}\left(\max\bigl(0, \cos(\mathbf{f}_j, \mathbf{f}_r)\bigr) + \exp\bigl(-D_B(G_j, G_r)\bigr)\right)
$$

其中第一项为截断非负的特征余弦相似度 $s_{jr}^f$，第二项为两个三维高斯分布之间的 Bhattacharyya 系数 $s_{jr}^g$（度量空间位置与椭球形状重叠度）。对所有满足 $A_{jr} > \tau_m$ 的归并集合 $\mathcal{M}$，以归一化不透明度 $w_j = \sigma(\alpha_j) / \sum_{k \in \mathcal{M}} \sigma(\alpha_k)$ 加权平均均值 $\bar{\boldsymbol{\mu}}$、特征与速度后，合并后的代表协方差与不透明度更新为（Eq. 10 及正文紧随定义）：

$$
\bar{\boldsymbol{\Sigma}} = \sum_{j \in \mathcal{M}} w_j \left(\boldsymbol{\Sigma}_j + \mathbf{d}_j \mathbf{d}_j^\top\right), \qquad \mathbf{d}_j = \boldsymbol{\mu}_j - \bar{\boldsymbol{\mu}}, \qquad \bar{\alpha} = \operatorname{logit}\!\left(1 - \prod_{j \in \mathcal{M}}\bigl(1 - \sigma(\alpha_j)\bigr)\right)
$$

外积修正项 $\mathbf{d}_j \mathbf{d}_j^\top$ 是二阶矩匹配的关键：若几个中心略微错开的相邻高斯合并为一个代表高斯，仅对 $\boldsymbol{\Sigma}_j$ 做加权平均会低估合并后覆盖的空间跨度，加上均值偏差外积后才能准确包络原有多帧高斯的真实空间分布，再经特征值分解还原为代表尺度与旋转。注意该合并完全在预测尺度组内部独立执行，防止大面积路面或背景高斯吞并紧邻的小型行人高斯。

**多任务联合监督目标（Eq. 11 & Section S2）**：

$$
\mathcal{L} = \mathcal{L}_{\mathrm{occ}} + \sum_{l=1}^{L}\left(\lambda_s \mathcal{L}_{\mathrm{splat}}^{(l)} + \lambda_g \mathcal{L}_{\mathrm{scale}}^{(l)}\right) + \lambda_v \mathcal{L}_{\mathrm{vel}} + \lambda_r \mathcal{L}_{\mathrm{recon}}
$$

其中主占据损失 $\mathcal{L}_{\mathrm{occ}}$ 由权重 `(3, 1, 1)` 的 Focal、交叉熵与 Lovász 损失组成；每层渲染二元交叉熵 $\mathcal{L}_{\mathrm{splat}}^{(l)}$、三分类尺度组交叉熵 $\mathcal{L}_{\mathrm{scale}}^{(l)}$、最终层速度 Smooth L1 损失 $\mathcal{L}_{\mathrm{vel}}$ 与历史合并集当前帧重建损失 $\mathcal{L}_{\mathrm{recon}}$ 的权重设为 $(\lambda_s, \lambda_g, \lambda_v, \lambda_r) = (0.5, 5, 0.1, 0.5)$。

### 训练与推理

- **训练专用监督与信息边界**：训练期除体素语义占据真值外，还使用两类派生监督——一是按语义类别映射并经最大池化下采样到各层分辨率的尺度组标签（Table S1，如多类别混入同一粗体素，按 `Small FG > Large FG > Background` 优先级赋标以保护小目标）；二是从数据集 **3D 边界框标注**派生的体素级目标速度真值（赋给对该体素贡献最大的高斯以监督 $\mathcal{L}_{\mathrm{vel}}$）。此外，GTM 末端的**重建引导微调解码头（Reconstruction Head，对应 $\mathcal{L}_{\mathrm{recon}}$）仅在训练期启用**，用于迫使合并后的历史高斯集与当前帧真实占据保持一致。
- **推理期输入与开销**：推理时移除 GTM 辅助重建解码头（仅保留稀疏卷积参数残差微调后的合并高斯集作时序交叉注意力 Key/Value），不再需要任何 3D 框或语义映射先验，仅输入环视相机图像、环视雷达点云及自车运动位姿即可在线运行。模型采用 AdamW（学习率 $2\times 10^{-4}$，总 batch size `4`），在 `OmniHD-Scenes` 上训练 `24` 个 epoch（消融实验 `16` 个 epoch），在 `Occ3D-nuScenes` 上训练 `36` 个 epoch；推理延迟在单张 NVIDIA RTX 4090 GPU 上实测，但论文未报告训练使用的 GPU 卡数、总训练时长及推理峰值显存。

## 关键图与可视化结果

![原论文 Figure 1：RCGOcc 总体架构（左上 SGS 尺度感知分裂、右上 GTM 运动对齐分组时序合并与下方 MSS 多尺度泼溅主干）](../../assets/papers/rcgocc-scale-adaptive-radar-camera-occupancy-figure-1.png)

阅读原论文 Figure 1（注：源码文件名 `fig2_v3.pdf`，编译后正文编号为 **Figure 1**）可按“下方主干从左到右 $\rightarrow$ 左上 SGS 放大框 $\rightarrow$ 右上 GTM 放大框”的顺序追踪：下方黑框左侧接收多视角图像（`Camera Encoder`）、初始化高斯（`Gaussians Init`）、雷达点云（`Radar Encoder`）以及上一时刻回传的 `Merged Gaussian Set`；蓝色 `Multi-Scale Splatting` 框内串联多层 `Gaussian Encoder + SGS`，上方三个由粗到细的三维网格图标对应 `[4, 2, 1, 1] m` 逐层加密的活跃体素特征，汇总进 `Sparse FPN` 与 `3D Occupancy Head` 输出彩色三维语义占据图。左上橙框展示 `Scale Group Head` 将体素判为橙色 `Large FG`（分裂为较少子高斯）、蓝色 `Small FG`（分裂为更多细小高斯）与灰色 `BG`（不分裂）；右上绿框展示 `Memory Queue`（`T - N ... T - 1`）中的历史高斯先按橙/蓝速度箭头做 `Motion alignment`，再在各自尺度组内由稠密重叠的 `Aligned Gaussian Set` 归并为紧凑的 `Merged Gaussian Set`。

![原论文 Figure 3：OmniHD-Scenes 测试集定性对比、跨解码层高斯演化与 GTM 遮挡补全效果](../../assets/papers/rcgocc-scale-adaptive-radar-camera-occupancy-figure-2.png)

原论文 Figure 3（注：源码文件名 `figure4.pdf`，编译后正文编号为 **Figure 3**）从三个切面直观印证了各模块的作用：

- **子图 (a) 半遮挡区域跨方法对比**：左侧两张相机画面（`Camera`）用红色虚线框放大了路侧绿植灌木后方半遮挡的两辆轿车。右侧俯视占据对比中，`Doracamom` 在红色虚线框内几乎漏掉了灌木后的整车占据（仅剩零星橙色体素），而 `RCGOcc` 借助雷达穿透/测距线索与高斯细化，完整恢复出两辆橙色 `Car` 及旁侧浅紫色 `Manmade` 杆状物，几何轮廓与 `Ground Truth` 高度吻合。
- **子图 (b) SGS + MSS 逐层高斯演化（`Layer 0 -> Layer 3`）**：`Layer 0` 的高斯椭球粗大且在绿植、路面与车辆交界处相互粘连；随着解码推进到 `Layer 1`、`Layer 2` 直至 `Layer 3`，前景橙色车辆与浅紫色人工设施高斯逐步分裂变细，与绿色 `Vegetation` 边界清晰分离。
- **子图 (c) GTM 时序合并对当前帧漏检的补全**：左图 `Gaussian w/o GTM` 显示仅靠当前帧观测时，右侧被遮挡车辆仅剩一小块残缺橙色高斯；中图 `Merged Gaussian` 显示过去帧对齐归并后的历史记忆完整保留了双车椭球簇；右图 `Gaussian w/ GTM` 融合二者后恢复出与真值一致的双车结构。

## 实验结论与证据

### 设置与指标

- **OmniHD-Scenes（环视 4D 成像雷达 + 相机）**：共 `200` 段标注片段、`11,921` 个关键帧（`8,321` 训练 / `3,600` 测试，沿用 MetaOcc 与 Doracamom 划分），覆盖 `6` 相机与 `6` 颗 4D 成像雷达，评测范围 $X \in [-60, 60]\text{ m}$、$Y \in [-40, 40]\text{ m}$、$Z \in [-3, 5]\text{ m}$，体素大小 `0.5 m`（网格 $240\times160\times16$），含 `11` 个非空语义类。图像骨干统一为 FCOS3D 预训练 `ResNet-50`，输入分辨率 $544\times960$。汇报场景补全交并比 `SC IoU`（类别无关非空占据 IoU，越高越好，单位 `%`）与 `11` 类平均交并比 `mIoU`（越高越好，单位 `%`）。
- **Occ3D-nuScenes（常规稀疏毫米波雷达 + 相机）**：`700` 训练场景 / `150` 验证场景，覆盖 `6` 相机与 `5` 颗无俯仰角常规雷达，评测范围 $X, Y \in [-40, 40]\text{ m}$、$Z \in [-1, 5.4]\text{ m}$，体素大小 `0.4 m`（网格 $200\times200\times16$），含 `17` 个非空语义类。沿用 ViewFormer 以 FB-Occ 预训练 `ResNet-50`（$256\times704$）初始化，**仅在官方提供的相机可见性掩码（camera-visibility mask）标记为有效的体素上训练和计算 `IoU` 与 `mIoU`**。所有评测均为固定传感器日志上的离线帧/序列级感知评测，推理 FPS 与延迟均在单张 RTX 4090 上测得。

### 主要结果与比较

| 评测设置与原表位置 | 方法 / 模态与帧设置 | 关键指标（单位：`%`） | 速度与比较边界 |
| --- | --- | ---: | --- |
| OmniHD-Scenes 测试集全量（Table 1） | BEVFormer-T / GaussianFormer-2（纯相机 C） | SC IoU `28.4 / 26.9`，mIoU `16.2 / 14.9` | 同为 ResNet-50（$544\times960$）；GaussianFormer-2 为官方代码重训（`3.1 FPS`） |
| OmniHD-Scenes 测试集全量（Table 1） | GaussianFormer3D / Doracamom-S / MetaOcc-S（C+4D 雷达，单帧） | SC IoU `27.7 / 31.5 / 31.5`，mIoU `17.0 / 19.5 / 20.9` | 单帧跨模态基线；GaussianFormer3D 为 `8.0 FPS`，Doracamom-S 为 `4.8 FPS` |
| OmniHD-Scenes 测试集全量（Table 1） | **RCGOcc-S（本文单帧版，C+4D 雷达）** | SC IoU **`35.1`**，mIoU **`23.0`** | **`8.5 FPS`**；较 Doracamom-S 提升 `+3.6` SC IoU / `+3.5` mIoU，甚至超过多帧 Doracamom |
| OmniHD-Scenes 测试集全量（Table 1） | TEOcc / MetaOcc / Doracamom（C+4D 雷达，多帧） | SC IoU `32.3 / 32.8 / 34.0`，mIoU `17.7 / 21.7 / 21.8` | 同骨干同分辨率；Doracamom 为 `4.2 FPS`（Road obstacle 单类 `7.8` 最高） |
| OmniHD-Scenes 测试集全量（Table 1） | **RCGOcc（本文多帧版，C+4D 雷达，8 帧记忆）** | SC IoU **`38.4`**，mIoU **`25.8`** | **`7.4 FPS`**（较 Doracamom 快 `1.76×`）；11 类中 10 类第一（Ped `7.2->9.8`、Rid `24.3->28.9`、Cyc `4.5->8.1`） |
| OmniHD-Scenes 雨天与夜间测试子集（Table 7） | BEVFormer-T（C）vs Doracamom / MetaOcc（C+R）vs **RCGOcc（C+R）** | SC IoU：`27.1` vs `31.1 / 31.4` vs **`35.7`**；mIoU：`14.9` vs `20.3 / 20.6` vs **`24.1`** | 恶劣光照与降雨下较最强基线 MetaOcc 扩大优势至 `+4.3` SC IoU / `+3.5` mIoU |
| Occ3D-nuScenes 验证集（Table 8 & Table S7） | ViewFormer / COTR / ALOcc（纯相机 C，多帧） | mIoU `41.9 / 44.5 / 45.5`（IoU：`70.0 / 75.0 / --`） | 同为 ResNet-50（$256\times704$）及相机可见性掩码评测 |
| Occ3D-nuScenes 验证集（Table 8 & Table S7–S8） | TEOcc / HyDRa / REOcc vs **RCGOcc（C+常规雷达，多帧）** | mIoU：`42.9 / 44.4 / 45.3` vs **`47.0`**（IoU **`76.5`**） | 较 REOcc 提升 `+1.7` mIoU；摩托车 `32.8->41.1`、行人 `33.0->38.5`；夜间 mIoU **`28.2`**（TEOcc `24.7`、ALOcc `24.5`） |

主表中有两处细节值得注意：第一，在 `OmniHD-Scenes` 上，纯单帧版 `RCGOcc-S`（不含 GTM，mIoU `23.0`、`8.5 FPS`）已经超过所有多帧雷达—相机基线（`Doracamom` `21.8`、`MetaOcc` `21.7`），说明尺度自适应三维高斯泼溅本身的空间表达效率优势非常扎实，并非仅靠堆叠 8 帧历史取胜；第二，唯一未夺冠的细分类别是 `OmniHD-Scenes` 的静态小障碍 `Road obstacle`（`RCGOcc` 为 `6.9%`，略低于 `Doracamom` 的 `7.8%`），查阅补充表 `Table S1` 可见作者将 `road obstacle` 划入了**不执行分裂的 `Background` 组**，这直接解释了为何紧凑动态前景（行人、骑手、自行车）大幅跃升而路面小障碍未同步获益。

### 消融与证据边界

所有消融均在 `OmniHD-Scenes` 测试集上按统一 `16` epoch 训练预算控制变量完成：

- **三模块递进增益（Table 2）**：在扩展了雷达体素可变形交叉注意力的无时序 ViewFormer 基线（`33.1 SC IoU / 20.6 mIoU`）上，加入 `SGS` 先提升 `+1.0 SC IoU / +1.9 mIoU`（至 `34.1 / 22.5`）；加入 `MSS` 再提升 `+0.8 / +0.6`（至 `34.9 / 23.1`）；加入 `GTM` 进一步提升 `+2.4 / +1.9`（至 `37.3 / 25.0`，延长至 `24` epoch 即得主表 `38.4 / 25.8`）。
- **收益并非来自盲目增加高斯数量（Table 3 & Table S2）**：不分裂时固定 `9,600` 个高斯（`20.6 mIoU`，`104.4 ms`）；若对所有非空体素一律分裂（`Non-empty`），高斯数膨胀至 `17,532`、延迟升至 `125.1 ms`，mIoU 仅 `21.7`；仅分裂前景（`FG-only`，`15,772` 高斯）达 `22.2 mIoU`（`116.8 ms`）；而按尺度差异化分裂的 `SGS` 将最终平均高斯数**减少 `14.3%` 至 `13,510` 个**，延迟降至 `114.0 ms`，mIoU 反而升至 `22.5`（行人 IoU 从不分裂的 `3.5%` 翻倍至 `7.3%`）。Table S2 进一步证实在总容量相近时，赋予小前景更多子高斯（$K_l=[2,3,5,5], K_s=[2,4,6,6]$，`23.1 mIoU`）优于大小前景反向分配（`22.8 mIoU`）或四层均匀分裂 `[4,4,4,4]`（`22.7 mIoU`）。
- **GTM 压缩率、运动补偿与雷达物理属性的独立贡献（Table 5–6 & Table S4–S6）**：保留 8 帧历史若完全不合并（`No merge`），历史高斯数高达 `36,879`（延迟 `150.5 ms`，`24.7 mIoU`）；若仿照 S2GO 仅取 Top-$k$ 高不透明度基元（平均 `1,840` 个），mIoU 跌至 `23.9`；不区分尺度组混合归并（`Group-agnostic`，`9,609` 个）亦掉点至 `24.2 mIoU`；唯有本文**分组归并（Group-wise）**在将历史高斯**削减 `79.0%` 至 `7,757` 个**、省时 `17.0 ms`（`133.5 ms`）的同时无损保持 `24.7 mIoU`，叠加零推理开销的训练期重建损失 $\mathcal{L}_{\mathrm{recon}}$ 后升至 `37.3 SC IoU / 25.0 mIoU`（`7,514` 个高斯，`133.4 ms`）。去掉高斯速度运动补偿（仅做自车运动对齐，Table 6）会使 mIoU 从 `25.0` 跌回 `23.2`（`-1.8` 点）；去掉雷达多普勒速度、功率与 SNR 属性（仅留三维点坐标，Table S6）则下降 `1.0 SC IoU / 0.9 mIoU`。
- **证据边界**：论文所有实验均为单次训练点估计，未报告多随机种子均值与标准差；`Occ3D-nuScenes` 沿用相机可见性掩码，未单独量化雷达在相机视线完全遮挡体素（无掩码评测）上的独立穿透收益；论文亦未测试高斯占据输出接入下游规划器后的闭环避障表现。

## 应用场景与启发

`RCGOcc` 对多模态三维场景表征有两点直接可迁移的工程启发：

- **用物理尺度组优先级替代置信度均匀细化**：在任何基于三维高斯或稀疏点集的车载占据网络中，背景路面与建筑天然占据绝大多数非空体素，按置信度分裂或保留基元都会把算力浪费在平坦大表面上。将语义类别预先粗分为小前景、大前景、背景三档，并在粗层下采样标签中贯彻 `Small FG > Large FG > Background` 优先级，只需一个极轻量的三分类头即可把基元预算集中到行人、两轮车等高风险紧凑目标上。值得一提的是，对于像 `Road obstacle`（路面锥桶、散落物）这类静态但体积紧凑的安全关键类别，实际部署时更合理的做法是将其改划入 `Small FG` 而非 `Background`，以赋予精细分裂配额。
- **二阶矩匹配的同尺度流式高斯记忆库**：GTM 的外积协方差合并公式（Eq. 10）与 `1->8` 帧仅增加 `2.4 ms` 延迟的扩展曲线（Table S4）表明，三维高斯不仅适合单帧稀疏渲染，也很适合作为长时序流式感知的紧凑状态容器——前提是合并前必须做目标级运动补偿，且严禁跨尺度组混合归并。若进一步探索雷达多普勒径向速度在**无 3D 边界框标注**场景下对高斯二维速度的自监督约束，有望彻底摆脱训练期对 3D 框速度真值的依赖。

## 局限与阅读风险

- **训练期依赖 3D 边界框速度监督**：GTM 的运动对齐（贡献 `+1.8 mIoU`）依赖高斯速度预测损失 $\mathcal{L}_{\mathrm{vel}}$，而正文明确指出各体素的速度监督标签派生自数据集的 **3D 边界框标注**（Section `Group-wise Temporal Merging`）。这意味着在仅有体素语义占据标签（或激光雷达自动聚合占据伪标签）而无动态目标 3D 跟踪框标注的数据集上，无法直接按原配方训练速度头，雷达多普勒测量仅作为输入特征而未直接构成自监督速度损失。
- **固定语义尺度映射对紧凑静态障碍的误伤**：如 `Table 1` 与 `Table S1` 所示，尺度分组标签完全由预定义类别表硬编码，导致体积同样很小的 `road obstacle`（OmniHD-Scenes）与 `traffic cone`（Occ3D-nuScenes，IoU `32.9%` 低于纯视觉 `ALOcc` 的 `36.2%`）因被归入不分裂的 `Background` 组而未能享受 `SGS` 的细粒度基元增益。
- **可见性掩码评测与复现资源缺口**：在 `Occ3D-nuScenes` 上，训练与评测均局限于 `camera-visibility mask` 有效区域，未能直接检验毫米波雷达在视觉盲区或完全遮挡体素上的补全可靠性；此外，单张 RTX 4090 上 `133.4–135.1 ms`（`7.4 FPS`）的推理延迟距离嵌入式车端 `10 Hz` 实时预算仍有差距，且截至核验日官方代码、配置文件与模型权重均未开源，训练显存与多卡耗时亦未披露。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-19`）**：论文 `arXiv:2612.21626v1`（含正文与补充材料 `Sections S1–S6`）已公开，标注已被 AAAI 2027 录用，但正式论文集链接、官方代码仓库、训练配置与预训练权重均未发布（LaTeX 源码中链接块仍为注释模板状态）；评测所用的公开数据集 `Occ3D-nuScenes` 与 `OmniHD-Scenes` 及基线 `ViewFormer`、`GaussianFormer-2` 官方代码已公开可获取。
- **最小实验**：在官方代码开源（或基于公开的 `GaussianFormer-2` / `ViewFormer` 复现 SGS+GTM 模块）作为前置条件满足后，于 `Occ3D-nuScenes` 验证集（固定 `ResNet-50`、`256×704` 输入、`16` epoch 预算）执行两项最小对照实验：一是将 `traffic cone`（以及 OmniHD-Scenes 中的 `road obstacle`）从 `Background` 移入 `Small FG` 组重训 SGS；二是关闭基于 3D 框派生的 $\mathcal{L}_{\mathrm{vel}}$，对比“无速度监督仅靠雷达多普勒输入特征”与“用雷达径向多普勒投影一致性替代 3D 框速度监督”下的 GTM mIoU 和小目标类别 IoU。
- **成功信号**：将紧凑静态障碍归入 `Small FG` 后，`traffic cone` / `road obstacle` 单类 IoU 提升 `2.0` 个百分点以上且总体 mIoU 与推理延迟恶化不超过 `3%`；径向多普勒一致性自监督可恢复 3D 框速度监督至少 `60%` 以上的 GTM 运动补偿增益（即较无运动补偿提升 `+1.1 mIoU` 以上）。
- **停止/转向条件**：若去掉 3D 框速度监督后仅靠多普勒自监督无法改善动态类别对齐（因切向速度不可观测导致合并重影、mIoU 回落至无运动补偿的 `23.2` 附近），则说明 GTM 对显式实例跟踪速度监督存在强依赖，后续应转向结合多帧图像光流或轻量 3D 检测头联合提供全向量速度约束。

### 来源与核验记录

- **依据版本与核验日期**：`arXiv:2612.21626v1`（`2026-12-14` 提交，含正文 9 页与补充材料 `Sections S1–S6` 共 15 页），核验日期 `2026-12-19`。
- **全文与图表核验范围**：已完整对照 `combined.tex` 与编译版 `pdf_text.txt` 核验全部作者与机构（Seoul National University）、正文公式 `Eq. 1–11`、补充公式 `Eq. S1–S2`、编译后正文表格 `Table 1`（OmniHD-Scenes 主表）、`Table 2`（组件消融）、`Table 3`（SGS 分裂策略）、`Table 4`（MSS 体素尺寸与 FPN）、`Table 5`（GTM 归并策略与重建损失）、`Table 6`（高斯运动补偿）、`Table 7`（雨夜恶劣条件）、`Table 8`（Occ3D-nuScenes 主表）及补充表 `Table S1–S8`（注意 LaTeX 源码输入文件名 `table2`–`table7` 与编译 PDF 实际表号顺序不同，本文全部以编译 PDF 正式表号为准）；已逐张打开核验提取的官方图片 `rcgocc-scale-adaptive-radar-camera-occupancy-figure-1.png`（编译版 **Figure 1**）与 `figure-2.png`（编译版 **Figure 3**）的子图标签、图例与视觉细节。
- **相关工作一手入口**：Doracamom（IEEE TCSVT 2026，[DOI:10.1109/TCSVT.2026.3657111](https://doi.org/10.1109/TCSVT.2026.3657111)，[arXiv:2501.15394](https://arxiv.org/abs/2501.15394)）、MetaOcc（[arXiv:2501.15384](https://arxiv.org/abs/2501.15384)）、GaussianFormer-2（CVPR 2025，[DOI:10.1109/CVPR52734.2025.02559](https://doi.org/10.1109/CVPR52734.2025.02559)，[arXiv:2412.04384](https://arxiv.org/abs/2412.04384)）、S2GO（ICLR 2026，[arXiv:2506.05473](https://arxiv.org/abs/2506.05473)）、GaussianFormer3D（ICRA 2026，[arXiv:2505.10685](https://arxiv.org/abs/2505.10685)）、REOcc（IROS 2025，[DOI:10.1109/IROS60139.2025.11246246](https://doi.org/10.1109/IROS60139.2025.11246246)，[arXiv:2511.06666](https://arxiv.org/abs/2511.06666)）、TEOcc（ECAI 2024，[DOI:10.3233/FAIA240480](https://doi.org/10.3233/FAIA240480)）。
- **未执行部分**：官方代码与预训练权重尚未发布，本次未执行模型训练或本地 GPU 推理复现实验。
