---
{
  "id": "streamocc-4dgs-occupancy-forecasting",
  "tag": "dynamic-scene-representation",
  "tags": [
    "dynamic-scene-representation",
    "end-to-end-autonomous-driving"
  ],
  "title": "StreamOcc: 4D Gaussian Splatting for Stream Occupancy Forecasting",
  "source": "AAAI 2027 Accepted | arXiv:2612.05243v3 (2026-12-11) | https://arxiv.org/abs/2612.05243 | Code: https://github.com/jupwalker/StreamOcc",
  "authors": [
    "Ye Wu",
    "Ruiqi Song",
    "Nanxin Zeng",
    "Junjie Cheng",
    "Ximiao Li",
    "Yunfeng Ai"
  ],
  "affiliations": [
    "School of Artificial Intelligence, University of Chinese Academy of Sciences",
    "Institute of Automation, Chinese Academy of Sciences",
    "Waytous Inc."
  ],
  "comment": "已被 AAAI 2027 录用并开源代码：摒弃逐帧潜状态自回归递推与当前帧运动变形传播，在移动自车坐标系下用 48,000 个显式携带空间中心、时间中心、持续时长与地面二维速度的连续 4D 高斯图元统一建模未来时段，实现任意目标时刻的免自回归并行体素采样与规划嵌入协同解码。在 Occ3D-nuScenes 上以 8.0 FPS 取得 13.71% 平均语义 mIoU（1s/2s/3s 全时段第一）与 0.20 m 规划 L2 误差 / 0.14% 碰撞率，并在训练未监督的 0.5/1.5/2.5 s 中间时刻连续采样上较离散 3D 高斯插值高出 2.81–4.26 个百分点 mIoU。"
}
---

## 一句话定位

现有视觉 4D 语义占据预测（occupancy forecasting）要么在潜空间逐帧自回归递推（误差随预测时域累积且推理慢），要么对当前 3D 场景估计显式运动场做帧间扭曲（难以预见未来新驶入感知范围的车辆，且输出锁死在训练预设的离散时间戳上）。已被 AAAI 2027 录用并完整开源的 `StreamOcc` 将“未来场景时空演化建模”与“目标时刻占据输出采样”彻底解耦：在随自车移动的局部坐标系内，用 `1,000` 个语义查询经 6 层由粗到精迭代细化出 `48,000` 个显式携带空间中心、时间中心、有效时长与地面二维速度的 **4D 高斯图元**，构成连续的未来时空高斯场。一旦单次前向建好该 4D 场，任意多个未来时间戳（包括训练期从未提供监督的 `0.5 / 1.5 / 2.5 s` 中间时刻）均可直接并行做高斯—体素采样而无需任何自回归滚动，同时由与高斯查询双向交互的规划嵌入直接解码未来 3 秒自车轨迹。在 Occ3D-nuScenes 上，`StreamOcc` 以单卡 RTX 4090 **`8.0 FPS`** 的推理速度取得 **`13.71%` 平均预测 mIoU**（1s/2s/3s 全部第一，3s 远期 IoU 亦居第一）以及 **`0.20 m` 平均规划 L2 误差 / `0.14%` 碰撞率**，在未监督中间时刻连续采样上较同架构离散 3D 高斯插值基线大幅高出 **`2.81–4.26` 个百分点 mIoU**。

## 论文要解决的问题

### 问题与假设

自动驾驶运动规划需要连续掌握未来数秒内周围三维几何与语义的动态演化，但数据集标注仅在 `1 s、2 s、3 s` 等稀疏离散时刻给出 $200\times 200\times 16$ 体素真值。既有两条主流技术路线都把“表示本身”绑定在离散帧序列上（Figure 1a–b）：潜状态转移类方法（如 `OccWorld`、`OccLLaMA`、`GWM`）通过 VQ-VAE 词元或三平面自回归滚动生成下一时刻状态，长时域误差层层放大且无法直接查询非整数秒状态；运动传播类方法（如 `DFIT-OccWorld`、`GaussianAD`）靠估计流场扭曲当前 3D 占据或 3D 高斯，缺乏直接运动真值监督且对未来才进入视野边界的目标无能为力。

