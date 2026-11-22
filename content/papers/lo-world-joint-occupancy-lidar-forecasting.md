---
{
  "id": "lo-world-joint-occupancy-lidar-forecasting",
  "tag": "dynamic-scene-representation",
  "tags": ["dynamic-scene-representation", "world-models"],
  "title": "LO-World: Unified BEV Latent Modeling for Joint 4D Occupancy and LiDAR Forecasting",
  "source": "arXiv 预印本 / arXiv:2611.11912v1 / https://arxiv.org/abs/2611.11912v1 / 固定全文 https://arxiv.org/html/2611.11912v1 / 官方代码 https://github.com/lzzzzzm/LO-World / 官方权重 https://huggingface.co/JimmyLiaoo/LO-World",
  "authors": ["Zhimin Liao", "Ping Wei", "Kai Mao", "Shuaijia Chen"],
  "affiliations": ["National Key Laboratory of Human-Machine Hybrid Augmented Intelligence, Institute of Artificial Intelligence and Robotics, Xi'an Jiaotong University"],
  "comment": "LO-World 将 3D 语义占据与激光雷达点云编码到共享 BEV 潜空间，结合混合距离图—体素自编码器 LO-VAE 与上下文缓存流匹配生成器 LO-Former，在 4 步采样下同步预测未来占据和点云。在 Occ3D-nuScenes 上占据 IoU 相对提升 10.9%、LiDAR CD 降低 30.1%，单卡 RTX 4090 端到端帧率超过 25 FPS，但未见过的倒车轨迹会出现几何退化。"
}
---

## 一句话定位

