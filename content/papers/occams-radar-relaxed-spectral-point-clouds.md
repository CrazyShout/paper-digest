---
{
  "id": "occams-radar-relaxed-spectral-point-clouds",
  "tag": "radar-occupancy-representation",
  "tags": [
    "radar-occupancy-representation"
  ],
  "title": "Occam's Radar: Relaxed Spectral Point Clouds for Unified Radar Perception",
  "source": "arXiv:2612.03962v1 (2026-12-02) | https://arxiv.org/abs/2612.03962",
  "authors": [
    "Hamza Alsharif",
    "Gijs Dubbelman"
  ],
  "affiliations": [
    "Eindhoven University of Technology"
  ],
  "comment": "系统扫描了毫米波雷达信号处理链在距离—多普勒（RD）与角度两级选择上的放宽边界，从 9,538 个 K-Radar 目标与 9,596 个 RADIal 目标的频谱足迹揭示：目标在 RD 域高度紧凑（中位仅 3 个单元集中 70% 峰值功率），而在传统波束成形角度域严重弥散（中位 43 个单元、峰值仅占 7% 功率）。据此完全取消 CFAR 与手工邻域特征增强，保留 100% 完整 RD 图并仅对每单元取 top-k（k=8）角度构成统一格式的松弛频谱点云，在不发明新网络的前提下直接喂给现成 RTNH 检测器，以比稠密频谱张量小 5–29 倍的存储刷新 K-Radar v2.1 宽视场四项检测指标（Sedan AP_BEV 67.1 / AP_3D 59.5）及 RADIal 全测试集检测与可行驶区域分割（97.1 F1 / 85.4 mIoU），并在 K-Radar 与 RADIal 两套公开高分辨频谱数据集上实现单一检测器跨异构雷达联合训练达到专有模型水平（平均 81.3 F1，较最佳单源模型提升 +16.3）。"
}
---

## 一句话定位

车载毫米波雷达深度学习长期困在两难之间：**传统雷达点云**沿用为经典恒虚警率（CFAR）检测设计的严苛阈值且每个距离—多普勒（RD）峰值只留 1 个角度，把神经网络本可利用的弱反射一并丢弃；**稠密频谱张量**（如每通道 RD 图或 4D RAED 立方体）虽然保留了全部信息，但单帧体积高达数十兆字节、绝大多数车载雷达芯片根本无法完整驻留或输出，且不同雷达在张量维度、多普勒混叠与多发复用伪影上结构迥异，迫使每款传感器定制一套专用网络。埃因霍温理工大学（TU/e）提出的 `Occam's Radar` 回到标准雷达片上处理链本身，固定现成 3D 点云检测器（`RTNH`、`PointPillars`、`CenterPoint`、`VoxelNeXt`）系统扫描 RD 与角度两级门限，给出一套无需按传感器调参的极简准则：**RD 图完全不需要阈值（保留 `100%` 单元），波束成形角度谱每个 RD 单元仅需保留少量 `top-k`（$k=8$）方向，全局排序彻底取代局部 CFAR 与手工邻域/扇区特征增强**。在不修改任何检测器架构的前提下，这一**松弛频谱点云（Relaxed Spectral Point Clouds）**配合现成 `RTNH` 以 **`2.1 MB/帧`（K-Radar，比稠密张量小 `5.3–29` 倍）** 和 **`1.3 MB/帧`（RADIal，小 `13` 倍）** 全面刷新两套异构高分辨雷达数据集的全部指标（K-Radar Sedan `67.1 AP_BEV / 59.5 AP_3D`，较最强稠密方法提升 `+7.1 / +5.3`；RADIal 全测试集 `97.1 F1` 与自由空间分割 `85.4 mIoU`，分别提升 `+3.3 / +3.1`），并（据作者文献梳理）实现跨两款异构频谱雷达（K-Radar 与 RADIal）联合训练单一检测器，在两套测试集上取得与单数据集专有模型持平的 `66.4 / 96.1 F1`（平均 `81.3 F1`，较最佳单源模型跨雷达均值提升 `+16.3`）。

## 论文要解决的问题

