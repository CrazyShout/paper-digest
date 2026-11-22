---
{
  "id": "leakage-mae-raw-radar-spectra-perception",
  "tag": "radar-occupancy-representation",
  "tags": ["radar-occupancy-representation", "dynamic-scene-representation"],
  "title": "Rethinking Radar 3D Perception: Representation Learning from Raw Spectra",
  "source": "NeurIPS 2026 主会已录用（Camera-Ready LaTeX 声明） / arXiv:2611.12334v1 / https://arxiv.org/abs/2611.12334v1 / 固定全文 https://arxiv.org/html/2611.12334v1",
  "authors": ["Miao Zhang", "Mohamed Abdelsamad", "Bin Yang", "Sherif Abdulatif", "Benedikt Loesch", "Marco Altmann", "Abhinav Valada", "Bin Yang"],
  "affiliations": ["Bosch Research", "University of Stuttgart", "University of Freiburg"],
  "comment": "论文提出面向原始 4D 雷达频谱的自监督掩码预训练框架 L-SPMAE，通过模拟频谱泄漏跨仓扩散并将多普勒作为显式空间轴（x-y-D），在不做 CFAR 阈值裁剪的条件下用通用 PTv3 骨干在 K-Radar 上取得 55.9/50.1 mAP。但处理 4D 稠密频谱的训练与推理耗时约为稀疏点云的 9.5 倍和 11 倍。"
}
---

## 一句话定位

