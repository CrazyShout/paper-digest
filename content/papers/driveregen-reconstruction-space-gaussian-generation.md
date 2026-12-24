---
{
  "id": "driveregen-reconstruction-space-gaussian-generation",
  "tag": "3d-reconstruction",
  "tags": [
    "3d-reconstruction",
    "world-models"
  ],
  "title": "DriveReGen: Generating Driving Scenes as Gaussians in Reconstruction Space",
  "source": "ICLR 2027 (accepted; formal proceedings pending) / arXiv:2612.36641v1 (2026-12-22) / https://arxiv.org/abs/2612.36641 / Project: https://yvanliang.github.io/DriveReGen/ / Repository (release pending): https://github.com/yvanliang/DriveReGen",
  "authors": [
    "Yiyuan Liang",
    "Changxin Gao",
    "Nong Sang",
    "Yang Xiao",
    "Honglin Li",
    "Tao Chen",
    "Zhennan Wu"
  ],
  "affiliations": [
    "School of Artificial Intelligence and Automation, Huazhong University of Science and Technology",
    "National Key Laboratory of Multispectral Information Intelligent Processing Technology, Huazhong University of Science and Technology",
    "Dongfeng Motor Corporation Research & Development Institute"
  ],
  "comment": "针对二维驾驶视频生成缺乏跨视角三维几何一致性、先生成视频再重建 3DGS 易出现几何—表观失配、且前馈重建隐空间（DGGT）存在逐片段非度量尺度歧义与解码器视场角（FOV）偏移的问题，提出在重建状态空间联合生成三维高斯场景、天空图谱及逐片段标定参数（对数度量尺度与解码器水平/垂直 FOV）的 DriveReGen，并配合每步流采样内的两阶段标定感知布局控制与零推理附加开销的分层解码监督（HDS）。在 Waymo 验证集 404 个前视片段（推理无需目标场景图像或激光雷达）上，DriveReGen 将 FVD 较体素引导基线 InfiniCube 降低 58.0%（260.77 vs 621.18）、车道线 F1 提升 3.77 个百分点、道路与目标激光雷达深度 AbsRel 降低 17.0%（0.0802 vs 0.0966），同时单张 A800 生成耗时缩短 2.95 倍、峰值显存降低 50.2%（模型代码尚待发布）。"
}
---

## 一句话定位

可控自动驾驶场景合成若仅在图像空间投影高精地图（HD Map）与动态目标轨迹来驱动二维视频扩散模型，无法保证跨帧及跨相机偏移视角的三维几何一致性；若改为“先生成体素或视频、再重建三维高斯泼溅（3DGS）”的多阶段级联管线（如 `InfiniCube`），又常因中间视频表观与重建几何失配而产生车体朝向错乱、远景悬浮伪影及高昂显存开销。本文获 ICLR 2027 录用的 **`DriveReGen`** 转而在前馈动态重建模型 `DGGT` 的隐状态空间中直接联合建模几何与外观，攻克了将无标定前馈重建空间用于度量级驾驶布局控制的核心障碍——**不同场景每 `DGGT` 单位对应的物理米数随片段剧烈波动（图 2a 训练集参考中位数约 `28.136 m/unit`，跨场景分布宽泛），且高斯解码器等效视场角（FOV）与物理相机真实内参存在系统偏差（图 2b）**。`DriveReGen` 先通过带高斯尺寸—深度比对数一致性损失 $\mathcal{L}_\rho$ 的 `12:1` 场景分词器压缩 `DGGT` 四层特征，再用单一条件整流流（Rectified Flow）同步去噪场景潜变量、共享半球天空图谱以及片段级标定参数（对数度量尺度与解码器双轴 FOV）；在每个流采样步内执行“先物理内参二维投影对齐、后用解码标定参数转换三维射线与度量深度”的**两阶段标定感知布局控制**，并在训练期引入穿过冻结解码器与可微渲染器反传特征、几何与图像误差的**分层解码监督（HDS）**，最终经物理内参中心与协方差导出（`Physical-K export`）生成可任意偏移相机重渲染的度量 3DGS 场景。在 **Waymo Open Dataset** 验证集 `404` 个前视片段（推理期仅输入文本、目标相机内外参、HD 地图与 3D 轨迹框，无需任何目标场景 RGB 或激光雷达）上，`DriveReGen` 取得 **`37.15` FID 与 `260.77` FVD**（较 `InfiniCube` 的 `59.74 / 621.18` 降低 `58.0%` FVD，甚至优于 `OpenDWM` 重建前的原始二维生成视频 `44.74 / 369.32`），道路与目标激光雷达深度 `AbsRel` 较 `InfiniCube` 降低 **`17.0%`**（全集 `0.0802` vs `0.0966`，自车运动子集 `0.0621` vs `0.0975`），在 `±2 m`、`±4 m`、`±6 m` 横向及 `+4 m` 纵向离轨相机偏移下保持最高车道对齐 `F1` 与最低视觉退化，且单张 NVIDIA A800 生成 10 帧平均耗时 `142.10 s`、峰值显存 `19.12 GiB`（较 `InfiniCube` 提速 **`2.95×`**、省显存 **`50.2%`**）。需注意生成器仅在 Waymo 前视相机数据上从头训练，对罕见积雪路面等训练外极端天气泛化受限，且截至核验日官方 GitHub 仓库仅托管静态项目主页，模型与训练代码尚待公开。

## 论文要解决的问题

### 问题与假设

面向仿真测试与数据增广的三维驾驶场景生成，要求在**推理期完全不接触目标场景观测图像或激光雷达点云**的前提下，仅凭文本提示 $T$、请求渲染的物理相机序列 $\mathbf{C} = \{\mathbf{K}_i^{\mathrm{phys}}, \mathbf{T}_i^{\mathrm{met}}\}_{i=1}^N$（归一化画布上的物理内参与米制度量外参）、矢量高精地图 $M$ 及交通参与者三维框轨迹 $G$，一次性生成几何连贯、外观真实且严格服从米制三维布局的动态 3DGS 场景（Section 1 & Section 3.1）。现有技术路线在此面临三重结构性矛盾：