LO-World 将 3D 语义占据网格与 LiDAR 点云的 4D 预测统一到单个共享 BEV 潜空间中：通过混合距离图—体素自编码器（LO-VAE）在保留激光束原始角分辨率的同时对齐体素语义，再用单次上下文缓存配合 4 步浅层流匹配（LO-Former）同步生成未来多帧的占据和点云。在 nuScenes / Occ3D-nuScenes 验证集上，该方法在双方模态上均优于各自的单模态版本及级联基线（3 秒平均占据 IoU 达 57.46%–58.82%，LiDAR 倒角距离 CD 降至 $0.70\text{–}0.58\text{ m}^2$），并在单张 RTX 4090 上实现超 25 FPS 的端到端双模态生成；当前实验尚未接入闭环规划评测，且在训练集未覆盖的倒车轨迹下会出现前景稀疏化。[§1–4，补充材料 §D](https://arxiv.org/html/2611.11912v1#S1)

## 论文要解决的问题

### 独立预测或单向级联为什么浪费了占据与点云的互补性

在自动驾驶 4D 世界模型中，3D 语义占据（Semantic Occupancy）提供了稠密的体素语义结构，但受限于 $0.4\text{ m}$ 等体素离散化，物体边界容易模糊；LiDAR 点云则保留了精确的度量几何表面，但具有明显的空间稀疏性与近密远疏特征。现有方法大多走两条路线：要么为占据和点云分别训练独立的预测流水线，推理时计算冗余且缺乏跨模态几何约束；要么采用“先生成占据、再由占据条件化生成点云”的两阶段级联（如 UniScene），但由于分阶段训练阻断了反向梯度，下游点云的精确表面监督无法反过来修正上游占据表示。[§1–2](https://arxiv.org/html/2611.11912v1#S1)

论文提出的核心问题是：能否把稠密语义占据和精细度量点云编码进同一个共享 BEV 潜空间，通过单流生成过程让点云边界锚定占据体素、同时让体素语义稳定点云的跨帧演化。[§1](https://arxiv.org/html/2611.11912v1#S1)

### 与代表性 4D 占据及多模态世界模型的差异

| 工作与一手来源 | 已有机制 | LO-World 改变的环节 |
| --- | --- | --- |
| Zheng 等，OccWorld，ECCV 2024；[arXiv:2311.16038](https://arxiv.org/abs/2311.16038) | 用 VQVAE 将 3D 语义占据离散化为场景 token，再以自回归结构逐帧预测未来占据与自车轨迹 | 引入混合距离图—体素 LiDAR 分支与占据共同编码为连续共享 BEV 潜变量，用缓存上下文的 4 步条件流匹配一次生成未来 6 帧双模态输出 |
| Li 等，UniScene，CVPR 2025；[arXiv:2412.05435](https://arxiv.org/abs/2412.05435) | 采用“占据优先”的分阶段级联架构，先生成 4D 语义占据，再以此为条件驱动下游视频与 LiDAR 扩散合成 | 在 LO-VAE 编码端即融合两模态特征，并在 LO-Former 训练中加入解码后 LiDAR 辅助回归监督，使单次潜空间流匹配同时受语义与度量几何约束 |

## 方法和系统设计

### 混合距离图—体素编码与双头解耦重构（LO-VAE）

在每个历史时刻 $t$，输入包含车体坐标系下的三维语义占据网格 $\mathcal{O}_t\in\{0,\dots,17\}^{200\times 200\times 16}$（体素分辨率 $0.4\text{ m}$）和传感器坐标系下的单帧 LiDAR 点云 $\mathcal{P}_t$。占据分支将类别索引映射为 16 维嵌入后，沿高度轴 $Z$ 折叠得到 BEV 特征 $\mathcal{O}_{\mathrm{bev}}\in\mathbb{R}^{200\times 200\times 256}$。

为避免直接三维体素化抹平相邻激光束的原始扫描拓扑，LiDAR 分支采用“混合距离图—体素（Hybrid Range-Voxel）”表征（§3.1 式 2–3）：先将有效回波投影到 $32\times 1024$ 的球面距离图 $\mathcal{R}$，对每个像素 $p$ 计算二值有效掩码 $\mathcal{M}_p=\mathbb{I}(\mathcal{R}_p>0)$ 和对数归一化深度：

$$
\hat{\mathcal{R}}_p=\frac{\log_2(\mathcal{R}_p+1)}{\log_2(d_{\max}+1)}\mathcal{M}_p,\qquad \mathbf{V}_{:,k,j,i}=\frac{1}{\lvert\Omega_{k,j,i}\rvert}\sum_{p\in\Omega_{k,j,i}}[\hat{\mathcal{R}}_p,\,\mathcal{M}_p]^\top.
$$

其中 $d_{\max}=80\text{ m}$，$\Omega_{k,j,i}$ 是反投影到车体坐标系后落入体素 $(i,j,k)$ 的距离图像素集合。平均池化后的二维特征体再沿高度轴折叠为空间对齐的 $\mathcal{P}_{\mathrm{bev}}$，与 $\mathcal{O}_{\mathrm{bev}}$ 拼接后送入共享 ResNet 编码器，经变分瓶颈下采样 4 倍得到共享 BEV 潜变量 $\mathbf{z}\in\mathbb{R}^{50\times 50\times 16}$。[§3.1，补充材料表 A2](https://arxiv.org/html/2611.11912v1#S3.SS1)

解码端先由共享 BEV 解码器上采样，再分出两个重建头：占据头直接预测体素占用与语义类别；LiDAR 头将共享特征提升为三维特征体，并结合经梯度截断（stop-gradient）的预测占据概率，沿每条传感器激光射线在对数深度均匀分布的 192 个候选深度仓（加 1 个空射线类）上预测深度分布与期望深度，无需密集网格光线投射即可直接恢复度量点云。训练损失在有效射线深度突变边缘（相邻射线归一化对数深度差超 0.08）赋予 3 倍权重 $e_p$，强化前景轮廓精度。[§3.1 式 4–6，补充材料 §A.2](https://arxiv.org/html/2611.11912v1#S3.SS1)

### 非对称上下文缓存流匹配（LO-Former）

给定过去 2 秒（5 帧）的共享潜变量序列 $\mathbf{z}_\tau$ 以及未来 3 秒（6 帧）的自车轨迹条件 $\mathbf{c}$（可选加入 3D 框与 HD 地图布局），LO-Former 采用条件流匹配（Conditional Flow Matching）从标准高斯噪声 $\mathbf{x}_1\sim\mathcal{N}(\mathbf{0},\mathbf{I})$ 生成未来潜变量 $\mathbf{x}_0=\mathbf{z}_{\tau'}$。为消除扩散/流模型在多步迭代采样中重复编码历史序列的计算瓶颈，论文设计了非对称解耦架构：用较深的 8 层上下文编码器（Context Encoder）在采样开始前对历史潜变量做单次前向编码并缓存为 $\mathbf{H}$；随后的 4 步欧拉积分仅反复运行轻量化的 4 层流网络（Flow Network），通过跨帧可变形时序注意力（CDTA）从缓存 $\mathbf{H}$ 中稀疏采样历史特征。[§3.2](https://arxiv.org/html/2611.11912v1#S3.SS2)

按 §3.2 式 (7)–(8) 与补充材料式 (A1)，线性概率路径 $\mathbf{x}_\sigma=(1-\sigma)\mathbf{x}_0+\sigma\boldsymbol{\epsilon}$ 上的预测总损失同时包含速度场匹配项与解码后 LiDAR 辅助监督项：

$$
\mathcal{L}_{\mathrm{forecast}}=\mathbb{E}_{\sigma,\mathbf{x}_0,\boldsymbol{\epsilon},\mathbf{c}}\!\left[\left\lVert \hat{\mathbf{v}}_\psi(\mathbf{x}_\sigma,\sigma,\mathbf{c})-(\boldsymbol{\epsilon}-\mathbf{x}_0)\right\rVert_2^2\right]+0.05\,\mathcal{L}_{\mathrm{LiDAR}}^{\mathrm{aux}}\!\left(\mathbf{x}_\sigma-\sigma\hat{\mathbf{v}}_\psi\right).
$$

其中 $\mathcal{L}_{\mathrm{LiDAR}}^{\mathrm{aux}}$ 通过冻结的 LO-VAE 解码器对预测干净潜变量的最后两帧（6 帧训练中对应 2.5 s 和 3.0 s）施加射线深度分类与回归损失，进一步约束远期潜变量的几何锐度。对于 6 秒（12 帧）长时程预测，模型以 6 帧为单位分两块自回归微调与滚动生成。[§3.2，补充材料 §A.3](https://arxiv.org/html/2611.11912v1#S3.SS2)

## 关键图与可视化结果

![原论文图 2：LO-World 整体架构，包含联合编码占据与距离图的 LO-VAE 以及缓存历史上下文的流匹配生成器 LO-Former](../../assets/papers/lo-world-figure-2.png)

图 2 上半部分为 LO-VAE：上方分支将 3D 语义占据折叠为 Occupancy BEV 特征，下方分支将 LiDAR 球面距离图经 Range Lift 反投影并折叠为 Range-aware BEV，经共享编码器压缩为统一潜变量，再由共享解码器及带 `Detached Occ Context` 跳跃连接的 `Range Head` 恢复双模态输出；下半部分为 LO-Former：包含 $L_{ctx}$ 层上下文块 `Context Block` 与 $L_{flow}$ 层 `Flow Block`，在自车位姿变换矩阵与 `BEVLayout` 条件下经迭代流采样生成未来潜变量序列并送入共享解码器。[官方图 2](https://arxiv.org/html/2611.11912v1#S3.F2)

![原论文图 3：nuScenes 验证集上 2s、4s、6s 的点云与语义占据预测对比，以及左转、直行、右转轨迹条件下的可控生成结果](../../assets/papers/lo-world-figure-3.png)

图 3 (a) 展示了 2 秒、4 秒和 6 秒预测时域下，LO-World 相比 OpenDWM（点云）和 $I^2$-World（占据）能保持更完整的道路走廊与车辆轮廓；图 3 (b) 固定同一历史帧，分别输入直行、右转和左转自车轨迹条件，生成的占据网格与 LiDAR 扫描线随之同步转向并保持几何对齐。补充材料图 A3 同时展示了模型在未见过的倒车轨迹下的退化案例。[官方图 3](https://arxiv.org/html/2611.11912v1#S4.F3)

## 实验结论与证据

### 双模态协同预测、跨数据集泛化与视频生成下游验证

实验主要在 nuScenes（32 线 LiDAR）与 Occ3D-nuScenes（$200\times 200\times 16$，体素 $0.4\text{ m}$）上进行，观测 2 秒（5 帧）预测未来 3 秒（6 帧，主表取 1s、2s、3s 均值）及 6 秒（12 帧）；另在 64 线 Waymo Open Dataset / Occ3D-Waymo 上验证零样本迁移与 50 序列（不到 7% 训练数据）少样本微调。评测指标包括语义占据 mIoU（%）、非空几何 IoU（%）、点云倒角距离 CD（$\mathrm{m}^2$，双向均方距离之和）、点云分布指标 FPD/B-MMD/B-JSD，以及作者提出的跨模态几何联合一致性指标 Joint Consistency（JC，定义见补充材料 §B.3，衡量预测点云与占据是否共同命中同一真实表面体素）。帧率在单张 RTX 4090（批大小 1）上实测，区分不含解码的 Model FPS 与包含全部 6 帧双模态解码的端到端 FPS-E2E。[§4.1，补充材料 §B](https://arxiv.org/html/2611.11912v1#S4.SS1)

| 评测设置与原表位置 | 方法与输入/条件 | 占据 Avg mIoU / IoU (%) ↑ | LiDAR Avg CD ($\mathrm{m}^2$) ↓ / FPD ↓ | FPS (Model / E2E) ↑ | 比较条件与边界 |
| --- | --- | ---: | ---: | ---: | --- |
| 表 1–2，nuScenes 3s 预测 | GenieDrive（仅占据 / 轨迹条件） | 42.59 / 51.80 | — / — | 41.38 / — | 最强单占据基线之一，不生成点云 |
| 表 1–2，nuScenes 3s 预测 | LaGen（仅 LiDAR / 轨迹+框+地图） | — / — | 0.83 / — | — / — | 含框与地图条件的点云生成基线 |
| 表 1–2，nuScenes 3s 预测 | UniScene（占据级联 / 轨迹+框+地图） | 30.01 / 33.38 | — / 976.47 | — / 0.19 | 分阶段先占据后点云，端到端速度慢 |
| 表 1–2，nuScenes 3s 预测 | LO-World-T*（单模态自对照，仅轨迹） | 45.28 / 53.47 (仅 O) | 0.82 / 8.84 (仅 L) | 48.25 / 28.16 | 移除另一模态后的同架构基线 |
| 表 1–2，nuScenes 3s 预测 | LO-World-T（双模态 O&L / 仅轨迹） | 46.01 / 57.46 | 0.70 / 5.16 | 45.20 / 26.26 | 双模态互促，IoU 从 53.47% 升至 57.46%，CD 从 0.82 降至 0.70 |
| 表 1–2，nuScenes 3s 预测 | LO-World-TBM（双模态 / 轨迹+框+地图） | 55.15 / 58.82 | 0.58 / 4.68 | 42.46 / 25.31 | 引入外部 3D 框与地图条件，CD 比 LaGen 降 30.1% |
| 表 4，Waymo 跨传感器迁移 | LO-World-T（零样本 / 50 序列微调） | 41.31 / 58.30 \| 46.00 / 61.08 | 0.91 \| 0.51 (1s CD) | — | 32 线 nuScenes 迁移至 64 线 Waymo（202 验证序列） |

表 1 与表 2 的同架构单/双模态对照直接验证了双向正则化假设：在相同轨迹条件下，联合输入占据与 LiDAR 的 LO-World-T 相比仅用占据的 LO-World-T* 将几何 IoU 从 53.47% 提升至 57.46%（mIoU 从 45.28% 升至 46.01%），同时相比仅用 LiDAR 的 LO-World-T* 将平均 CD 从 $0.82\text{ m}^2$ 降至 $0.70\text{ m}^2$、FPD 从 8.84 降至 5.16。当以相机预测的 STC 占据替代真值占据作为历史输入时（LO-World-STC），加入 LiDAR 观测同样使平均 mIoU 比纯相机 $I^2$-World-STC 从 18.97% 升至 20.68%。在下游应用中（表 5），将 LO-World-TBM 零样本外推生成的 12 Hz 占据序列输入 GenieDrive 微调 81 帧多视角视频生成，FVD 从 2 Hz 真值占据条件下的 92.78 降至 60.41，下游 BEVFormer 感知 mIoU 与 mAP 分别升至 34.83% 和 27.15%。[§4.2，表 1–5](https://arxiv.org/html/2611.11912v1#S4.SS2)

### 共享潜空间、混合表征与非对称流层消融

表 6 对比了三种多模态融合方式：(a) 独立编码后拼接两模态 token、(b) 独立潜空间配跨模态注意力、(c) 本文共享 BEV 潜空间。共享潜空间不仅取得最高的占据 IoU（57.46% vs. 54.08%/54.71%）和最低的 LiDAR CD（0.70 vs. 0.84/0.80），还将衡量两模态空间一致性的 JC 从 0.52/0.55 大幅提升至 0.77，且端到端帧率（26.26 FPS）显著高于双分支方案（17.76/10.24 FPS）。若把混合距离图—体素表征替换为常规粗体素化，LiDAR CD 会恶化至 0.92、FPD 暴涨至 75.23；若靠加密体素网格把 CD 压回 0.75，端到端帧率则会从 26.30 FPS 跌至 6.72 FPS。[§4.3，表 6](https://arxiv.org/html/2611.11912v1#S4.SS3)

表 7 消融了 LO-Former 的非对称设计：若去掉单次缓存的 Context Block，改用总层数相同的 12 层纯流网络在每步重复计算，不仅 mIoU 从 46.01% 降至 43.60%，端到端帧率也从 26.26 FPS 降至 18.43 FPS。采样步数从 1 步增至 4 步使点云 CD 从 0.83 降至 0.70，继续增至 8 步仅将 CD 微降至 0.68 却使占据 mIoU 从 46.01% 掉到 43.80%，因此 4 步是兼顾双模态质量与实时性的平衡点。[§4.3，表 7，补充材料表 A5](https://arxiv.org/html/2611.11912v1#S4.SS3)

## 应用场景与启发

对于需要同时使用体素占据（做通用障碍物避障）和点云（做高精度定位或几何校验）的世界模型与仿真团队，LO-World 的“球面距离图对数深度 + 局部体素池化 + 高度折叠 BEV”提供了一套兼顾扫描线保真度与 2D 卷积高吞吐的通用编码器；而 LO-Former 将重计算量的时空历史聚合剥离为单次缓存、仅用 4 层轻量网络跑 4 步流匹配的架构，可直接迁移到各类多帧点云或 BEV 预测任务中以降低在线采样延迟。

## 局限与阅读风险

需要留意三点边界：第一，表 1–2 中性能最高的 LO-World-TBM 依赖外部给定的未来每一帧 3D 目标框与 HD 地图布局作为条件，这些未来前景框并非由 LO-World 自身预测；仅依赖自车轨迹的实用版本应看 LO-World-T 的指标。第二，补充材料 §D 与图 A3 明确展示了模型在倒车（Reverse ego-motion）轨迹下的失败案例——由于训练集中不含倒车样本，预测的周围占据明显残缺、点云变得稀疏。第三，下游实验仅验证了用预测占据驱动视频生成，尚未测试预测出的占据与点云直接输入规划器时的闭环安全收益。[补充材料 §A.4、§D](https://arxiv.org/html/2611.11912v1#A1.SS4)

## 后续跟进

### 最小验证与停止条件

- **当前资源**：2026-11-14 已核实官方 GitHub 仓库（`https://github.com/lzzzzzm/LO-World`，含 `configs/`、`docs/`、`externals/chamferdist/`、`projects/`、`third_party/`、`tools/` 目录与 `README.md` 安装评测说明）及 HuggingFace 模型库（`https://huggingface.co/JimmyLiaoo/LO-World`，已公开 `occ_lidar_vae.pth`、`bev_world_6f.pth`、`bev_world_12f_autoregressive.pth` 等完整预训练权重与 `SHA256SUMS`）。
- **最小实验**：下载公开的 `occ_lidar_vae.pth` 与 `bev_world_6f.pth` 权重，在 nuScenes 验证集子集上运行 1、2、4、8 步欧拉采样，复核补充材料表 A5 中“步数增加导致点云 CD 改善但占据 mIoU 小幅下降”的现象，并测试在输入历史帧中混入帧间位姿噪声时联合一致性指标 JC 的变化。
- **成功信号**：4 步采样下实测 FPS-E2E 达到 20 FPS 以上，JC 保持在 0.75 左右，且双模态权重相比单模态配置在遮挡车辆边界处具有更低的距离图深度误差。
- **停止/转向条件**：若在自车急转弯或无未来 3D 框先验（LO-World-T）的远期（4–6 秒）滚动预测中，动态车辆出现明显残影或消失（表 3 显示 LO-World-T 在 4s/5.5s 的点云 CD 为 1.49/2.12，高于带框的 1.10/1.52），则需在潜空间流网络中补充显式的目标运动查询，而非仅靠自车轨迹条件化。

### 来源与核验记录

本报告基于 2026-11-09 UTC 提交（2026-11-10 arXiv 公告）的 `arXiv:2611.11912v1` PDF、LaTeX 源码及补充材料（2026-11-14 核验），核对了 §1–4、补充材料 §A–D、式 (1)–(8)、式 (A1)–(A7)、表 1–7、表 A1–A6 以及官方图 2、图 3，并确认了西安交通大学作者单位、GitHub 仓库文件树与 HuggingFace 权重列表。相关工作对照核查了 OccWorld（ECCV 2024，`arXiv:2311.16038`）与 UniScene（CVPR 2025，`arXiv:2412.05435`）原文。本轮仅完成文献、代码树与权重清单核验，未下载数据集运行推理。
