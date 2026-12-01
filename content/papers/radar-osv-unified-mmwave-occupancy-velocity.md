---
{
  "id": "radar-osv-unified-mmwave-occupancy-velocity",
  "tag": "radar-occupancy-representation",
  "tags": [
    "radar-occupancy-representation",
    "dynamic-scene-representation"
  ],
  "title": "RadarOSV: Unified 3D Scene and Motion Perception from mmWave Radars",
  "source": "arXiv:2611.30078v1 (2026-11-23) | https://arxiv.org/abs/2611.30078 (code and checkpoints promised upon acceptance; not publicly linked as of 2026-11-30)",
  "authors": [
    "Yuan Fang",
    "Long Zhuang",
    "Xijia Wei",
    "Jingqi Jiang",
    "Fangzhan Shi",
    "Simon Julier",
    "Kevin Chetty"
  ],
  "affiliations": [
    "University College London",
    "Southeast University",
    "Nanyang Technological University",
    "Imperial College London"
  ],
  "comment": "提出纯毫米波雷达统一体素感知框架 RadarOSV，协同级联成像雷达 RAE 与单芯片宽速雷达 RAD 立方体，经极坐标-笛卡尔几何骨干、几何引导融合与显式多普勒解缠/动态语义读出，在无需外部里程计下以 12.5 FPS 同步估计 3D 占据、动态类别（75.5% 宏平均）与地速（径向 MAE 0.505 m/s），但完整多任务评测受限于仅 BRIDGE-Liv 具备双雷达真值。"
}
---

## 一句话定位

`RadarOSV` 利用 TDM-MIMO 毫米波雷达在“高角分辨率级联雷达（CAS，但无模糊速域窄至 $\pm 3.38\text{ m/s}$）”与“宽无模糊速域单芯片雷达（SC，达 $\pm 23.2\text{ m/s}$ 但方位角粗）”之间的物理互补，在不引入相机、激光雷达或外部里程计的推理条件下，于统一 `0.2 m` 笛卡尔三维体素上联合输出 3D 几何占据、运动目标四类语义与地面相对速度。其几何骨干 PCG 在 RaDelft 与 K-Radar 上全面超过 RaDelft、Radar-Mamba 与 RadarOcc；完整系统在 BRIDGE-Liv 上达到 `30.7%` 几何 mIoU、`75.5%` 类别宏平均准确率（5 次重复训练均值 `74.7 ± 0.6%`）与 `0.505 m/s` 径向速度 MAE（不到原 RaMOD `1.098 m/s` 的一半），RTX 5090 上 FP16 运行 `12.5 FPS`（`80.2 ms`），代码与权重计划录用后开源。

## 论文要解决的问题

### 问题与假设

毫米波雷达具备全天候穿透雨雾与直接测量径向多普勒速度的优势，但现有原始雷达感知往往被割裂为两个世界：一类（如 RadarOcc、RaDelft）基于高角分辨率级联雷达估计 3D 占据或目标点云，却因 TDM-MIMO 发射天线数多（$N_{\mathrm{TX}}=12$）导致最大无模糊速度极低（$v_{\max}=\lambda/(4 N_{\mathrm{TX}} T_c)$，在 BRIDGE-Liv、RaDelft 和 K-Radar 上仅 $\pm 3.38 / \pm 2.49 / \pm 1.9\text{ m/s}$），高速对向车辆和静止背景会在多普勒轴上反复折叠混叠，难以直接读出准确速度；另一类（如 RaMOD）面向单芯片宽速雷达做运动目标检测与径向测速，却缺少高度维分辨力与精细空间结构，无法恢复致密三维场景占据。此外，保留完整 4D 级联张量（$256\times 256\times 40\times 128$）单帧 FP32 即占约 `1.3 GB`（3 帧约 `4 GB`），难以实时训练部署。