- **二维投影视频生成与“视频到 3DGS”两阶段管线的几何失配**：`DriveDreamer-2`、`DrivingDiffusion`、`OpenDWM` 等视频扩散模型仅把地图与三维框投影到二维像平面做布局控制，缺少共享三维场景约束；当后续接上冻结前馈重建器（如 `OpenDWM + DGGT` 或 `Cosmos3 + DGGT`）恢复 3DGS 时，不仅单帧纹理模糊或相机视场域差（如 `Cosmos3` 广角画面露出自车引擎盖）会直接引发三维结构扭曲（Figure 4），而且无尺度前馈重建器必须依赖自车平移轨迹比值才能事后换算米制尺度——**一旦遇到红灯停车或慢速蠕行片段（自车位移接近零），基于轨迹比的尺度估计即失效**（Section 4.1 & Appendix B.8）。至于 `InfiniCube` 这类“稀疏体素扩散 $\to$ `Wan-14B` 视频生成 $\to$ 高斯重建”三阶段流水线，生成的视频外观与粗体素几何仍难以严丝合缝，且仅支持车辆控制、单片段串联推理耗时逾 `419 s`（Appendix B.1）。
- **前馈重建状态空间的非度量尺度与解码器 FOV 歧义（Section 3.1，Figure 2a–b）**：直接在几何基础模型隐空间做生成（如通用场景方法 `OneWorld`）虽能让单一潜状态同时决定几何与外观，但主流驾驶度量前馈重建器（如 `ReconDrive`、`Instant NuRec`）的解码器额外依赖观测图像对齐的三维查询点或辅助特征，脱离目标场景 RGB 后无法仅凭主干潜变量运行原解码头（Section 2.1）。作者选用的无位姿前馈 4D 重建骨干 `DGGT` 虽能从纯补丁特征解码像素对齐高斯、深度与动态概率，却继承了 `VGGT` 的逐场景归一化机制：对任意正数 $\lambda > 0$，同步缩放三维点与相机中心既不改变透视投影，也不改变高斯几何平均尺寸与深度的比值 $\rho_{i,p} = \bar{\sigma}_{i,p}/d_{i,p}$（Eq. 2），导致每个片段的“米 / DGGT 单位”比例 $s$ 随生成的具体场景几何而变；同时，`DGGT` 解码头隐含的相机视场角 $(\phi_x, \phi_y)$ 与物理相机 $\mathbf{K}_i^{\mathrm{phys}}$ 存在明显偏离（训练集均值为水平 `36.13°`、垂直 `25.85°`，且随片段变化，Appendix B.1）。由于 $s$ 与 $(\phi_x, \phi_y)$ 本身取决于待生成的场景状态，无法在采样前作为固定常数输入。
- **纯潜空间流匹配损失对解码后渲染与几何缺乏直接约束**：`DGGT` 的四层特征拼接在每个帧—补丁位置高达 `12,288` 维；经分词器压缩后，若仅像常规潜在扩散模型那样在标准化潜空间优化整流流均方误差，既无法阻止分词往返中“更小高斯配更高不透明度产生近似像素”的尺寸—不透明度歧义，也无法直接约束冻结解码头输出的深度、四元数朝向及合成图像质量（Section 3.2 & Section 3.4）。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| DGGT（Chen et al.，CVPR 2026，[CVF OpenAccess](https://openaccess.thecvf.com/content/CVPR2026/html/Chen_DGGT_Feedforward_4D_Reconstruction_of_Dynamic_Driving_Scenes_using_Unposed_CVPR_2026_paper.html) / [arXiv:2512.03004](https://arxiv.org/abs/2512.03004)）与 Instant NuRec（[本站报告](../instant-nurec-feedforward-3dgs/)，arXiv:2607.14203） | 均为从已观测图像前馈重建动态驾驶 3DGS 的模型：`DGGT` 从无标定图像一步预测非度量归一化场景状态、相机 FOV、深度、动态概率与像素对齐高斯；`Instant NuRec` 输入标定多相机视频，通过深度提升的三维查询点解码度量层化高斯。 | 二者均需目标场景真实图像作为输入，属于**观测重建**而非从布局无中生有的场景生成（且 `Instant NuRec` 解码器依赖观测对齐查询，脱离目标图无法单独解码主干潜特征）；`DriveReGen` 冻结复用 `DGGT` 稠密解码头，在推理零目标图像、零激光雷达条件下联合生成重建潜状态与逐片段度量标定参数。 |
| InfiniCube（Lu et al.，ICCV 2025，[arXiv:2412.03934](https://arxiv.org/abs/2412.03934)） | 采用“稀疏米制体素扩散 $\to$ 体素投影引导 `Wan-14B` 视频生成 $\to$ 体素与视频融合前馈重建动态 3DGS”三阶段级联流水线，官方管线仅支持车辆类别轨迹控制。 | `DriveReGen` 省去独立的体素扩散与 14B 视频生成阶段，在单一共享注意力整流流中同步生成几何、外观与度量标定，同时支持车辆、行人与骑行者三类三维轨迹框控制；在 Waymo 上将 FVD 降低 `58.0%`、车辆 `G-LET-mAP` 从 `0.0945` 提至 `0.3504`（Table 13），单卡推理提速 `2.95×` 并节省 `50.2%` 峰值显存。 |
| OneWorld（Gao et al.，ECCV 2026，[DOI:10.1007/978-3-032-37372-4_6](https://doi.org/10.1007/978-3-032-37372-4_6)） | 在通用三维统一表征自编码器（前馈重建模型状态空间）内直接训练生成模型，使几何与表观从同一潜状态联合解码。 | 通用重建空间生成未解决自动驾驶米制高精地图与三维框所需的**逐场景度量尺度 $s$ 与解码器—物理相机内参（FOV）失配**；`DriveReGen` 将标定向量 $\gamma$ 纳入联合流状态，并通过两阶段布局控制与 `Physical-K` 协方差变换打通米制布局输入与物理相机偏移渲染（消融证实固定训练集标定常数会使 `AbsRel` 恶化 `52.6%`，Table 7）。 |
| WorldSplat（Zhu et al.，ICLR 2026，[OpenReview](https://openreview.net/pdf/121ca339c9e3005a74d06c33ee36cef5432bf0de.pdf)）、CVD-STORM（Zhang et al.，2025，[arXiv:2510.07944](https://arxiv.org/abs/2510.07944)）与 SplatFlux（[本站报告](../splatflux-latent-4d-gaussians/)，arXiv:2610.28257） | 从多视角或单目视频扩散潜变量解码 4D 高斯；其中 `WorldSplat` 与 `CVD-STORM` 仅用重建/渲染损失训练分词器或高斯解码器，而生成器本身仅受潜空间去噪目标约束。 | `DriveReGen` 除了在分词器预训练阶段显式约束尺度不变的高斯尺寸—深度比 $\mathcal{L}_\rho$ 外，还在生成器流匹配训练阶段引入分层解码监督 `HDS`，穿过冻结分词解码器、`DGGT` 几何头与可微渲染器将四层特征、稠密几何属性及请求视角 RGB 梯度直接反传至流生成器，在不增加任何推理开销的前提下将 FVD 从 `288.33` 降至 `260.77`、目标 `mAP` 从 `0.0919` 提至 `0.1251`（Table 7）。 |

## 方法和系统设计

### 输入输出与流程

`DriveReGen` 将 $N$ 帧前视片段（主实验 $N=10$，$10\text{ Hz}$，分辨率 $518\times 350$）的场景生成建模为条件联合分布 $p(\mathcal{F}, \mathcal{E}, \gamma \mid T, \mathbf{C}, M, G)$（Eq. 3）。按照数据在训练与推理管线中的真实流动顺序（Section 3.1–3.4 & Appendix A.1–A.5，见下文 Figure 3），系统由四个紧密衔接的部分组成：

- **重建状态定义与 `12:1` 尺寸—深度保真场景分词器（Section 3.1–3.2 & Appendix A.1）**：冻结的 `DGGT` 主干将每帧图像编码为 $P$ 个补丁 token，其稠密预测头读取第 $\Lambda = \{4, 11, 17, 23\}$ 共 4 个层级的特征 $\mathbf{J}_i^\ell = [\mathbf{D}_i^\ell; \mathbf{A}_i^\ell] \in \mathbb{R}^{3C}$（$C=1024$，含 $C$ 维 `DINO` 流 $\mathbf{D}_i^\ell$ 以解码动态概率 $m_i = \mathcal{H}_{\mathrm{dyn}}(\{\mathbf{D}_i^\ell\})$，以及 $2C$ 维帧内/跨帧注意力流 $\mathbf{A}_i^\ell$ 以解码深度 $d_i = \mathcal{H}_{\mathrm{depth}}(\{\mathbf{A}_i^\ell\})$，两者拼接解码像素对齐高斯属性 $\mathbf{a}_i = \mathcal{H}_{\mathrm{gs}}(\{\mathbf{J}_i^\ell\})$，Eq. 1），每个帧—补丁位置共 $4 \times 3072 = 12,288$ 维且不含相机 token。为避免扩散模型直接生成高冗余的 `12,288` 维状态，场景分词编码器 $\mathcal{Q}_{\mathrm{enc}}$ 先对每层三个流分别做独立线性投影，再通过可学习跨层注意力查询池化及局部卷积 + 帧内/跨帧时空注意力块，将其 `12:1` 压缩为 `1,024` 维潜变量 $\mathbf{z}_0 \in \mathbb{R}^{N\times P\times 1024}$（经训练集固定均值方差标准化为 $\widetilde{\mathbf{z}}$）；分词解码器 $\mathcal{Q}_{\mathrm{dec}}$ 则逆向恢复全部 4 层特征供冻结 `DGGT` 稠密头直接解码。
- **场景—天空—标定联合整流流（Section 3.2 & Appendix A.1–A.3）**：除帧—补丁级场景潜变量 $\mathbf{z}$ 外，系统同步建模两个片段级全局变量：（1）覆盖首帧相机上半球、分辨率 $128\times 256$（切分为 $8\times 8$ RGB 补丁并直接标准化）的共享方向性天空图谱 $\mathcal{E}$，用于无穷远背景透射合成；（2）三维标定向量 $\gamma = (\eta_s, \eta_x, \eta_y)$，其中 $\eta_s = \log s$（$s$ 为每 `DGGT` 单位对应的物理米数）、$\eta_q = N^{-1}\sum_{i=1}^N \log\tan(\phi_{q,i}/2)$（$q \in \{x, y\}$，对应片段共享解码器等效水平/垂直视场角）。三者在共享流时间 $t \in [0, 1]$ 下各自采样独立标准高斯噪声组成含噪状态 $\mathbf{y}_t = [\mathbf{z}_t; \mathcal{E}_t; \gamma_t]$，连同流时间嵌入 $e(t)$、相机编码 $c_C$ 与 `Qwen3` 文本嵌入 $c_T$ 一并送入 `28` 层（隐藏维度 `1,440`、20 头、头维 `72`；另有 24 层紧凑配置）的**共享全注意力 Transformer**（通过三轴 `mRoPE` 对齐时空网格与特定偏移坐标，Table 8），使标定解码器能够直接读取当前去噪中的全局场景状态，率先解码出干净标定预测 $\widehat{\gamma}$，同时由天空解码器输出 $\widehat{\mathcal{E}}$。
- **单步内两阶段标定感知布局控制（Section 3.3 & Appendix A.2–A.3）**：在**每一个流采样步内部**，条件控制按标定信息是否就绪拆成前后两级——**第一阶段（图像空间光栅引导，共享注意力之前）**：由于 $M, G$ 与请求物理相机 $\mathbf{C}$ 同处米制世界系，直接用已知物理内参 $\mathbf{K}_i^{\mathrm{phys}}$ 和米制位姿将高清地图折线与三维框投影为无量纲二维光栅图（完全不需要未知的 $s$ 或解码器 FOV），经独立卷积主干编码后直接相加到含噪场景补丁 $\mathbf{z}_t$ 上，引导共享 Transformer 对齐各视图语义位置；**第二阶段（解码标定驱动的米制三维适配，共享注意力之后、`DDT` 头之中）**：拿到当前步标定解码器刚预测出的 $\widehat{\gamma} = (\widehat{\eta}_s, \widehat{\eta}_x, \widehat{\eta}_y)$（前 5k 训练步截断此路径向标定解码器的梯度，5k–15k 步线性升至 `1`，Appendix A.4），恢复预测尺度 $\widehat{s} = e^{\widehat{\eta}_s}$ 与解码器内参 $\mathbf{K}^{\mathrm{rec}} = \mathbf{K}(\widehat{\phi}_x, \widehat{\phi}_y)$，把米制地图采样点（每补丁保留各语义组最近有效样本的解码器射线比与对数重建深度及有效位）和每个动态目标三维框的 **8 个有序角点 + 归一化相机系速度**（按投影覆盖率与近距优先深度权重池化到补丁）编码为重建空间三维特征，经自适应 `RMSNorm` 缩放/移位与零初始化残差门控调制 2 层高维 `Scene DDT Head`（`2,048` 通道、16 头，`151.1M` 参数），最终输出干净场景潜变量预测 $\widehat{\mathbf{z}}_0$。
- **`Physical-K` 物理相机导出与滑动窗口长序列生成（Section 3.2–3.3 & Appendix A.2, A.5）**：采样结束后，先用解码器内参 $\mathbf{K}^{\mathrm{rec}}$ 与按 $\widehat{s}$ 缩放平移量的请求位姿构造原生高斯；为在真实物理相机 $\mathbf{K}_i^{\mathrm{phys}}$ 及离轨新视点下无畸变渲染，执行**物理内参导出（Physical-$K$ export）**——保持每个高斯的预测深度 $d_{i,p}$、颜色、不透明度、动态属性与跨帧融合关系不变，在各自源相机坐标系下通过雅可比线性变换 $\mathbf{J}_i$ 将高斯三维中心与三维协方差矩阵同步重映射到物理相机反投影射线位置（Eq. 11），此后切换任意横向/纵向偏移相机只需修改渲染位姿（平移量除以 $\widehat{s}$），导出的三维高斯场景与天空图谱固定复用、无需重新采样。对于超出 10 帧的更长序列（如 `29` 帧与 `57` 帧），推理期维护单一全序列场景潜变量及**全局共享的单一标定 $\gamma$ 与天空图谱 $\mathcal{E}$**，在每个 Euler 步融合重叠 10 帧窗口的速度场同步更新（Appendix A.5）。

### 关键公式与直觉

**高斯尺寸—深度比对数一致性损失（Eq. 2 & Eq. 4）**：设冻结 `DGGT` 头从任意重建状态 $\mathcal{X}$ 在第 $i$ 帧像素 $p$ 处解码出的三维高斯三轴尺度几何均值为 $\bar{\sigma}_{i,p} = (\prod_{j=1}^3 \sigma_j)^{1/3}$、光轴深度为 $d_{i,p}$。虽然乘任意全局尺度 $\lambda > 0$ 不改变比值 $\rho_{i,p} = \bar{\sigma}_{i,p}/d_{i,p}$（Eq. 2），但 `12:1` 分词压缩若破坏了局部 $\rho_{i,p}$，解码出的高斯图元就会相对其所在深度过小（产生空洞裂纹）或过大（糊成团块）。分词器预训练因此在直接解码与往返解码均有效、静态、非天空且不透明度高于 `0.05` 的像素支撑集 $\Omega$ 上直接施加对数比值 $L_1$ 约束（Eq. 4，权重 `0.3`）：

$$
\mathcal{L}_{\rho} = \mathbb{E}_{(i,p) \in \Omega} \left\lvert \log \rho_{i,p}\!\left(\mathcal{Q}_{\mathrm{dec}}\!\left(\mathcal{Q}_{\mathrm{enc}}(\mathcal{F})\right)\right) - \log \rho_{i,p}(\mathcal{F}) \right\rvert, \qquad \rho_{i,p} = \frac{\bar{\sigma}_{i,p}}{d_{i,p}}
$$

对数差使放大 $k$ 倍与缩小 $1/k$ 倍受到对称惩罚，且当局部尺寸与深度按同一比例伸缩时恰好为零，既彻底解耦了未知的全局米制尺度，又消除了渲染损失自身无法约束的“尺寸—不透明度”模糊性（Appendix B.5 实测使配对中位比值从无此项时的 `0.7964` 逼近理想值 `1` 达 `0.99985`）。

**联合整流流、两阶段标定射线转换与物理内参协方差导出（Eq. 5–6 & Appendix Eq. 11–13）**：在线性插值路径 $\mathbf{y}_t = (1-t)\mathbf{y} + t\boldsymbol{\epsilon}$ 上，联合整流流对场景、天空、标定三组变量 $r \in \{z, \mathcal{E}, \gamma\}$ 以时间下界截断 $\delta_t = \max(t, t_0)$（$t_0 = 0.05$，采样网格最小调用时刻 $t_{49} = 10/59 \approx 0.1695 > t_0$）优化干净预测均方误差 $\mathcal{L}_{\mathrm{RF}} = \sum_r \mathbb{E}\big[w_r(t)\,\delta_t^{-2}\lVert \widehat{\mathbf{y}}_0^{\,r} - \mathbf{y}^r\rVert_2^2\big] = D_z + 0.5 D_{\mathcal{E}} + 0.1 D_\gamma$（Eq. 5 & Eq. 14）。给定第 $i$ 帧相机系下的米制三维布局点 $\mathbf{x}_i$（正光轴深度 $x_{i,z} > 0$），第二阶段先用物理内参求得归一化像平面像素 $\bar{\mathbf{p}}_i = (u_i, v_i, 1)^\top = \mathbf{K}_i^{\mathrm{phys}}\mathbf{x}_i / x_{i,z}$，再用当前步预测的解码器内参 $\mathbf{K}^{\mathrm{rec}}$（主点 $(1/2, 1/2)$，焦距 $[2\tan(\widehat{\phi}_q/2)]^{-1}$）和预测尺度 $\widehat{s}$ 映射为重建空间射线 $\mathbf{r}_i$、三维条件坐标 $\mathbf{q}_i$ 及送入适配器的三维特征 $\psi_i$（Eq. 6 & Eq. 13）：

$$
\mathbf{r}_i = \big(\mathbf{K}^{\mathrm{rec}}\big)^{-1}\bar{\mathbf{p}}_i, \qquad \mathbf{q}_i = \frac{x_{i,z}}{\widehat{s}}\,\mathbf{r}_i, \qquad \psi_i = \begin{bmatrix} 2\tan(\widehat{\phi}_x/2)\big(u_i - \tfrac{1}{2}\big) \\ 2\tan(\widehat{\phi}_y/2)\big(v_i - \tfrac{1}{2}\big) \\ \log x_{i,z} - \log \widehat{s} \end{bmatrix}
$$

这一变换精妙地满足 $\pi(\mathbf{K}^{\mathrm{rec}}\mathbf{q}_i) = \pi(\mathbf{K}_i^{\mathrm{phys}}\mathbf{x}_i)$（Eq. 12）：它在像平面像素位置上与第一阶段物理投影严格对齐，同时把张角与轴向深度无缝翻译进冻结 `DGGT` 解码头所预期的非度量内参坐标系。而在最终导出渲染时，记首帧参考相机系下的旋转为 $\mathbf{R}_i^a$、缩放后相机中心为 $\mathbf{c}_i = \mathbf{t}_i^a / \widehat{s}$，定义内参重映射矩阵 $\mathbf{A}_i = (\mathbf{K}_i^{\mathrm{phys}})^{-1}\mathbf{K}^{\mathrm{rec}}$ 与世界系线性变换 $\mathbf{J}_i = \mathbf{R}_i^a \mathbf{A}_i (\mathbf{R}_i^a)^\top$，则每个高斯中心 $\boldsymbol{\mu}_{i,p}$ 与协方差 $\boldsymbol{\Sigma}_{i,p}$ 按下式导出（Appendix A.2 Eq. 11）：

$$
\boldsymbol{\mu}'_{i,p} = \mathbf{J}_i(\boldsymbol{\mu}_{i,p} - \mathbf{c}_i) + \mathbf{c}_i = \mathbf{R}_i^a\big(\mathbf{K}_i^{\mathrm{phys}}\big)^{-1}\bar{\mathbf{p}}\,d_{i,p} + \mathbf{c}_i, \qquad \boldsymbol{\Sigma}'_{i,p} = \mathbf{J}_i \boldsymbol{\Sigma}_{i,p} \mathbf{J}_i^\top
$$

Appendix Table 10 证明，若仅转换高斯中心而不附带 $\mathbf{J}_i \boldsymbol{\Sigma}_{i,p} \mathbf{J}_i^\top$ 协方差变形，因视场角拉伸失配会导致三维目标检测 `G-LET-mAP` 从 `0.1202` 跌至 `0.0976`，而中心与协方差同步转换则将其推升至最高的 `0.1251`。

**分层解码监督（Hierarchical Decoding Supervision, HDS，Eq. 7–8）**：把整条冻结解码链当作多接口可微测量函数，记教师潜变量为 $\mathbf{z}_0 = \mathcal{Q}_{\mathrm{enc}}(\mathcal{F})$，停止目标分支梯度（$\operatorname{sg}[\cdot]$），同时在四层重建特征、稠密几何头输出与原生解码相机 $\Phi_{\mathrm{dec}}$ 渲染图像三个层级施加约束（Eq. 7，外层系数均为 `1`，受流时间 $t$ 平滑门控调制，仅在 $t < 0.7$ 的高信噪比区段激活特征、几何与 LPIPS 项，Appendix A.4）：

$$
\begin{aligned}
\mathcal{L}_{\mathrm{HDS}} &= \lambda_{\mathrm{feat}}\, d_{\mathrm{feat}}\!\left(\mathcal{Q}_{\mathrm{dec}}(\widehat{\mathbf{z}}_0),\, \operatorname{sg}\!\big[\mathcal{Q}_{\mathrm{dec}}(\mathbf{z}_0)\big]\right) \\
&+ \lambda_{\mathrm{geo}}\, d_{\mathrm{geo}}\!\left(\mathcal{H}(\widehat{\mathcal{F}}),\, \operatorname{sg}\!\big[\mathcal{H}(\mathcal{F}^\star)\big]\right) \\
&+ \lambda_{\mathrm{img}}\, d_{\mathrm{img}}\!\left(\mathcal{R}\!\left(\mathcal{H}(\widehat{\mathcal{F}}),\, \widehat{\mathcal{E}},\, \Phi_{\mathrm{dec}}(\operatorname{sg}[\mathbf{C}], \operatorname{sg}[\widehat{\gamma}])\right),\, I\right)
\end{aligned}
$$

其中 $d_{\mathrm{feat}}$ 结合跨通道 LayerNorm 后的 $L_1$ 误差与原始余弦距离；$d_{\mathrm{geo}}$ 以教师深度置信度加权比较对数深度、高斯颜色/不透明度/对数尺度、四元数旋转距离 $1 - \lvert \widehat{q}^\top q^\star \rvert$ 与动态概率（同时无加权匹配置信度图）；$d_{\mathrm{img}}$ 结合置信度加权 Charbonnier 损失与 `0.01` 权重的空间 `LPIPS`。注意 $\Phi_{\mathrm{dec}}$ 内的 $\operatorname{sg}[\widehat{\gamma}]$ 仅阻断直接摆动渲染相机走捷径的梯度，而全部三项 `HDS` 损失均可通过第二阶段适配器中未阻断的 $\widehat{\gamma}$ 反向指导标定解码器（Section 3.4）。总训练目标为 $\mathcal{L}_{\mathrm{train}} = \mathcal{L}_{\mathrm{RF}} + \mathcal{L}_{\mathrm{HDS}} + \mathcal{L}_{\mathrm{aux}}$（Eq. 8，$\mathcal{L}_{\mathrm{aux}}$ 含对数标定直接 Smooth-$L_1$ 监督及天空掩码/重投影视图光度感知损失）。

### 训练与推理

- **训练监督来源与推理严格信息边界**：目标帧 RGB $I$（提取 `DGGT` 教师状态与教师预测 FOV）和激光雷达点云（在 `[1, 80] m` 有效像素上取教师深度与 LiDAR 光轴深度帧内中位数比值，并用 `3.5 × 1.4826 MAD` 剔除离群帧后求逆中位数得到真实尺度标签 $s$，Appendix A.2 Eq. 9）**仅用于离线构造训练监督目标**；测试推理期仅输入 `(文本 T, 物理相机参数 C, 高精地图 M, 三维目标轨迹框 G)`，全程不接触任何目标图像或激光雷达，也不做逐场景迭代拟合。
- **训练预算与采样设置（Reproducibility Statement & Appendix A.5, B.1）**：在 Waymo 官方训练集上使用 **32 张 NVIDIA A800 GPU**（BF16 数据并行，全局 batch size `64`）分两阶段各训练 `100,000` 步：（1）分词器在 `10–14` 帧片段上用 AdamW（峰值学习率 $6\times 10^{-4}$）预训练后彻底冻结，期间对潜变量注入 $\xi \sim \mathcal{U}(0, 0.8)$ 的高斯噪声提升解码抗噪鲁棒性；（2）联合整流流在 `10` 帧片段（`75%` 独立片段 + `25%` 保留父片段坐标与标定目标的滑窗裁剪）上采用二维参数 `GMuon` + 其余参数 `AdamW`（学习率 $10^{-4}$ 线性衰减至 $10^{-5}$）训练，`HDS` 权重在第 `5,000` 至 `10,000` 步线性预热开启（相对无 `HDS` 相同步数仅增加约 `16%` 训练耗时）。推理评估使用衰减率 `0.9999` 的 EMA 权重，执行 `N=50` 步带时间偏移 $a=10$ 的 Euler 积分，布局无分类器引导（CFG）尺度为 `1`、文本 CFG 尺度为 `4`（所有 CFG 分支始终保留请求相机 $\mathbf{C}$）。

## 关键图与可视化结果

![原论文 Figure 3：DriveReGen 三模块训练流水线——(a) 保尺寸深度比的重建状态分词编码，(b) 两阶段布局控制的标定感知联合整流流，(c) 穿过冻结解码器与可微渲染器的分层解码监督 HDS](../../assets/papers/driveregen-reconstruction-space-gaussian-generation-figure-1.png)

阅读原论文 Figure 3 建议按顶部输入栏及下方从左到右 `(a) -> (b) -> (c)` 的梯度与数据流向观察：顶部灰框区分了训练专用真值 `Target RGB I` 与推理可用条件（`HD Map M`、`Actor Tracks G`、经 `Cam. Enc.` 编码为 $c_C$ 的 `Camera C`、以及经 `Qwen3` 编码为 $c_T$ 的文本 `Text T`）；左侧蓝框 `(a) Reconstruction-State Encoding` 中，`Target RGB I` 经冻结 `DGGT` 提取 `DINO / Frame / Global` 多层多流特征后，由 `Scene Tokenizer` $\mathcal{Q}_{\mathrm{enc}}$ 依次执行逐流投影、跨层注意力池化与时空块压缩为教师潜变量 `Target Latent` $\mathbf{z}_0$；中间紫框 `(b) Calibration-Aware Joint Flow` 清晰画出了单步内的**两阶段布局控制闭环**——左侧竖条上方 `Image-Space Rasterizer` 先将二维地图/轨迹光栅直接 `Add` 注入含噪场景 token $z_t$，经 `28` 层共享全注意力 Transformer 后，中部 `Calibration Decoder` 率先输出干净标定 $\hat{\gamma}$，其底部输出分两路：左路不截断梯度直接反馈送入左下 `Metric 3D Adapters` 以调制 `Scene DDT Head` 输出 $\hat{\mathbf{z}}_0$（Appendix A.4 说明前 5k 步预热期暂置零倍率，5k–15k 步线性放开该路径梯度），右路经 `sg(\hat{\gamma})` 截断直接相机摆动梯度后连同右侧 `Sky Decoder` 输出的天空图谱 $\hat{\mathcal{E}}$ 一并送入右栏 `Differentiable Renderer` $\mathcal{R}$；最右青框 `(c) Hierarchical Decoding Supervision` 将预测支路 $\hat{\mathbf{z}}_0$ 与停止梯度的目标支路 $\operatorname{sg}(\mathbf{z}_0)$ 同步送入冻结 $\mathcal{Q}_{\mathrm{dec}}$ 与冻结 `DGGT` 头 $\mathcal{H}$，在三个深度接口上用红虚线依次对齐四层特征 $d_{\mathrm{feat}}$、稠密几何属性 $d_{\mathrm{geo}}$ 以及与天空图谱合成渲染后的图像 $d_{\mathrm{img}}$。

![原论文 Figure 4：Waymo 两个典型场景（城市双黄线商业街与阴天高架立交高速路）的生成 RGB（各组上排）与跨帧聚合静态 3DGS 几何俯视渲染（各组下排）定性对比](../../assets/papers/driveregen-reconstruction-space-gaussian-generation-figure-2.png)

原论文 Figure 4 从左至右分六列对照了输入条件 `HD Map and Tracks`、基于真实图像的重建参考上限 `Real RGB + DGGT`（仅作视觉参照，非生成方法）、体素引导级联基线 `InfiniCube`、两款二维视频生成接 `DGGT` 重建基线（`OpenDWM + DGGT`、`Cosmos3 + DGGT`）以及最右侧 `DriveReGen (Ours)`，虚线上下各展示一组 Waymo 验证片段（每组上排为前视相机渲染 RGB，下排为全片段静态高斯跨帧聚合后的斜俯视三维场景）：在虚线上方的城市商业街场景中，`InfiniCube` 前景左车道轿车朝向偏斜且下排三维街道两侧建筑几何粘连杂乱，`OpenDWM + DGGT` 远景车辆细节发虚且道路聚合宽度收窄，`Cosmos3 + DGGT` 因预训练广角行车记录仪视角露出底部自车引擎盖而与 Waymo 针孔前视域严重失配、导致下排 `DGGT` 重建出的三维路面扭曲成黑色漩涡团块；在虚线下方的阴天多层高架桥高速路场景中，`InfiniCube` 在画面上方凭空幻觉出三块带乱码字符的巨型绿色龙门架路牌，导致下排 3DGS 中绿色路牌像帘幕一样塌陷横亘在车道中央，而 `Cosmos3 + DGGT` 的三维路面分裂成条带状残片；相比之下，`DriveReGen (Ours)` 在两组场景中的车道线透视、跨线高架桥三维结构、多车道车辆朝向尺度以及阴天雾气光照上均与最左列三维布局高度吻合，其下排聚合出的平坦完整三维路面与 `Real RGB + DGGT` 重建参考最为接近。

## 实验结论与证据

### 设置与指标

- **评测基准与划分协议（Section 4.1 & Appendix B.1）**：统一在 **Waymo Open Dataset** 官方验证集抽取的 **`404` 个前视片段**（每个验证场景在两个固定且时间隔离的位置各取一段 `10 Hz`、`10` 帧片段，画布分辨率 $518\times 350$；为保证公平，所有方法的失败生成样本均保留在评测集内不予剔除）上评测。其中 `288` 个片段具有有效自车运动（`Ego-motion subset`），其余 `116` 个为慢速或停车片段（自车总位移 `< 2 m`）。由于 `OpenDWM + DGGT` 与 `Cosmos3 + DGGT` 必须靠“请求相机轨迹与 `DGGT` 重建轨迹的长度比”换算米制尺度，凡涉及这两条基线的深度指标均在公共的 `288` 个自车运动片段上统计；而预测逐片段尺度 $\widehat{s}$ 的 `DriveReGen` 与原生米制体素的 `InfiniCube` 则同时在全量 `404` 个片段（`All`）和 `288` 运动子集上对比。离线文本提示由 `MiniMax-M3` 从参考帧生成（`80–110` 词，所有方法共享同一文本且均不输入参考图像；另在 Table 5 剥离所有目标/颜色细节仅留平均 `15` 词的场景与天气摘要做无参考泄漏检验）。
- **三维评估指标体系**：（1）**视觉与文本一致性**：`FID`（越低越好）、`FVD`（越低越好）、`CLIP-T`（越高越好），以及离轨相机横向平移后的增量 `ΔFID`；（2）**米制 RGB–3D 几何与真值激光雷达深度一致性**：一方面用冻结 `Depth Anything V2`（`DA2 Metric VKITTI-Large`，并在 Appendix Table 9 换用更强的 `DA3 Metric-Large` 交叉复核）从各方法自己渲染的 RGB 预测米制伪深度，与渲染高斯光轴米制深度比对相对绝对误差 `AbsRel`（`↓`）、阈值精度 $\delta_1$（比值落入 $1.25$ 内比例，`↑`）与非天空有效覆盖率 `Cov. (%)`；另一方面在 Table 3 直接与**物理相机投影的 Waymo 真值激光雷达点云**在布局受控的道路与目标像素上比对米制 `AbsRel`、`RMSE (m)` 与 $\delta_1$；（3）**三维布局对齐度**：用冻结 Waymo 预训练的 `PersFormer` 检测道路标线与路缘，汇报 `F1 (%)`、召回率 `R (%)` 及 `0–40 m` 匹配横向误差 `X-Err (m)`（注：因 Waymo 地图含图像不可见边界，真实图像上 `PersFormer` 的 `F1` 上限亦为 `16.14%`）；用冻结单目 3D 检测器 `PGD` 在 `30 m` 内评测车辆、行人、骑行者三类（共 `10,781` 个真值框）的 `G-LET-mAP`、召回率 `R`、平移误差 `ATE (m)` 与朝向误差 `AOE (rad)`，并在 Table 13 单独对齐 `InfiniCube` 仅支持的纯车辆协议（`7,387` 个真值车框）。

### 主要结果与比较

| 评测设置与原表位置 | 方法 / 配置 | 关键指标及单位 | 比较条件与边界 |
| --- | --- | ---: | --- |
| Waymo 视觉质量与 DA2 米制一致性（Table 1，404 / 288 片段） | InfiniCube / OpenDWM + DGGT / Cosmos3 + DGGT | FID：`59.74` / `52.72` / `64.83`；FVD：`621.18` / `410.66` / `782.83`；DA2 AbsRel：`0.2290` / `0.3170` / `0.4616`；$\delta_1$：`0.6435` / `0.5827` / `0.5452` | 后两者用自车运动轨迹比对齐尺度（288 片段）；`OpenDWM + DGGT` 的 `CLIP-T` 略高（`31.21`） |
| Waymo 视觉质量与 DA2 米制一致性（Table 1 & Table 11） | **DriveReGen (Ours, 3D)** vs OpenDWM（重建前 2D 视频） | FID：**`37.15`** vs `44.74`；FVD：**`260.77`** vs `369.32`；CLIP-T：`31.13` vs `31.38`；DA2 AbsRel：**`0.1581`**；$\delta_1$：**`0.7330`** | 3D 渲染 FVD 较 `InfiniCube` 降 **`58.0%`**、较 `OpenDWM + DGGT` 降 `36.5%`，且优于重建前原始 2D 视频（Table 11）；换用 `DA3` 后 `AbsRel` 进一步拉大至 **`0.1241`** vs `0.1903`（Table 9） |
| 原视角物理相机布局控制（Table 2 & Table 13，404 片段） | InfiniCube / OpenDWM + DGGT vs **DriveReGen (Ours)** | 车道 F1：`8.66%` / `11.08%` vs **`12.43%`**；X-Err：`0.808` / `0.746` vs **`0.707 m`**；三类目标 mAP：`--` / `0.1113` vs **`0.1251`**；纯车辆 mAP（Table 13）：`0.0945` / `0.3346`（2D 视频）vs **`0.3504`** | 真实图像参考上限为车道 F1 `16.14%`、三类 mAP `0.1957`；纯车辆协议下 `DriveReGen` 的 `mAP` 达 `InfiniCube` 的 **`3.71×`** 且优于 `OpenDWM` 原始 2D 视频 |
| 真值激光雷达道路与目标深度（Table 3，全量 404 片段） | InfiniCube vs DriveReGen（固定尺度 $s_0$ / 预测尺度 $\mathbf{K}^{\mathrm{rec}}$ / **Physical $K$**） | AbsRel：`0.0966` vs `0.1705` / `0.0810` / **`0.0802`**；RMSE：`2.1598` vs `3.1743` / `1.8740` / **`1.8289 m`**；$\delta_1$：`0.8935` vs `0.6708` / `0.9243` / **`0.9272`** | 预测逐片段尺度使 `AbsRel` 从固定尺度 $s_0=28.136$ 的 `0.1705` 直降一半以上；完整版较 `InfiniCube` 降低 **`17.0%` AbsRel / `15.3%` RMSE** |
| 真值激光雷达深度（Table 3，自车运动 288 片段） | InfiniCube / OpenDWM + DGGT / Cosmos3 + DGGT vs **DriveReGen** | AbsRel：`0.0975` / `0.2365` / `0.4024` vs **`0.0621`**；RMSE：`2.1549` / `3.7931` / `6.1207` vs **`1.4376 m`**；$\delta_1$：`0.8967` / `0.6925` / `0.6295` vs **`0.9608`** | 距使用真实视频的 `DGGT direct` 重建参考（`0.0494` AbsRel）仅差 `0.0127` |
| 固定 3DGS 场景离轨相机偏移渲染（Table 4 & Table 16） | InfiniCube / OpenDWM + DGGT vs **DriveReGen (Ours)** | 横向 `±2 m` F1（ΔFID）：`5.75% (11.06)` / `5.63% (23.07)` vs **`11.52% (9.27)`**；横向 `±4 m` F1（ΔFID）：`2.67% (33.28)` / `2.24% (64.25)` vs **`7.31% (26.04)`**；横向 `±6 m` F1（Table 16）：`1.13%` / `0.78%` vs **`3.14%`**；前移 `+4 m` FVD：`677.74` / `411.65` vs **`281.40`** | 固定同一导出高斯场景仅平移相机：`DriveReGen` 在 `±6 m` 大幅偏移下的车道 F1（`3.14%`）仍高于所有基线在 `±4 m` 的得分（最高 `2.67%`） |
| 标定与分层解码监督重训消融（Table 7，404 片段） | 固定常数 `Fixed units` / 仅固定二阶段 `Fixed S2` $\gamma$ / 无 `HDS` / `+RGB` / `+Geometry` / **Full (`+Feature`)** | FVD：`283.97` / `264.32` / `288.33` / `274.85` / `263.12` / **`260.77`**；DA2 AbsRel：`0.2413` / `0.1668` / `0.1672` / `0.1640` / `0.1616` / **`0.1581`**；三类目标 mAP：`0.0862` / `0.0873` / `0.0919` / `0.1150` / `0.1179` / **`0.1251`** | 固定全局单位使 `AbsRel` 飙升 `+52.6%`；仅在第二阶段适配器不用预测 $\widehat{\gamma}$ 即令目标 `mAP` 跌落 `-30.2%`；`FVD`、`AbsRel` 与目标 `mAP` 三步全程单调改善，叠加几何与特征监督后四项指标（含车道 `F1` `11.81->11.77->12.08->12.43`）全面达最优 |

### 消融与证据边界

- **标定感知控制与后处理导出的因果拆解（Table 6, Table 7 & Table 10）**：在固定同一采样潜变量的推理后消融（Table 6）中，生成的对数尺度相对激光雷达真值 `MAE` 仅为 `0.0541`（固定训练集尺度 $s_0$ 为 `0.1600`，使 `DA2 AbsRel` 降低 `25.5%`），生成的解码器水平/垂直 FOV 相对真实视频 `DGGT` 预测值的 `MAE` 仅为 `1.589° / 1.121°`（若直接拿物理相机内参去解码，FOV 偏差高达 `8.287° / 5.332°`，`AbsRel` 退化 `9.5%`）。更有说服力的是 Table 7 的重训对照 `Fixed S2` $\gamma$：该变体依然保留了标定联合生成并在最终解码渲染时使用预测出的 $\widehat{\gamma}$，**唯独在流采样内部第二阶段三维适配器中改用训练集固定标定常数**，结果三维目标检测 `mAP` 直接从 `0.1251` 跌至 `0.0873`、车道 `F1` 从 `12.43%` 降至 `11.40%`，干净地剥离证明了“单步内用预测标定实时重编码三维射线与深度”本身的关键贡献。
- **文本细节泄漏排查、长序列滑窗与跨数据集冻结迁移边界（Table 5, Table 15 & Appendix B.5–B.7）**：为排除 `MiniMax-M3` 参考帧描述词（其中 `158/404` 条提及车辆颜色）带来的潜在优势，Table 5 在 `101` 个片段上将其裁减为平均仅 `15` 个词的纯环境提示（仅含道路类型、天气、时段与光照），`DriveReGen` 的 `FID` 虽从 `66.26` 正常升至 `72.58`，但车辆 `mAP`（`0.317 -> 0.331`）与全面领先优势丝毫未减。通过重叠 10 帧滑窗扩展至 `29` 帧生成时（Appendix B.7 & Table 15，单卡 A800 耗时 `583.36 s`、峰值显存 `22.73 GiB`），`DriveReGen` 取得 `39.96 / 242.44` 的 `FID / FVD`（`InfiniCube` 为 `57.58 / 684.07`），且首尾窗口激光雷达深度误差保持平稳（`0–9` 帧 `0.1928` vs `20–28` 帧 `0.1805`）。此外，将仅在 Waymo 训练的冻结 `DGGT` 与分词器零样本直接用于 `100` 段 `nuScenes` 前视片段做输入视角往返重建，PSNR 达 `26.06 dB`（直接 `DGGT` 为 `26.16 dB`，Figure 8），表明底层压缩重建空间具备跨数据集提供训练目标的潜力。
- **多随机种子与场景级成对统计检验口径（Appendix B.9，Table 17 & Table 18）**：主表采用单次采样后，作者补充了 3 个独立采样随机种子（`FID = 37.00 ± 0.13`、`FVD = 256.8 ± 5.9`、`Lane F1 = 12.28 ± 0.14%`、`Actor mAP = 0.123 ± 0.004`，Table 17，种子波动远小于相对最强基线 `OpenDWM + DGGT` 的领先幅度），并以**整场景（两段同源片段捆绑重抽样）**为单位执行 `1,000 / 2,000` 次双侧置换检验与 `10,000` 次成对自助法（Bootstrap）95% 置信区间检验（Table 18）：`FID` 与 `FVD` 相对全部三个基线均满足 $p \le 0.001$；`0 m / 2 m / 4 m` 车道 `F1`、目标召回率及自车运动子集激光雷达 `AbsRel` 的 95% 置信区间均严格排除了零。唯一跨零的例外是包含 `116` 段静止/慢速片段的全量 `404` 片段激光雷达 `AbsRel` 相对 `InfiniCube` 的差值区间（`-0.016 [-0.033, +0.0003]`），原因恰在慢速/静止片段上两者误差本身已非常接近（`0.203` vs `0.214`，Appendix B.8）。

## 应用场景与启发

`DriveReGen` 对三维世界模型与驾驶仿真数据合成提供了两条可直接复用的机制启发：

- **在无标定前馈几何基础模型之上嫁接“度量控制接口”的通用解法**：随着 `DUSt3R`、`VGGT`、`π³` 与 `DGGT` 等无位姿前馈三维基础模型崛起，如何在它们自带场景归一化歧义与解码内参偏移的潜空间里施加精确的物理米制条件（如高精地图、3D 轨迹框、机器人运动学锚点）成为了共性难题。`DriveReGen` 证明无需推翻重训底层重建骨干，只需将 `3` 维片段标定向量 $\gamma = (\log s, \eta_x, \eta_y)$ 作为联合流状态的一小部分与场景潜变量放在同一全注意力网络里协同去噪，并在单步内拆分为“物理投影对齐 + 解码标定三维射线转换 + 导出期协方差雅可比修正”，即可低成本赋予非度量重建空间精确的物理相机与离轨渲染能力。
- **把冻结解码链与可微渲染器变成生成器的零推理成本“多级测量仪”（HDS）**：相较于在采样期做耗时的渲染引导梯度修正，或者把几何/渲染损失局限在自编码器阶段，`HDS` 仅在流训练的高信噪比时间段（$t < 0.7$）穿过冻结解码器反传特征、几何与图像误差，仅增加约 `16%` 的训练时间便大幅压低了视频闪烁与三维目标摆位误差，推理期则完全保持单次前馈解码速度；而当下游任务完全不需要像素视觉检查时，也可与免渲染潜特征闭环仿真（如 [JEPA-SIM](../jepa-sim-render-free-closed-loop-simulation/)）形成“像素级传感器异常/离轨视觉合成 vs 特征级高速策略回归”的互补分工。

## 局限与阅读风险

- **训练域限于 Waymo 单前视相机，尚未覆盖环视多相机与跨相机大幅域迁移（Section 4.1 & Appendix C）**：当前生成器与评测全部建立在 **Waymo 前视单相机**（$518\times 350$）之上，尚未演示六/七相机 $360^\circ$ 环视联合生成或下游端到端规划器闭环训评收益；且作者在 Appendix C 明确指出，当目标相机视场与安装视角大幅偏离 Waymo（如 `Cosmos3` 露出车头的超广角行车记录仪画面）时，底层冻结 `DGGT` 会产生明显几何畸变，迁移至异构相机配置仍需先微调 `DGGT` 主干并在目标数据集上重训流模型。
- **从头训练流模型对罕见极端天气的先验不足（Appendix C，Figure 10）**：不同于微调自数十亿互联网图文/视频预训练权重的 `OpenDWM` 或 `Cosmos3`，`DriveReGen` 的联合整流流仅在 Waymo 驾驶训练集上从头训练；当把晴天郊区街道提示词改为明确要求“漫天飘雪且路面、人行道与植被覆盖皑皑白雪”时（Figure 10），模型只能把天空与光照调成阴冷灰白色，却无法在路面和灌木上合成真实的白色积雪覆盖。
- **离线生成吞吐仍属分钟级批处理而非实时交互仿真（Appendix B.1 & B.7）**：尽管单张 A800 生成 10 帧（`1 s`）耗时 `142.10 s`（29 帧 `583.36 s`、57 帧 `1,258 s`）已比 `InfiniCube` 快 `2.95×`，但每次生成一个新场景片段仍需 `50` 步全注意力流积分（约 `2.4` 分钟/秒片段），适合离线批量合成可多视角自由重渲染的 3DGS 场景资产，尚不能在闭环交互中实时在线生成长时反应式新场景。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-24`）**：论文 `arXiv:2612.36641v1`（ICLR 2027 录用版，含正文与完整附录 A–C）与官方项目主页 [yvanliang.github.io/DriveReGen/](https://yvanliang.github.io/DriveReGen/) 已上线（展示多场景生成与离轨相机偏移视频）；关联 GitHub 仓库 [github.com/yvanliang/DriveReGen](https://github.com/yvanliang/DriveReGen) 截至 `2026-12-24` 仅包含项目主页静态网页资产（`index.html`、`static/`），**尚未上传模型源码、分词器权重与联合整流流检查点（属待发布 `release pending` 状态）**；底层前馈重建骨干 `DGGT` 与评测数据集 `Waymo Open Dataset` 均已公开。
- **最小实验**：待官方发布预训练分词器、联合流权重与推理脚本（前置条件）后，在单张 `24–40 GB` 显存 GPU 上抽取 Waymo 验证集两类代表性片段各 `20` 段——（1）自车完全静止的路口红灯等待片段（检验无自车平移时的度量尺度预测）与（2）多车道高速跟车超车片段——执行默认 `50` 步 Euler 采样与 `Physical-K` 导出，对比：① 完整预测标定 + `Centres + covariances` 导出、② 仅导出中心不做协方差雅可比变换（复核 Table 10）、③ 替换为训练集常数尺度 $s_0 = 28.136$，分别测量真值激光雷达 `AbsRel`、原视角 `PGD` 车辆三维框检测率以及横向偏移 `±4 m` 渲染车道线连续性。
- **成功信号**：单片段 10 帧推理峰值显存控制在 `20 GiB` 以内；在自车静止片段上预测尺度版相对激光雷达的 `AbsRel` 大幅低于固定常数 $s_0$（相对降幅 `> 35%`），且完整协方差导出在原视角与 `±4 m` 偏移视角下均消除仅移动中心引发的车辆边缘拉伸伪影。
- **停止/转向条件**：若后续需要合成北方暴雪积雪路面、沙尘暴或异构鱼眼/广角环视相机资产，鉴于本文从头训练的流模型缺乏开放世界极端天气先验且 `DGGT` 受限于针孔前视域，不应继续仅靠改写文本提示词强推，而应转向在多气候/多相机重建数据上联合微调底层前馈重建主干或引入预训练视频扩散特征先验蒸馏。

### 来源与核验记录

- **依据版本与核验日期**：严格依据 `arXiv:2612.36641v1`（`2026-12-22` 提交，ICLR 2027 录用定稿版，共 27 页，含正文 Sections 1–5、Reproducibility Statement 及附录 Sections A–C），实际核验日期 `2026-12-24`。
- **核心公式、表格与图片位置**：全文公式逐项核对自编译后 PDF 的 Section 3.1–3.4 Eq. (1)–(8) 及 Appendix A.2–A.4 Eq. (9)–(14)（含 Appendix A.5 采样步长与分类器引导细节）；全部定量数据与统计口径逐项核对自编译后 PDF 的 Table 1–7（正文主实验、布局控制、LiDAR 深度、横向 `2 m / 4 m` 偏移、精简提示词与标定/`HDS` 消融）及附录 Table 8–18（含 `mRoPE` 坐标、`DA3` 一致性、`Physical-K` 中心与协方差消融、与原始 2D 视频对比、纯车辆检测、PCA 潜空间截断、`29` 帧长序列窗口分析、`±6 m / +4 m` 大幅偏移、3 随机种子方差与场景级置换/Bootstrap 置信区间）；已亲自打开并逐项比对 `public/assets/papers/driveregen-reconstruction-space-gaussian-generation-figure-1.png`（对应原论文 Figure 3）与 `figure-2.png`（对应原论文 Figure 4）的全部模块标签与视觉细节，并在线核实项目页与 GitHub 仓库文件状态。
- **相关工作一手入口**：DGGT（Chen et al.，CVPR 2026，[CVF OpenAccess](https://openaccess.thecvf.com/content/CVPR2026/html/Chen_DGGT_Feedforward_4D_Reconstruction_of_Dynamic_Driving_Scenes_using_Unposed_CVPR_2026_paper.html) / [arXiv:2512.03004](https://arxiv.org/abs/2512.03004)）、InfiniCube（Lu et al.，ICCV 2025，[arXiv:2412.03934](https://arxiv.org/abs/2412.03934)）、OneWorld（Gao et al.，ECCV 2026，[DOI:10.1007/978-3-032-37372-4_6](https://doi.org/10.1007/978-3-032-37372-4_6)）、WorldSplat（Zhu et al.，ICLR 2026，[OpenReview](https://openreview.net/pdf/121ca339c9e3005a74d06c33ee36cef5432bf0de.pdf)）、CVD-STORM（Zhang et al.，2025，[arXiv:2510.07944](https://arxiv.org/abs/2510.07944)），以及本站关联报告 [Instant NuRec](../instant-nurec-feedforward-3dgs/)、[SplatFlux](../splatflux-latent-4d-gaussians/)、[RigiTree](../rigitree-pose-free-4d-rig-reconstruction/) 与 [JEPA-SIM](../jepa-sim-render-free-closed-loop-simulation/)。
- **未执行部分**：因官方模型实现与检查点截至核验日尚未公开上传，本次未在本地 GPU 上运行分词器或联合整流流采样复现实验。
