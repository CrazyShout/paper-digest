---
{
  "id": "stride-4d-scene-reconstruction",
  "tag": "3d-reconstruction",
  "tags": [
    "3d-reconstruction",
    "dynamic-scene-representation"
  ],
  "title": "Towards Self-Supervised, Generalizable and Decomposable 4D Driving Scene Reconstruction",
  "source": "NeurIPS 2026 (Camera-Ready) | arXiv:2612.02742v1 (2026-12-01) | https://arxiv.org/abs/2612.02742 | Project: https://waabi.ai/stride/",
  "authors": [
    "James Tu",
    "Anqi Joyce Yang",
    "Jingkang Wang",
    "Siva Manivasagam",
    "Raquel Urtasun"
  ],
  "affiliations": [
    "Waabi",
    "University of Toronto"
  ],
  "comment": "Waabi 与多伦多大学发表于 NeurIPS 2026 的自监督、前馈可泛化且可分解的多模态 4D 驾驶场景重建模型 STRIDE：用 ViT 融合多视角图像与稀疏激光雷达深度投影预测稠密深度并抬升至统一 3D 时空点空间，以分块线性缩放的 Point Transformer V3 取代受限于 2D 透视畸变的跨帧 ViT（STORM）和短感受野稀疏 3D 卷积（Flux4D），在无任何 3D 标注下降低 Waymo 与 PandaSet 三维场景流误差（WOD EPE3D 0.161 m、角度误差 0.307 rad）并提升动态目标新视角渲染与深度精度；并通过可学习潜在动态实例词元、直通估计器（STE）绑定词元速度重构损失与运动平滑先验，在单次前向推理中直接涌现出可移除、平移与跨场景注入的动态物体 4D 高斯实例分解。"
}
---

## 一句话定位

构建可用于自动驾驶闭环测试的数字孪生场景一直面临“速度、泛化、无标注与实例可编辑性”的四难抉择：传统逐场景 3DGS 优化（如 `Street Gaussians`、`SplatAD`、`OmniRe`）不仅每场耗时良久、新视角易崩，还重度依赖昂贵的人工 3D 跟踪框才能把动态车辆和行人拆成可操控实例；近期自监督前馈重建模型（纯视觉 2D 推理的 `STORM` 与纯激光雷达点解码的 `Flux4D`）虽实现了单次前向推理与无标注扩展，却分别受困于缺乏精确三维几何锚点、远处稀疏空洞以及输出一盘无结构高斯散点、无法按物体实例编辑场景。Waabi 与多伦多大学发表于 **NeurIPS 2026** 的 `STRIDE`（作者将其定位为首个兼顾自监督、前馈泛化与动态实例分解的 4D 重建框架）在**完全自监督（零人工 3D 框或 2D 实例分割监督）、单次前向推理**框架下同时打通了多模态 4D 重建与可学习动态实例分解：第一阶段以 `ViT-S` 融合多视角 RGB、稀疏 LiDAR 深度图与有效掩码预测稠密深度，把非天空像素特征锚定回统一三维度量空间；第二阶段用序列化局部块注意力的 **Point Transformer V3（`PTv3`）** 在统一 3D 时空点云上长程匹配跨帧运动（3DGS 生成前向耗时随输入上下文帧数呈**线性增长**，12 帧仅 `1,430 ms`，比二次方增长的 `STORM` `2,454 ms` 快 `42%`）；第三阶段引入**可学习潜在动态实例词元（Latent Instance Tokens）**，利用“同属一个刚体/准刚体的高斯必然协同运动”的物理耦合，将高斯移动速度写为离散词元归属的可微直通估计（STE）函数并配合时空近邻众数平滑先验，在无任何实例标签下端到端学会整合碎片聚类、抑制冗余词元。在 **Waymo Open Dataset（WOD）** 稀疏帧与 **PandaSet** 稠密帧内插/外推评测中，`STRIDE` 全面刷新三维场景流（WOD `EPE3D` 从多模态 `STORM+` 的 `0.200 m` / `Flux4D-ff` 的 `0.246 m` 降至 **`0.161 m`**，流角度误差从 `0.485 / 0.436` 大降逾三成至 **`0.307`**）与动态区域渲染/几何精度，并在 2D 与 3D 动态实例分割指标上双双超越 `DBSCAN`、`Mask R-CNN + BoT-SORT` 及 `DIAL-GS` 动态伪标签，直接支持零微调的演员删除、变道挪移与跨场景植入。

