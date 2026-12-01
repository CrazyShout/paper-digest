---
{
  "id": "argus-raster-self-play-camera-driving",
  "tag": "end-to-end-autonomous-driving",
  "tags": [
    "end-to-end-autonomous-driving",
    "autonomous-driving-testing"
  ],
  "title": "Argus: From Rasterized-Camera Self-Play to Real-Camera Driving",
  "source": "arXiv:2611.37876v1 (2026-11-27) | https://arxiv.org/abs/2611.37876 | Project: https://valeoai.github.io/Argus",
  "authors": [
    "Yuan Yin",
    "Elias Ramzi",
    "Tuan-Hung Vu",
    "Marc Lafon",
    "Yihong Xu",
    "Éloi Zablocki",
    "Alexandre Boulch",
    "Andrei Bursuc",
    "Matthieu Cord"
  ],
  "affiliations": [
    "valeo.ai, Paris, France",
    "Sorbonne Université, CNRS, ISIR, F-75005 Paris, France"
  ],
  "comment": "将 Pictura 透视栅格自博弈真正推进到真实相机端到端闭环驾驶：先在 60B 步扁平着色栅格自博弈 + 日志交通微调与 DAgger 流匹配轨迹头训练出 4.9M 策略 Argus-Raster，再冻结驾驶头、仅用 25 小时重建相机-栅格孪生对隐空间对齐视觉骨干，零人类轨迹标注即在 AlpaSim PAI（87.3）、nuPlan（96.1）、HUGSIM（默认 53.6 / nuScenes-10 Hz 62.1）、NavSafe-∞（78.9）与 Odyssey（49.0/53.4）全面刷新相机闭环纪录；同时实证栅格自博弈相比特权向量教师相机迁移保留率高出约 30 个百分点。"
}
---

## 一句话定位

`Argus` 给“纯自博弈强化学习如何落地真实相机闭环驾驶”交出了迄今最硬的跨基准实证。作为同团队前作 [Pictura](../pictura-perspective-self-play/) 的直接演进，Argus 分两阶段解耦“学怎么开车”与“看懂真实图像”：第一阶段在低成本 `96×54` 透视栅格仿真里做 `60B` 步多智能体自博弈 PPO（+ 日志交通适配与流匹配轨迹头），完全不看任何人类驾驶示范就练出 `4.9M` 参数的视觉策略 `Argus-Raster`；第二阶段**直接冻结驾驶头 $H$**，只用 `25` 小时无动作标注的相机-栅格孪生对（甚至仅 `2.2` 小时即可反超 1,800 小时模仿学习强基线 `TransFuser-K1`），把预训练 ViT 视觉编码器对齐到栅格编码器的场景隐表征。最终 `98.5M` 的 `Argus+` 在 **AlpaSim PAI（`87.3`）、AlpaSim nuPlan（`96.1`）、HUGSIM（默认 `52.2`，`31.7M` `Argus` 达 `53.6` / nuScenes-10 Hz 88 场景 `62.1`）、NavSafe-∞（`78.9`）与 Odyssey（NR `49.0` / R `53.4`）** 四大闭环基准上全线超越使用数千至数万小时人类数据的模仿/VLA 规划器（包括 10.5B 参数的 `Alpamayo 1`；轻量 `31.7M` 的 `Argus` 仅在 Odyssey-R 上略低于 SafeDrive `47.2` vs `48.9`，其余各项同样全面领先）。

## 论文要解决的问题

### 问题与假设

端到端自动驾驶长期面临“模仿学习天花板”与“强化学习迁移鸿沟”的双重僵局：
- **模仿学习的分布偏移困境**：在数千乃至上万小时人类驾驶日志上做行为克隆（BC）或 VLA 监督微调，一旦闭环里偏出专家轨迹几米就会因缺少纠偏样本而连锁失控，哪怕像 `Alpamayo 1`（10.5B 参数、约 80k 小时数据）在 AlpaSim PAI 上也只拿到 `56.0`。
- **特权向量教师的信息不对称病灶**：以往用高速向量仿真跑自博弈 RL（如 GigaFlow、SimScale、TerraZero、OPTED），虽然能产出极强的特权教师，但教师能透过遮挡直接看到盲区车辆坐标与精确速度；把这种特权策略蒸馏给纯相机学生时，学生压根看不见教师赖以决策的线索，结果策略迁移严重掉分。

