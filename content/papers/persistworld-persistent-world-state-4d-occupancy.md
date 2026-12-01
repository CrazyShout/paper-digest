---
{
  "id": "persistworld-persistent-world-state-4d-occupancy",
  "tag": "dynamic-scene-representation",
  "tags": [
    "dynamic-scene-representation",
    "world-models"
  ],
  "title": "Write, Evolve, Read: Streaming Cameras into a Persistent World State for 4D Occupancy Forecasting",
  "source": "arXiv:2611.30573v1 (2026-11-23) | https://arxiv.org/abs/2611.30573 | Project: https://wangzian828.github.io/PersistWorld | Code: https://github.com/wangzian828/PersistWorld",
  "authors": [
    "ZiAn Wang",
    "Tianyi Wang",
    "Zhihao Chen",
    "Manni Cui",
    "Junkai Chen",
    "ZhiJin Chen",
    "Ruiqi Liu",
    "Junfei Wu",
    "Huanyu Zhang",
    "Shu Wu"
  ],
  "affiliations": [
    "Jilin University",
    "Shanghai Jiao Tong University",
    "Huazhong University of Science and Technology",
    "Institute of Automation, Chinese Academy of Sciences"
  ],
  "comment": "通过诊断发现 1 秒内 80.85% 未来占据体素未发生改变，提出以场景锚定持久世界状态为核心的“写—演—读”流式相机 4D 占据预测架构 PersistWorld，在 Occ3D-nuScenes 1–3 秒将纯相机预测推至 28.72 mIoU / 67.82 IoU（+19.13 IoU，23.15 FPS）且开源代码与评测脚本，但在未见空间补全和静止车辆突发起步上仍受限于输入证据缺失。"
}
---

## 一句话定位

`PersistWorld` 指出自车中心帧间自回归占据世界模型不断把静态背景“重算并遗忘”的结构浪费，改为维护一张固定在世界坐标系下的稀疏/格子化持久场景状态，按“**Write（流式写入可见观测）→ Evolve（按时间步长残差演化）→ Read（按任意未来自车位姿读取体素）**”分离静态保持与动态推演。在 Occ3D-nuScenes 纯相机 1–3 s 预测上达到 `28.72` mIoU 与 `67.82` IoU（较此前最强纯相机模型 SparseWorld-TC 提升 `+3.32` mIoU / `+19.13` IoU），推理速度 `23.15 FPS`（A800，提速超 2 倍），1–8 s 长时域平均领先 `+21.58` IoU；仓库 `wangzian828/PersistWorld` 已核实含完整代码与测试。

## 论文要解决的问题

### 问题与假设

4D 语义占据预测要求模型从环视相机历史流中预测未来 1–3 s 乃至 8 s 内自车周围的三维语义体素。论文先对 Occ3D-nuScenes 的未来占据真值做了一项关键诊断：按未来被占据体素与当前可见观测的关系分为三类——**未改变的已观测结构（unchanged）**、**发生状态变化的已观测体素（changed）**与**历史帧从未见过的盲区/前方新进入区域（unseen）**。结果显示，在未来 `1 s` 时高达 `80.85%` 的真实占据体素根本没有变化（到 `8 s` 时仍占 `34.87%`），实际发生动态变化的占比始终低于 `5%`，而随着车体前移，从未见过的区域占比从 `14.39%` 攀升至 `62.06%`。