## 论文要解决的问题

### 前馈 4D 驾驶重建的三大结构瓶颈

要从多帧相机与激光雷达原始序列一次性前向生成既逼真又可交互编辑的 4D 场景，现有无监督方案卡在三道关卡上：
- **单模态偏科与推理空间错位**：`STORM` 与 `DrivingRecon` 仅以相机为输入并在 2D 图像词元网格上做跨时间全连接注意力——既浪费了自动驾驶车标配的 LiDAR 精确测距，又受透视投影近大远小畸变干扰三维速度估计，且全连接注意力随输入帧数呈 $O(T^2)$ 算力爆炸；反过来，`Flux4D` 直接从稀疏 LiDAR 点生长高斯，近处几何虽准，但远处建筑与稀疏激光覆盖区严重欠表征。
- **三维骨干感受野受限**：`Flux4D` 与 `UniSplat` 等前馈点云骨干采用稀疏 3D 卷积（`SparseConvUNet`），局部卷积核在跨度 `0.5 s`（如 WOD 每隔 5 帧输入一帧）的稀疏观测间难以捕获高速车辆的大位移对应关系（Table 5 证实同特征下 `SparseConvUNet` 的 `EPE3D` 恶化至 `0.385 m`，是 `PTv3` 的两倍以上）。
- **无标注实例分解依赖脆弱启发式或逐场景迭代**：现有无 3D 框实例分解方案（`DIAL-GS`、`IDSplat`、`UniRe`）要么依赖预训练 2D `Mask R-CNN` + 跟踪器提供伪标签并逐场景慢速优化，要么直接把推理期 `DBSCAN` 聚类结果当最终实例——在快速运动、遮挡或形状不规则物体（如骑行者、大巴）上极易过分割成多块碎片且对推理期超参高度敏感。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| STORM（ICLR 2025，[arXiv:2501.00602](https://arxiv.org/abs/2501.00602)） | 纯相机输入（仅训练期用 LiDAR 监督深度），以跨时间全连接 2D ViT 预测像素对齐 3DGS 与速度，无实例分解能力。 | 在输入端显式融合 5 通道 `(RGB, LiDAR Depth, Mask)` 并将前景特征抬升至 3D 度量空间用 `PTv3` 推理：不仅在公平构造的多模态 `STORM+` 之上将 WOD 动态 `PSNR` 提升 `+0.59 dB`、`EPE3D` 降低 `19.5%`、流向角误差降低 `36.7%`，还将多帧推理复杂度从二次方降为线性，并新增自监督动态实例分解。 |
| Flux4D（NeurIPS 2025，[arXiv:2512.03210](https://arxiv.org/abs/2512.03210)） | 以稀疏 3D 卷积网络直接从多帧 LiDAR 点解码高斯与三维流（可叠加逐场景微调），无实例级分解。 | 用 LiDAR 锚定的稠密图像像素抬升克服纯 LiDAR 点初始化的远处稀疏伪影（WOD 全图 `PSNR` `27.21` vs `Flux4D-ff` `23.16 dB`），用多尺度分块注意力的 `PTv3` 克服稀疏卷积小感受野（PandaSet 外推帧动态深度误差 `1.74` vs `2.62 m`、速度误差 `0.134` vs `0.171 m/s`），并直接输出实例词元绑定。 |
| DIAL-GS（ICRA 2026）、IDSplat（[arXiv:2511.19235](https://arxiv.org/abs/2511.19235)）与 UniRe（[arXiv:2504.00763](https://arxiv.org/abs/2504.00763)） | 均属无 3D 框**逐场景优化**分解：依赖预训练 2D 实例分割+跟踪初始化或推理期手工 `DBSCAN` 聚类与逐场景正则项。 | 将无 3D 框动态实例分解从逐场景优化推进至**自监督前馈泛化**设定：仅把分层 `DBSCAN` 质心作为初始词元提案，通过 `Instance PTv3` 与词元速度重构损失在海量无标注数据上学会合并过分割碎片（即便在 `40` 簇极度碎裂初始化下也将 `mPrec` 从 `33.3%` 拉升至 `70.4%`），推理期单次前向直出实例 ID、无需任何逐场景微调。 |
| SplatAD（CVPR 2025，[本站报告](../splatad-realtime-3dgs/)，arXiv:2411.16816）、DeSiRe-GS（CVPR 2025，[本站报告](../desire-gs-4d-street-gaussians/)，arXiv:2411.11921）与 AETHER（[本站报告](../aether-gaussian-closed-loop-testbed/)，arXiv:2611.37062） | 分别代表依赖 3D 框标注的相机+LiDAR 逐场景 3DGS、无标注动静分离逐场景街景高斯，以及基于逐场景重建的闭环评测台。 | `STRIDE` 将“相机+LiDAR 联合几何外观建模”与“动静分离+实例级可操控性”推进到毫秒/亚秒级单次前馈网络（4 帧上下文仅 `486 ms`），为大规模从无标注车队日志批量生成可编辑仿真场景提供可扩展底座。 |

## 方法和系统设计

### 三阶段多模态前馈 4D 重建架构

给定 $T$ 个源时刻的多视角相机图像 $\mathbf{I}^{(t,v)} \in \mathbb{R}^{H\times W\times 3}$、三维激光雷达点云 $\mathbf{P}^{(t)} \in \mathbb{R}^{N_t\times 3}$ 及标定内外参，`STRIDE`（共 `41.13M` 参数，不到 `STORM` `100.6M` 的一半）在单次前向中依次执行三个阶段（原论文 Figure 2 & 附录 Figure 6）：

1. **阶段一：LiDAR 引导的多模态 ViT 稠密特征与深度提取（Section 3.2）**：将 $\mathbf{P}^{(t)}$ 投影至各相机平面得到稀疏激光深度图 $\mathbf{D}_{\mathrm{lidar}}^{(t,v)}$ 与二值有效掩码 $\mathbf{M}_{\mathrm{lidar}}^{(t,v)} \in \{0, 1\}^{H\times W}$，与 RGB 拼接为 **5 通道输入**送入 `ViT-S`（12 层自注意力，384 维，6 头；WOD 步长 $p=4$、PandaSet $p=8$），由三个并行两层 GELU-MLP 头解码出全分辨率稠密预测深度 $\mathbf{D}^{(t,v)}$、软天空掩码 $\mathbf{S}^{(t,v)}$ 与像素特征图 $\mathbf{F}^{(t,v)}$。
2. **阶段二：统一三维时空点空间 `PTv3` 场景推理与双分支高斯解码（Section 3.3）**：
   - *前景分支*：用预测稠密深度 $\mathbf{D}^{(t,v)}$ 将非天空前景像素特征反投影回统一世界三维空间（训练期使用现成天空分割掩码 $\mathbf{S}^{*(t,v)}$ 过滤天空像素，推理期则对阶段一预测的软天空掩码按阈值 $\mathbf{S}^{(t,v)} \le 0.5$ 二值化过滤，Appendix A），拼接三维坐标 $xyz$、拍摄时间戳 $t$、相机视角 $v$ 及 Plücker 像素射线方向嵌入，汇聚全部时刻与视角的点构成统一时空特征点云 $\mathcal{F}_{\mathrm{fg}}$，送入 `0.1 m` 栅格、4 编码级 + 3 解码级（patch size `128`）的 **Point Transformer V3** 捕获跨帧非局部运动对应，逐点解码高斯参数 $\mathbf{g}_i = (\boldsymbol{\mu}_i, \boldsymbol{\sigma}_i, q_i, z_i, \alpha_i, \mathbf{v}_i)$。
   - *天空穹顶分支*：在半径 `400 m` 球面上初始化 $600^2$ 个 Fibonacci 模板点，滤除不投影在任何输入帧天空区域的点，以 9 维特征（$xyz$、最早可见帧投影 RGB、三近邻平均尺度）送入轻量天空 `PTv3`（64 维，3 编码 + 2 解码）预测天空高斯（仅参与 RGB 渲染，深度渲染只用前景高斯）。
3. **阶段三：基于潜在动态实例词元的可学习对象分解（Section 3.4）**：先按速度阈值 $\lVert\mathbf{v}_i\rVert_2 > \tau$（$\tau = 1.0\text{ m/s}$）筛出动态前景高斯集合 $\mathcal{F}_{\mathrm{dyn}}$，将其按预测速度对齐到公共参考时刻后运行分层 `DBSCAN`（`min_samples = 5`，最多经最远点采样保留 $M \le 200$ 个簇质心 $\{\mathbf{c}_j\}_{j=1}^M$），用每个质心三维坐标加可学习嵌入初始化潜在实例词元 $\{\mathbf{t}_j\}_{j=1}^M$。将动态高斯点特征与实例词元拼接送入无下采样的 8 块 `Instance PTv3`（`4 cm` 栅格，patch size `256`）联合交互后，结合归一化投影特征余弦相似度、带截断的空间距离惩罚（$\lambda_{\mathrm{spatial}} = 0.1$）与可学习词元存在门控 $\zeta_j = \mathrm{Sigmoid}(\mathrm{MLP}(\mathbf{t}_j))$ 计算点—词元关联分（Eq. 1）：

$$
d_{\mathrm{feat}}(i, j) = \frac{1}{2}\!\left(\frac{\mathrm{H}_p(\mathbf{f}'_{\mathrm{dyn},i})^\top \mathrm{H}_t(\mathbf{t}_j)}{\lVert\mathrm{H}_p(\mathbf{f}'_{\mathrm{dyn},i})\rVert\,\lVert\mathrm{H}_t(\mathbf{t}_j)\rVert} + 1\right), \qquad s_{i,j} = \zeta_j\!\left(d_{\mathrm{feat}}(i, j) - \min\!\left(1,\; \lambda_{\mathrm{spatial}}\lVert\boldsymbol{\mu}_i - \mathbf{c}_j\rVert_2\right)\right)
$$

最终每个动态高斯归入 $\arg\max_j s_{i,j}$ 对应的动态实例集合 $\mathcal{G}_{\mathrm{dyn}}^m$，多余的碎片初始化词元则被存在门控 $\zeta_j \to 0$ 自动抑制淘汰。

### 纯运动驱动的自监督实例分解损失

训练完全无需人工 3D 框或实例分割标注，分两步进行：第一步用常规光度渲染损失（RGB $\ell_2$ + LPIPS 感知损失 + 渲染深度 $\ell_1$）、速度 $\ell_1$ 稀疏正则 $\mathcal{L}_{\mathrm{v\text{-}reg}}$、天空不透明度惩罚、预测深度对稀疏 LiDAR 回归 $\mathcal{L}_{\mathrm{mde}}$ 及现成天空分割交叉熵 $\mathcal{L}_{\mathrm{sky}}$ 训练前两阶段重建主干；第二步冻结重建主干，通过**把每个动态高斯的平移速度替换为其实例词元解码速度的函数**（Eq. 2 & 附录 Eqs. 4–6），让原本监督场景流的跨帧光度重构损失直接回传梯度监督实例归属：

$$
\mathbf{u}_i = \sum_{j=1}^M w_{i,j}\,\mathbf{v}_{\mathrm{tok},j} + \tanh\!\left(\mathrm{MLP}(\mathbf{f}'_{\mathrm{dyn},i})\right), \qquad \mathbf{w}_i = \mathbf{w}_i^{\mathrm{hard}} + \mathbf{w}_i^{\mathrm{soft}} - \mathrm{sg}\!\left(\mathbf{w}_i^{\mathrm{soft}}\right)
$$

其中 $\mathbf{w}_i^{\mathrm{hard}} = \mathrm{one\_hot}(\arg\max(\mathbf{s}_i))$ 保证前向渲染时每个高斯严格采用单一胜出实例词元的刚体速度 $\mathbf{v}_{\mathrm{tok},j}$（外加有界 $\tanh$ 小残差吸收行人肢体摆动等非刚性微形变），反向传播则经直通估计器（STE）按 $\mathbf{w}_i^{\mathrm{soft}} = \mathrm{softmax}(\mathbf{s}_i)$ 向所有候选词元分配梯度。为进一步防止同一辆大车被多个同速词元瓜分（过分割），引入**时空运动学近邻众数平滑先验**（Eq. 3，$\tau_{\mathrm{dist}} = 0.3\text{ m}, \tau_{\mathrm{vel}} = 3.0\text{ m/s}, \lambda_{\mathrm{smooth}} = 10^{-4}$）：

$$
\hat{y}_i = \mathrm{Mode}\!\left(\left\{\arg\max(\mathbf{s}_k) \;\middle|\; \lVert\boldsymbol{\mu}_i - \boldsymbol{\mu}_k\rVert_2 < \tau_{\mathrm{dist}},\; \lVert\mathbf{v}_i - \mathbf{v}_k\rVert_2 < \tau_{\mathrm{vel}}\right\}\right), \qquad \mathcal{L}_{\mathrm{smooth}} = \sum_i \mathrm{CE}\!\left(\mathrm{softmax}(\mathbf{s}_i),\; \mathrm{one\_hot}(\hat{y}_i)\right)
$$

## 关键图与可视化结果

![原论文 Figure 2：STRIDE 三阶段完整流水线（多模态 ViT 特征与稠密深度提取、统一 3D 时空点云 PTv3 推理及潜在实例词元关联分解）](../../assets/papers/stride-4d-scene-reconstruction-figure-1.png)

原论文 Figure 2 清晰展示了数据在三维物理空间中的流转：最左侧 `Multi-modal Feature Extraction` 将多视角图像与稀疏 LiDAR 深度送入 `ViT` 同步解码出天空掩码、稠密深度与语义特征；中间 `Self-supervised 4D Scene Reasoning` 按稠密深度把多帧非天空前景特征抬升进同一三维坐标系（不同颜色点代表不同输入帧时刻的同一批运动行人轨迹），经 `Scene Point Transformer` 与 `Gaussian Head` 直接预测带精确三维运动速度矢量的 3D 高斯；最右侧 `Dynamic Instance Decomp.` 将动态点词元与初始化彩色 `Instance Tokens` 送入 `Instance PT` 联合注意力交互，输出干净分离的单个行人动态实例掩码。

![原论文 Figure 1：STRIDE 从多传感器序列单次前向重建 4D 驾驶场景三维流并同时分解出独立动态实例词元](../../assets/papers/stride-4d-scene-reconstruction-figure-2.png)

原论文 Figure 1 直观呈现了 `STRIDE` 的核心输入输出能力：输入左侧连续多帧环视图像与 360° 激光雷达点云后，单次前馈即可在城市复杂街道中恢复出公交车、自行车与路侧多名行人的稠密三维连续运动流场（中部紫色 `now` 到橙红 `future` 轨迹束），并同步将各个运动车辆、骑行者与行人干净绑定到不同的潜在实例词元（右侧不同高饱和色块），无需任何人工标注框即可直接支撑后续物体级场景编辑。

## 实验结论与证据

### Waymo 稀疏帧与 PandaSet 稠密内插/外推 4D 重建评测

作者严格对齐两大自监督前馈基准协议：(1) **Waymo Open Dataset（WOD）** 沿用 `STORM` 稀疏设定（`798` 训练 / `202` 验证序列，3 个前向相机 $160\times 240$ + 360° LiDAR，每段 2 秒 20 帧仅取第 `0, 5, 10, 15` 四帧作输入，在其余 16 帧留出帧上测新视角渲染与深度，在上下文帧上测三维场景流）；(2) **PandaSet** 沿用 `Flux4D` 稠密全高清设定（`93` 训练 / `10` 验证序列，前视相机 + LiDAR，1.5 秒片段取第 `0, 2, 4, 6, 8, 10` 六帧输入，在第 `1, 3, 5, 7, 9` 内插帧及第 `11–15` **未来外推帧**上以 **$1080\times 1920$ 全分辨率**评测）。为保证绝对公平，作者还专门实现了同样喂入 LiDAR 深度与掩码的多模态增强版 **`STORM+`**，并提取 `Flux4D` 的纯前馈阶段 **`Flux4D-ff`** 同台对比（Tables 1 & 2）：

| 数据集与划分 | 方法（输入模态） | 动态区域 PSNR$\uparrow$ / SSIM$\uparrow$ | 动态深度误差$\downarrow$ | 全图非天空 PSNR$\uparrow$ / SSIM$\uparrow$ | 全图深度误差$\downarrow$ | 三维流 / 速度指标 |
| --- | --- | :---: | ---: | :---: | ---: | :---: |
| **WOD 稀疏 4 帧**（Table 1） | STORM（仅相机） | `22.10` / `0.624` | RMSE `7.50` | `26.38` / `0.794` | RMSE `5.48` | EPE3D `0.276` / Acc$_5$ `81.12%` / Angle `0.658` |
| **WOD 稀疏 4 帧**（Table 1） | STORM+*（相机+LiDAR） | `22.57` / `0.661` | RMSE `4.20` | **`27.34` / `0.830`** | RMSE `2.22` | EPE3D `0.200` / Acc$_5$ `86.27%` / Angle `0.485` |
| **WOD 稀疏 4 帧**（Table 1） | Flux4D-ff*（相机+LiDAR） | `20.62` / `0.548` | RMSE `8.71` | `23.16` / `0.707` | RMSE `4.98` | EPE3D `0.246` / Acc$_5$ `89.85%` / Angle `0.436` |
| **WOD 稀疏 4 帧**（Table 1） | **STRIDE（本文）** | **`23.16` / `0.698`** | **RMSE `3.89`** | `27.21` / `0.829` | **RMSE `2.14`** | **EPE3D `0.161` / Acc$_5$ `91.32%` / Acc$_{10}$ `93.05%` / Angle `0.307`** |
| **PandaSet 内插**（Table 2） | STORM* / STORM+* | `17.65/0.367`；`18.39/0.382` | MAE `5.24` / `2.59` | `20.79/0.508`；`21.82/0.520` | MAE `4.80` / `1.38` | 动态 V-RMSE `0.203` / `0.195`；全图 `0.238` / `0.204` |
| **PandaSet 内插**（Table 2） | Flux4D-ff vs **STRIDE** | `18.62/`**`0.454`** $\to$ **`18.92`**`/0.444` | MAE `2.06` $\to$ **`1.54`** | `20.88/0.575` $\to$ **`22.39/0.583`** | MAE `1.37` $\to$ **`0.91`** | 动态 V-RMSE `0.181` $\to$ **`0.131`**；全图 `0.211` $\to$ **`0.154`** |
| **PandaSet 外推**（Table 2） | STORM+* / Flux4D-ff | `17.72/0.361`；`17.88/0.403` | MAE `3.23` / `2.62` | `21.02/0.505`；`20.04/`**`0.540`** | MAE `1.69` / `1.65` | 动态 V-RMSE `0.192` / `0.171`；全图 `0.215` / `0.199` |
| **PandaSet 外推**（Table 2） | **STRIDE（本文）** | **`18.65` / `0.414`** | **MAE `1.74`** | **`21.45`** / `0.529` | **MAE `1.09`** | **动态 V-RMSE `0.134` / 全图 V-RMSE `0.154`** |

### 自监督 4D 动态实例分解、架构消融与可扩展性证据

1. **零监督击败预训练 2D 实例跟踪与直接聚类（Section 4.2，Tables 3 & 4）**：在 WOD 匈牙利匹配评测（IoU `0.1, 0.3, 0.5` 均值）中，`STRIDE` 可学习实例模块在 **2D 动态实例分割**上取得 **`mPrec = 53.40%`、`mRec = 74.23%`**（全面优于同初始化的 `DBSCAN` `51.03% / 71.43%`、预训练有监督 `Mask R-CNN + BoT-SORT Tracker` 抬升至 4D 的 `47.25% / 73.11%` 以及因视角扭曲过滤过猛导致召回崩塌的 `DIAL-GS` 动态伪标签 `33.93% / 23.88%`）；在 **3D 点云动态实例分割**上同样取得全场最高 **`mPrec = 46.98%`、`mRec = 53.43%`**（`DBSCAN` 为 `44.23% / 52.25%`，`Mask R-CNN + Tracker` 为 `43.33% / 52.86%`）。尤其在附录 Table 10 的初始化鲁棒性压力测试中，当故意调碎 `DBSCAN` 参数使其产生中位 `40` 个碎裂簇时，直接 `DBSCAN` 的 `mPrec` 暴跌至 `33.3%`，而 **`STRIDE` 凭借词元存在门控与运动平滑损失将 `mPrec` 一举拉回 `70.4%`（`+37.1` 个百分点）、`mRec` 亦从 `60.5%` 升至 `62.2%`**！
2. **等参数量骨干与多模态消融（Section 4.3，Tables 5–7 & Appendix B.5）**：将三种骨干统一对齐至约 `41M–43M` 参数量同场训练：`Per-image ViT + 3D PTv3`（动态 `PSNR 22.67`、`EPE3D 0.180`、流角误差 `0.382`）全面优于 2D 空间跨时间 `Cross-time ViT`（动态 `22.08`、`EPE3D 0.207`、流角 `0.593`）以及 3D `SparseConvUNet`（动态 `21.01`、`EPE3D 0.385`、流角 `0.750`）。去掉输入端稀疏 LiDAR 深度后，纯图像变体的全图深度误差从 `2.20 m` 恶化至 `5.80 m`、`EPE3D` 从 `0.180` 退化至 `0.313 m`（夜间场景定性图 Fig. 8 更显示纯图像 `STORM` 完全漏掉暗处多名过街行人流场，而融合 LiDAR 的 `STRIDE` 清晰重建）。实例消融（Table 7）则证明：只用平滑损失 $\mathcal{L}_{\mathrm{smooth}}$（$M_2$）会把邻近物体全粘连成一个大簇导致召回暴跌 `-19.42%`；去掉 `DBSCAN` 改用最远点采样（$M_4$）使精度暴跌 `-23.50%`；唯有 **`DBSCAN` 质心初始化 + 词元速度重构损失 $\mathcal{L}_{\mathrm{recon}}$ + 平滑先验 $\mathcal{L}_{\mathrm{smooth}}$**（$M_5$）才能实现精度与召回双升（`+2.37% / +2.80%`）。
3. **推理延迟随上下文帧数线性扩展（Appendix B.4，Table 8，单卡 NVIDIA A6000，计时截至 3DGS 生成、不含光栅化渲染）**：当输入上下文从 `1 -> 4 -> 8 -> 12` 帧增长时，全连接注意力的 `STORM` 前向耗时呈二次方暴涨（`42 -> 313 -> 1,125 -> 2,454 ms`），而分块序列化注意力的 `STRIDE` 严格呈线性增长（`142 -> 486 -> 953 -> 1,430 ms`），在 8 帧与 12 帧时反超 `STORM`。

## 应用场景与启发

`STRIDE` 给自动驾驶大规模闭环仿真数据工厂提供了一条**免人工标注的场景资产批量生产管线**：车队每天回传的海量未标注相机+激光雷达日志无需先过一轮昂贵的 3D 自动标注与人工质检，直接单次前向跑过 `STRIDE`（半秒至一秒级），就能同时拿到背景三维高斯与每个运动参与者独立绑定的高斯子集 $\mathcal{G}_{\mathrm{dyn}}^m$，随即可以在三维空间里直接删掉前车、平移切入车辆位置或把另一段日志里的骑行者高斯簇“跨场景移植”进来合成新的危险交互测试场景（原论文 Figure 5 & 附录 Figure 11）。其方法论上最值得借鉴的一笔，是用 **STE 把离散实例词元归属硬绑定到高斯运动速度上**——不引入任何外部视觉分割大模型伪标签，纯粹靠“一起动的高斯属于同一个物体”的跨帧渲染一致性就完成了碎片合并。

## 局限与阅读风险

- **恒定线性速度假设限制了急加减速与大曲率转弯建模（Section 5）**：当前模型在短片段（`1.5–2.0 s`）内用单一常速度向量 $\mathbf{v}_i$（或词元速度 $\mathbf{v}_{\mathrm{tok},j}$）线性推演所有时刻的高斯位置，遇到路口大角度转向、急刹或行人折返等明显非线性轨迹时会出现时间外推失真。
- **纯靠运动线索分解导致无法拆分静止停放车辆，且近距同速并行目标易粘连**：由于第三阶段先用速度阈值 $\tau = 1.0\text{ m/s}$ 过滤动态高斯，路边停靠车辆、红灯前静止排队车辆均被归入单一静态背景集合 $\mathcal{G}_{\mathrm{static}}$ 而无法作为独立实例操控；同时如作者在附录 Figure 10 中坦诚展示的失败案例，两名紧挨着以相同速度并肩行走的行人会被合并进同一个实例词元。
- **全时段点云聚合的显存开销与训练算力门槛较高**：推理期把所有输入帧抬升像素点一次性汇入 `PTv3` 使显存随上下文帧数线性攀升（A6000 上 12 帧达 `13.5 GB`，约为 `STORM` `4.9 GB` 的 `2.8` 倍），尚不支持长时程流式增量重建；且主模型在 WOD 上使用了 **64 张 A10G GPU** 训练 100k 步（当前项目主页已上线，官方训练推理代码尚未公开链接）。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-15`）**：NeurIPS 2026 终稿 `arXiv:2612.02742v1` 与官方项目展示页 [waabi.ai/stride](https://waabi.ai/stride/) 已上线；底层依赖的 `Point Transformer V3`（MIT 协议）、`gsplat`（Apache-2.0）、`GaussianSTORM` 与 `Waymo / PandaSet` 数据集均公开可用，但 Waabi 官方 `STRIDE` 代码与权重尚未开源。
- **最小实验**：在官方代码未开源前，可直接在开源的 `Pointcept/PointTransformerV3` + `gsplat`（或 `GaussianSTORM` 代码框架）上移植并独立验证本文最具迁移价值的**阶段三“可学习词元速度 STE 实例分解模块”**（仅 8 个无下采样 `PTv3` 块 + Eqs. 1–3）：以任意已有无监督前馈模型（如开源 `STORM` + 稀疏 LiDAR 深度输入）输出的带速度高斯点云为冻结输入，对比直接 `HDBSCAN` 聚类与经过 `STE 词元速度重渲染 + 时空近邻众数平滑` 学习后的 WOD 2D/3D 动态实例 `mPrec / mRec`，并测试将单一词元常速度 $\mathbf{v}_{\mathrm{tok},j}$ 扩展为二阶常加速度/偏航角速度 $(\mathbf{v}_{\mathrm{tok},j}, \mathbf{a}_{\mathrm{tok},j}, \omega_{\mathrm{tok},j})$ 对路口转弯车辆外推 PSNR 的改善。
- **成功信号**：在 `40` 簇碎片化 `HDBSCAN` 初始化上复现 `mPrec` 提升 `+25` 个百分点以上的碎片整合效果，且引入词元级角速度/加速度后将路口转弯子集在 `0.5 s` 外推帧上的动态区域 `PSNR` 提升 `+0.8 dB` 以上。
- **停止/转向条件**：若纯运动线索在并肩同速行人或临时停车等待车辆上始终存在不可辨识粘连/漏分，则在点—词元相似度 $d_{\mathrm{feat}}(i,j)$ 所用的阶段一 `ViT` 特征侧引入轻量自监督 2D 视觉对比特征（如蒸馏 `DINOv2` 局部对象边界亲和度），以打破同速紧邻实例的运动退化简并。

### 来源与核验记录

- 依据版本：NeurIPS 2026 正式录用终稿 `arXiv:2612.02742v1`（`2026-12-01` 提交，含正文 Sections 1–6 与附录 Sections A–E），核验日期 `2026-12-15`。
- 全文核验范围：已完整核对正文与附录全部公式（相似度 Eq. 1、词元速度与 STE Eqs. 2 & 4–6、运动学众数平滑 Eq. 3）及全部 12 张数据/资产表——WOD 4D 重建主表 Table 1（`tab:wod-recon`）、PandaSet 全分辨率内插与外推表 Table 2（`tab:pandaset-recon-all`）、WOD 2D 与 3D 动态实例分割主表 Tables 3–4（`tab:wod-instance-dbscan`, `tab:wod-instance-dbscan-3d`）、骨干与输入模态消融 Tables 5–6（`tab:ablations-backbone`, `tab:ablations_fusion`）、实例学习组件简表与全表 Table 7 & Table 9（`tab:ablation-instance`, `tab:ablation-instance-full`）、A6000 推理耗时与显存扩展 Table 8（`tab:runtime`）、DBSCAN 初始化簇数压力测试 Table 10（`tab:ablations-dbscan-init`）、实例超参敏感度 Table 11（`tab:ablations-instance-hyperparameter`）及资产许可证表 Table 12；已逐张打开核验 `public/assets/papers/stride-4d-scene-reconstruction-figure-1.png`（原论文 Figure 2）与 `figure-2.png`（原论文 Figure 1），并核实项目页 [waabi.ai/stride](https://waabi.ai/stride/)。
- 相关工作一手入口：STORM [arXiv:2501.00602](https://arxiv.org/abs/2501.00602)（ICLR 2025）、Flux4D [arXiv:2512.03210](https://arxiv.org/abs/2512.03210)（NeurIPS 2025）、IDSplat [arXiv:2511.19235](https://arxiv.org/abs/2511.19235)、UniRe [arXiv:2504.00763](https://arxiv.org/abs/2504.00763)、SplatAD（[本站报告](../splatad-realtime-3dgs/)，CVPR 2025，arXiv:2411.16816）、DeSiRe-GS（[本站报告](../desire-gs-4d-street-gaussians/)，CVPR 2025，arXiv:2411.11921）、AETHER（[本站报告](../aether-gaussian-closed-loop-testbed/)，arXiv:2611.37062）。
- 未执行部分：官方 `STRIDE` 训练/推理代码尚未公开，本次未在 64 卡 A10G 集群复现 WOD 与 PandaSet 全量训练。