这篇工作挑战了“4D 毫米波雷达原始频谱噪声过大、必须先经 CFAR 裁剪为稀疏点云”的惯例，提出将信号定义为局部损坏下可从上下文重构的相干结构，并用结合频谱泄漏卷积损坏的掩码自编码器（L-SPMAE）与多普勒空间轴编码（RAD，即 $x$-$y$-$D$ 作三维空间轴、高度作通道）直接预训练通用 3D 骨干 PTv3。在 K-Radar 官方划分上，L-SPMAE 取得 55.9 $\mathrm{AP}_{\mathrm{BEV}}$ 与 50.1 $\mathrm{AP}_{\mathrm{3D}}$，超越点云自监督基线、LiDAR 蒸馏预训练及专用雷达检测器 RTNH+ 和 RADENet；代价是 4D 频谱输入的推理速度为 1.3 it/s，比点云输入慢约 11 倍。[§1–5，附录 D 表 18](https://arxiv.org/html/2611.12334v1#S1)

## 论文要解决的问题

### 为什么全监督下稠密频谱反而比稀疏点云更差

4D 成像雷达通过快速傅里叶变换（FFT）输出包含距离、方位角、俯仰角和多普勒速度的四维张量（$\mathbb{R}^{R\times A\times E\times D}$）。传统流水线使用恒虚警率（CFAR）滤波或功率百分比截断提取稀疏点云，虽然压低了热噪声，却在进入网络前永久丢弃了弱反射目标（如远处行人）和跨多普勒仓的分布结构。然而，当直接把未裁剪的稠密频谱送入 3D 检测网络做有监督训练时，K-Radar 上的检测 mAP 反而比点云输入下降 1.6 至 3.2 个百分点（表 1）。[§1、§5.1](https://arxiv.org/html/2611.12334v1#S1)

作者指出，这一反转并非因为原始频谱缺乏有效信息，而是因为稀疏的检测框标签只监督输出空间，无法指导编码器在庞大的频谱张量中区分哪些是目标扩散/多径构成的相干结构、哪些是随机热噪声。如果在输入空间引入“损坏上下文预测”的自监督预训练目标，只有具备跨仓统计相干性的信号成分才能被稳定重构，随机噪声则会自然衰减。[§3.1](https://arxiv.org/html/2611.12334v1#S3.SS1)

### 与雷达专用检测器及点云掩码预训练的差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| Paek 等，K-Radar / RTNH，NeurIPS 2022；[arXiv:2206.08171](https://arxiv.org/abs/2206.08171)（及后续 RTNH+） | 通过预定义高功率截断或两级 CFAR 将 4D 雷达张量压缩为稀疏特征，再配合雷达专用检测头做有监督学习 | 不做任何人工阈值过滤，直接在完整 4D 频谱上用通用 PTv3 骨干进行掩码与频谱泄漏重构预训练，并把多普勒作为第三空间维（$x$-$y$-$D$） |
| Min 等，Occupancy-MAE，IEEE TIV 2024；[arXiv:2206.09900](https://arxiv.org/abs/2206.09900)（及 NOMAE） | 在稀疏 3D 点云上按距离分块掩码并预测体素占据状态，假定输入点本身已代表干净几何表面 | 针对雷达 DFT 物理特性，在随机空间掩码之外对可见频谱施加可分离的频谱泄漏核圆周卷积，直接回归未裁剪频谱功率与高度通道特征 |

## 方法和系统设计

### 从 RAE 到多普勒空间轴编码（RAD）

给定原始 4D 雷达频谱 $\mathbb{R}^{R\times A\times E\times D}$，常见做法是将距离、方位、俯仰映射为笛卡尔坐标 $(x_i,y_i,z_i)$，并把多普勒维取均值（记为 RAE）或直接堆叠到特征通道中（记为 RAE-d）。作者发现，在缺少自车运动补偿时，把多普勒当作通道堆叠无法让空间自注意力捕捉相邻速度仓之间的相关性，其微调效果甚至不如多普勒均值版本。[§3.4、§5.1](https://arxiv.org/html/2611.12334v1#S3.SS4)

为此，论文提出 RAD 编码（§3.4 式 9–10）：交换俯仰维与多普勒维的角色，由 $(r,a,d)$ 构造 $P=R\times A\times D$ 个频谱点，将多普勒坐标 $d_i$ 直接作为与 $(x_i,y_i)$ 并列的第三空间轴参与 PTv3 的空间序列化与窗口注意力，而把俯仰（高度）维度的 $E$ 个功率仓作为每个频谱点的特征向量：

$$
\mathbf{s}_i=(\mathbf{x}_i,\mathbf{f}_i),\qquad \mathbf{x}_i=(x_i,y_i,d_i),\qquad \mathbf{f}_i\in\mathbb{R}^{E}.
$$

这样，编码器在空间注意力计算中就能直接沿多普勒轴聚合运动一致的反射能量，同时在特征通道内保留完整的高度分布信息。

### 模拟 DFT 频谱泄漏的物理感知损坏（L-SPMAE）

基础版 SPMAE 按掩码率 $m_{\mathrm{rate}}$ 随机遮盖一部分频谱点 $S_m$，仅将可见点 $S_v$ 送入编码器 $\mathcal{E}$，再拼接掩码 token 由解码器 $\mathcal{D}$ 以 $\ell_1$ 损失重构被遮盖点的原始频谱特征 $\mathbf{f}_i$。但单纯的空间二值掩码忽略了雷达频谱由有限长时域信号经离散傅里叶变换（DFT）生成的物理耦合关系：时域加窗或采样缺失等价于在频域与窗函数功率谱做圆周卷积（$\mathrm{DFT}(z\odot m)=\mathrm{DFT}(z)\circledast\mathrm{DFT}(m)$），会导致反射能量向邻近及非邻近频谱仓扩散，即频谱泄漏（Spectral Leakage）。[§3.2–3.3](https://arxiv.org/html/2611.12334v1#S3.SS3)

由于公开数据集通常不提供底层 ADC 采样，L-SPMAE 直接在三维频谱网格上近似这一物理泄漏过程（§3.3 式 5–8 及附录 E 算法 1）。在三个频谱轴上分别以泄漏率 $l_{\mathrm{rate}}=0.2$ 和连续块大小 $b=4$ 采样一维二值块掩码 $m_1,m_2,m_3$，构造功率谱核（式 7）并按附录 E 算法 1 对一维核归一化后做外积得到三维可分离泄漏核 $K$，再对可见频谱 $S_v$ 施加基于 FFT 的圆周卷积（式 8）并按总能量比 $E_{\mathrm{in}}/(E_{\mathrm{out}}+\epsilon)$ 缩放幅值以保持能量守恒（算法 1 第 5–7 步）：

$$
K=\lvert\mathrm{DFT}(m_1)\rvert^2 \otimes \lvert\mathrm{DFT}(m_2)\rvert^2 \otimes \lvert\mathrm{DFT}(m_3)\rvert^2,\qquad \tilde{S}_v=\frac{E_{\mathrm{in}}}{E_{\mathrm{out}}+\epsilon}\left(S_v\circledast K\right).
$$

预训练损失仍基于 §3.2 式 (4) 的重构框架，要求解码器从被掩码且遭受跨仓能量泄漏污染的可见上下文 $\tilde{S}_v$（式 8）中恢复干净的原始被遮盖特征 $\mathbf{f}_i$：

$$
\mathcal{L}_{\mathrm{L\text{-}SPMAE}}=\frac{1}{\lvert S_m\rvert}\sum_{i\in S_m}\left\lVert \mathcal{D}\!\left(\mathcal{E}(\tilde{S}_v),\,t_i\right)-\mathbf{f}_i\right\rVert_1.
$$

这一设计迫使编码器不能只靠局部单点幅值插值，而必须学习跨距离、方位和多普勒仓的全局相干模式，从而抑制无相干结构的随机噪声。[§3.3，附录 E](https://arxiv.org/html/2611.12334v1#S3.SS3)

### 预训练与下游微调设置

骨干网络统一采用浅层配置的 Point Transformer V3（PTv3，编码器深度 $[2,6]$，通道 $[64,128]$，解码器深度 $[4]$），体素尺寸设为 $[0.4,0.4,0.4]\text{ m}$。L-SPMAE 预训练使用掩码率 $m_{\mathrm{rate}}=0.4$、泄漏率 $l_{\mathrm{rate}}=0.2$、块大小 $b=4$，在单张 NVIDIA B200 GPU 上以批量 8、学习率 $1\times 10^{-3}$ 训练 60k 步。下游任务丢弃解码器 $\mathcal{D}$，接 CenterHead 检测头或占据分割头，以分层学习率衰减（LLRD，基础学习率 $1\times 10^{-4}$）微调 20 个 epoch。论文还额外评估了冻结编码器、仅训练两层轻量探测头的 Probing 协议。[§4.2–4.3，附录 A.2、C](https://arxiv.org/abs/2611.12334v1)

## 关键图与可视化结果

![原论文图 3：L-SPMAE 的整体预训练流水线，先对原始频谱做随机空间掩码，再对可见频谱施加三维可分离 FFT 泄漏卷积核](../../assets/papers/leakage-mae-figure-3.png)

图 3 展示了 SPMAE（上方绿色通路，直接跳过泄漏卷积）与本文 L-SPMAE（下方青色通路）的预训练流程对照：输入 4D 雷达立方体先经随机空间掩码拆分为可见集 $S_v$ 与掩码集 $S_m$；蓝色虚线框内沿着三个频谱轴分别采样块状二值窗 $m_1,m_2,m_3$，经 DFT 后外积组合（Combine）成 3D 泄漏核并做频域卷积（$*$），再由编码器 $\mathcal{E}$ 与解码器 $\mathcal{D}$ 从被泄漏污染的上下文中以重构损失 $L_{\mathrm{recons}}$ 恢复 $\hat{S}_m$，下游任务仅保留编码器 $\mathcal{E}$。[官方图 3](https://arxiv.org/html/2611.12334v1#S3.F3)

![原论文图 2：不同频谱泄漏率与块大小在 BEV 雷达频谱上的能量扩散可视化对比](../../assets/papers/leakage-mae-figure-2.png)

图 2 并排展示同一频谱切片在 BEV 平面下无泄漏（`Original`）及三种泄漏配置下的空间能量分布变化：当块大小固定为 `block size=4` 时，泄漏率从 `0.4` 增至 `0.6` 会把高能量局部峰值扩散到邻近 BEV 空间区域并削弱峰谷对比；而当泄漏率同为 `0.4` 时，较大块（`block size=16`）比小块（`block size=4`）更接近原谱的局部聚集结构，直观体现了超参数对跨网格能量扩散强度的调节作用。[官方图 2](https://arxiv.org/html/2611.12334v1#S3.F2)

## 实验结论与证据

### 从全监督反转到自监督全面领先

主实验在 K-Radar（超 3.5 万帧，评测官方划分及作者构造的无序列重叠划分，IoU 阈值 0.3）和 RADIal（约 8 千帧，由原始 ADC 重建 4D 频谱，IoU 阈值 0.5）上进行，并拓展至 K-Radar 前景/背景占据预测（mIoU）与多目标跟踪（SimpleTrack）。[§4.1–4.2](https://arxiv.org/html/2611.12334v1#S4.SS1)

| 评测设置与原表位置 | 方法与输入表征 | Sedan ($\mathrm{AP}_{\mathrm{BEV}}/\mathrm{AP}_{\mathrm{3D}}$) | Pedestrian ($\mathrm{AP}_{\mathrm{BEV}}/\mathrm{AP}_{\mathrm{3D}}$) | mAP ($\mathrm{AP}_{\mathrm{BEV}}/\mathrm{AP}_{\mathrm{3D}}$) ↑ | 比较条件与边界 |
| --- | --- | ---: | ---: | ---: | --- |
| 表 1，K-Radar 官方划分，全监督 | PTv3（稀疏点云） | 56.5 / 50.9 | 39.1 / 36.9 | 49.0 / 42.3 | 从零训练，点云优于未预训练的稠密频谱 |
| 表 1，K-Radar 官方划分，全监督 | PTv3（RAE 3D 频谱 / RAE-d 4D 通道） | 56.5 / 49.8；53.4 / 47.3 | 35.5 / 33.3；37.7 / 34.5 | 47.4 / 40.8；45.8 / 39.5 | 全监督下频谱越稠密、通道越多，mAP 越低 |
| 表 1，K-Radar 官方划分，全监督 | PTv3（RAD 多普勒轴频谱） | 58.1 / 51.6 | 37.1 / 34.3 | 48.9 / 43.1 | 仅改用 $x$-$y$-$D$ 空间轴已比 RAE-d 提升 +3.1/+3.6 |
| 表 1，K-Radar 官方划分，微调 | PTv3 + NOMAE（稀疏点云 SSL） | 59.3 / 53.7 | 39.2 / 37.3 | 50.8 / 44.9 | 点云自监督基线最高水平（SONATA 为 50.8/45.0） |
| 表 1，K-Radar 官方划分，微调 | PTv3 + L-SPMAE（RAE 3D 频谱） | 61.3 / 55.3 | 42.9 / 42.0 | 53.7 / 48.4 | 3D 频谱预训练已反超所有点云 SSL 基线 |
| 表 1，K-Radar 官方划分，微调 | PTv3 + SPMAE（RAD 4D 频谱） | 61.2 / 55.0 | 43.5 / 41.5 | 54.3 / 47.9 | 相比全监督 RAD 提升 +5.4/+4.8 |
| 表 1，K-Radar 官方划分，微调 | PTv3 + L-SPMAE（RAD 4D 频谱） | 62.7 / 55.3 | 45.6 / 43.4 | 55.9 / 50.1 | 本文完整方案，比最佳点云 SSL 高 +5.1/+4.7 |
| 表 7，同骨干跨模态预训练对比 | PTv3 + LiDAR Feat Distill | — | — | 53.1 / 46.8 | 用干净 LiDAR 特征蒸馏雷达，低于纯雷达 L-SPMAE |

表 1 清晰展示了核心趋势反转：在没有自监督预训练时，保留全部多普勒通道的 RAE-d（45.8/39.5）比稀疏点云（49.0/42.3）低 3.2/2.8 个百分点；引入 L-SPMAE 预训练并改用 RAD 轴组织后，稠密 4D 频谱达到 55.9/50.1 mAP，反超最强点云自监督基线 5.1/4.7 个百分点。在更严格的“按序列隔离划分”（附录 B 表 13，训练与测试序列完全不重叠）下，点云方法在行人（Pedestrian）类别上几乎失效（全监督 0.5/0.1，NOMAE 微调整体 26.3/22.4、行人 1.6/1.1，SONATA 微调整体 26.8/22.3、行人 1.8/1.2），而 L-SPMAE + RAD 将行人 AP 提升至 21.9/18.5，整体 mAP 升至 36.4/29.2，说明多普勒空间轴对跨场景识别慢速弱反射行人尤为关键。[§5.1，表 1，附录表 13](https://arxiv.org/html/2611.12334v1#S5.T1)

与雷达专用架构相比：在 K-Radar v1.0 单类 Sedan 协议（表 2）下，PTv3 + L-SPMAE 取得 67.7/64.0，高于 RTNH+ 的 65.7/57.6；在 RADENet 的四类协议（表 5）下，L-SPMAE 取得 54.3/49.3 mAP，大幅超过压缩频谱检测器 RADENet（30.0/26.2）。在少样本微调（附录表 17）中，仅使用 25% 标注数据微调 L-SPMAE 即可取得 50.4/44.4 mAP，超过 100% 标注从头训练的全监督基线（48.9/43.1）。[§5.2，表 2、表 5，附录表 17](https://arxiv.org/html/2611.12334v1#S5.T2)

### 跨模态对比、“隐式去噪”验证与算力代价

表 7 将纯雷达自监督的 L-SPMAE 与两种依赖 LiDAR 辅助监督的预训练方法（LiDAR Occupancy Pretrain 52.2/45.9、LiDAR Feature Distillation 53.1/46.8）在同一 PTv3 骨干下对比，L-SPMAE 以 55.9/50.1 胜出。作者分析指出，强制雷达特征逼近干净 LiDAR 几何反而会抹除多普勒与多径等雷达特有上下文。此外，表 9 做了一个直接验证：将原始频谱输入冻结的 L-SPMAE 做一次无掩码前向重构，再用重构后的频谱从零训练一个全新 PTv3（不加载预训练权重），检测性能依然从原始频谱的 48.9/43.1 升至 52.0/45.7，证明网络确实学会了过滤非相干噪声并保留结构化信号。[§5.4，表 7、表 9](https://arxiv.org/html/2611.12334v1#S5.SS4)

最主要的工程代价在于计算开销（附录 D 表 18）：在单张 NVIDIA B200 GPU（批量 8，需至少 50 GB 训练显存、13 GB 推理显存）上，稀疏点云的训练与推理速度分别为 6.7 it/s 和 14.3 it/s，3D 频谱（RAE）降至 1.7 it/s 和 3.0 it/s，而 4D 频谱（RAD）进一步降至 0.7 it/s 和 1.3 it/s（训练慢 9.5 倍，推理慢 11 倍）。在冻结探测协议超参数分析（原文图 4）中，无泄漏 SPMAE 在 $m_{\mathrm{rate}}=0.7$ 时最佳，引入频谱泄漏后在 $l_{\mathrm{rate}}\in[0.1,0.6]$ 区间内稳健并在 $l_{\mathrm{rate}}=0.2$、块大小 $b=4$ 时取得最优 Probing 性能，而 $0.9$ 过度泄漏则导致退化。[§5.4、附录 C–D](https://arxiv.org/html/2611.12334v1#S5.SS4)

## 应用场景与启发

对于正在研发 4D 成像雷达感知算法、且受困于雨雾天或远距离弱小目标（如行人）被 CFAR 阈值误删的团队，本文提供了两项可以直接迁移的发现：第一，把多普勒维从特征通道移到三维空间坐标轴（与 $x,y$ 组成 $x$-$y$-$D$ 空间，把采样较少的高程 $z$ 放进通道），无需增加参数就能显著改善小目标运动特征提取；第二，表 9 的“冻结 L-SPMAE 单次前向重构”表明，可以在离线阶段用 L-SPMAE 作为可学习的频谱滤波器取代手工 CFAR，再生成高信噪比候选点供轻量化下游网络使用。

## 局限与阅读风险

除了 4D 频谱带来的 11 倍推理延迟和 B200 级显存需求外，当前实验需要将距离范围裁剪在预设 ROI 内（K-Radar 为 $[0,72]\times[-6.4,6.4]\times[-2,6]\text{ m}$，横向视野较窄），若扩展到全向 $360^\circ$ 或更远距离，稠密频谱网格的体素数量将进一步膨胀。此外，表 5 中 Bicycle 类别在微调后相比未预训练 PTv3 出现下降（从 49.0/42.2 降至 33.6/33.6），作者将其归因于该类标注样本极少导致的微调过拟合，说明极少样本尾部类别在解冻全骨干微调时仍需正则化保护。[§4.3、§5.2，附录 C–D](https://arxiv.org/html/2611.12334v1#S4.SS3)

## 后续跟进

### 最小验证与停止条件

- **当前资源**：截至 2026-11-14，论文在附录 C 声明代码将在完成内部审批后开源（尚未提供公开仓库链接）；但实验所用的 K-Radar 与 RADIal 数据集、Pointcept（PTv3）和 OpenPCDet 代码库均已公开，且附录 E 算法 1 给出了频谱泄漏建模的完整 7 步伪代码。
- **最小实验**：无需等待完整预训练代码，可先在公开的 K-Radar 序列划分（按附录表 10 的 Train/Test Sequence IDs）上，直接复现 §3.4 的坐标轴置换：用标准 PTv3 对比 RAE-d（$(x,y,z)$ 作坐标、$D$ 作通道）与 RAD（$(x,y,d)$ 作坐标、$E$ 作通道）的全监督及简单掩码预训练性能，重点观测 Pedestrian 类别的 $\mathrm{AP}_{\mathrm{3D}}$ 与显存耗时。
- **成功信号**：仅将 $(x,y,z)$ 置换为 $(x,y,d)$ 后，序列划分下的 Pedestrian $\mathrm{AP}_{\mathrm{3D}}$ 相比 RAE-d 提升超过 10 个百分点；叠加快状 FFT 泄漏卷积预训练后，整体 mAP 再提升 2 个百分点以上。
- **停止/转向条件**：若在目标车载或实验室 GPU 上，RAD 4D 频谱因无法满足原实验 50 GB 训练 / 13 GB 推理显存条件而发生 OOM，或单帧延迟高于 500 ms，则应优先引入预编码功率阈值稀疏化或动态 token 剪枝，再开展全谱预训练。

### 来源与核验记录

本报告基于 2026-11-09 提交的 `arXiv:2611.12334v1`（NeurIPS 2026 主会 Camera-Ready 模板）PDF 与 LaTeX 源码（2026-11-14 核验），核对了 §1–5、附录 A–F、算法 1、式 (1)–(10)、表 1–18 及官方图 2、图 3，并核实了 Bosch Research、斯图加特大学与弗赖堡大学作者单位。相关工作对照核查了 K-Radar（NeurIPS 2022，`arXiv:2206.08171`）与 Occupancy-MAE（IEEE TIV 2024，`arXiv:2206.09900`）原文。本轮仅做文献与原图核对，未运行模型训练。