### 为什么稠密张量难以统一、传统 CFAR 点云又丢分

不同成像雷达的原始频谱张量在物理结构上互不兼容（原论文 Figure 2）：`K-Radar` 发布的是已波束成形的 4D 功率张量（$256 \times 64$ RD 无通道维，$256 \times 107 \times 37$ 距离—方位—俯仰，因最大不模糊速度低存在显著多普勒混叠），而 `RADIal` 发布的是 16 接收通道复数 RD 图（$512 \times 256 \times 16$，采用多普勒分集多址 DDMA 调制，每个目标在多普勒轴上重复出现 12 次副本，方位—俯仰网格达 $751 \times 11$ 且旁瓣形态完全不同）。因此，`FFTRadNet`、`SparseRadNet`、`TransRadar`、`CenterRadarNet` 与 `RADE-Net` 等稠密频谱方法均深度绑定单一传感器的特定张量格式，既无法跨雷达合池训练，也难以部署到不输出完整 4D 张量的量产雷达芯片上。

另一方面，近期工作 `Spectral Point Clouds`（CVPRW 2026）虽证明在标准雷达链点云上附加手工设计的 RD 邻域窗口与角度扇区特征可在 `RADIal` 上逼近稠密张量，但仍保留了局部 CFAR 门限与每峰值单角度（$k=1$）假设，且其手工窗口/扇区按传感器栅格仓数设定，换用另一款雷达就会导致特征维度或物理含义改变。这就引出了两个悬而未决的核心问题：(1) **RD 门限与角度门限各自能放宽到什么程度，背后的信号物理根源是什么？** (2) **剥离传感器特定调参后的统一频谱点云，能否支撑单一检测器跨异构雷达联合训练？**

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| K-Radar / RTNH（NeurIPS 2022，[arXiv:2206.08171](https://arxiv.org/abs/2206.08171)）与 Enhanced K-Radar（IV 2023） | 先将 4D RAED 张量沿多普勒维取平均并插值到 3D 笛卡尔网格，再按功率截取 `top-N%`（最佳为 `1%`，约 `150k` 点，`2.4 MB`）送入稀疏 3D 卷积检测器 `RTNH`。 | 证明“先抹掉多普勒再在笛卡尔空间截断”在 `1%` 密度后彻底饱和（`61.4 AP_BEV`）；改为遵循雷达链**先保留 RD 域结构（`100%` RD 单元）再每单元取 `top-8` 角度**（甚至 `k=1` 仅 `16.4k` 点、`0.26 MB` 即达 `65.7 AP_BEV`），同一 `RTNH` 直升至 `67.1 AP_BEV / 59.5 AP_3D`。 |
| CenterRadarNet（ICIP 2024）、RADE-Net（2026，[arXiv:2602.19994](https://arxiv.org/abs/2602.19994)）与 SparseRadNet（ECCV 2024，[arXiv:2406.10600](https://arxiv.org/abs/2406.10600)） | 分别在 K-Radar 的 `60.0 MB` 稠密立方体、`11.1 MB` 多轴最大投影图，或 RADIal 的 `16.8 MB` 16 通道复数 RD 图上定制专用编码与端到端峰值筛选网络。 | 不改动任何网络结构，仅用松弛频谱点云喂给现成点云检测器（`RTNH / CenterPoint / VoxelNeXt / PointPillars`），在两套数据集的主指标（K-Radar Sedan `AP_BEV` 与 RADIal `F1`）上四个检测器**全部**击败所有稠密张量专用模型，存储开销缩减 `5.3–29` 倍。 |
| Spectral Point Clouds（CVPRW 2026，[arXiv:2604.08282](https://arxiv.org/abs/2604.08282)） | 在 RADIal 上保留 OS-CFAR 与 $k=1$ 单角度，靠手工设定 $3\times 3$ RD 邻域扩点与 32 个方位扇区最大值特征恢复频谱信息。 | 跨两款异构雷达实测表明：按栅格仓数设定的手工扇区增强在 K-Radar 上每个密度点均劣于直接放宽阈值加点（峰值 `64.5` vs `65.8 AP`），且导致两雷达特征维数不一（5 维 vs 32 维）；用 `100% RD + top-k` 纯点代替手工增强更准且跨雷达格式完全一致。 |
| L-SPMAE（NeurIPS 2026，[本站报告](../leakage-mae-raw-radar-spectra-perception/)，arXiv:2611.12334）与 STAR（[本站报告](../star-task-aware-radar-preprocessing/)，arXiv:2609.24151） | `L-SPMAE` 在未裁剪 4D 原始频谱上引入频谱泄漏掩码自监督预训练（推理慢于点云约 11 倍）；`STAR` 用场景与任务感知网络动态调节 4D 雷达预处理参数。 | 从频谱能量分布不对称性（RD 紧凑 vs 角度波束展宽）出发，证明无需重型 4D 全频谱推理或可学习 CFAR 头，仅在片上波束成形后保留每 RD 单元前 8 个角度，即可用轻量稀疏点云骨干取得更高精度与跨传感器泛化。 |

## 方法和系统设计

### 松弛雷达处理链与四条统一生成准则

标准 MIMO 雷达对每个发射—接收虚拟通道（$N_{\mathrm{v}} = N_{\mathrm{tx}} N_{\mathrm{rx}}$）经快慢时间二维 FFT 得到复数 RD 谱 $R \in \mathbb{C}^{N_{\mathrm{v}} \times N_r \times N_d}$，非相干累加提升信噪比得到功率图 $P(r, d)$，再对入选峰值 $p=(r_p, d_p)$ 抽取阵列快拍 $v_p = R(:, r_p, d_p)$ 与方向导向矢量 $b(a, e)$ 做常规波束成形得到每峰值方位—俯仰角谱 $A_p(a, e)$（无需在内存中存储完整 4D 张量）：

$$
P(r, d) = \left(\sum_{i=0}^{N_{\mathrm{v}}-1} \lvert R(i, r, d)\rvert\right)^2, \qquad A_p(a, e) = \lvert b(a, e)^{\mathsf{H}} v_p \rvert
$$

`Occam's Radar` 保持上述片上信号链不变，仅将传统局部 OS-CFAR 门限 $\mathcal{P}(\tau) = \{(r, d) : P(r, d)/\hat{\mu}(r, d) > \tau\}$ 与单角度极大值替换为全局无参排序（Eqs. 4–5）：

$$
\mathcal{P}(N) = \left\{(r, d) : P(r, d) \ge P_{[m]}\right\} \quad \left(m = \left\lfloor \frac{N}{100} N_r N_d \right\rfloor\right), \qquad \mathcal{Q}_p(k) = \left\{(a, e) : A_p(a, e) \ge A_{p,[k]}\right\}
$$

每个保留的“RD 单元—角度方向”对生成一个统一的五维频谱点 $(r, a, e, d, A_p(a,e))$（或转换至笛卡尔坐标附带多普勒与对数频谱幅值）。通过双数据集四维设计空间扫描（Section 4.4），作者提炼出四条零传感器调参准则：(1) **RD 图无需阈值（默认 $N=100\%$ 保留全部 RD 单元）**；(2) 若受片外传输带宽限制需稀疏化，**直接用全局 `top-N%` 替代需要按传感器调整保护窗/参考窗尺寸的局部 CFAR**；(3) **常规波束成形下每个 RD 单元仅保留少量 `top-k`（默认 $k=8$）角度**；(4) **直接放宽门限增加统一格式点，摒弃按传感器栅格定制的手工邻域/扇区特征增强**。

### 两类异构雷达接入与 DDMA 静默带多普勒恢复

两套数据集从同一处理链的不同节点接入，最终汇聚为完全相同的点云格式（Figure 3）：
- **K-Radar（后段接入）**：因其已发布波束成形后的 4D 功率张量 $M \in \mathbb{R}^{256 \times 64 \times 107 \times 37}$，直接对角度维求和恢复 RD 功率图 $P(r, d) = \sum_{a,e} M(r, d, a, e)$，并对保留单元切片取 $A_p = M(r_p, d_p, :, :)$（全 RD 图共 `16,384` 单元，$k=8$ 时每帧固定 `131,072` 点，`2.1 MB`；单数据集扫描因多普勒严重混叠省去多普勒特征，跨雷达联合训练时则保留居中校准后的 m/s 多普勒特征）。
- **RADIal（前段接入与 DDMA 解混叠，Appendix Section B.2 & Algorithm 1）**：`RADIal` 采用 $N_{\mathrm{tx}}=12$ 发射、$N_{\mathrm{rx}}=16$ 接收的 DDMA 体制（$N_d=256$ 多普勒仓分为 $N_s=16$ 个间隔 $L=16$ 仓的子带），单目标在每路接收 RD 图上产生 12 个能量相近的移位副本，剩余 $N_\phi = N_s - N_{\mathrm{tx}} = 4$ 个连续子带构成无发射信号的**静默带（silent span）**。作者先对 16 路接收幅值求和 $S(r, d) = \sum_i \lvert R_{\mathrm{rx}}(i, r, d)\rvert$ 并按子带折叠消除副本后执行 RD 选择（折叠后全图共 $512 \times 16 = 8,192$ 单元，$k=8$ 时每帧 `65,536` 点，`1.3 MB`）：

$$
\tilde{S}(r, \ell) = \sum_{q=0}^{N_s - 1} S(r, \ell + qL), \qquad \mathbf{t}_p = \left(d^{(0)}_p + qL\right) \bmod N_d, \quad q \in \{0\} \cup \{N_\phi + 1, \dots, N_\phi + N_{\mathrm{tx}} - 1\}
$$

随后利用“首发射天线 $\mathrm{TX}_0$ 紧邻静默带之前”这一唯一无歧义地标，在环绕子带序列上用前缀和求宽度为 $N_\phi=4$ 的滑动均值极小值定位静默带起点，恢复真实多普勒仓 $d^{(0)}_p = \ell_p + gL$，并按固定偏移 $\mathbf{t}_p$ 从全部接收通道拼出 $N_{\mathrm{v}}=192$ 维虚拟阵列快拍 $v_p$ 完成波束成形。

跨雷达联合训练时（Section 3.4 & Appendix A.4），两数据集均保留 `(x, y, z, Doppler [m/s], log spectral value)`（高度统一对齐至路面，多普勒与对数幅值按数据集标准化），将 K-Radar 车辆 3D 框朝向雷达最近面的中点映射为与 RADIal 一致的 2D BEV 标签，每个 batch 等比混合 4 帧 K-Radar 与 4 帧过采样 RADIal（每轮每源 `17,458` 帧），用同一 `RTNH` 编码器 + `FFTRadNet` 检测头端到端联合训练 30 个 epoch。

## 关键图与可视化结果

![原论文 Figure 3：松弛频谱点云跨异构雷达统一生成与联合训练管线](../../assets/papers/occams-radar-relaxed-spectral-point-clouds-figure-1.png)

原论文 Figure 3 展示了 `RADIal`（橙色路径：多通道 RD 谱 $\to$ 非相干积分与 DDMA 折叠 $\to$ RD 选择 $\to$ 192 虚拟通道波束成形 $\to$ 角度选择）与 `K-Radar`（青色路径：4D 张量 $M$ 对角度求和得 RD 图 $\to$ RD 选择 $\to$ 切片取角谱 $A_p$ $\to$ 角度选择）如何在各自信号阶段汇入同一条处理链。蓝色渐变箭头标出了本文放宽的两个核心瓶颈——把 RD 选择从局部 CFAR 放宽至全局 `top-N%`（直至 `100%` 全图），把角度选择从传统单方向 $k=1$ 放宽至 `top-k`（$k=8$）——最终输出格式完全一致的频谱点云，直接喂给现成检测器做单源或跨雷达联合训练。

![原论文 Figure 1：定制化稠密频谱张量范式与统一松弛频谱点云范式的架构、精度及跨雷达能力对比](../../assets/papers/occams-radar-relaxed-spectral-point-clouds-figure-2.png)

原论文 Figure 1 直观浓缩了范式切换的价值：上半部分展示现有稠密频谱路线针对 `RD × channels`、`RA`、`RAD`、`RAED` 四种不同张量形态分别设计互不兼容的专用网络；下半部分展示松弛频谱点云仅靠现成 `RTNH` 架构就在 K-Radar（`AP_BEV` `60.0 -> 67.1`，`AP_3D` `54.2 -> 59.5`）和 RADIal（`F1` `93.8 -> 97.1`，可行驶分割 `mIoU` `82.3 -> 85.4`）上全面压过各自最强的稠密张量方法，并打通了“一套检测器同时服务两款异构雷达”的联合训练闭环。

## 实验结论与证据

### SOTA 全面对比与跨雷达联合训练结果

为消除早期文献混用不同标签版本或默认丢弃困难帧造成的横向失真，作者在 **K-Radar v2.1 宽视场修订协议**（$x \in [0, 72]\text{ m}, y \in [-16, 16]\text{ m}, z \in [-2, 7.6]\text{ m}$，方位 $\pm 53^\circ$，较旧版窄横向 $\pm 6.4\text{ m}$ 新增 `12,598` 个标注车辆目标、测试集新增 `6,313` 个）下统一重跑全部基线，并在 **RADIal 完整官方测试集**（`1,035` 帧，显式开启 `difficult` 包含全部困难帧，避免部分工作因默认漏评困难帧虚高分数）上报告 **5 次独立训练的中位运行结果**（K-Radar/RADIal 跨运行标准差均值分别为 `0.77 AP` 与 `0.64 F1`，Table 1 & Table 2）：

| 数据集 / 实验设置 | 方法与输入表征 | K-Radar Sedan AP$_{\mathrm{BEV}}$ / AP$_{\mathrm{3D}}$ | K-Radar Bus/Truck AP$_{\mathrm{BEV}}$ / AP$_{\mathrm{3D}}$ | K-Radar 存储 (MB)$\downarrow$ | RADIal Det. AP / AR / F1 | RADIal Seg. mIoU$\uparrow$ | RADIal 存储 (MB)$\downarrow$ |
| --- | --- | :---: | :---: | ---: | :---: | ---: | ---: |
| 单源主评测（Table 1） | Cube-extracted (top-1%) + RTNH（点云） | `61.4` / `55.6` | `49.3` / `40.1` | `2.4` | -- | -- | -- |
| 单源主评测（Table 1） | CenterRadarNet（稠密张量） | `58.7` / `53.1` | `41.5` / `33.7` | `60.0` | -- | -- | -- |
| 单源主评测（Table 1） | RADE-Net（稠密投影） | `60.0` / `54.2` | `40.8` / `33.6` | `11.1` | -- | -- | -- |
| 单源主评测（Table 1） | FFTRadNet / T-FFTRadNet（稠密谱） | -- | -- | -- | `94.3/86.2/90.1`；`88.6/88.3/88.4` | `77.8` / `79.6` | `16.8` |
| 单源主评测（Table 1） | TransRadar* / SparseRadNet*（稠密谱） | -- | -- | -- | `94.9/90.9/92.9`；`96.0/91.8/93.8` | `82.3` / `78.5` | `16.8` |
| 单源主评测（Table 1） | Conventional（OS-CFAR 10%, $k=1$）+ RTNH | `62.9` / `55.1` | `46.3` / `38.0` | **`0.03`** | `94.9` / `95.8` / `95.3` | `82.3` | **`0.02`** |
| **单源主评测（Table 1）** | **Relaxed（100% RD, top-$k=8$）+ RTNH** | **`67.1` / `59.5`** | **`51.9` / `41.1`** | `2.1` | **`96.9` / `97.2` / `97.1`** | **`85.4`** | `1.3` |
| 严苛阈值 IoU=0.5（Table 9） | RADE-Net vs **Relaxed + RTNH** | `50.2/30.8` $\to$ **`54.0/31.2`** | `33.2/18.4` $\to$ **`36.0/24.1`** | `11.1` $\to$ `2.1` | -- | -- | -- |

跨雷达联合训练（Table 2，统一采用 RADIal 官方 `IoU=0.5` F1 评测，5 次运行均值 $\pm$ 标准差）：
- **单源模型跨雷达直接崩溃**：仅在 K-Radar 上训练的松弛点云 `RTNH` 在 K-Radar 得 `65.2 ± 0.8 F1`，直接测 RADIal 跌至 `64.3 ± 5.1 F1`；仅在 RADIal 上训练的模型在 RADIal 得 `97.1 ± 0.3 F1`，直接测 K-Radar 暴跌至 `33.0 ± 2.8 F1`（双库均值仅 `65.0 F1`）。
- **联合训练一网服务双雷达**：单一联合训练的 `RTNH` 在 K-Radar 上反超专有模型 **`+1.2 F1` 达 `66.4 ± 0.5`**（减少 `1,263` 次虚警并多召回 `102` 辆车），在 RADIal 上达 **`96.1 ± 0.5 F1`**（仅比专有模型低 `1.0` 分，仍超越 Table 1 所有过往稠密张量方法），双库平均 **`81.3 F1`**（较最佳单源模型跃升 **`+16.3 F1`**，且比传统 CFAR 点云联合训练的 `77.9 F1` 在两套雷达上分别再高 `+3.6` 与 `+3.1 F1`）。

### 信号物理归因与消融验证

1. **为什么 RD 可放宽至 100%，而角度超过 `k=8–16` 就会退化甚至崩溃（Section 4.5 & Tables 3, 5, 15–16）**：作者统计了横跨 7 类天气（含雨、雾、雨夹雪、暴雪）、昼夜与 5 类道路的 `9,538` 个 K-Radar 目标和 `9,596` 个 RADIal 目标在峰值 `10 dB` 内的连通频谱足迹（Figures 5–7）。由于带宽和相干处理时间决定了精细的距离—多普勒分辨率，而有限天线孔径与常规波束成形会产生宽主瓣和强旁瓣，**K-Radar 目标在 RD 域中位仅占 `3` 个单元且峰值单元集中了 `70.2%` 的功率，但在角度域却弥散在 `43` 个单元上、峰值单元仅占 `6.7%` 功率**（暴雪序列更扩散至 `75` 个角度单元；RADIal 在 `10 / 20 dB` 下同样呈现 `5 / 13` 个 RD 单元对比 `74 / 274` 个距离—方位单元，Figure 7 显示 70 米处角度主瓣横向跨度达 `7.8 m` 约三个车宽）。因此，放宽 RD 门限新引入的主要是此前漏掉的独立弱目标局部回波（`N` 从 `10%` 扫到 `100%`，K-Radar 从 `63.1` 稳步升至 `65.7 AP`、RADIal 从 `91.9` 升至 `94.6–95.0 F1`，Table 3）；反之，每个 RD 峰值取过多角度只会不断采样同一团弥散主瓣把目标位置涂抹模糊——K-Radar 在 `k=8` 达峰 `67.1 AP` 后缓慢回落，主瓣更宽的 RADIal 则在 `k > 16` 后断崖式崩塌（`k=72` 时跌去 `32.9 F1` 至 `61.7`，Table 5）。诊断性的“先选角度再选 RD”反序实验（Tables 11–12）更直接印证：即便凑够 `285k` 点也只能停在 `60.8 AP`，比仅 `12.3k` 点的 RD 优先选择低 `5.0 AP`。
2. **频谱特征是网络消化高密度噪声的钥匙（Table 4）**：若在 `top-N%` RD 扫描中删去频谱幅值（及 RADIal 的多普勒），只保留三维空间几何坐标 `(x, y, z)`，K-Radar 的密度收益趋势瞬间反转——在最稀疏的 `N=10%` 见顶（`57.6 AP`）后一路下跌至 `N=100%` 的 `52.6 AP`（与带频谱幅值的 `65.7 AP` 拉开 **`13.1 AP`** 鸿沟），证明正是频谱强度与多普勒特征让检测器得以自主区分弱目标与背景杂波。
3. **跨检测器架构无关性与极致低带宽折中（Table 8 & Table 5）**：在 `PointPillars`、`CenterPoint`、`VoxelNeXt` 与 `RTNH` 四种主流点云检测器上，松弛频谱点云全面优于传统 CFAR 点云（K-Radar `CenterPoint` 更取得全场最高 Sedan `AP_3D = 60.5`，RADIal `CenterPoint` 取得最高 `AP = 97.4`），且在**两套基准的主指标（K-Radar Sedan `AP_BEV` 与 RADIal `F1`）上全部四种现成检测器均超过了所有稠密张量专用架构**（需留意在大尺寸 `Bus/Truck` 子项上，`CenterPoint` 的 `34.0 / 29.2` 与 `PointPillars` 的 `AP_3D 31.9` 仍低于 `CenterRadarNet` `41.5 / 33.7` 和 `RADE-Net` `40.8 / 33.6`，RADIal 单项 `AP` 上 `PointPillars` `95.0` 略低于 `SparseRadNet` `96.0`，`RTNH` 与 `VoxelNeXt` 则全项胜出）。即便在车载总线带宽严苛受限的场景下，取 **`100% RD + k=1` 单角度**仅需 **`0.26 MB/帧`**（`16,384` 点，比 `CenterRadarNet` 小 `230` 倍），在 K-Radar 上仍能拿到 **`65.7` Sedan `AP_BEV`**，照样击败所有稠密张量与立方体抽点基线。

## 应用场景与启发

`Occam's Radar` 给车载 4D 成像雷达固件与感知算法协同设计指明了一条极具性价比的量产路径：**雷达 DSP 固件无需为了迎合深度学习而强行通过高速接口往外倾倒几十 MB 的原始 4D 频谱张量，只需把片上现成处理链中的局部 CFAR 门限关掉（或改为固定点预算的全局 `top-N%` 排序），对保留的 RD 单元照常做波束成形并输出前 `4–8` 个最强角度点及其对数幅值与多普勒速度**。这样既把单帧数据量控制在 `0.26–2.1 MB` 的车规以太网舒适区间内，又能直接复用成熟的 LiDAR/点云稀疏体素检测栈（`RTNH / CenterPoint / VoxelNeXt`），省去了为每代新雷达重写专用频谱主干的高昂工程成本，更为汇聚多车企、多型号雷达数据预训练“毫米波雷达基础模型”扫清了输入格式壁垒。

## 局限与阅读风险

- **K-Radar 官方无独立验证集带来的检查点选择约定（Appendix Section A.1）**：由于 K-Radar 官方划分未提供 validation split，本文在单源实验（包括作者统一重跑的所有基线模型）中均遵循该基准惯例汇报 20 个 epoch 中测试集最高 AP 检查点（唯独跨雷达联合训练使用 RADIal 验证集与 K-Radar 测试集无权均值选模）；虽所有对比基线在同一规则与 5 次运行中位数下公平比较，但阅读绝对分值时需知晓这一基准协议特性。
- **跨雷达联合训练仅覆盖了两个公开高分辨频谱数据集且采用 2D BEV 统一标签**：目前公开同时具备高分辨成像雷达原始/全频谱与检测标注的数据集仅有 `K-Radar` 与 `RADIal`，联合训练为对齐 `RADIal` 的点式标注将 `K-Radar` 3D 框投影到了统一 2D BEV 车辆中心点空间（未联合监督 3D 高度框或语义类别细分），跨三款以上雷达向未见新雷达的零样本迁移仍有待新数据集检验。
- **受限于公开数据格式无法评估超分辨角度估计器（Section 5）**：`K-Radar` 仅发布已做常规 FFT 波束成形的功率张量、`RADIal` 仅发布校准矩阵而无物理天线阵元几何，因此无法测试 MUSIC 或压缩感知等超分辨测角算法——若前端能用超分辨测角收窄角度主瓣涂抹，最佳 `top-k` 角度数与上限可能进一步改变。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-15`）**：论文 `arXiv:2612.03962v1` 已公开完整生成公式、DDMA 静默带多普勒恢复伪代码（Algorithm 1）与各检测器精确超参（Appendix Sections A–B）；两个底层数据集 `K-Radar`（含 v2.1 修订标签与 `RTNH` 官方代码）与 `RADIal`（含 `FFTRadNet` 官方代码与校准矩阵）均公开可得，本文作者尚未在 `v1` 预印本附上独立代码仓库链接。
- **最小实验**：基于公开的 `K-Radar` v2.1 数据与官方 `cfg_RTNH_wide` 代码，用几十行预处理脚本将原始立方体抽点管线替换为本文零参数配置——`P(r,d) = M.sum(axis=(2,3))` 保留 `100%`（`16,384`）RD 单元，每单元对 `M[r,d,:,:]` 取 `top-k`（测试 $k \in \{1, 4, 8\}$）输出 `(x, y, z, log_power)`，并用确定性 scatter 体素化训练 `RTNH` 20 个 epoch（3–5 个随机种子），核验 `0.26 MB`（$k=1$）与 `2.1 MB`（$k=8$）相对 `Cube-extracted top-1%`（`2.4 MB`）在宽 ROI 下的 `AP_BEV / AP_3D`（IoU `0.3` 与 `0.5`）及单帧端到端推理延迟。
- **成功信号**：在不修改 `RTNH` 网络层的前提下，复现 $k=1$（`0.26 MB`）即超过 `Cube-extracted top-1%` `+3.5 AP_BEV` 以上、$k=8$ 进一步在 IoU `0.3` 与 `0.5` 上分别取得 `+5 AP_BEV` 左右增益，且单帧点云体素化+推理耗时保持实时（`< 50 ms`）。
- **停止/转向条件**：若在 $k=8$（`131k` 点）下车载嵌入式 GPU 体素化延迟或总线带宽超出实时预算，则无需退回局部 CFAR，直接沿 Table 3 的全局 `top-N%` 曲线下调至 `N=40%–60%, k=4`（约 `26k–39k` 点，`< 0.65 MB/帧`）锁定精度—延迟帕累托拐点。

### 来源与核验记录

- 依据版本：`arXiv:2612.03962v1`（`2026-12-02` 提交，含正文 Sections 1–6 与补充材料 Sections A–H），核验日期 `2026-12-15`。
- 全文核验范围：已完整核对正文与补充材料全部章节、公式 Eqs. (1)–(7)、DDMA 静默带恢复 Algorithm 1，以及 SOTA 主表 Table 1（`tab:sota_comparison`）、跨雷达联合训练 Table 2（`tab:joint`）、RD 密度扫描与频谱特征消融 Tables 3–4（`tab:rd_sweep`, `tab:rd_ablation`）、角度 `top-k` 扫描 Table 5（`tab:angle_sweep`）、训练轮数预算 Table 6、OS-CFAR 各工作点阈值 Table 7（`tab:oscfar_thresholds`）、四检测器独立性验证 Table 8（`tab:supp_detectors`）、K-Radar `IoU=0.5` 对比 Table 9（`tab:supp_iou`）、笛卡尔立方体与角度优先反序扫描 Tables 10–12、手工全增强密度扫描 Tables 13–14 及 K-Radar/RADIal 目标频谱足迹统计 Tables 15–16；已逐张打开核验 `public/assets/papers/occams-radar-relaxed-spectral-point-clouds-figure-1.png`（原论文 Figure 3）与 `figure-2.png`（原论文 Figure 1）。
- 相关工作一手入口：K-Radar / RTNH [arXiv:2206.08171](https://arxiv.org/abs/2206.08171)（NeurIPS 2022）、RADIal / FFTRadNet [arXiv:2112.10646](https://arxiv.org/abs/2112.10646)（CVPR 2022）、SparseRadNet [arXiv:2406.10600](https://arxiv.org/abs/2406.10600)（ECCV 2024）、RADE-Net [arXiv:2602.19994](https://arxiv.org/abs/2602.19994)、Spectral Point Clouds [arXiv:2604.08282](https://arxiv.org/abs/2604.08282)（CVPRW 2026）、L-SPMAE（[本站报告](../leakage-mae-raw-radar-spectra-perception/)，arXiv:2611.12334）、STAR（[本站报告](../star-task-aware-radar-preprocessing/)，arXiv:2609.24151）。
- 未执行部分：本次未在本地 GPU 上重跑 K-Radar 与 RADIal 的 5 种子完整训练扫描。
