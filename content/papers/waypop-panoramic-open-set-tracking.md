---
{
  "id": "waypop-panoramic-open-set-tracking",
  "tag": "lidar-anomaly-segmentation",
  "tags": [
    "lidar-anomaly-segmentation",
    "autonomous-driving-testing"
  ],
  "title": "WayPOP: A Panoramic Open-Set Panoptic Tracking Benchmark",
  "source": "arXiv 预印本 / arXiv:2611.05801v1 / https://arxiv.org/abs/2611.05801v1 / 项目主页 https://waypop.cs.uni-freiburg.de / 官方工具包 https://github.com/robot-learning-freiburg/waypop-devkit / 数据集 https://huggingface.co/datasets/mohangrim/WayPOP",
  "authors": [
    "Rohit Mohan",
    "Maximilian Luz",
    "Swarnava Chowdhury",
    "Yao Lu",
    "Florian Drews",
    "Thomas Nürnberg",
    "Yakov Miron",
    "Federico Tombari",
    "Stefano Gasperini",
    "Abhinav Valada"
  ],
  "affiliations": [
    "University of Freiburg",
    "Bosch Research",
    "University of Haifa",
    "Technical University of Munich",
    "Munich Center for Machine Learning",
    "Visualais"
  ],
  "comment": "WayPOP 基于 Waymo PVPS 构建了面向 5 路环视相机与同步激光雷达的全景开放集全景跟踪基准，共 80 个序列变体、21,300 张图像、980 条未知轨迹和 53,452 个未知掩码。评测显示基于 CLIP/SAM2 的判别式开放词汇方法在未知类 PQ 上仅为 0.1–1.0，专用开放集方法（PoDS 未知 PQ 34.6）与 RGB-LiDAR 融合表现明显更优；即便使用完美真值单帧掩码，DEVA 的全向未知关联 wAQ 也仅有 61.6。"
}
---

## 一句话定位