论文的核心设计假设是：**无须要求单个高斯图元与某辆物理汽车建立一对一的完整非线性轨迹绑定，只需赋予每个高斯图元局部线性地面速度 $v_i$ 与时间高斯响应窗口 $(\mu_{t,i}, s_i)$，就能像时空基函数叠加一样用一组分段活跃的 4D 高斯合力逼近复杂的非线性场景演化与新进入边界的目标**；同时在移动自车坐标系下统一表达相对运动，可省去显式动静态解耦与自车位姿补偿。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| SparseWorld（Dang 等，AAAI 2026，[arXiv:2510.17482](https://arxiv.org/abs/2510.17482)） | 采用稀疏动态查询预测离散未来时间步的 4D 占据与自车规划（Occ3D-nuScenes `8.0 FPS` 达 `13.20%` 平均 mIoU）。 | SparseWorld 仍针对预定义离散时间步输出状态；StreamOcc 构建连续参数化 4D 高斯场，在保持相同 `8.0 FPS` 速度下将平均 mIoU 提升至 `13.71%`，规划碰撞率从 `0.29%` 腰斩至 `0.14%`，且原生支持未训练的任意连续时间戳并行采样。 |
| GaussianAD（[arXiv:2412.10371](https://arxiv.org/abs/2412.10371)）与 GWM（ICCV 2025，Feng 等） | 将 3D 高斯引入占据预测与规划：GaussianAD 用 3D 占据流扭曲当前帧 3D 高斯（需额外地图/3D 框/运动监督），GWM 自回归逐帧预测未来 3D 高斯。 | 二者本质仍是“离散帧上的 3D 高斯序列”；StreamOcc 仅用 3D 占据与自车轨迹监督，直接预测跨越整个未来区间的统一 4D 时空高斯图元（Occ3D-nuScenes 平均 mIoU `13.71%` vs GaussianAD `5.41%`；同为无自车状态输入时规划平均 L2 为 `0.88 m` vs 纯占据监督 GWM `1.13 m` / 带额外地图+框+运动监督的 GaussianAD `0.64 m`，接入自车状态的 `StreamOcc†` 则达 `0.20 m`，Table 2）。 |
| OccWorld（ECCV 2024，[arXiv:2311.16038](https://arxiv.org/abs/2311.16038)）与 T3Former（[arXiv:2503.07338](https://arxiv.org/abs/2503.07338)） | 先将体素压缩为离散场景词元或增量三平面潜特征，再按时间步迭代转移并解码体素网格。 | 摒弃“编码—逐步转移—解码”链条与两阶段分词器预训练，直接从过去 `2 s` 多视角图像端到端回归 4D 高斯场并按需并行体素化（`8.0 FPS` vs OccWorld `2.8 FPS`，平均 mIoU 高出 `+5.09` 个百分点）。 |
| PersistWorld（[本站报告](../persistworld-persistent-world-state-4d-occupancy/)，arXiv:2611.22480）与 SplatFlux（[本站报告](../splatflux-latent-4d-gaussians/)，arXiv:2610.28257） | PersistWorld 在世界坐标稠密体素网格中维护持久状态并学习残差演化 $\Delta t\cdot\Delta S$；SplatFlux 在相机帧间对潜空间 4D 高斯做自监督运动轨迹预测用于实时新视角渲染。 | StreamOcc 工作在无位姿对齐开销的移动自车坐标系下，用稀疏 4D 高斯图元直接面向未来 `3 s` 语义占据预测与自车轨迹规划联合优化，通过时空 4D 距离偏置自注意力与双向规划交叉注意力耦合预测与规划。 |

## 方法和系统设计

### 输入输出与六层由粗到精 4D 高斯生成流

如图 2 所示，`StreamOcc` 接收过去 `2 s` 内以 `0.5 s` 间隔采样的 **5 帧环视多相机图像**（当前帧 + 前 4 帧历史）与**当前自车状态**（ego state），经 ResNet-50 与 FPN 提取多帧多视角多尺度视觉特征。模型不区分静态背景与动态障碍物，统一在“自车静止于原点”的**移动自车坐标系（moving ego-centric coordinate system）**中建模场景相对演化（静止景物在自车前行时自然呈现向后的负向纵向相对速度 $v_x < 0$，如图 3 实测速度分布所示）。

核心生成模块由 $N_q = 1,000$ 个 `256` 维可学习**高斯查询（Gaussian queries）**与 `6` 层迭代细化网络组成：
- **查询—锚点分层裂变（Coarse-to-Fine）**：每个查询负责聚合语义与上下文，并控制一组显式存储几何/时间参数的 **4D 高斯锚点（anchors）**。随层数 $l=1,\dots,6$ 推进，单个查询关联的高斯锚点数按 $\{1, 4, 16, 24, 32, 48\}$ 逐层递增，末层共生成 $1,000\times 48 = 48,000$ 个 4D 高斯图元；同一查询下的 48 个高斯共享该查询经线性头输出的 18 类语义 logits $\alpha_i$，从而兼顾局部精细几何覆盖与查询级语义一致性。
- **规划嵌入双向耦合与 4D 时空偏置注意力**：在每一层中，高斯查询先从多帧多视角图像特征采样并自适应混合；随后由自车状态派生的**规划嵌入（planning embedding）**作为 Query 对所有高斯查询做交叉注意力提取与规划相关的未来场景态势，再广播加回每个高斯查询以反向引导运动敏感区域的图元细化；接着查询间执行引入 4D 归一化时空坐标距离惩罚的稀疏多头自注意力（Eq. 5），并基于上一层关联高斯的均值参数 $\bar{\theta}^{l-1}$ 以残差偏移 $\theta_k^l = \bar{\theta}^{l-1} + f_k(q_i^l)$（Eq. 6–7）更新下一层高斯属性。

### 关键公式与参数化直觉

**地面约束的七属性 4D 高斯图元（Eq. 1–4）**：每个 4D 高斯图元 $i$ 由 7 组可学习参数定义：空间中心 $\mu_i\in\mathbb{R}^3$（对应其在时间中心时刻的位置）、时间中心 $\mu_{t,i}$、时间持续尺度 $s_i$、平面速度 $v_i=(v_{x,i}, v_{y,i}, 0)$、三维尺度对角阵 $S_i$、绕竖直轴的平面偏航旋转矩阵 $R_i$（协方差 $\Sigma_i = R_i S_i S_i^\top R_i^\top$）以及不透明度 $o_i$。将速度与旋转约束在水平地面上剔除了冗余自由度（Table 4 消融证实比全自由度三维旋转/速度碰撞率更低：`0.14%` vs `0.18%`）。在任意目标查询时刻 $t_0$，图元中心线性平移为 $\mu_i(t_0) = \mu_i + v_i(t_0 - \mu_{t,i})$（Eq. 1），空间点 $x_0$ 与时刻 $t_0$ 的联合时空权重响应为（Eq. 2–4）：

$$
w_i(x_0, t_0) = o_i \, \exp\!\left[-\frac{1}{2}\left\lVert x_0 - \mu_i(t_0) \right\rVert_{\Sigma_i^{-1}}^2\right] \exp\!\left[-\frac{1}{2}\left(\frac{t_0 - \mu_{t,i}}{s_i}\right)^2\right]
$$

其中尺度 $S_i$ 与朝向 $R_i$ 不随时间改变，仅中心随 $t_0 - \mu_{t,i}$ 移动，且在时间偏离 $\mu_{t,i}$ 超过持续尺度 $s_i$ 后响应自然指数衰减。这意味着不同时间段（例如某车拐弯前与拐弯后，或未来 `2.5 s` 才驶入视野边缘的新目标）可以由不同 $\mu_{t,i}$ 的图元接力表达。

**4D 时空距离偏置自注意力与边界钳位并行采样（Eq. 5, 8–9）**：记第 $i$ 个查询下关联高斯的平均 4D 时空坐标为 $p_i$，查询间自注意力打分为：

$$
s_{ij} = \langle q_i, q_j \rangle - \lambda \, d_{4\mathrm{D}}(p_i, p_j)
$$

其中 $\lambda$ 为可学习标量，$d_{4\mathrm{D}}$ 同时度量三维空间距离与时间中心距离（Table 5 证明退化为纯 3D 空间距离会使 mIoU 掉 `0.27`、规划碰撞率从 `0.14%` 翻倍至 `0.27%`）。对任意目标时刻 $t_0$ 采样体素网格时，先将越出感知边界 $[\mathbf{b}_{\min}, \mathbf{b}_{\max}]$ 的中心钳位至最近合法边界 $\tilde{\mu}_i(t_0)=\operatorname{clip}(\mu_i(t_0), \mathbf{b}_{\min}, \mathbf{b}_{\max})$（Eq. 9），再按局部性感知算子并行聚合各查询语义 logits：

$$
\alpha(x_0, t_0) = \sum_{i,j} w_{i,j}(x_0, t_0)\,\alpha_i
$$

该式对不同目标时刻 $t_0$ 完全相互独立，因而一次建场后即可在任意时间分辨率上并行采样体素占据。

### 训练监督与推理开销

- **联合训练目标（Eq. 10–11）**：仅在离散标注帧（`1 s, 2 s, 3 s` 或含 `0 s`）上施加体素多类交叉熵与排除 `others` 类的 Lovász-Softmax 损失，辅以未来 `3 s`（`2 Hz` 共 6 个点）自车轨迹 L2 回归损失：$\mathcal{L}_{\mathrm{total}} = 10\mathcal{L}_{\mathrm{CE}} + \mathcal{L}_{\mathrm{Lov\acute{a}sz}} + \mathcal{L}_{\mathrm{ego\text{-}traj}}$，**全程不使用任何 3D 目标框、高清地图、光流或相机可见性掩码（visible mask）**。
- **训练与推理资源**：在 `8` 张 NVIDIA L20 GPU 上以总 batch size `16`、AdamW（初始学习率 $2\times 10^{-4}$）训练 `48` 个 epoch；在单张 RTX 4090 上端到端推理速度为 **`8.0 FPS`**。

## 关键图与可视化结果

![原论文 Figure 2：StreamOcc 多帧视觉与自车状态联合迭代构建 4D 高斯场及并行采样规划架构](../../assets/papers/streamocc-4dgs-occupancy-forecasting-figure-1.png)

原论文 Figure 2 展示了从多帧环视图像与当前自车状态到双任务输出的完整数据流：左侧 `(a)` 提取过去 `2 s` 多视角多尺度图像特征；中部 `(b) 4D Gaussian Scene Generation` 模块内，高斯查询依次经历图像特征采样混合、与规划嵌入的交叉注意力交互、带 4D 时空距离偏置的自注意力，以及逐层裂变增密的参数偏移更新（生成具有 $\mu, \mu_t, s, v, S, R, o$ 七属性的 4D 高斯锚点）；右侧 `(c) Future From Gaussian World` 上方由最终规划嵌入经 `Motion MLP` 直接预测未来自车轨迹（`Future Trajectory`），下方从未来 4D 高斯场景对任意目标时刻（如图示 `t+T, t+1, t`）执行并行采样（`Parallel Sampling`）输出语义占据网格。

![原论文 Figure 1：三类 4D 占据预测范式对比（潜状态转移、运动场传播与直接连续 4D 高斯场并行采样）](../../assets/papers/streamocc-4dgs-occupancy-forecasting-figure-2.png)

原论文 Figure 1 用三行结构图点明范式差异：(a) 潜状态转移依靠 `Transition` 模块在离散时间步间串行递推潜特征，既累加转移误差又锁死输出步长；(b) 运动传播将当前 3D 预测按显式变形场逐步扭曲到后续帧，难以凭空生成未来新进入感知范围的物体；(c) `StreamOcc` 一次性生成覆盖整个预测时段的统一 4D 高斯场，此后对任意连续目标时刻（如图中标注的 $t, t + \Delta t, \tau$）的并行采样（`Parallel sampling`）完全解耦独立。

## 实验结论与证据

### Occ3D-nuScenes 设置与主结果

实验在标准 **Occ3D-nuScenes**（`700` 训练场景 / `150` 验证场景，`2 Hz` 标注，$200\times 200\times 16$ 体素网格，分辨率 `0.4 m`，共 18 类含空体素）上进行：输入过去 `2 s` 共 5 帧六目相机图像，预测未来 `1 s、2 s、3 s` 的三维几何占据 IoU（二值非空）、语义占据 mIoU（17 个语义类均值）以及开环 `3 s` 自车规划 L2 位移误差与占据碰撞率。为严格隔离“连续 4D 高斯场”与网络骨干本身的贡献，作者还专门训练了一个除“各时间步独立预测离散 3D 高斯”外其余设置完全一致的受控同构基线 **Discrete 3D Gaussian (D3G)**：

| 任务与原表位置 | 对照方法（辅助监督口径） | 1s / 2s / 3s 分项指标 | 3s 均值与速度 |
| --- | --- | ---: | ---: |
| 4D 占据预测 mIoU / IoU（Table 1） | OccWorld-D（3D Occ）/ OccLLaMA-F（3D Occ） | mIoU：`11.55 / 8.10 / 6.22`；`10.34 / 8.66 / 6.98` | Avg mIoU：`8.62 / 8.66`；Avg IoU：`16.53` / **`22.99`**（`2.8 / - FPS`） |
| 4D 占据预测 mIoU / IoU（Table 1） | DFIT-OccWorld（3D）/ GaussianAD（3D）/ SparseWorld（3D） | SparseWorld mIoU：`14.93 / 13.15 / 11.51`；IoU：`22.96 / 22.10 / 21.05` | Avg mIoU：`10.50 / 5.41 / 13.20`；SparseWorld IoU `22.03`（`8.0 FPS`） |
| 4D 占据预测 mIoU / IoU（Table 1） | 同构受控基线 Discrete 3D Gaussian（3D） | mIoU：`14.43 / 13.02 / 11.70`；IoU：`22.98 / 22.08 / 21.12` | Avg mIoU：`13.05`；Avg IoU：`22.06` |
| 4D 占据预测 mIoU / IoU（Table 1） | **StreamOcc（仅 3D Occ）** | mIoU：**`15.28 / 13.76 / 12.10`**；IoU：`23.76 / 22.67` / **`21.23`** | Avg mIoU：**`13.71`**；Avg IoU：`22.55`（**`8.0 FPS`**） |
| 运动规划：无自车状态（Table 2） | OccWorld-D / GWM / SparseWorld（均仅 3D Occ） | Avg L2：`1.40 / 1.13 / 0.97 m`；3s L2：`2.41 / 2.05 / 1.47 m` | Avg 碰撞率：`0.87% / 0.59% / 0.95%` |
| 运动规划：无自车状态（Table 2） | UniAD（Map+Box+Mot+Track+Occ）/ GaussianAD（Occ+Map+Box+Mot） | Avg L2：`1.03 / 0.64 m`；3s L2：`1.65 / 0.88 m` | Avg 碰撞率：`0.31% / 0.42%` |
| 运动规划：无自车状态（Table 2） | **StreamOcc（无自车状态，仅 3D Occ）** | L2：`0.44 / 0.85 / 1.36 m`；碰撞率：`0.40% / 0.73% / 1.26%` | Avg L2：`0.88 m`；Avg 碰撞率：`0.80%` |
| 运动规划：含自车状态 $\dagger$（Table 2） | PreWorld$\dagger$（2D+3D）/ SparseWorld$\dagger$（3D Occ） | SparseWorld$\dagger$ L2：`0.19 / 0.25 / 0.36 m`；碰撞率：`0.11 / 0.29 / 0.46%` | Avg L2：`0.31 / 0.27 m`；Avg 碰撞率：`0.53% / 0.29%` |
| 运动规划：含自车状态 $\dagger$（Table 2） | **StreamOcc$\dagger$（含自车状态，仅 3D Occ）** | L2：**`0.16 / 0.20 / 0.25 m`**；碰撞率：`0.07%` / **`0.15% / 0.19%`** | Avg L2：**`0.20 m`**；Avg 碰撞率：**`0.14%`** |

### 未监督中间时刻采样、消融与证据边界

- **真正检验连续 4D 场的实验——未监督中间时刻零样本采样（Table 6）**：仅在 `0 s、1 s、2 s、3 s` 四个整数秒提供占据监督，推理期直接以 `0.5 s` 步长查询 `0.5 s、1.5 s、2.5 s` 三个未监督中间时刻。同构离散基线 `D3G` 在两个相邻监督时刻之间插值会出现剧烈“V 字坍塌”（`0 -> 0.5 -> 1 s` 的 mIoU 为 `14.79 -> 10.40 -> 12.98`，`1.5 s` 与 `2.5 s` 跌至 `10.29` 与 `8.74`）；而 `StreamOcc` 在全时段平滑单调过渡（`15.10 -> 14.66 -> 13.81 -> 13.10 -> 12.52 -> 11.92 -> 10.90`），**在三个未监督中间时刻分别领先 `D3G` 达 `+4.26 / +2.81 / +3.18` 个百分点 mIoU**（以及 `+3.13 / +3.07 / +3.44` 个百分点 IoU）。定性对比（Figure 4）还显示，由于模型在时空边界附近自发分配了更高密度的高斯图元（Figure 3），`StreamOcc` 能够预测出未来时刻才新驶入感知区域边缘的车辆，而 `SparseWorld` 在相同圆圈区域漏检。
- **查询语义多样性优于单查询堆叠锚点（Table 3）**：固定总高斯图元预算为 `48,000` 个，将配置从 `500 查询 × 96 锚点/查询` 改为 **`1,000 查询 × 48 锚点/查询`**，mIoU 从 `12.43%` 大幅跃升 `+1.28` 个百分点至 `13.71%`（IoU `21.62% -> 22.55%`）；继续翻倍到 `2,000 × 48`（9.6 万图元）仅微增 `+0.11` mIoU（至 `13.82%`），说明共享同一语义 logits 的锚点过多会限制局部语义分辨率，分配更多独立查询更关键。
- **规划协议与自车状态依赖的阅读提醒（Table 2 & Table 5）**：与 nuScenes 开环规划领域已知的 `ego-status` 规律一致，去掉自车状态输入（`w/o Ego State`）会使规划平均 L2 从 `0.20 m` 升至 `0.88 m`、碰撞率从 `0.14%` 升至 `0.80%`，同时使占据预测 mIoU 下降 `2.30` 个百分点（`13.71% -> 11.41%`），因为移动自车坐标系下的背景相对倒退速度高度依赖当前自车车速做全局运动参考。不过即便在公平同口径下——同带自车状态对比 `SparseWorld†`（L2 `0.20` vs `0.27 m`，碰撞率 `0.14%` vs `0.29%`）或同不带自车状态对比纯占据监督基线 `SparseWorld`（L2 `0.88` vs `0.97 m`，碰撞率 `0.80%` vs `0.95%`）——`StreamOcc` 均保持稳定优势；此外加入轨迹监督反哺高斯查询亦为占据预测带来 `+0.25` mIoU 增益（`13.46% -> 13.71%`）。全文未报告闭环控制得分或多次随机种子方差。

## 应用场景与启发

`StreamOcc` 非常适合下游控制周期与感知标注频率不一致的车载异步流水线：例如上游环视感知以 `2–5 Hz` 更新一次 4D 高斯场（约 `125 ms`），下游高频局部避障与轨迹采样器无需等待下一次主干推理，即可按 `10–20 Hz` 甚至沿候选轨迹的任意连续碰撞校验时刻 $t_0$ 直接从已建好的 `48,000` 个 4D 高斯图元上即时求值风险占据，避免了离散帧线性插值造成的动态障碍物“鬼影”或断裂（如 Table 6 中 `D3G` 在半秒处掉 `3–4` 个点 mIoU 的失真）。

同时，“不强求单个高斯跟踪单个刚体全程、而用带生命周期窗口 $(\mu_{t,i}, s_i)$ 的分段线性 4D 高斯群落表达连续场”的建模方式，也为多传感器异步融合与无流标注动态场景世界模型提供了一个简洁免分词器的连续时空底座。

## 局限与阅读风险

- **仅在 nuScenes 开环协议下验证规划，未接入反应式闭环**：运动规划指标为 Occ3D-nuScenes 上的开环 3 秒 L2 误差与占据网格碰撞率（且高分版 `StreamOcc†` 依赖自车历史运动状态输入），尚未在 Bench2Drive、NAVSIM 或神经渲染闭环仿真器中检验控制闭环稳定性。
- **固定图元预算与高分辨率体素化开销**：模型对所有场景均固定使用 `48,000` 个 4D 高斯（在空旷高速上存在冗余，在极端拥堵路口又无法动态扩容），且当感知范围扩大或体素网格分辨率高于 `0.4 m` 时，高斯—体素稠密采样步骤的显存与计算耗时仍会显著上升。
- **边界钳位近似与离散评测局限**：式 (9) 将超出感知框的高斯中心硬钳位在边界 $[\mathbf{b}_{\min}, \mathbf{b}_{\max}]$ 上而保留原尺度与不透明度，可能在感知框边缘堆积轻微伪占据；此外由于 Occ3D-nuScenes 仅有 `2 Hz`（`0.5 s`）标注，更高频（如 `10–20 Hz`）下的时间平滑度尚缺真值定量基准。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-15`）**：AAAI 2027 录用版本 `arXiv:2612.05243v3` 与官方开源代码仓库 [github.com/jupwalker/StreamOcc](https://github.com/jupwalker/StreamOcc) 均已公开在线，底层数据集 Occ3D-nuScenes 公开可获取。
- **最小实验**：拉取 `jupwalker/StreamOcc` 开源代码，在 Occ3D-nuScenes 验证集上直接测试**免体素化的连续轨迹碰撞评估**：不在全空间 $200\times 200\times 16$ 网格上做高斯—体素采样，而是仅沿着多条候选规划轨迹在 `0–3 s` 内按 `0.1 s`（`10 Hz`）连续时刻包络点直接求值式 (4) 与式 (8) 的局部非空响应 $\alpha(x_{\mathrm{ego}}(t), t)$，统计相对于全网格采样在 RTX 4090 上的推理提速比及与真实碰撞帧的召回一致性。
- **成功信号**：省去全网格体素化后，端到端“建场 + `10 Hz` 轨迹包络连续风险查询”总帧率从 `8.0 FPS` 提升至 `15 FPS` 以上，且在验证集碰撞/近距高危样本上与 `0.5 s` 体素碰撞检测的一致率超过 `95%`，同时能额外捕获两帧整数秒之间高速横穿车辆的瞬时交会冲突。
- **停止/转向条件**：若因式 (9) 边界钳位或低不透明度长尾高斯叠加导致局部点查询假阳性过高、难以设定稳定风险阈值，则应先在训练中加入稀疏空区域不透明度稀疏正则并移除推理期越界图元的边界钳位（改为直接丢弃越界图元）。

### 来源与核验记录

- 依据版本：`arXiv:2612.05243v3`（`2026-12-03` 首次提交，`2026-12-11` 更新 v3，备注 `Accepted to the 41st AAAI Conference on Artificial Intelligence (AAAI-27)`），核验日期 `2026-12-15`。
- 全文核验范围：已完整核对论文全部章节、公式 Eq. 1–11、主实验表 Table 1（`tab:4d_occ`）与 Table 2（`tab:traj`）、消融与中间时刻采样表 Table 3（`tab:gaussian_number`）、Table 4（`tab:gaussian_attributes`）、Table 5（`tab:components`）与 Table 6（`tab:intermediate_sampling`）；已逐张打开核验 `public/assets/papers/streamocc-4dgs-occupancy-forecasting-figure-1.png`（原论文 Figure 2）与 `figure-2.png`（原论文 Figure 1）；已在线核验 GitHub 仓库 [jupwalker/StreamOcc](https://github.com/jupwalker/StreamOcc) 可访问且包含完整实现代码。
- 相关工作一手入口：SparseWorld（Dang 等，AAAI 2026，[arXiv:2510.17482](https://arxiv.org/abs/2510.17482)）、GaussianAD [arXiv:2412.10371](https://arxiv.org/abs/2412.10371)、OccWorld [arXiv:2311.16038](https://arxiv.org/abs/2311.16038)、T3Former [arXiv:2503.07338](https://arxiv.org/abs/2503.07338)、PersistWorld（[本站报告](../persistworld-persistent-world-state-4d-occupancy/)，arXiv:2611.22480）、SplatFlux（[本站报告](../splatflux-latent-4d-gaussians/)，arXiv:2610.28257）。
- 未执行部分：本次未在本地 8×L20 / RTX 4090 环境重新训练 48 个 epoch 的 `StreamOcc` 模型。