Argus 提出并验证了一个简洁而锋利的核心假设：**如果在自博弈 RL 阶段就只给策略喂“与车载相机共享透视几何与遮挡边界”的极简扁平着色栅格图（而非特权向量），练出来的驾驶头天然只依赖相机可见线索；此后无需在昂贵照片级仿真器里重跑 RL，只需极少量相机-栅格成对帧把预训练图像编码器对齐到同一隐空间，就能近乎无损地零示范迁移到真实相机驾驶。**

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| Pictura（同团队，[本站报告](../pictura-perspective-self-play/)，arXiv:2607.26005） | 提出 GPU 原生多路透视栅格自博弈，验证了低分辨率栅格视觉 RL 的吞吐可行性与盲角减速行为，但只停留在合成栅格世界。 | Argus 在 Pictura 的透视栅格自博弈底座上补齐了多相机布局泛化、日志交通适配、DAgger 流匹配轨迹头与冻结驾驶头的真实相机隐空间对齐，直接打通四大神经重建真实相机闭环基准。 |
| Gigapixel（[本站报告](../scaling-self-play-e2e-driving/)，arXiv:2606.19641）与 TerraTransfer（[arXiv:2606.17386](https://arxiv.org/abs/2606.17386)） | 先训练向量态特权自博弈教师，再离线/在线蒸馏到透视渲染学生并适配真实相机图像。 | 二者驾驶策略源自全知向量教师；Argus 从头用透视栅格观察学策略，并在同结构受控消融（Figure `fig:policy_swap`）中证明栅格教师迁移保留率达 `95% / 97%`（PAI / HUGSIM），远高于特权向量教师的 `66% / 75%`。 |
| OPTED（[本站报告](../opted-render-free-teacher/)，arXiv:2609.20756） | 用免渲染的特权向量教师在仿真器中在线微调预训练端到端模仿学生。 | OPTED 依赖模仿预训练起点与特权向量教师；Argus 零人类驾驶轨迹、零特权向量教师，仅用 25 h 重建视图隐空间对齐即在 AlpaSim PAI 取得 `84.2 / 87.3`。 |
| Pisco Sour（[arXiv:2611.37909](https://arxiv.org/abs/2611.37909)） | 同日公开：刻意避开 BEV/向量视角不对称，改用四路语义栅格 RL 教师在神经重建仿真器中与人类示范混合做在线策略蒸馏。 | Pisco Sour 仍依赖神经重建闭环在线蒸馏与大规模人类示范日志；Argus 零人类轨迹、离线对齐仅需 `48 H100 GPU-h`，在 PAI 与 Pisco Sour 相当（`87.3` vs `86.9%`）且在 HUGSIM 预挑战集大幅领先（`54.1 / 54.3` vs `40.4`）。 |
| SimScale（CVPR 2026，[arXiv:2511.23369](https://arxiv.org/abs/2511.23369)）与 DriveZero（[arXiv:2609.06055](https://arxiv.org/abs/2609.06055)） | 在大规模真实世界神经仿真器里做闭环强化学习或合成闭环数据扩展（如 GTRS-Dense SimScale、DriveZero-Scale）。 | 直接在神经渲染闭环中跑 RL 算力极高且依赖高保真交互渲染；Argus 把昂贵的 `60B` 步探索全部锁死在廉价栅格器里，神经重建视图仅用于极轻量的 `48 H100 GPU-h` 编码器对齐，在 NavSafe-∞（`78.9` vs `73.5`）和 HUGSIM 预挑战集（`54.3` vs `46.6`）均反超。 |

## 方法和系统设计

### 两阶段流水线与架构解耦

整个 `Argus` 架构由两段清晰解耦的模块构成（详见 Figure 1）：

- **阶段一：`Argus-Raster`（`4.9M` 参数，其中不含轨迹头仅 `2.9M`）——在栅格仿真里纯粹靠奖励学开车**
  - **大规模多地图/多相机自博弈（`60B` 步）**：基于 PufferDrive 与自定义 GPU 栅格器，在 **12 张地图（8 张 CARLA 城镇 + 4 张 nuPlan 城市）** 和 **10 种相机阵列配置** 下，让同一个共享策略控制场景里所有车辆、骑行者与行人，输入为 `96×54` 扁平着色多路透视图 $\mathbf{x}^{\mathrm{ras}}$（配合每 patch 的视角射线方向嵌入）及自车状态与导航目标 $\mathbf{s}$。编码器 $E$ 由逐相机轻量 Transformer $C$ 和跨相机场景汇聚器（scene pooler）$P$ 组成，驾驶头 $H$ 输出 12 档离散纵/横向加加速度（jerk）动作分布与价值估计。
  - **日志交通适配（`342M` 步）**：论文发现纯自博弈策略在非响应日志回放基准上容易被后车追尾（`147` 次），因为自博弈里大家都会互相礼让；因此在混合池（1/4 自博弈 + 3/4 来自 `1,458` 条 PAI 与 `12,861` 条 nuPlan navtrain 的日志回放背景交通）上继续做单智体 PPO，把后车追尾骤降至 `13` 次。
  - **DAgger 流匹配轨迹头（`2.0M` 参数，`256M` 步）**：为了无缝对接要求输出未来 3 秒 10 步轨迹点的评测基准（AlpaSim、HUGSIM、NavSafe-∞、Odyssey），冻结骨干与主干，用在线 DAgger 自蒸馏训练一个条件校正流（rectified flow matching）轨迹头：rollout 中每 `39` 步由动作头掌舵、`21` 步切给轨迹头执行以消除分布偏移，目标则是逼近动作头在接下来 3 秒内实际走出的轨迹。

- **阶段二：`Argus`（`31.7M`）/ `Argus+`（`98.5M`）——冻结驾驶头，25 小时视图对齐真实相机**
   - 保持第一阶段学到的驾驶头 $H$（含动作头、价值头与流匹配轨迹头）**完全冻结**，只用新的图像编码器 $E'$ 替换栅格编码器 $E$。
   - $E'$ 由预训练视觉骨干 $B$（`Argus` 采用 `DINOv3 ViT-S/16` + LoRA 秩 $r=32$；`Argus+` 升级为 `DINOv2 ViT-B/14`）、逐 patch Plücker 相机射线编码、轻量适配层 $A$，以及从 $E$ 复制初始化后可微调的场景汇聚器构成。
   - 对齐数据集只需 **25 小时**带有 3D 标注框与地图几何的相机视图及其同步渲染的“栅格孪生体”（`8.7 h` 来自 NuRec PAI 的 `1,579` 个满分场景 + `16.1 h` 来自 WorldEngine navtrain 的 `11,607` 个满分场景），全程**不需要任何人类动作轨迹标签**。

### 关键公式与隐空间对齐直觉

**两阶段策略表达（论文 Eq. 1–2）**：

$$
\big(\pi(\cdot \mid \mathbf{x}^{\mathrm{ras}}, \mathbf{s}),\, V^{\pi}(\mathbf{x}^{\mathrm{ras}}, \mathbf{s})\big) = H\big(E(\mathbf{x}^{\mathrm{ras}}),\, \mathbf{s}\big)
$$

$$
\big(\pi_{\mathrm{cam}}(\cdot \mid \mathbf{x}^{\mathrm{cam}}, \mathbf{s}),\, V_{\mathrm{cam}}(\mathbf{x}^{\mathrm{cam}}, \mathbf{s})\big) = H\big(E'(\mathbf{x}^{\mathrm{cam}}),\, \mathbf{s}\big)
$$

**三项联合对齐目标**：对同一场景的相机视图 $\mathbf{x}^{\mathrm{cam}}$ 与栅格孪生体 $\mathbf{x}^{\mathrm{ras}}$，用冻结的 `Argus-Raster` 作为教师，训练 $E'$ 最小化：

$$
\mathcal{L}_{\mathrm{Argus}} = \mathcal{L}_{\mathrm{lat}} + \mathcal{L}_{\mathrm{KL}} + \mathcal{L}_{V}
$$

其中 $\mathcal{L}_{\mathrm{lat}}$ 直接拉近 $E'(\mathbf{x}^{\mathrm{cam}})$ 与 $E(\mathbf{x}^{\mathrm{ras}})$ 产出的场景汇总隐 token，$\mathcal{L}_{\mathrm{KL}}$ 对齐经冻结头 $H$ 输出的动作概率分布，$\mathcal{L}_{V}$ 回归状态价值 $V^{\pi}$。直觉上，因为流匹配轨迹头读取场景汇总隐 token 以及共享主干输出、选定动作与状态 $\mathbf{s}$，一旦 $\mathcal{L}_{\mathrm{lat}}$ 把视觉编码器输出钉死在栅格编码器的流形上，冻结的动作头、价值头和轨迹头就会自动在真实图像上工作——后面的消融表证实 $\mathcal{L}_{\mathrm{lat}}$ 恰恰是决定成败的最核心项。

### 训练算力与推理边界

- **阶段一算力**：`60B` 步自博弈（相当于 `5M` 仿真小时）运行在 `260` 张 A100 上，总计 `2.1k A100 GPU-h`；日志交通扩展耗时 `32 H100 GPU-h`；DAgger 轨迹头训练耗时 `32 H100 GPU-h`。
- **阶段二算力**：`Argus` 对齐仅需 `48 H100 GPU-h`（或 `86 A100 GPU-h`），`Argus+` 为 `328 A100 GPU-h`，远低于在神经渲染闭环中直接跑 RL 的成本。
- **推理输入**：部署时完全丢弃栅格器与栅格孪生体，仅需多路真实/渲染相机图像、相机内外参（用于 Plücker 射线）、自车状态与导航路线点；参数量仅 `31.7M`（`Argus`）或 `98.5M`（`Argus+`）。

## 关键图与可视化结果

![原论文 Figure 2：Argus 两阶段解耦训练与隐空间对齐架构](../../assets/papers/argus-raster-self-play-camera-driving-figure-1.png)

原论文 Figure 2（官方 arXiv HTML `overview.png`）用蓝/橙双通道直观交代了两阶段架构的边界：上方蓝区为阶段一 `Argus-Raster`，单一共享策略在扁平着色透视栅格世界里驱动全部车辆、骑行者与行人，依次经由栅格编码器 $E$、场景摘要（scene summary）与驾驶头 $H$ 输出动作、价值与轨迹；下方橙区为阶段二 `Argus`，用 `DINOv3 + LoRA` 骨干 $B$ 和适配器 $A$ 处理真实相机视图，仅在对齐期间通过虚线接入同一场景的栅格孪生体，以 $\mathcal{L}_{\mathrm{lat}}$ 匹配场景摘要、以 $(\mathcal{L}_{\mathrm{KL}}, \mathcal{L}_V)$ 匹配冻结头 $H$ 的输出，橙色外框标明最终部署推理链条不含任何栅格模块。

![原论文 Figure 1：真实帧与栅格孪生体、数据效率曲线与四大闭环基准总览](../../assets/papers/argus-raster-self-play-camera-driving-figure-2.png)

原论文 Figure 1（官方 arXiv HTML `teaser.png`）由三联图凝练全文核心证据：左图将一帧真实相机画面与对应栅格孪生体叠加，显示 `Argus-Raster` 与 `Argus` 输出几乎重合的右转轨迹；中图以对数横轴对比相机训练时长与 AlpaSim PAI 得分，展示 `Argus` 只用 `25%` NuRec 数据（`2.2 h`）即拿到 `80.1`，以 **`800×` 更少相机数据** 击败使用 `1,800 h` 数据的 `TransFuser-K1`（`78.4`），而升级骨干的 `Argus+` 进一步升至 `87.3`，远甩 `80k h` 的 `Alpamayo 1`（`56.0`）；右图汇总 `Argus+` 在四大闭环基准共六项指标（AlpaSim PAI、nuPlan、HUGSIM、NavSafe-∞ 与 Odyssey NR/R）上全面压过此前各自最强相机规划器。

## 实验结论与证据

### 四大闭环基准设置

作者在四个异构公开神经/混合闭环基准上统一评测未针对单基准微调的同一个 `Argus` / `Argus+` 检查点（并严格注明基线口径差异：表中 $\ddagger$ 表示 `LTFv6 + OPTED` 引自 OPTED 原文，系 AlpaSim 走廊修复前分数；$\dagger$ 表示 TransFuser-K1、Alpamayo 1 与 GTRS-Dense nuPlan 使用非线性 MPC 控制器）：
- **AlpaSim**（PAI 赛道 `441` 验证场景 + nuPlan 赛道 `1,485` navtest 场景，Table `tab:alpasim`）：核心为官方 Scene Score（路线进度封顶 80%，失败归零）、路线进度 Prog. 与单次违规平均行驶里程 `km/inf.`。
- **HUGSIM**（Table `tab:hugsim` & `fig:hugsim_protocol_bars`）：覆盖默认 `436` 场景 4 Hz（跨越 nuScenes/PandaSet/KITTI-360/Waymo）、预挑战集 `345` 场景及 nuScenes-10 Hz `88` 场景三套社区常用协议。
- **NavSafe-∞**（`280` 个安全临界高危场景，Table `tab:navsafe_odyssey`）：3 种子均值 Driving Score（DS）与成功率（SR）。
- **Odyssey**（`100` 个长时域导航路线场景，Table `tab:navsafe_odyssey`）：非响应交通（NR）与响应交通（R）路线驾驶分。

### 主要结果与横向比较

| 基准与协议 | 代表相机规划器基线 | Argus（`31.7M`） | Argus+（`98.5M`） |
| --- | --- | ---: | ---: |
| AlpaSim PAI（441 场景，`tab:alpasim`） | TransFuser-K1$^\dagger$（67.7M, 1800 h）：`78.4` / `84.6%` / `1.44 km/inf`；Alpamayo 1$^\dagger$（10.5B, 80k h）：`56.0`；DrivoR：`50.4`；LTFv6+OPTED$^\ddagger$：`41.8` | `84.2` / `90.6%` / `1.90` | **`87.3`** / **`91.9%`** / **`2.84`** |
| AlpaSim nuPlan（1,485 场景，`tab:alpasim`） | DrivoR：`91.0` / `0.63`；TransFuser-K1$^\dagger$：`90.3` / `0.72`；GTRS-Dense（SimScale）$^\dagger$：`88.5` | `95.9` / `94.9%` / `1.72` | **`96.1`** / **`95.0%`** / **`2.00`** |
| HUGSIM 默认 436 场景 4 Hz（`tab:hugsim`） | TOAD：`36.1`（Realized `41.8`）；ZTRS：`34.9`（`42.0`）；LTFv6：`34.9`（`41.3`）；UniAD：`29.8`（`39.4`） | **`53.6`**（Realized **`57.4`**，Waymo 达 `71.2`） | `52.2`（Realized `55.6`，nuSc. 最高 `57.0`） |
| HUGSIM 预挑战 345 / nuSc-10 Hz 88（`tab:hugsim` b,c） | DriveZero-Scale：`46.6`；Gigapixel：`38.5` / TerraTransfer：`49.0`；ECO：`45.2` | `54.1` / **`62.1`** | **`54.3`** / `60.7` |
| NavSafe-∞（280 高危场景，`tab:navsafe_odyssey`） | GTRS-Dense（SimScale，81M）：DS `73.5` / SR `61.8%`；DrivoR：`64.7` / `50.7%` | `78.7` / **`72.9%`** | **`78.9`** / **`72.9%`** |
| Odyssey（100 长时域场景，NR / R，`tab:navsafe_odyssey`） | SafeDrive：NR `44.4` / R `48.9`；DrivoR：`36.5` / `41.4`；DiffusionDrive：`35.9` / `41.0` | `48.8` / `47.2` | **`49.0`** / **`53.4`** |

注：$\dagger$ 使用 `py123d_garage` 非线性 MPC 控制器；$\ddagger$ 引自 OPTED 原文，系 AlpaSim 走廊修复前评测结果。

### 机制验证、消融与失败剖析

- **为什么必须用透视栅格而非特权向量教师（Figure `fig:policy_swap`）**：作者固定同一套对齐管线，仅把阶段一教师替换成同构的特权向量自博弈策略。在仿真器原生输入下，向量教师甚至略强于栅格教师（PAI `90.9` vs `88.8`，HUGSIM `71.9` vs `71.8`）；但一旦迁移到相机编码器，栅格教师保留了 **`95%` PAI 与 `97%` HUGSIM** 性能，而向量教师骤跌至 **`66%` PAI 与 `75%` HUGSIM**——直接用受控对照证伪了“强特权教师总能蒸馏出好视觉学生”的普遍直觉。
- **对齐损失与轨迹头消融（3 种子均值，Table `tab:alignment_losses` & `tab:traj_head`）**：完整 $\mathcal{L}_{\mathrm{Argus}}$ 在 PAI / nuPlan / HUGSIM 上得 `84.2 / 95.9 / 56.7`；**去掉 $\mathcal{L}_{\mathrm{lat}}$ 会导致 PAI 暴跌 `-15.9` 分**（三粒种子 `68.57 / 63.11 / 73.12`，均值 `68.3`）、HUGSIM 跌至 `44.6`；相反，**仅用 $\mathcal{L}_{\mathrm{lat}}$ 单一项**就能拿到 `84.0` PAI、`95.4` nuPlan 与更高的 `59.1` HUGSIM。轨迹头方面，流匹配 + DAgger（`84.2` PAI）稳定优于离线 BC（`82.1`）、MSE 回归（`81.7`）与 WTA 多模态头（`76.3`）。
- **日志交通扩展的关键作用（Table `tab:pipeline` & `tab:selfplay_extension_pai`）**：纯自博弈策略直接进 PAI 仅得 `61.1`（速度偏慢 `8.9 m/s`，被非响应背景车追尾 `147` 次）；加入日志交通微调后，速度升至 `12.3 m/s`、被追尾压到 `13` 次，PAI 跃升至 `89.3`。
- **相机迁移剩余差距的精确诊断（Table `tab:failures`）**：对比 `Argus`（`84.2`，`65/441` 失败）与 `Argus-Raster`（`88.8`，`40/441` 失败），走廊偏离同为 `19` 次、碰撞接近（`23` vs `18`），**真正拉开差距的是越界/压路沿（Off-road：`23` vs `3` 场景）**。作者用距路沿最小距离可高达 `0.90` AUC 预测哪些场景会失败，多集中在积雪遮盖路沿或极窄道路——这意味着剩余瓶颈主要是视觉边界感知，而非决策策略本身。

## 应用场景与启发

- **数据效率的范式跃迁**：Argus 用仅 `2.2–25 h` 的无动作标注相机视图配合预训练 DINO 骨干，便跨越式击败了 `1,800 h` 监督模仿与 `80k h` VLA 大模型，而且单模型跨 4 套不同传感器布局与城市的闭环基准开箱即强。它证明**把“决策常识”放在廉价透视栅格自博弈里海量刷出来，再把“视觉理解”交给通用预训练视觉骨干轻量对齐**，是一条极具性价比的新技术路线。
- **与同期 `Pisco Sour`（arXiv:2611.37909v1）的对照启示**：同日放出的 NVIDIA/Tübingen 工作 `Pisco Sour` 在 AlpaSim 里用四路语义栅格 RL 教师做在线蒸馏加人类示范，将 68M TransFuser 推到 `3.1 km/inf`（PAI `86.9%`），而 `Argus+` 在零人类轨迹下同样达到 `87.3` PAI / `2.84 km/inf`，且在完全同口径的 **HUGSIM 345 场景预挑战集** 上大幅领先（`Argus 54.1 / Argus+ 54.3` vs `Pisco Sour TransFuser 40.4` 官方 HD-Score；注 `Pisco Sour` 凭额外 12,134 个 MTGS 渲染场景在 Odyssey 上更高），凸显“可见性一致的栅格自博弈 + 隐空间对齐”在跨基准零样本泛化上的独特优势。
- **给测试/感知工程的直接抓手**：论文把失败归因精准钉在“积雪/窄路路沿越界（`23` vs `3`）”上，说明未来只需针对性增补恶劣路面与窄巷路沿的少量对齐帧，就能低成本收窄最后 4.6 分的仿真到相机差距。

## 局限与阅读风险

- **尚未完成实车道路验证**：全部四个闭环评测均运行在神经重建或混合仿真环境（AlpaSim、HUGSIM、NavSafe-∞、Odyssey）中，对齐数据也来自 NuRec / WorldEngine 重建视图而非真实车队多天气长里程日志，真车部署下的长尾光照、运动模糊与控制延迟尚未检验。
- **栅格孪生体制作仍依赖标注与信号灯盲区**：尽管不需要人类驾驶动作标签，阶段二对齐仍需 3D 目标框、车道几何与信号灯状态来渲染栅格孪生体；作者坦承 AlpaSim 缺乏信号灯状态，因此 PAI 对齐帧里的信号灯只能统一按熄灭状态绘制，可能削弱对复杂信号灯语义的感知保真度。
- **阶段一算力门槛不低且代码尚未开源**：虽然阶段二对齐只需 `48 H100 GPU-h`，但阶段一 `60B` 步自博弈仍消耗了 `2.1k A100 GPU-h`（260 张 A100）；且截至 `2026-12-01`，官方仅上线了项目页 [valeoai.github.io/Argus](https://valeoai.github.io/Argus)，尚未公开训练代码与 `Argus-Raster` / `Argus` 预训练权重。
- **单向大模型扩展收益分化**：升级到 `98.5M` 的 `Argus+` 显著提升了 AlpaSim PAI（`84.2 -> 87.3`）和 Odyssey 响应式（`47.2 -> 53.4`），但在 HUGSIM 默认 436 场景上反而略低于 `31.7M` 的 `Argus`（`52.2` vs `53.6`），表明更大视觉骨干在跨传感器域的过拟合/标定敏感度仍需权衡。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-01`）**：`arXiv:2611.37876v1` 正文与附录实现细节完整公开，项目页 [valeoai.github.io/Argus](https://valeoai.github.io/Argus) 已核验在线；训练代码与权重暂未发布（底层仿真器 [Emerge-Lab/PufferDrive](https://github.com/Emerge-Lab/PufferDrive) 与评测平台 [NVlabs/alpasim](https://github.com/NVlabs/alpasim) 已公开）。
- **最小实验**：在作者开源 `Argus-Raster` 权重（或基于 PufferDrive 复现轻量化栅格自博弈检查点）后，选取 `100` 个含积雪/弱路沿/信号灯路口的真实相机-栅格孪生场景，对比“仅 $\mathcal{L}_{\mathrm{lat}}$ 对齐”与“在 $\mathcal{L}_{\mathrm{lat}}$ 上叠加路沿语义/深度辅助监督”能否把 PAI 上的越界失败（`23` 场）压近栅格上限（`3` 场），同时在补全真实信号灯标签后单独核查闯红灯率。
- **成功信号**：不改动冻结驾驶头 $H$ 的前提下，仅增强视觉对齐侧的路沿与信号灯表征就能把 PAI 越界率削减 50% 以上、将 `Argus` 逼近 `Argus-Raster` 的 `88.8` 上限。
- **停止/转向条件**：若补齐路沿/信号灯对齐监督后仍无法消除狭窄/复杂路口的越界或红灯误判，则表明 `96×54` 低分辨率扁平栅格本身丢失了关键视觉细粒度线索，应转向更高分辨率或局部多尺度栅格自博弈训练。

### 来源与核验记录

- 依据版本：`arXiv:2611.37876v1`（2026-11-27 提交，2026-12-01 公告），核验日期 `2026-12-01`。
- 全文核验范围：完整 LaTeX 源码正文与全部附录（含 Eq. 1–2、`tab:alpasim`、`tab:hugsim`、`tab:navsafe_odyssey`、`tab:alignment_losses`、`tab:traj_head`、`tab:failures`、`tab:pipeline`、`tab:selfplay_extension_pai`、`fig:policy_swap`、`fig:hugsim_protocol_bars`）；已逐张打开核验 `public/assets/papers/argus-raster-self-play-camera-driving-figure-1.png`（官方 arXiv HTML `overview.png`）与 `figure-2.png`（官方 arXiv HTML `teaser.png`）；已核验官方项目页 [valeoai.github.io/Argus](https://valeoai.github.io/Argus) 可访问。
- 相关工作一手入口：Pictura（本站已有全文报告，arXiv:2607.26005）、Gigapixel / Scaling Self-Play（本站已有全文报告，arXiv:2606.19641）、OPTED（本站已有全文报告，arXiv:2609.20756）、TerraZero（本站已有全文报告，arXiv:2607.13028）、TerraTransfer [arXiv:2606.17386](https://arxiv.org/abs/2606.17386)、DriveZero [arXiv:2609.06055](https://arxiv.org/abs/2609.06055)、ECO（本站已有全文报告，arXiv:2609.31383）、Odyssey（本站已有全文报告，arXiv:2610.06469）、Pisco Sour [arXiv:2611.37909](https://arxiv.org/abs/2611.37909)。
- 未执行部分：官方训练代码与预训练权重尚未发布，本次未在本地 GPU 上复跑 PufferDrive 自博弈或四大闭环基准评估。