然而，现有占据世界模型大多采用**自车中心（ego-centric）**表示：每推演一步，整张特征网格都要随自车位姿做重采样或重新 token 化，导致原本静止不变的路面、路沿、建筑和停靠车辆在自回归滚动中持续模糊、漂移甚至消失；更糟的是，两阶段模型（先感知当前帧占据，再在离散占据上预测未来）同时背负感知误差叠加与低帧率负担。PersistWorld 的核心假设是：只要把记忆锚定在世界坐标系（scene-anchored）的持久三维格子上，静态结构就能以近乎零退化的方式自然留存，模型容量和演化算子便可集中服务于少量动态物体与新揭示区域。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| SparseWorld-TC（Du et al., CVPR 2026 Oral，[arXiv:2511.22039](https://arxiv.org/abs/2511.22039)） | 放弃离散 VAE，提出轨迹条件化的稀疏查询占据世界模型，从纯相机直接预测未来 3D 占据，Occ3D-nuScenes 1–3 s 达 `25.40` mIoU / `48.69` IoU（`9.36 FPS`）。 | SparseWorld-TC 仍沿用自车中心稀疏查询随步演进；PersistWorld 改用世界坐标锚定的持久网格与 Write-Evolve-Read 解耦架构，未改变区域 IoU 从 `51.07` 跳升至 `70.86`，同时速度提至 `23.15 FPS`。 |
| I²-World（Liao et al., ICCV 2025，[doi:10.1109/ICCV51701.2025.02394](https://doi.org/10.1109/ICCV51701.2025.02394)） | 采用帧内—帧间双层离散化 token 做高效动态 4D 占据预测，在占据真值输入下达 `39.73` mIoU，接 STCOcc 纯相机感知（I²-World-STC）为 `23.95` mIoU / `40.63` IoU（`2.87 FPS`）。 | PersistWorld 不依赖独立的离线/在线占据感知前端与离散 VQ tokenizer，直接从流式环视图像写入连续持久世界状态并端到端读取未来占据，纯相机平均 IoU 高出 `27.19` 点且帧率高 8 倍。 |
| OccWorld（Zheng et al., ECCV 2024，[doi:10.1007/978-3-031-72624-8_4](https://doi.org/10.1007/978-3-031-72624-8_4)） | 以自车中心 3D 占据 VQ-VAE 搭配自回归时空 Transformer 联合预测未来占据与自车轨迹（纯相机 OccWorld-D `8.62` mIoU / `16.53` IoU）。 | PersistWorld 取消了自车中心逐帧重编解码，改用持久世界态 + 残差时间步演化，从根源上缓解长时域自回归漂移。 |
| RoadOcc（[本站报告](../roadocc-persist-transport-refresh/)，arXiv:2609.27677） | 面向固定视角路侧占据预测，显式学习何时持久保留、搬运或刷新历史体素记忆。 | RoadOcc 针对静态路侧相机；PersistWorld 把“持久化与按可见度门控写入”推广到移动车载流式多相机与多秒自车运动外推，并验证了同状态按不同未来轨迹读取的反事实分支能力。 |

## 方法和系统设计

### 输入输出与流程

PersistWorld 维护一个锚定在世界坐标系上的持久潜状态张量 $S$：其基本网格单元为 `1.6 m`（覆盖 $50 \times 50 \times 4$ 个大单元），每个单元内部打包 `0.8 m` 子单元并由读取器解码至最终 `0.4 m` 标准 Occ3D 分辨率体素。每收到一帧新的环视相机观测（`0.5 s` 关键帧节拍），数据沿三段流水线流动：

- **Write（流式写入，执行序为 Evolve → Write → Read）**：主模型采用 `DINOv3 ViT-B/16`（微调末 4 个 block，学习率为基础值 1/3；完全冻结骨干仅作消融且掉 `-4.07` mIoU）提取多视角特征；每到新采帧时刻先由 Evolver 将持久状态推进至当前时刻，再由 Writer 沿每条相机射线按 `0.8 m` 深度分段聚合特征，并引入可学习空（null）特征与**可见性门控（visibility gate）**更新对应世界坐标格子。相机看不到的盲区或遮挡格子门控值趋近于 0，因此历史写入的路面与建筑不会被当前缺失观测冲刷；每经过 $N = 8$ 个关键帧（`4 s` 窗口，单步 `0.5 s`）重置一次世界状态以控制计算范围。
- **Evolve（动态演化）**：给定目标时间差 $\Delta t$、自上次重置以来的相对 SE(3) 位姿变换序列、两个格子年龄编码（估计年龄 $t_{\mathrm{est}}$ 与最近观测年龄 $t_{\mathrm{obs}}$）及跨全部存留格子的共享上下文，Evolver 对持久状态做显式残差推演，负责移动交通参与者外推与未观测区域补全，同时默认保留未受扰动的静态结构。
- **Read（按需读取）**：轻量化的 `3x3x3` 深度可分离卷积 Reader 将演化后的世界状态 $S(t + \Delta t)$ 按目标未来时刻的自车位姿裁剪并上采样为 `0.4 m` 语义占据网格。由于同一份持久状态可绑定任意候选未来位姿序列，系统能够在一次状态编码后并行读取不同规划轨迹（例如直行 vs 右转 70 度）对应的未来三维场景。

### 关键公式与直觉

**时间步长残差演化（本报告对论文 Section 3.3 与 Figure 3 机制的示意概括）**：Evolver 将持久世界状态 $S_t$ 推进到未来 $\Delta t$ 时刻的状态 $\hat{S}_{t+\Delta t}$：

$$
\hat{S}_{t+\Delta t} = S_t + \Delta t \cdot \Delta S\left(S_t, \, \mathcal{M}_{\mathrm{SE(3)}}, \, t_{\mathrm{est}}, \, t_{\mathrm{obs}}, \, c_{\mathrm{ctx}}\right)
$$

其中 $\mathcal{M}_{\mathrm{SE(3)}}$ 为自上次重置以来的相对 SE(3) 位姿变换序列，$t_{\mathrm{est}}$ 与 $t_{\mathrm{obs}}$ 分别为格子状态估计年龄与最近有效观测年龄，$c_{\mathrm{ctx}}$ 为跨存储格子的全局共享上下文，$\Delta S(\cdot)$ 为演化网络预测的变化率。这个残差形式蕴含强物理归纳偏置：当 $\Delta t = 0$ 时 $\hat{S}_t \equiv S_t$，且对大多数静止背景格子，网络只需输出接近零的 $\Delta S$ 就能无损保持原结构；而双年龄编码明确告知网络哪些区域刚刚被观测确认、哪些区域久未观测需要依赖先验补全。

**统一类先验焦损与总目标（论文 Section 3.5，Eq. 1–2）**：训练阶段将未来各步体素网格监督与当前帧网格/射线渲染监督合并，并在两类监督中使用统一的类别先验加权 Focal Loss：

$$
\ell(p, y) = \omega_y \left[ a_y^{+} f(p_y) + \sum_{c \neq y} a_c^{-} f(1 - p_c) \right], \qquad
\mathcal{L} = \frac{1}{\lvert \mathcal{K} \rvert} \sum_{k \in \mathcal{K}} \mathcal{L}_{\mathrm{grid}}(t_k) + 0.25 \left( \mathcal{L}_{\mathrm{grid}}(t_0) + \mathcal{L}_{\mathrm{ray}} \right)
$$

其中 $a_c^{+}, a_c^{-}$ 为类先验正负权重（分别按 $\pi_c^{-1/2}$ 与 $(1-\pi_c)^{-1/2}$ 缩放），$\omega_y$ 为自由空间与占据体素权重（自由体素取 4、其余取 1），共同缓解空体素与常见地面类别主导梯度、稀有动态目标被吞没的问题。

### 训练与推理

训练中为了兼顾流式记忆积累与显存开销，Writer 采用**截断两步写入反向传播（truncated 2-write backprop）**，并在每 $N = 8$ 个关键帧处重置状态缓冲。模型以纯环视相机图像及自车轨迹/位姿作为输入（不依赖激光雷达或占据真值输入），在单张 NVIDIA A800 上完整推理吞吐达 `23.15 FPS`（包含视觉骨干、写入、演化与读取全流程）。在未见真实未来自车轨迹时，论文补充测试了用规划器预测轨迹及恒速轨迹代替真值轨迹驱动读取器（附录 E Table 12），模型虽有下降但仍大幅领先对照方法。官方代码库 `https://github.com/wangzian828/PersistWorld` 与项目页 `https://wangzian828.github.io/PersistWorld` 经 `2026-11-30` 核验均已上线且含真实代码与测试脚本。

## 关键图与可视化结果

![Figure 3：PersistWorld “写—演—读”流式持久世界状态架构](../../assets/papers/persistworld-persistent-world-state-4d-occupancy-figure-1.png)

原论文 Figure 3（`figures/overview.pdf`）上下两栏清晰呈现整套系统：顶部为跨采帧组 $g-1 / g / g+1$ 的流式时间线（每组按 `Evolve -> Write` 推进并每 8 步重置一次，以 $\mathcal{L}_{\mathrm{ray}}$ 与 `now/1s/2s/3s` 的 $\mathcal{L}_{\mathrm{grid}}$ 联合监督）；底部拆解 Writer（DINOv3 特征沿射线与可见性门控写入世界坐标格子）、Evolver（带双年龄 $t_{\mathrm{est}}, t_{\mathrm{obs}}$ 与残差更新 $S + \Delta t \cdot \Delta S$）以及 Reader（`1.6 m -> 0.8 m -> 3^3 conv -> 0.4 m` 按目标自车位姿解码）。

![Figure 1：PersistWorld 在 t0 + 3 s 处的三区域 3D 体素预测对比](../../assets/papers/persistworld-persistent-world-state-4d-occupancy-figure-2.png)

原论文 Figure 1（`figures/teaser.png`）用一帧 `t_0` 到 `t_0 + 3 s` 的三维占据体素场景直观呈现三区域收益来源：图中标出 `t_0`（带环视视锥）与 `t_0 + 3 s` 两个自车位置，并将未来体素按三类着色——蓝色为**未改变区**（`SparseWorld-TC 51` vs `PersistWorld 71`）、橙色为**变化动态区**（`TC 45` vs `ours 45`，二者持平）、绿色为**历史未见新进入区**（`TC 41` vs `ours 63`），一眼看穿持久世界状态在静态保留与几何外推上的决定性优势及在动态变化区上的边界。

## 实验结论与证据

### 设置与指标

实验全部基于标准 **Occ3D-nuScenes** 基准（`0.4 m` 体素分辨率，17 语义类别 + 自由空间），同时覆盖常规 **1–3 s** 预测与 **1–8 s** 长时域预测。评测指标为语义平均交并比 **mIoU（%，$\uparrow$）**、二值几何占据交并比 **IoU（%，$\uparrow$）** 以及端到端推理速度 **FPS（$\uparrow$，两阶段方法均计入其前置感知网络耗时）**。论文还按照前述三区域划分（Unchanged / Changed / Unseen）与不同未来轨迹来源（GT 轨迹 / 规划器轨迹 / 恒速轨迹）进行了拆解评估。

### 主要结果与比较

| 评测设置与原表位置 | 方法/配置 | 关键指标及单位 | 比较条件与边界 |
| --- | --- | ---: | --- |
| Occ3D-nuScenes 1–3 s（Table 1） | OccWorld-D / COME / ForecastOcc | mIoU `8.62 / 22.26 / 22.66`；IoU `16.53 / 44.07 / 40.67` | 纯相机（目标相机掩码口径）；COME `0.25 FPS`，ForecastOcc `2.49 FPS` |
| Occ3D-nuScenes 1–3 s（Table 1） | I²-World-STC / GAST-STC（两阶段） | mIoU `23.95 / 24.70`；IoU `40.63 / 42.47` | 纯相机接 STCOcc；FPS `2.87 / 3.48` |
| Occ3D-nuScenes 1–3 s（Table 1） | LiAuto-GeoX / SparseWorld-TC | mIoU `24.63 / 25.40`；IoU `47.67 / 48.69` | 纯相机最强基线；SparseWorld-TC `9.36 FPS` |
| Occ3D-nuScenes 1–3 s（Table 1 & 附录 B） | **PersistWorld（Ours，纯相机）** | mIoU **`28.72`**（`30.85/28.59/26.72`）；IoU **`67.82`**（`68.43/67.88/67.15`） | 纯相机（相机掩码口径），**`23.15 FPS`**（A800），较 SparseWorld-TC `+3.32` mIoU / `+19.13` IoU；注：Occ GT 模型按**全 3D 体积**计分，不可与相机掩码直比——在同口径全 3D 体积 Occ GT 下 `PersistWorld-GT` 达 `60.77` IoU / `42.42` mIoU（对比 GAST `55.09` IoU / `45.33` mIoU） |
| Occ3D-nuScenes 1–8 s（Table 2） | DOME (Occ GT) / COME (Occ GT) | Avg mIoU `15.83 / 19.07`；Avg IoU `25.21 / 29.96` | 真值占据输入（全 3D 体积口径，与下方相机掩码口径不同），长时域漂移严重 |
| Occ3D-nuScenes 1–8 s（Table 2） | SparseWorld-TC（纯相机） | Avg mIoU `19.65`（8 s `11.90`）；Avg IoU `43.15`（8 s `34.37`） | 此前最强纯相机长时域基线（同相机掩码口径） |
| Occ3D-nuScenes 1–8 s（Table 2） | **PersistWorld（Ours，纯相机）** | Avg mIoU **`23.86`**（8 s **`16.94`**）；Avg IoU **`64.73`**（8 s **`58.76`**） | 1–8 s 各秒 IoU 领先 `18.19–24.41` 点（均值 `+21.58` IoU / `+4.21` mIoU） |

### 消融与证据边界

- **三区域收益拆解揭示优势真正来源（Section 4.3 / Figure 5 & Table 3，以及附录 D Table 8 动态/静态类 mIoU）**：与 SparseWorld-TC 对比，PersistWorld 在**未改变区域（Unchanged）** IoU 高达 `70.86`（对比 `51.07`，`+19.79`），在**未见区域（Unseen）**亦达 `62.71`（对比 `40.92`，`+21.79`），但在**实际发生变化的动态区域（Changed）**上二值几何 IoU 几乎持平（`45.30` vs `45.35`，不过动态语义类别 mIoU 仍由 `14.98` 提至 `17.37`）。这一诚实拆分非常关键：持久世界状态彻底释放了静态记忆与几何外推红利，却并未单独攻克“动态意图突变”难题。
- **未来轨迹来源敏感度（附录 E Table 12）**：把真值未来自车轨迹替换为实际规划器输出轨迹后，PersistWorld 下降 `6.35` mIoU / `6.40` IoU（SparseWorld-TC 下降 `7.03` / `9.90`），仍保持 `+4.00` mIoU / `+22.63` IoU 的绝对优势（恒速轨迹下领先 `+3.78` / `+22.45`）。
- **作者自陈的两类典型失效（附录 F Figure 11）**：一是路口原本一直静止的前车在最后输入帧之后突然绿灯起步，因历史输入不含启动征兆，模型在 3 s 后仍在原位保留该车辆（占原车位 `95%`）；二是高速前移 `30 m` 驶入完全未见的新街区时，模型在 3 s 仅填补约 `60%` 新揭示占据且语义正确率约 `46%`，建筑与树木偏细碎。这些失效直接印证“缺观测证据时模型只能依赖街景统计先验”。

## 应用场景与启发

PersistWorld 展示了一个极具性价比的 4D 场景表征范式：**把静态环境记忆留在世界坐标系里自然持久化，只让神经网络学习时间增量变化**。在自动驾驶规划与世界模型分支推演中，其“一次 Write 构建状态 + 按多条候选自车轨迹并行 Read 不同未来”的能力（如论文附录右转 vs 直行双未来示范）尤其适合与规划打分器（例如 [World4Scorer](../world4scorer-outcome-grounded-planning/) 或候选轨迹选择器）对接，且 `23.15 FPS` 的速度首次让纯相机 4D 占据世界模型具备接近实时的在线推演可能。

更进一步看，三区域拆解暴露出动态变化区（`45.30` vs `45.35`）仍是当前瓶颈：若把静态持久状态与具备强多普勒速度直读能力的雷达运动特征（如本期 [RadarOSV](../radar-osv-unified-mmwave-occupancy-velocity/)）或语义交通灯意图信号结合，能否解决“静止前车绿灯起步”与“行人轨迹拉丝拖影”问题，是极有价值的后续课题。

## 局限与阅读风险

- **动态突变无证据可推**：对输入窗口内保持静止、但在未来突然启动或变道的交通参与者，持久状态倾向于按静态延续（如失败案例中 3 s 仍残留 `95%` 车身），且对行走中的行人偶发拉伸拖影。
- **单数据集评测与自车位姿前提**：全篇定量评测集中于 Occ3D-nuScenes；流式世界坐标写入需要精确连续帧自车位姿与外参标定，位姿漂移对 `1.6 m / 0.8 m` 持久格子累积误差的影响尚未定量测试。
- **主表包含 GT 未来自车轨迹**：遵循 Occ3D-nuScenes 惯例，主表 `28.72 / 67.82` 使用未来真值位姿查询；实际配合规划器轨迹时精度会回落 `6.35` mIoU / `6.40` IoU（虽然相对领先幅度更大）。
- **单帧状态重置边界**：每 $N=8$ 个关键帧重置世界状态虽限制了显存，但在环岛或长程低速拥堵场景中可能丢失超过 4 s 的长期遮挡物记忆。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-11-30`）**：论文 `arXiv:2611.30573v1` 全文可访问；官方 GitHub 仓库 [wangzian828/PersistWorld](https://github.com/wangzian828/PersistWorld) 与项目主页 [wangzian828.github.io/PersistWorld](https://wangzian828.github.io/PersistWorld) 均已核实在线，含真实模型、训练评估脚本与单元测试（具体模型权重下载链接按仓库 README 说明获取）。
- **最小实验**：使用官方仓库在 Occ3D-nuScenes 验证集上复跑 1–3 s 评测并核对三区域（Unchanged/Changed/Unseen）指标；随后在流式输入位姿中人为叠加典型车载里程计漂移（如每帧 `0.05–0.15 m` 平移与 `0.5°` 航向噪声），评估持久世界格子在 `N=8` 帧窗口内的误差累积曲线。
- **成功信号**：在洁净位姿下复现 `~28.7` mIoU / `~67.8` IoU 与 `>20 FPS` 吞吐，且在轻度里程计噪声下 Unchanged IoU 退化幅度低于 `5` 点、仍明显高于自车中心基线。
- **停止/转向条件**：若轻微位姿漂移即造成持久格子重影并迅速拉垮 Changed 与 Unchanged 指标，则在实际部署前须为 Writer 加入基于视觉特征匹配的局部配准校正或缩短状态遗忘半衰期。

### 来源与核验记录

- 依据版本：`arXiv:2611.30573v1`（2026-11-23 提交），核验日期 `2026-11-30`。
- 全文核验范围：完整 LaTeX 源码与 PDF 全文（含三区域诊断、Section 3.3/3.5 Eq. 1–2、Table 1–3 & Figure 5、附录 B Occ GT 对比、附录 D Table 8 动态/静态类 mIoU、附录 E Table 12 轨迹替换与附录 F Figure 11 失败案例分析）；已逐张打开核验 `public/assets/papers/persistworld-persistent-world-state-4d-occupancy-figure-1.png`（原 Figure 3 `overview.pdf`）与 `figure-2.png`（原 Figure 1 `teaser.png`）；已核验 GitHub 仓库与项目页可访问。
- 相关工作一手入口：SparseWorld-TC [arXiv:2511.22039](https://arxiv.org/abs/2511.22039)、I²-World [doi:10.1109/ICCV51701.2025.02394](https://doi.org/10.1109/ICCV51701.2025.02394)、OccWorld [doi:10.1007/978-3-031-72624-8_4](https://doi.org/10.1007/978-3-031-72624-8_4)、RoadOcc（本站已有全文报告）。
- 未执行部分：本次未下载 Occ3D-nuScenes 数据集或在 GPU 上执行官方推理代码。