RadarOSV 提出以**两个共享距离—方位平面的 3D 原始雷达立方体**替代庞大的 4D 张量：级联雷达（CAS）提供保留完整空间分辨力的 RAE（Range-Azimuth-Elevation，$256\times 256\times 40$）立方体，单芯片雷达（SC）提供保留完整宽速多普勒谱的 RAD（Range-Azimuth-Doppler，$192\times 256\times 255$）立方体，二者总数据量仅为 4D CAS 张量的约 `1/22`。同时，作者在附录 Section S1.4 说明该架构不强绑定双物理硬件，同样适用于支持成像/测速双子帧切换的单颗级联雷达或 DDM 雷达（但实际实验全部基于双物理雷达数据）。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| RadarOcc（Ding et al., NeurIPS 2024，[arXiv:2405.14014](https://arxiv.org/abs/2405.14014)） | 基于 K-Radar 4D 成像雷达，将 64 个多普勒 bin 压缩为 8 项统计量并筛选强回波，预测 3D 语义/二值占据，不输出目标地面速度。 | RadarOSV 的 PCG 骨干通过三路径极坐标到笛卡尔投影（含可变形采样）在 K-Radar 单帧占据全距离段超 RadarOcc `+5.1` 至 `+6.4` mIoU，且完整系统同步预测运动分类与地面相对速度。 |
| RaDelft（Roldan et al., IEEE TRS 2024，[arXiv:2406.04723](https://arxiv.org/abs/2406.04723)） | 保留每个距离—方位—多普勒单元的最强俯仰索引，用同步去地面 LiDAR 监督深度雷达检测器预测占据点云。 | PCG 在 RaDelft 测得 `1.176 m` 3D Chamfer 距离（阈值 `0.30` 时 `1.269 m` / `67.5%` $P_d$，优于 RaDelft `1.537 m` / `62.1%` 与 Radar-Mamba `1.228 m`），且完整系统补齐动态类别与速度。 |
| RaMOD（Fang et al., 2026，[arXiv:2611.13271](https://arxiv.org/abs/2611.13271)） | 同研究团队前期工作，在 BRIDGE-Liv 单芯片 RAD 立方体上抑制静止多普勒区并直接回归运动目标框、类别、径向速度与自车运动。 | RadarOSV 复用预训练 RaMOD 分支并通过 GRF、EDR（原始谱峰值解缠选优）和止梯度 DSR 将其注入 CAS 三维体素框架，叠加静止回波余弦曲线自车速精修，把径向速度 MAE 从 `1.098 m/s` 压至 `0.505 m/s`。 |
| L-SPMAE（[本站报告](../leakage-mae-raw-radar-spectra-perception/)，NeurIPS 2026） | 在未做 CFAR 裁剪的 K-Radar 原始频谱上做自监督掩码预训练，聚焦 3D 框检测。 | L-SPMAE 面向单雷达目标检测且推理延迟较高；RadarOSV 聚焦全场景 3D 占据 + 运动分类 + 速度联合体素输出，RTX 5090 达 `12.5 FPS`。 |

## 方法和系统设计

### 输入输出与流程

RadarOSV 输入连续 3 帧同步的 CAS RAE 立方体（双通道：标准化对数功率 + 同距离 bin 相对对数功率）和 SC RAD 立方体，在统一 `0.2 m` 笛卡尔网格（前向 `0–51.2 m`、左右 `±51.2 m`、高 `-2.6–3.0 m`，共 $256\times 512\times 28$ 体素）上输出三项任务：三类几何占据（free / ground / object）、五类动态语义（static + car / person / two-wheeler / large vehicle，仅运动目标赋予类别）及地面相对平面速度 $(v_x, v_y)$。全链路包含五个关键模块：

- **极坐标—笛卡尔几何骨干（PCG）**：先对 3 帧 CAS RAE 立方体做双通道编码，再以三路径极坐标到笛卡尔投影（原始功率映射 + 固定三线性采样 + 可变形采样）变换至三维笛卡尔空间，经多尺度 3D 编解码器输出基础几何特征，并天然支撑仅用 CAS 的跨数据集（RaDelft、K-Radar、ColoRadar）训练与迁移。
- **静止回波精修的自车速度估计（无外部里程计）**：RaMOD 分支先从 SC 预测自车运动 $(v_x, v_y, \omega_z)$；随后 RadarOSV 利用“静止目标在方位角 $\theta$ 处满足多普勒 $-v_x \cos\theta$”的物理规律，在预测前向速度 $\pm 12\%$（至少 $\pm 1\text{ m/s}$）内搜索余弦曲线能量和最大的候选值，直接精修 $v_x$（只采纳距离 $>15\text{ m}$ 且方位 $\pm 35^\circ$ 内回波以避开近处路面俯仰偏差），零新增可学习参数即将自车速 MAE 从 `0.430` 降至 `0.160 m/s`。
- **几何引导跨雷达融合（GRF）**：在共享的距离—方位 BEV 平面上，以 CAS 几何特征引导 2D 可变形采样读取 SC 编码特征，以残差形式 $\mathbf{F}^{\mathrm{grf}}$ 注入体素解码器，保持高空间几何精度的同时引入运动上下文。
- **显式多普勒读出与解缠（EDR）**：绕开已被下采样与静态抑制的深层特征，直接把当前帧 SC 原始 RAD 谱重采样到 BEV 网格（$128\times 256\times 255$），在每个网格提取间隔至少 4 个 bin 的 4 个最强多普勒峰并做抛物线插值精化；结合 15 维谱描述子与按精修自车速零点对齐后的卷积谱特征输出 $\mathbf{F}^{\mathrm{edr}}$。速度头将这 4 个精确但可能折叠的峰值各向正负扩展一个多普勒周期（$\pm 46.4\text{ m/s}$）形成 12 个候选，连同连续回归值共 13 选 1，用连续回归确定模糊周期、用原始谱峰锁定速度精度。
- **动态语义读出（DSR）**：在不做 NMS 前提取 RaMOD 检测头三个尺度的类别置信度、框尺寸与多普勒位置（每单元 9 维），经编码形成 $\mathbf{F}^{\mathrm{dsr}}$ 并**仅通过止梯度（stop-gradient）拼接送入体素语义分类头**（不进速度头），避免体素级分类损失破坏目标级 SC 检测头的监督。

### 关键公式与直觉

**TDM-MIMO 速度—角分辨率物理权衡（附录 Eq. S1）**：FMCW 时分复用雷达的最大无模糊径向速度由波长 $\lambda$、发射天线数 $N_{\mathrm{TX}}$ 与 chirp 周期 $T_c$ 决定：

$$
v_{\max} = \frac{\lambda}{4 \, N_{\mathrm{TX}} \, T_c}
$$

级联雷达为获取高角分辨力采用 $N_{\mathrm{TX}}=12$（$192$ 虚拟通道），$v_{\max}$ 骤缩至 $\pm 3.38\text{ m/s}$；单芯片雷达 $N_{\mathrm{TX}}=2$，$v_{\max}$ 扩大至 $\pm 23.2\text{ m/s}$。这一物理公式直接解释了为何单靠级联雷达无法避免多普勒严重折叠，也是整个双立方体分工的理论基石。

**地面相对速度合成（附录 Eq. S2）**：在选出解缠后的径向速度 $v_{r,i}$ 与由时空特征回归的切向速度 $\tilde{v}_{\mathrm{tan},i}$ 后，经体素方位角 $\theta_i$ 旋转并补偿该体素处的自车刚体运动速度 $\mathbf{v}_i^{\mathrm{ego}}$：

$$
\hat{\mathbf{v}}_i = \mathbf{R}(\theta_i) \begin{bmatrix} v_{r,i} \\ \tilde{v}_{\mathrm{tan},i} \end{bmatrix} + \mathbf{v}_i^{\mathrm{ego}}, \qquad \mathbf{v}_i^{\mathrm{ego}} = \begin{bmatrix} v_x - \omega_z y_i \\ v_y + \omega_z x_i \end{bmatrix}
$$

其中 $(x_i, y_i)$ 为体素 $i$ 在自车系下的平面坐标，$(v_x, v_y, \omega_z)$ 为经静止回波精修后的自车速度与横摆角速度。该式不假设车辆只能沿车头直行，因此可处理转弯场景，但也意味着切向分量因缺乏多普勒直接观测量、仅靠 3 帧（`0.2 s`）位移反推而显著弱于径向分量。

**几何监督中的遮挡区分损失（附录 Section S2.4）**：针对单帧 LiDAR 光线投射留下的“未知体素”，作者区分“激光线束间隙/盲区（训练剔除）”与“被障碍或路面遮挡的区域”，对路面以上 `0.8 m` 道路层内的被遮挡体素 $\mathcal{U}$ 仅施加“非物体”软约束：

$$
\mathcal{L}_{\mathrm{geo}} = \mathcal{L}_{\mathrm{CE}} + \mathcal{L}_{\mathrm{Lov}} + \frac{1}{\lvert \mathcal{U} \rvert} \sum_{i \in \mathcal{U}} -\log\left(1 - p_i^{\mathrm{obj}}\right)
$$

其中 $p_i^{\mathrm{obj}}$ 为物体类预测概率。这样既防止网络在 LiDAR 看不见的阴影里乱长假障碍，又允许它在道路层内自由区分地面与自由空间。

### 训练与推理

系统分两阶段在 4 张 RTX 5090（FP16 混合精度，AdamW，OneCycle，5 epochs）上训练：第一阶段用 BRIDGE-Liv（`58,509` 训练帧）与 RaDelft 仅从头训练 PCG 几何骨干；第二阶段加载预训练 PCG 与 RaMOD，在具备人工 SC 标注的 BRIDGE-Liv（`37,342` 训练帧）上联合优化全部任务（$\lambda_{\mathrm{sem}}=1, \lambda_{\mathrm{vel}}=0.1, \lambda_{\mathrm{sel}}=0.2, \lambda_{\mathrm{aux}}=1$），并以 `0.25` 概率随机遮蔽整条 SC 支路输入，防止几何重建过度依赖单芯片雷达。推理阶段总参数量 `18.85 M`（PCG `6.17 M`），batch size 1 下在 RTX 5090 FP16 耗时 `80.2 ms`（`12.5 FPS`，高于 `10 FPS` 雷达帧率，不含 ADC 到立方体的前置 FFT 信号处理），在 RTX 3090 FP16 为 `174.0 ms`（`5.7 FPS`，峰值显存 `5.3 GB`）。

## 关键图与可视化结果

![Figure 2：RadarOSV 整体系统架构与双雷达协同读出](../../assets/papers/radar-osv-unified-mmwave-occupancy-velocity-figure-1.png)

原论文 Figure 2（`system_overview_final_fullres`）按上下两条支路展示 CAS RAE 立方体经 PCG 生成三维笛卡尔体素特征，与 SC RAD 立方体经 RaMOD 支路及静止回波自车速精修后，分别通过 GRF（跨雷达特征融合）、EDR（原始谱多普勒峰 13 选 1 解缠）与止梯度 DSR（中下方 `Detection heads + readout` 指向 DSR 的 `Stop-gradient` 虚线箭头）汇入统一体素解码器及双预测头，底部图例清晰标明了体素读出、特征流与止梯度边界。

![Figure 1：BRIDGE-Liv 实测场景的 3D 占据、动态类别与速度联合可视化](../../assets/papers/radar-osv-unified-mmwave-occupancy-velocity-figure-2.png)

原论文 Figure 1（`figures/main_fullres.pdf`）在四组典型场景（高速公路、郊区道路、静止自车与城市骑行者/行人）中以“上行仅作参考的 RGB 相机图像 + 下行 RadarOSV 纯雷达统一体素预测”双行排版展示端到端输出（图中不含 LiDAR 真值对照行，LiDAR 真值对比另见原文 Figure 3）。可以看到系统在无相机与外置里程计推理下同时恢复道路与建筑占据、区分运动轿车/大车/行人/二轮车与静止占据，并标注预测目标地速与自车估计速度 $v_{\mathrm{ego}}$。

## 实验结论与证据

### 设置与指标

由于跨数据集硬件与标注差异，评测分两部分进行：
- **单雷达几何占据对比**：在 **RaDelft**（`5,020` 测试帧，评估 3D Chamfer 距离 $\downarrow$、检测率 $P_d \uparrow$ 与虚警率 $P_{fa} \downarrow$）与 **K-Radar**（`2,878` 测试帧，`0.4 m` RadarOcc 协议，评估 `12.8 / 25.6 / 51.2 m` 三段 mIoU 与 IoU）上仅评估 PCG 骨干；另在 **ColoRadar**（`2,404` 测试帧）测试预训练 PCG 的微调迁移。
- **完整双雷达多任务评测**：仅在同时具备硬件触发同步双雷达与手工类别/速度标注的 **BRIDGE-Liv**（`10,367` 测试帧、`13,306` 个运动目标；多普勒径向速度在 `13,291` 个有效人工多普勒标注目标上评测）上评估完整 RadarOSV，报告几何 mIoU / Object IoU / Dynamic IoU（%，$\uparrow$）、四类运动目标宏平均分类准确率（%，$\uparrow$）、径向速度 MAE（m/s，$\downarrow$）与地面平面速度 MAE（m/s，$\downarrow$）。

### 主要结果与比较

| 评测设置与原表位置 | 方法/配置 | 关键指标及单位 | 比较条件与边界 |
| --- | --- | ---: | --- |
| RaDelft 几何重建（Table 2） | RaDelft / Radar-Mamba | Chamfer `1.537 m`（$P_d$ `62.1%`， $P_{fa}$ `2.77%`） / `1.228 m` | 既有单雷达占据基线 |
| RaDelft 几何重建（Table 2） | **PCG（RadarOSV 骨干）** | Chamfer **`1.176 m`**（默认 $P_d$ `50.2%` / $P_{fa}$ `1.24%`；匹配虚警率 thr `0.30` 时 `1.269 m` / $P_d$ **`67.5%`** / $P_{fa}$ `2.73%`） | 仅用 CAS RAE 输入；阈值 `0.30` 为匹配 $P_{fa}$ 对照 |
| K-Radar 几何占据（Table 3） | RadarOcc（12.8 / 25.6 / 51.2 m） | mIoU `34.3 / 28.5 / 22.6%`（IoU `48.8%` @12.8 m） | 单帧 4D 成像雷达基准协议 |
| K-Radar 几何占据（Table 3） | **PCG（单帧）** | mIoU **`40.7 / 34.2 / 27.7%`**（IoU **`52.9%`** @12.8 m） | 全部距离段稳定领先 `+5.1` 至 `+6.4` mIoU |
| BRIDGE-Liv 完整系统（Table 4） | N2（CAS-only 3 帧，外置里程计） | Geom `30.7%` / Macro Acc `63.1%` / Radial MAE `1.025 m/s` / Planar `0.988 m/s` | 无 SC 雷达输入，仅用 LiDAR 主任务监督；已比单帧 N1 径向 MAE `2.484` 降一半以上 |
| BRIDGE-Liv 完整系统（Table 4） | N3（SC-only，外置里程计） | Object IoU `3.9%` | 单芯片缺少空间角分辨力，几何严重崩溃（N3–N5 及 RadarOSV 训练期对匹配目标含人工 SC 标注） |
| BRIDGE-Liv 完整系统（Table 4） | N5（CAS+SC，外置 LiDAR-IMU 里程计） | Object IoU `18.8%` / Macro Acc `74.6%` / Radial **`0.428 m/s`** / Planar **`0.737 m/s`** | 受控双雷达上限对照 |
| BRIDGE-Liv 完整系统（Table 4 & 附录 Table S6） | **RadarOSV（纯雷达自车速，无外置里程计）** | Geom **`30.7%`** / Obj `18.8%` / Dyn `25.6%` / Macro Acc **`75.5%`** / Radial **`0.505 m/s`** / Planar **`0.801 m/s`** | 5 次重复训练（Table S6）：`74.7 ± 0.6%` Acc、`0.500 ± 0.008 m/s` Radial MAE（主表为最高准确率一次）；RaMOD 重评径向 MAE `1.098 m/s`；各类精度：车 `95.5%`、行人 `64.4%`、二轮车 `60.8%`、大车 `81.5%` |

### 消融与证据边界

- **三大跨雷达模块逐项归因（Table 5 & 附录 Table S5，固定外置里程计与相同 LiDAR 主任务监督）**：在 CAS-only 基线 N2（Macro Acc `63.1%`，Radial MAE `1.025`，Planar MAE `0.988`）上逐层叠加：加入 **GRF** 跨雷达特征融合将分类推至 `68.4%`、径向 MAE 降至 `0.745 m/s`；再加入 **EDR** 显式谱读出将径向 MAE 进一步压低至 `0.521 m/s`、平面 MAE 降至 `0.715 m/s`（行人分类从 `53.2% -> 58.6%`）；最后加入 **DSR** 动态语义读出将宏平均准确率推高至 `73.9%`，其中行人（`58.6% -> 65.6%`）与二轮车（`53.2% -> 59.5%`）受益最大，同时不损及几何 mIoU（稳定在 `30.7%`）。
- **解缠机制的必要性（附录径向读出消融表）**：固定完整系统权重仅替换速度头读出方式——纯连续回归 MAE 恶化至 `0.819 m/s`，直接取最强谱峰更糟至 `1.302 m/s`，去掉多普勒周期平移为 `0.549 m/s`，去掉连续回归兜底为 `0.534 m/s`，而完整的 13 选 1 解缠方案达到最优 `0.505 m/s`。
- **静止回波自车速精修与长距衰减（附录自车精修与分距表）**：零参数余弦曲线搜索将自车速度 MAE 从 `0.430` 压至 `0.160 m/s`，连带把目标径向 MAE 从 `0.622` 降到 `0.505 m/s`。几何 mIoU 随距离衰减显著：`0–20 m` 为 `46.0%`，`20–40 m` 降为 `26.2%`，`≥40 m` 降至 `12.7%`（Object IoU 仅 `6.1%`）。
- **预训练跨雷达迁移（附录预训练迁移表）**：BRIDGE-Liv 预训练的 PCG 微调到 RaDelft 仅 1 个 epoch 在 mIoU 上（`25.4%`）即超过从头训练 5 个 epoch（`25.0%`；不过此时 Chamfer 距离 `1.37 m` 仍高于从头 5 个 epoch 的 `1.28 m`，微调至 5 个 epoch 后降至 `1.25 m`）；迁移到 ColoRadar 5 个 epoch 后仍领先 `+1.6` mIoU（`33.7%` vs `32.1%`）。

## 应用场景与启发

RadarOSV 为全天候纯雷达感知提供了非常扎实的“物理驱动设计”范本：面对硬件本身不可绕过的速度—角分辨率权衡（$v_{\max}=\lambda/(4 N_{\mathrm{TX}} T_c)$），它没有硬堆大网络试图在压缩后的 4D 特征里硬学速度回归，而是保留两张紧凑 3D 原始立方体、用零参数余弦曲线先修正自车速度、再用原始谱峰 13 选 1 解缠替代纯黑盒回归。这种把物理谱结构保留到最终读出层的思路，对同样依赖原始雷达频谱的占据预测与世界模型极具借鉴价值。

在全栈融合视角下，RadarOSV 的纯雷达动态速度场与静止/运动分离能力可作为相机在雨雾夜间或静止物体刚起步场景的直接补充——例如结合本期 [PersistWorld](../persistworld-persistent-world-state-4d-occupancy/) 在“车辆绿灯刚起步”上因缺速度线索而滞留原位的失败案例，引入物理多普勒读出有望补齐视觉流式占据最薄弱的一环。

## 局限与阅读风险

- **三类物理极限失效（附录 Section S7）**：(1) **低速目标**（$<2\text{ m/s}$ 蠕行车或行人）多普勒贴近静止背景，容易被误判为静态；(2) **同距邻近目标**若方位角间隔小于 SC 雷达约 `14°` 分辨力（8 阵元），多普勒峰会混入同一单元导致串速（如对向 `14.0 m/s` 车被读成 `5.3 m/s`）；(3) **纯切向穿行目标**因无多普勒观测量、仅靠 3 帧（`0.2 s`）位移在 30 m 处约 `0.7 m` 角分辨力下回归，在路口和环岛处易严重低估且航向偏差超 `45°`。
- **单数据集多任务评测与硬件前提**：完整双雷达类别与速度评测仅在 BRIDGE-Liv 上完成（因 K-Radar 无速度标注、RaDelft 无人工动态标注）；跨国零样本迁移至 RaDelft（仅 N2）时行人漏检、静态路边物误报运动与测速误差均明显上升。单颗多模雷达或 DDM 雷达虽在理论设计上兼容，但尚未实际验证。
- **不含前置信号处理耗时**：`80.2 ms`（`12.5 FPS`，RTX 5090）仅测网络推理，未计入 ADC 到 RAE/RAD 立方体的 FFT 与硬件同步开销；在 RTX 3090 上尚不足实时（`5.7 FPS`）。
- **代码尚未公开**：论文声明代码与权重将于录用后发布，截至 `2026-11-30` 无公开仓库。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-11-30`）**：论文 `arXiv:2611.30078v1` 全文及 LaTeX 源码可访问；代码与预训练权重均计划录用后公开（当前不可获取）；四个评测数据集（BRIDGE-Liv、RaDelft、K-Radar、ColoRadar）为已有公开数据集。
- **最小实验**：待官方或自实现代码就绪后，优先在 BRIDGE-Liv 测试集上独立复现零参数静止回波自车速精修（对比 RaMOD 自车速 MAE `0.430 -> 0.160 m/s`）与 EDR 13 选 1 多普勒解缠头（对比纯回归 `0.819 -> 0.505 m/s`），随后将输入窗口从 3 帧（`0.2 s`）扩展至 5–8 帧测试是否能显著改善路口横向穿行车辆的切向速度误差。
- **成功信号**：自车速精修与原始谱解缠能在无额外传感器下稳定复现径向速度误差减半，且加长时序窗口能把路口切向速度 MAE 实质压低而不破坏 `10 FPS` 实时预算。
- **停止/转向条件**：若在真实车载单颗多模子帧切换或非硬件触发软件同步雷达上，两立方体间的轻微时间错位导致 GRF/EDR 对应失准并使速度误差回弹至接近单雷达水平，则须先引入帧间运动补偿对齐双立方体时间戳。

### 来源与核验记录

- 依据版本：`arXiv:2611.30078v1`（2026-11-23 提交），核验日期 `2026-11-30`。
- 全文核验范围：完整 LaTeX 源码、正文与全部附录 Section S1–S8（含 Table 2–5 及附录自车速精修、径向读出、逐类精度、5 次重复训练 Table S6、运行时延、跨雷达预训练与分距衰减表）；已逐张打开核验 `public/assets/papers/radar-osv-unified-mmwave-occupancy-velocity-figure-1.png`（官方 arXiv HTML `system_overview_final_fullres.png`，完整无裁切）与 `figure-2.png`（原 Figure 1 `main_fullres.pdf`）。
- 相关工作一手入口：RadarOcc [arXiv:2405.14014](https://arxiv.org/abs/2405.14014)、RaDelft [arXiv:2406.04723](https://arxiv.org/abs/2406.04723)、RaMOD [arXiv:2611.13271](https://arxiv.org/abs/2611.13271)、L-SPMAE（本站已有全文报告）。
- 未执行部分：因代码与权重未开源，本次未运行实验或复测信号处理耗时。