WayPOP 将自动驾驶未知障碍物评测从单帧前视图像扩展到 5 路环视相机与同步激光雷达的全景开放集全景跟踪（MV-OSPT）：作者基于 20 段 Waymo PVPS 验证序列划分出 40 个基础片段，通过三维几何放置、Blender Cycles 物理渲染、PCTNet 光度协调和激光雷达距离图光线投射注入约 670 个 Objaverse 静态三维未知物体，构建出包含 80 个序列变体、21,300 张图像、980 条未知物体轨迹和 53,452 个未知掩码的基准（涵盖 WayPOP-v1 与 WayPOP-XL 两个测试集）。基线测试显示，判别式开放词汇方法（MAFT+、FC-CLIP、EOV-Seg、OpenWorldSAM）在未知类 PQ 上仅为 0.1–1.0，专用开放集方法（PoDS 在 v1 未知 PQ 达 34.6）及同步 RGB-LiDAR 融合显著更优；但在跨相机全景跟踪（MV-OSPT）下，即便输入完美真值单帧掩码（wmIoU=100），DEVA 的未知物关联质量 wAQ 仍只有 61.6；基准注入的未知物体保持全局静止且尚未包含激光雷达反射强度建模。[§1–4](https://arxiv.org/abs/2611.05801v1)

## 论文要解决的问题

### 单帧前视异常分割为什么不足以检验环视自动驾驶感知

真实道路部署中的感知系统不仅需要对已知语义类别输出稳定的全景分割与身份跟踪，还必须在遇到训练词表外的长尾异物时，跨时间帧且跨多个环视相机维持一致的实例身份。现有驾驶异常分割与开放集基准存在明显断层：RoadObstacle21、Lost and Found 或 Fishyscapes 多停留在前视单相机与帧级掩码，JRDB-PanoTrack 则面向以人为中心的室内/机器人场景；同时，单纯的二维图像抠图粘贴（2D Copy-Paste）无法在不同相机外参间维持几何一致的三维遮挡与同步激光雷达回波，无法暴露目标跨越相机视野边界时发生身份断裂与切换的风险。[§1–2，表 1](https://arxiv.org/abs/2611.05801v1)

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| [Waymo PVPS](https://arxiv.org/abs/2206.07704)（Jieru Mei 等，ECCV 2022） | 在 Waymo Open Dataset 的 5 路同步环视相机视频上定义全景视频全景分割与加权跟踪指标 wSTQ，评测 28 个闭集语义类别。 | 保留其中的 22 个已知类别，以三维资产注入管线增加统一 `unknown` 实例类及同步 LiDAR 距离图更新，构建分级开放集分割与跨视角跟踪基准。 |
| [RbA](https://arxiv.org/abs/2211.14293)（Nazir Nayal 等，ICCV 2023） | 基于 Mask2Former 掩码分类构建“被所有已知查询拒绝”的异常打分函数，检测单帧图像中的未知目标。 | 在 WayPOP 上系统评测单帧开放集分割、与 4 种跟踪器的时序/全景关联组合，并在附录 C.2 验证了结合同步 LiDAR 特征后已知与未知 PQ 的同步提升。 |

## 方法和系统设计

### 几何引导、人工复核的多模态三维注入管线

WayPOP 从 Waymo PVPS 验证集的 20 段行驶序列切分出 40 个基础片段，保留 22 个已知类别（剔除 `ego_vehicle`、`bird`、`ground_animal`、`static`、`dynamic` 和 `ground` 6 类），随后按统一管线从 Objaverse v1.0（约 270 个资产，基于 LVIS 标签过滤已知驾驶类别）与 Objaverse-XL（约 400 个资产，利用 Qwen3-14B 对非结构化元数据粗筛语义重叠）中人工复核并精选约 **670 个独特三维资产**，渲染出 **WayPOP-v1** 与 **WayPOP-XL** 两个资产源版本，共 80 个序列变体（[§3.3–3.4，附录 §B.1–B.2，表 8](https://arxiv.org/abs/2611.05801v1)）：

| 数据集划分 | 用途 | 序列片段来源 | 相机图像数 | 未知物掩码数 | 未知物轨迹数 |
| --- | --- | --- | ---: | ---: | ---: |
| Validation | 验证 | 6 个 V1 片段（来自 3 段 PVPS 序列） | 1,635 | 2,559 | 48 |
| WayPOP-v1 | 测试 | 34 个 V1 片段（来自其余 17 段序列） | 9,015 | 22,766 | 439 |
| WayPOP-XL | 测试 | 40 个 XL 片段（覆盖全部 20 段序列） | 10,650 | 28,127 | 493 |
| **总计** | — | **80 个序列变体** | **21,300** | **53,452** | **980** |

三维注入与传感器融合包含三个核心环节（[§3.3](https://arxiv.org/abs/2611.05801v1)）：
1. **全局静态放置与地面采样**：利用跨帧聚合的激光雷达点云剔除动态目标与非地面点，通过 RANSAC 平面拟合在可见静止道路/人行道等表面抽取平坦支撑位姿，并结合视觉可见性与空间分布（近处偏小物体、远处偏大物体；同时允许少量与原生动态演员的重叠以避免只放在空旷区）为资产设定全局三维坐标系下的固定位姿；所注入物体在全局世界坐标系下保持静止，随自车与原生交通流相对运动。
2. **物理光照渲染与光度协调**：依据录采元数据（太阳方位与天气信息）设置场景照明，使用 Blender Cycles 引擎按 5 路同步相机标定外参分别渲染 RGBA 图层；利用深度可见性掩码（辅以人工微调不完整遮挡关系）合成图像，并通过 PCTNet 光度协调算法使插入物体的色调亮度融入周围街景。
3. **激光雷达距离图光线投射合并**：在距离图（Range Image）域沿 Waymo 原生激光束执行射线求交，仅更新被插入物体遮挡的深度测距与有效遮挡掩码（保留原生传感器扫描线分布；因资产缺少材质反射标定，未合成反射强度与回波展宽通道）。

### 三级递进任务与评测指标

WayPOP 在 $\mathcal{C}_{\text{known}} \cup \{\text{unknown}\}$ 输出空间上定义了逐级收紧一致性约束的三大任务（[§3.1–3.2](https://arxiv.org/abs/2611.05801v1)）：
- **VI-OSPS（视角无关开放集全景分割）**：每帧每视角独立预测，分别统计已知与未知类的平均交并比 $\mathrm{mIoU}$ 及全景质量 $\mathrm{PQ} = \mathrm{SQ} \times \mathrm{RQ}$。
- **FV-OSPT（前视开放集全景跟踪）**：在单目正前视相机视频流上计算分割与跟踪质量 $\mathrm{STQ} = \sqrt{\mathrm{AQ} \times \mathrm{mIoU}}$，其中 $\mathrm{AQ}$ 将真值轨迹按已知/未知类分别过滤，而预测轨迹保留全量以避免跨语义类误惩罚。
- **MV-OSPT（多视角开放集全景跟踪）**：在全部 5 路环视相机视频上采用与 Waymo PVPS 一致的重叠视域加权指标：

$$
\mathrm{wSTQ} = \sqrt{\mathrm{wAQ} \times \mathrm{wmIoU}}.
$$

基线方案对单帧分割器输出的已知与未知实例先做单目相机内关联（包括框级跟踪器 TrackTrack、BoT-SORT 与掩码传播器 MASA、DEVA），再投影至全景空间通过短时窗 IoU 合并跨相机轨迹。[§4.2](https://arxiv.org/abs/2611.05801v1)

## 关键图与可视化结果

![原论文图 1：WayPOP 基准全景拼图渲染、时间遮挡一致性、跨相机多视角一致性与 Objaverse 未知物体多样性展示](../../assets/papers/waypop-figure-1.png)

图 1 展示了 WayPOP 的四个核心特性：顶部 `panorama` 为 5 路环视相机拼接的全景分割标注（可见黄色与多种未知实例）；左下 `occlusion consistency` 展示行人经过注入异物时的逐帧遮挡一致性；中下 `cross-camera multi-view consistency` 给出多帧连续时间下同一未知障碍物跨越相邻相机视角的 ID 对应；右下三栏 `categories`、`density` 与 `scenes` 分别呈现从热气球、卡通人偶、飞行器到无人机等异构类别、单景多目标密集摆放及昼夜多天气分布。[官方图 1](https://arxiv.org/abs/2611.05801v1)

![原论文图 2：WayPOP 从 Objaverse 资产预处理、场景地面采样、Blender Cycles 渲染到距离图融合与光度协调的构建流程](../../assets/papers/waypop-figure-2.png)

图 2 描绘了从 Objaverse + Waymo 输入出发的四阶段自动化合成流水线：经 LLM 推理与网格清洗过滤后，在可行驶静止表面采样候选位置并渲染 RGBA 图层及激光雷达命中点，随后在距离图域按深度顺序融合生成遮挡掩码并交由合成与协调模块输出一致的 RGB、LiDAR 与全景真值标注。[官方图 2](https://arxiv.org/abs/2611.05801v1)

## 实验结论与证据

### 设置与基线范围

开放集方法（U3HS、PoDS、Mask2Anomaly/M2A、RbA）均在 Waymo PVPS 闭集训练集（22 个已知类）上微调训练，推理时不接触任何 WayPOP 未知类别数据；其中 M2A 与 RbA 在训练期采用 COCO 2017 离群拷贝增强。开放词汇方法（MAFT+、FC-CLIP、EOV-Seg、OpenWorldSAM、ODISE）均使用官方预训练权重与固定同义词+通用异常词表（如 `foreign object`、`road debris`、`obstacle`）零样本推理。[§4，附录 §A](https://arxiv.org/abs/2611.05801v1)

### 主要结果与比较

| 原表与评测任务 | 方法与配置 | WayPOP-v1 已知指标 | WayPOP-v1 未知指标 | WayPOP-XL 已知 / 未知（若评测） | 关键对照发现 |
| --- | --- | ---: | ---: | ---: | --- |
| 表 2–3，VI-OSPS 开放词汇 | MAFT+ / FC-CLIP / EOV-Seg / OpenWorldSAM | 23.6 / 27.5 / 25.5 / 10.8 (PQ) | 0.1 / 0.2 / 0.7 / 1.0 (PQ) | —（仅表 2 测于 v1） | 判别式开放词汇在全景推理前滤除高 void 查询 |
| 表 2–3，VI-OSPS 开放词汇 | ODISE（Caption 监督） | 24.1 PQ（SQ 67.8 / RQ 29.1） | 30.9 PQ（SQ 86.2 / RQ 35.8） | 24.4 / 23.6 PQ | 扩散表征具无类物体性，但依赖提示词设计 |
| 表 3，VI-OSPS 开放集 | U3HS | 32.8 PQ | 9.3 PQ | 32.1 / 13.2 PQ | 不确定性聚类方案未知召回明显偏弱 |
| 表 3，VI-OSPS 开放集 | M2A（Mask2Anomaly） | **46.9 PQ**（SQ 76.7 / RQ 57.0） | 27.5 PQ（SQ 79.6 / RQ 33.8） | **45.8** / 26.1 PQ | 已知类 PQ 最高，未知检测弱于 PoDS 与 RbA |
| 表 3，VI-OSPS 开放集 | RbA | 45.3 PQ（SQ 74.4 / RQ 54.7） | 31.9 PQ（SQ 79.2 / RQ 40.2） | 44.4 / 29.1 PQ | 拒绝打分在已知与未知类间较均衡 |
| 表 3，VI-OSPS 开放集 | PoDS | 45.1 PQ（SQ 74.4 / RQ 54.6） | **34.6 PQ**（SQ 79.8 / RQ 43.4） | 44.2 / **31.1 PQ** | 显式未知实例建模在两测试集未知 PQ 最高 |
| 附录表 13，RGB-LiDAR | RbA（纯 RGB） vs **RbA + LiDAR** | 45.3 → **46.8 PQ** | 31.9 → **34.1 PQ** | —（v1 评测） | 融合激光雷达距离、高度与有效性特征双向增益 |
| 表 4，FV-OSPT 前视跟踪 | PoDS + MASA / PoDS + DEVA | 15.8 / 19.1 STQ（AQ 5.0 / 7.4） | **30.0** / 29.0 STQ（AQ **20.7** / 19.3） | XL: 33.8 / 32.2 未知 STQ（附录表 14） | 外观关联（MASA/DEVA）高于 PoDS + BoT-SORT（未知 AQ 14.8） |
| 表 4，FV-OSPT 前视跟踪 | RbA + MASA / RbA + DEVA | 16.2 / **20.6** STQ（AQ 5.3 / **8.5**） | 29.6 / 28.7 STQ（AQ **22.9** / 21.5） | XL: **34.7** / 33.2 未知 STQ（附录表 14） | 未知 mIoU 提升推高 XL 上的 STQ，AQ 未同幅上升 |
| 表 5，MV-OSPT 全景跟踪 | PoDS + DEVA / PoDS + TrackTrack | **24.2** / 22.4 wSTQ（wAQ **11.4** / 9.7） | **37.1** / 34.3 wSTQ（wAQ 23.9 / 20.4） | —（v1 评测） | 未知 wmIoU 达 57.6，但跨相机 wAQ 仅 23.9 |
| 表 5，MV-OSPT 全景跟踪 | RbA + DEVA / RbA + TrackTrack | 23.4 / 22.5 wSTQ（wAQ 10.6 / 9.8） | 36.9 / 34.3 wSTQ（wAQ **25.5** / 22.1） | —（v1 评测） | RbA+DEVA 取得非真值组最高未知 wAQ（25.5） |
| 表 5，MV-OSPT Oracle | 真值掩码 (GT Masks) + DEVA | 65.9 wSTQ（wAQ 43.5, wmIoU 100.0） | 78.5 wSTQ（wAQ 61.6, wmIoU 100.0） | —（v1 评测） | 掩码完全准确时，跨视角关联错误依然显著 |

实验揭示了三项核心瓶颈：第一，Mask2Former 架构开放词汇方法在推理过滤期将未知查询归入 `void` 类提前丢弃，除非改用受图像描述（Caption）训练的 ODISE，否则通用 OOD 提示词几乎无效——即便对 ODISE 而言，附录表 7 显示更换 6 组提示词会使未知 PQ 在 `7.7` 至 `30.9` 间剧烈波动，而已知 PQ 稳定在 `24.0–24.4`。[附录 §A.2.3–A.2.4](https://arxiv.org/abs/2611.05801v1) 第二，在外观无稳定类别先验的情况下，MASA 与 DEVA 在前视未知关联 AQ 上优于基于运动的 TrackTrack 与 BoT-SORT，但扩展至 5 路环视 MV-OSPT 后，跨视角外观变化仍造成巨大关联损失（Oracle+DEVA 未知 wAQ 仅 `61.6`）。[§5.2–5.3](https://arxiv.org/abs/2611.05801v1) 第三，附录表 15 的完美掩码前视跟踪分析表明，相邻帧中同一未知物体的中位掩码 IoU 仅 `0.1539`（质心中位位移 `13.84` 像素），但引入静止物体地面反投影与匈牙利重连接先验后，DEVA 的前视未知 AQ 可从 `59.86` 升至 `68.35`，SAM 3.1 可从 `32.36` 升至 `59.95`。[附录 §C.4](https://arxiv.org/abs/2611.05801v1)

### 管线消融与合成一致性检验

附录 §B.3–B.4（表 9–11，其中分割管线消融表 10 在 WayPOP-v1 开发版上评测）定量检验了渲染合成管线的真实性影响：依次加入光照适配、遮挡处理与光度协调后，WayPOP-v1 相对原始 Waymo 图像的 FID 从 `14.762` 降至 `9.745`，$\mathrm{KID}\times 10^3$ 从 `0.544` 降至 `0.057`；同时 RbA 与 Mask2Anomaly 的未知 PQ 分别从 `38.0 / 38.4` 降至 `29.9 / 24.3`（降幅集中在识别质量 RQ 而非掩码贴合 SQ），证明消除渲染接缝与光影违和有效堵住了“靠合成伪影识别异常”的捷径。运动一致性校验（表 11）表明，当自车速度高于 $10\text{ m/s}$ 时，经位姿变换后的插入静止物体残余速度为 `0.227 m/s`（v1）与 `0.286 m/s`（XL），与尺度可比的 Waymo 原生静止车辆子集（`0.245 m/s` 与 `0.274 m/s`）量级相当。[附录 §B.3–B.4](https://arxiv.org/abs/2611.05801v1)

## 应用场景与启发

对于研发端到端环视感知与占位栅格/异常避障融合团队，WayPOP 说明仅凭当前二维视频跟踪器无法解决异形未知物跨相机 ID 跳变问题；同步提供的激光雷达距离、高度与几何一致性标注支持在车体统一 3D 坐标系下设计基于点云聚类与自车运动补偿的跨视角跟踪器。

## 局限与阅读风险

1. **所有注入未知物体均为世界坐标系静止资产**：研究聚焦自车移动下的静止路障与异物，尚未生成会主动穿行或加速的动态未知交通参与者，且周围原生车辆不会对注入异物做出减速或绕行避让反应。[§3.3，§6](https://arxiv.org/abs/2611.05801v1)
2. **激光雷达未建模反射强度与完整光度细节**：LiDAR 融合仅更新距离图几何（range/height/validity），未合成材质反射强度或物理回波展宽；基于元数据的照明与光度协调也无法完全还原局部复杂阴影与相机响应函数，且 WayPOP-XL 测试集与 WayPOP-v1 验证集共享底层 Waymo 行驶序列来源。[§3.4，附录 §B.2–B.3，表 8、表 13](https://arxiv.org/abs/2611.05801v1)

## 后续跟进

### 最小验证与停止条件

- **当前资源**：官方项目主页（`https://waypop.cs.uni-freiburg.de`）、评测工具包（`https://github.com/robot-learning-freiburg/waypop-devkit`）与 HuggingFace 数据集（`https://huggingface.co/datasets/mohangrim/WayPOP`）均已核验可用，使用前需先完成 Waymo Open Dataset 非商业许可注册。[致谢与许可声明，核验日期 2026-11-14](https://arxiv.org/abs/2611.05801v1)
- **最小实验**：下载 WayPOP 验证集（6 个 V1 片段，1,635 张图）与 `waypop-devkit`，固定现成 PoDS 或 RbA 单帧未知物掩码，测试将纯 2D 跨视角 IoU 关联升级为“结合同步 LiDAR 点云反投影质心 + 自车 SE(3) 运动补偿的匈牙利重关联”在验证集未知 wAQ 上的增量。
- **成功信号**：在不微调上游单帧分割器、仅替换跨视角关联逻辑的条件下，多视角未知 wAQ 相对纯 2D 外观关联出现可复现提升且不引入明显已知类 ID 断裂。
- **停止/转向条件**：若实车团队核心威胁来自低反射率窄小抛洒物（点云回波稀疏）或横穿马路动态异物，需补充真车采集小障碍序列或扩展动态 3D 资产仿真，避免完全依赖静止 Objaverse 渲染数据做过拟合评估。

### 来源与核验记录

- **主来源**：arXiv 预印本 `arXiv:2611.05801v1`（摘要页：`https://arxiv.org/abs/2611.05801v1`，官方项目主页 `https://waypop.cs.uni-freiburg.de` 标注 NeurIPS 2026，arXiv/LaTeX 当前为 preprint 模板，本地已归档完整 LaTeX 源码 `sections/`、`supplementary/`、`tables/`，核验日期 2026-11-14）；项目主页、`waypop-devkit` 与 HuggingFace 数据集入口均已核对。
- **关键数据核对**：数据集划分与数量核对自 `tables/data-splits.tex`；VI-OSPS、FV-OSPT、MV-OSPT 及 Oracle 上界核对自 `tables/results-segmentation-{1,2}.tex`、`results-tracking-{front-half,front,mv}.tex`；RGB-LiDAR 与管线消融及完美掩码静态先验核对自 `tables/{results-rgb-lidar,ablation-pipeline,ablation-segmentation,results-perfect-mask-tracking}.tex`；原图已打开 `waypop-figure-1.png` 与 `waypop-figure-2.png` 核验图示结构。
- **关联文献一手核验**：[Waymo PVPS](https://arxiv.org/abs/2206.07704)（ECCV 2022）与 [RbA](https://arxiv.org/abs/2211.14293)（ICCV 2023）已核对原始出处。本次仅完成文献与源码级数据核验，未注册下载全量数据集执行评测。
