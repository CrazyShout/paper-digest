---
{
  "id": "aether-gaussian-closed-loop-testbed",
  "tag": "3d-reconstruction",
  "tags": [
    "3d-reconstruction",
    "autonomous-driving-testing"
  ],
  "title": "AETHER: An Autonomous-driving Evaluation Testbed with High-fidelity Environment Reconstruction",
  "source": "arXiv:2611.37062v1 (2026-11-27) | https://arxiv.org/abs/2611.37062 | Code: https://github.com/siyingli99/Aether",
  "authors": [
    "Siying Li",
    "Yujia Zhao",
    "Yuanbiao Cao",
    "An Xie",
    "Yuhang Chen",
    "Jie Sun",
    "Jian Sun",
    "Ying Ni",
    "Haotian Shi"
  ],
  "affiliations": [
    "College of Transportation, Tongji University"
  ],
  "comment": "面向多模态闭环评测的统一 3D Gaussian 测试平台 AETHER：将单场景相机与平面交点 LiDAR 渲染、单步离轨视图修复（NVR）、按感知保留率标定的可信偏移半径、路线锚定地面与阻尼悬架、响应式车流与三层行人/骑行者交互统一进同一闭环，在 HUGSIM 相机与 PandaSet LiDAR 离轨保真度显著领先的同时，于 55 场景 656 组配对评测中证实日志回放 195 次无责碰撞（98% 追尾）在响应式交通下降至 9 次，完整代码已开源核验。"
}
---

## 一句话定位

`AETHER` 打造了一套面向闭环自动驾驶评测的统一 3D Gaussian 测试平台：它用同一个共享 3D Gaussian 场景同时服务多相机与旋转式 LiDAR 渲染（将 PGSR 平面射线交点迁移到 LiDAR 以消除掠射偏移），用单步 Novel-View Restorer（NVR）在不篡改 3D 几何的前提下修复离轨视角，并把“何时可信”显式标定为感知保留率驱动的偏移半径 $\delta^\star$；在世界更新侧，则把路线锚定地面与临界阻尼悬架、响应式 IDM 车流及三层弱势交通参与者（VRU）交互闭环整合起来。在 55 个 nuScenes 留出场景、4 套规划器共 `656` 组配对评测中，AETHER 给出尖锐的方法学证据：日志回放里高达 `39–47%` 的 episode 以碰撞告终，其中大部分属于自车无责（`195 / 308` 次碰撞即 `63.3%`，占全部 `656` 组配对的 `29.7%`，且 `98%` 是后车无视减速直接追尾）；切到响应式交通后无责碰撞骤降至 `9` 次（配对差 `-0.28 [-0.38, -0.20]`），而有责碰撞为 `113 -> 139` 次（配对差 `+0.04 [-0.02, 0.10]`，统计不显著），其中 `64%` 发生在可信保真半径内；项目已在 [siyingli99/Aether](https://github.com/siyingli99/Aether) 开源。

## 论文要解决的问题

### 问题与假设

要把真实驾驶日志重构成可用于策略安全评测的神经闭环测试台，必须同时跨过三道坎，任何一环塌陷都会扭曲策略排名：

- **多模态传感器与离轨保真度失配**：很多神经模拟器只渲染相机或分开建相机/LiDAR 两套模型，一旦自车偏离原日志轨迹 2–3 m，3D Gaussian 在未观测角度出现明显伪影，而把旋转 LiDAR 深度做成高斯中心加权平均会在路面与墙面的掠射角下产生系统偏近误差；更棘手的是，现有测试台极少给出“偏出多远之后，结果就不再可信”的逐帧判据。
- **车辆贴地与相机姿态漂移**：自车和背景车如果不贴合真实路面，悬浮或穿地会直接带偏前视相机俯仰角与检测框深度；此前按垂直体素柱提取地面的做法在离路区域存在米级误差。
- **非响应日志回放与刚体化弱势群体**：沿原始日志回放他车时，只要被测策略稍微提早减速或让行，不反应的后车就会直接追尾，把测试结果淹没在虚假无责碰撞里；而行人与骑行者若只是滑行骨骼或脚本触发，也无法检验礼让、启步与紧急避让交互。

AETHER 的核心假设是：**无需追求脱离日志几十米外的通用世界生成，只要在共享 3D Gaussian 场景上对齐相机+LiDAR 几何、做不改几何的单步视图修复、标定感知可信半径，并把地面/悬架与响应式车流/VRU 做实，就能在明确声明可信边界的前提下产出可靠的闭环归因评测。**

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| OmniRe（ICLR 2025，[OpenReview/ICLR](https://proceedings.iclr.cc/paper_files/paper/2025/hash/d4938496368e1c5806138bea8837595c-Abstract-Conference.html)） | 将城市动态场景拆分为静态背景、刚体车辆与 SMPL 行人节点做 3D Gaussian 重建，偏重离线开环新视角渲染。 | AETHER 以 OmniRe 节点分解为重建底座，补齐了共享 3D Gaussian 的平面交点 LiDAR 渲染、单步离轨修复 NVR、路线锚定地面与响应式闭环评测管线。 |
| SplatAD（CVPR 2025，[本站报告](../splatad-realtime-3dgs/)，arXiv:2411.16816） | 实时联合渲染相机与 LiDAR 3DGS，采用期望高斯深度并经 30k 步定制优化，在反射强度与掉点率上表现强。 | AETHER 靠共享几何的相机—LiDAR 联合优化（在 PandaSet 上仅追加 `4k` 步 / `14 min`）把 RMSE 从 `3.75 m` 降至 `2.85 m`（中心深度渲染同为 `2.85 m`，而 PGSR 局部平面交点进一步带来 CD `.319 -> .314 m`、F `.466 -> .474` 与 MedSE `.0074 -> .0066 m²` 的稳定增益）；强度/掉点指标略逊 SplatAD（`.0626/.966` vs `.0588/.967`）。 |
| HUGSIM（IEEE TPAMI 2026，[DOI:10.1109/TPAMI.2025.3647952](https://doi.org/10.1109/TPAMI.2025.3647952)） | 面向相机闭环测试的 3DGS 模拟器，支持动态车辆解耦、响应式车流与多基准评测。 | HUGSIM 未原生耦合共享场景 LiDAR、无离轨感知保真标定半径，且离轨 3 m 相机 FID 较高（`60.7` vs AETHER `25.5`）；AETHER 同步补齐多模态传感器、可信步标记与三层 VRU 交互。 |
| DecoupleGS（同课题组 ECCV 2026，[本站报告](../decouplegs-interactive-driving-testing/)，arXiv:2608.01761） | 将背景与 3DRealCar 车辆资产解耦，引入资产压缩、地图配准与代理重照明，用垂直柱不透明度加权拟合地面。 | AETHER 转向统一相机+LiDAR 闭环评测框架，用路线锚定残差曲面把行驶通道地面高程误差从 DecoupleGS 的 `141.9 cm` 压到 `5.2 cm`，并新增可信半径标定与行人/骑行者三层闭环模型。 |
| DIFIX3D+（CVPR 2025，[CVF OpenAccess](https://openaccess.thecvf.com/content/CVPR2025/html/Wu_DIFIX3D_Improving_3D_Reconstructions_with_Single-Step_Diffusion_Models_CVPR_2025_paper.html)） | 用单步扩散模型修复 3D 重建新视角伪影，并可迭代回灌更新 3D 表示。 | AETHER 的 NVR 同属单步图像修复，但仅在欠收敛渲染与真实帧配对数据上微调并**完全保持 3D Gaussian 不动**，避免把生成幻觉写回几何，中位光流漂移仅 `0.05 px` 且显著提升离轨检测召回。 |

## 方法和系统设计

### 统一场景与闭环数据流

AETHER 的每个闭环时间步 $S_t \to S_{t+1}$ 由四段构成：

- **共享 3D Gaussian 场景重建**：以 OmniRe 风格把一条真实驾驶日志分解为静态背景、刚体车辆，以及可插入的 BEDLAM SMPL 行人网格与 uCO3D 骑行者资产；所有相机与 LiDAR 共享同一份 3D Gaussian 表示，杜绝跨模态位置错位。
- **多模态渲染、NVR 修复与可信步标记**：给定当前世界状态 $S_t$，同时渲染环视相机图像与旋转 LiDAR 点云（反射强度+掉点）。对离轨相机视图执行单步 NVR 修复，只去模糊与填补伪影、不修改 3D 场景，再依据被测规划器的标定偏移半径 $\delta^\star$ 和航向阈值 $\psi_{\max}=10^\circ$ 给每一步打上 `trusted / untrusted` 布尔标记。
- **未改装策略推理与运动学跟踪**：把渲染图像（及多模态融合模型 GaussianFusion 所需的渲染 LiDAR 点云）原封不动送入被测端到端驾驶模型（UniAD、VAD、Latent TransFuser、GaussianFusion），由自行车运动学跟踪器执行规划轨迹，更新自车位姿。
- **路线锚定世界与响应式交通/VRU 更新**：围绕新自车位姿，用路线锚定地面模型与临界阻尼悬架算出车辆高程、俯仰与侧倾；背景车在沿原车道拓扑下切为响应式 IDM 跟车（不盲目追尾）；行人与骑行者按“过街决策 → 根节点运动规划 → 全身姿态与接触约束”三层模型对自车礼让做出响应，产出下一时刻状态 $S_{t+1}$。

### 关键公式与设计直觉

**平面交点 LiDAR 测距与外观头（论文 Eq. 1–2）**：旋转 LiDAR 在路面与墙面处大多呈小掠射角，直接对高斯中心深度做 $\alpha$-混合会产生偏向近端表面的系统误差。AETHER 将 PGSR 的局部平面深度迁移至每条 LiDAR 射线 $\mathbf{r}=(\mathbf{o},\mathbf{d})$，取混合局部平面与射线的交点，再用轻量 MLP $\Phi$ 解码反射强度 $\hat{e}$ 与掉点对数几率 $\hat{\ell}_{\mathrm{drop}}$：

$$
\hat{r}(\mathbf{r}) = \frac{\bar{c}}{\bar{\mathbf{n}}^{\top}\mathbf{d}}, \qquad
\bar{c} = \sum_{i} w_i \, \mathbf{n}_i^{\top}(\boldsymbol{\mu}_i - \mathbf{o}), \qquad
\bar{\mathbf{n}} = \sum_{i} w_i \mathbf{n}_i
$$

$$
\big(\hat{e},\, \hat{\ell}_{\mathrm{drop}}\big) = \Phi\Big(\sum_{i} w_i \mathbf{f}_i,\; \cos\theta,\; \hat{r},\; \mathbf{b}\Big)
$$

其中 $w_i$ 为沿射线的混合权重，$\mathbf{n}_i$ 为各高斯平面法向，$\theta$ 为入射角，$\mathbf{b}$ 为激光线束嵌入。相机与 LiDAR 共享同一组几何高斯，只在相机重建后追加极短的 `4k` 步 LiDAR 联合微调。

**感知标定保真半径（论文 Eq. 3）**：对某一待测规划器的检测头 $h$，按自车相对原始日志的横向偏移 $\delta$ 对离轨渲染帧分组，计算其相对贴轨（$\delta\approx 0$）帧的 3D 检测保留率：

$$
\rho(\delta) = \frac{\mathrm{AP}\big(h(\mathbf{I}), \mathcal{B}\big)\big|_{\delta}}{\mathrm{AP}\big(h(\mathbf{I}), \mathcal{B}\big)\big|_{\delta \approx 0}}
$$

以 $\rho(\delta) \ge \tau = 0.9$ 定义该策略自身的保真半径 $\delta^\star$（例如在 nuScenes 上实测 UniAD 为 `3 m`、VAD 为 `2 m`，航向偏差上限 $\psi_{\max}=10^\circ$）。这样闭环中凡超出半径的步骤都会被明确标注为低保真，而非悄悄算进“策略失误”。

**路线锚定地面与临界阻尼悬架（论文 Eq. 4–5）**：先从深度渲染构造粗地面 $z_0(\mathbf{x})$，再利用原日志自车轨迹 $\boldsymbol{\gamma}(s)$ 实测车轮触地高程残差 $\epsilon(s) = z_{\boldsymbol{\gamma}}(s) - z_0(\boldsymbol{\gamma}(s))$ 做高斯平滑并随离轨距离 $d(\mathbf{x})$ 衰减锚定；随后对车身足迹拟合目标俯仰角 $\bar{\vartheta}$ 与侧倾角 $\bar{\varphi}$，通过临界阻尼二阶系统平滑跟踪，消除逐帧相机抖动：

$$
z(\mathbf{x}) = z_0(\mathbf{x}) + \eta\big(d(\mathbf{x})\big)\,\big(g_\sigma * \epsilon\big)\big(s(\mathbf{x})\big), \qquad
\ddot{\vartheta} = \omega^2(\bar{\vartheta} - \vartheta) - 2\omega\,\dot{\vartheta}
$$

**行人离散时间过街风险率模型（论文 Eq. 6）**：行人在路沿是否迈入车道由在 nuScenes 实测数据上拟合的离散时间风险率（hazard）决定，步长 $\Delta t$ 内进入概率为 $1 - \exp(-\lambda \Delta t)$：

$$
\log\lambda = \beta_0 + \beta_g\, g + \beta_y\, y + \beta_w\, t_w + \beta_c\, c + \beta_d\, d + \beta_v\, v
$$

其中 $g$ 为最关键来车的感知时间间隙（最小到达时间，上限 `12 s`），$y$ 为该车是否礼让，$t_w$ 为等待时间，$c$ 为人行横道指示，$d$ 为距路沿距离，$v$ 为行人当前步行速度（上限 `2.5 m/s`）。过街决策触发耦合根节点加速起步，底层则结合 AMASS 动作匹配与逆运动学脚部锁地，骑行者则按物理倾角 $\arctan(v^2\kappa / g_0)$ 倾斜并按驱动/制动状态切换蹬踏与落脚支地。

### 训练与运行开销

- **重建与多模态微调**：在 OmniRe 相机重建底座之上，追加共享几何 LiDAR 微调在 PandaSet 基准上仅需 **`4,000` 步（RTX 5090 约 `14` 分钟）**、在 nuScenes 闭环场景仅需 `2,000` 步，显著少于 SplatAD 从头 `30,000` 步优化。
- **NVR 单步修复**：使用欠收敛（早停）3DGS 渲染与对应真实帧构成成对监督训练单步图像修复网络，推理端每视角仅单步前向且不改写 3D 高斯；实测在 `0–3 m` 偏移区间中位 RAFT 光流位移仅 `0.05 px`（离线 2D Mask R-CNN 在原始渲染中检出的 `11,436` 个前景目标里 `99%` 的 95 分位光流 `<0.5 px`），且修复后 2D Mask R-CNN 可检出前景目标增加 **`+15%`**（`11,436 -> 13,185`）。
- **开源实现**：仓库 [github.com/siyingli99/Aether](https://github.com/siyingli99/Aether) 已核验包含 `aether/`、`configs/`、`scripts/`、`tests/`、`tools/`、`web/` 与中英 README。

## 关键图与可视化结果

![原论文 Figure 1：AETHER 统一 3D Gaussian 闭环测试平台全流程](../../assets/papers/aether-gaussian-closed-loop-testbed-figure-1.png)

原论文 Figure 1（`figures/overview.pdf`）以四宫格清晰串联整套闭环：`(a) Reconstruct` 将驾驶日志拆解为共享的静态背景、刚体车与可插入 SMPL 行人/骑行者 3D Gaussian 场景；`(b) Render` 从状态 $S_t$ 同时输出环视相机与平面交点 LiDAR，经过 NVR 单步修复并按 $(\delta^\star, 10^\circ)$ 挂上 `trusted` 可信标记；`(c) Driving model` 原样运行被测端到端策略并由运动学跟踪器执行；`(d) Update world` 在路线锚定地面与阻尼悬架上推进响应式车流与三层 VRU 交互，闭环回到 $S_{t+1}$。

![原论文 Figure 2：55 个 nuScenes 留出场景上的闭环得分、碰撞归因迁移与典型追尾案例](../../assets/papers/aether-gaussian-closed-loop-testbed-figure-2.png)

原论文 Figure 2（`figures/loop.pdf`）直接展示了响应式交通如何改变评测结论：左图 `(a)` 给出 4 套规划器在日志回放与响应式交通下的闭环得分及 95% 置信区间；中图 `(b)` 用箭头分别画出从日志回放到响应式交通后的两类碰撞率迁移——**无责碰撞（`not at fault`，蓝色箭头）**急剧向左塌缩至接近零，而**有责碰撞（`at fault`，橙色箭头）**略微右移暴露出来；右图 `(c)` 还原了一起弯道典型案例：自车车速低于原日志车速时，日志回放里不减速的后车直接从尾部撞上，而切到响应式交通后后车自然跟车减速，自车安全通过。

## 实验结论与证据

### 设置与评测基准

论文沿“传感器保真 → 地面与 VRU 真实性 → 端到端闭环归因与消融”四层展开：
- **相机离轨保真度**（Table `tab:camera`、`tab:supp_onlog`）：17 个 HUGSIM 场景，评测贴轨（`0 m`）与横向偏移 `3 m` 的 FID、UniAD/VAD 下游 3D 检测 mAP 及贴轨规划轨迹与真实图像输出间的 ADE。
- **LiDAR 新视角合成**（Table `tab:lidar`、`tab:supp_lidar6`）：PandaSet 留出扫描帧（主表 3 条标准序列 + 附录全部 6 条序列），指标含倒角距离 CD、F-score、测距 RMSE、中位平方误差 MedSE、反射强度误差 Int. 与掉点准确率 Drop。
- **地面高程与 VRU 交互**（Table `tab:supp_ground`、`tab:supp_pose`、`tab:vru`）：10 个场景累积 LiDAR 地面真值对比；`1,083` 条真实行人轨迹与过街礼让交互对照（含负对照试验）；骑行者接触/蹬踏/制动落脚指标。
- **端到端闭环评测**（Table `tab:trust`、`tab:ablation`、`tab:supp_paired`）：55 个留出 nuScenes 场景、4 套模型（纯相机 UniAD、VAD 与 NAVSIM Latent TransFuser 变体 [3 路前视相机 + 潜 BEV]，以及相机-LiDAR 融合 GaussianFusion [4 相机 + 渲染点云]）共 `656` 组日志回放 vs 响应式配对 episode。

### 主要结果与横向比较

| 评测维度与来源表 | 对比方法 | 关键指标结果 |
| --- | --- | --- |
| 相机 0 m / 3 m FID 与检测（17 HUGSIM 场景，`tab:camera`） | Real images（参考） | UniAD mAP `.380`；VAD mAP `.202` |
| 同上 | HUGSIM / OmniRe / NeuroNCAP | FID `37.4/60.7`、`47.2/65.3`、`40.4/60.0`；VAD 3 m mAP `.068` / `.081` / `.043`；ADE（UniAD/VAD）`.52/.51`、`.56/.85`、`.80/.89` |
| 同上 | **AETHER** | FID **`16.9 / 25.5`**；UniAD mAP **`.265 / .242`**；VAD mAP **`.170 / .149`**（3 m 处近 2 倍于 OmniRe）；ADE **`.41 / .38`** |
| LiDAR 新视角合成（3 留出 PandaSet 序列，`tab:lidar`） | NeuRAD / SplatAD | CD `.414 / .337 m`；RMSE `7.53 / 3.75 m`；MedSE `.0388 / .0082 m²`；Int. `.0887` / **`.0588`**；Drop `.957` / **`.967`** |
| 同上 | **AETHER**（+4k 步微调） | CD **`.314 m`**；F `.474`；RMSE **`2.85 m`**（较 SplatAD `-24%`，较 NeuRAD `-62%`）；MedSE **`.0066 m²`**；Int. `.0626`；Drop `.966` |
| 地面高程误差（10 场景，`tab:supp_ground`） | DecoupleGS 垂直柱 / 顶视柱 | 行驶通道 `141.9 / 26.7 cm`；通道外 `187.8 / 31.0 cm` |
| 同上 | **AETHER 路线锚定** | 行驶通道 **`5.2 cm`**；通道外 **`14.5 cm`**（8 场景相机旋转误差由未锚定深度 `0.748°` 降至 `0.636°`，而单平面基准为 `0.639°` 且位置/帧间抖动更小 `2.02 cm / 0.141°/fr` vs `3.09 cm / 0.150°/fr`，`tab:supp_pose`） |
| 闭环碰撞归因（55 场景 656 配对，`tab:trust`） | 日志回放（Rep.）→ 响应式（Rea.） | 无责碰撞 **`195 -> 9`**（配对差 `-0.28 [-0.38, -0.20]`，回放期 `98%` 为追尾）；有责碰撞 `113 -> 139`（`+0.04 [-0.02, 0.10]`）；总可信步 **`78%`**，响应式有责碰撞 **`64%`** 落于可信步内 |

### 消融、VRU 证据与边界

- **哪些组件真正翻转闭环结论（Table `tab:ablation`）**：完整系统自身运行间噪声仅翻转 `5–7%`（UniAD）和 `6–10%`（TransFuser）的碰撞结局，UniAD 得分 `0.439`。将背景交通换成稀疏 IDM 竟会翻转高达 **`52%`**（UniAD）和 **`45%`**（TransFuser）的碰撞结局（并把 UniAD 得分虚高到 `0.590`）；去掉 NVR 翻转 **`10–15%`** 的碰撞结局并拉低 UniAD 得分至 `0.372`（而 VAD 闭环路线完成度更从 `0.42` 崩塌至 `0.10`）。相对地，去掉悬架、粗地面或名义外参只翻转 `0–3%` 的结局，但仍使 UniAD 得分下跌 `0.02–0.03`。
- **VRU 交互保真度（Table `tab:vru`）**：在 `1,083` 条真实行人轨迹上，AETHER 根节点 ADE `.267 m`、朝向误差 `6.9°` 全面优于脚本路径（`.287 m / 9.1°`）与社会力模型（`.294 m / 8.3°`）；脚滑降至 `10.3 cm/s`（片段回放 `43.5 cm/s`）、穿地 `0.00 cm`；过街决策负对数似然 `0.13`（基线 `0.30`），自车礼让时 **`92%`** 提前过街，负对照（无礼让干扰）偏移严格为 **`0.0 m`**；骑行者倾角误差 `0.06°`、制动继续空蹬 `0%`、停车落脚高度 `1.5 cm`（程序化 IK 为 `15.7 cm`）。
- **跨 6 条 PandaSet 序列稳健性（Table `tab:supp_lidar6`）**：在全部 6 条序列上，AETHER 仍以 CD `.336` vs `.350 m`、RMSE `3.11` vs `4.09 m` 领先 SplatAD，而 SplatAD 在反射强度与掉点率上继续保持微弱优势。

## 应用场景与启发

- **闭环评测必须“响应式 + 标明可信边界”双管齐下**：AETHER 最具行业价值的发现不是又刷高了几个 PSNR，而是用 656 组配对实验把“日志回放伪碰撞”和“离轨视觉坍塌”量化拆开——今后用 3DGS 评端到端模型时，如果报告里既没有拆分有责/无责追尾，也没有标明每一步是否仍在感知保真半径内，排名本身就难以采信。
- **不篡改 3D 几何的单步修复范式**：NVR 证明把神经修复严格限制在 2D 推理后处理、且用欠收敛渲染对真图监督，就能在几乎零光流漂移（`0.05 px`）下同时抬升多款独立感知器（UniAD、VAD）的离轨召回率，对正在搭神经闭环仿真器的团队有直接工程复用价值。
- **与同类前沿形成互补拼图**：对比同期的 `URL-Sim`（专注正则化 3DGS LiDAR 重建）与 `DecoupleGS`（专注车辆压缩与局部代理光照），AETHER 补上了多模态统一评测协议、感知标定边界与三层 VRU 交互，开源仓库 `siyingli99/Aether` 可直接作为社区闭环基准底座。

## 局限与阅读风险

- **静态环境要素尚未覆盖全**：论文明确指出当前版本尚未建模动态交通信号灯切换与雨雪/光照天气变化，因此暂无法评测闯红灯或恶劣天气鲁棒性。
- **响应式车流未建模换道且受限于原始车道**：背景 IDM 车流只沿原车道纵向响应、不主动变道超车，面对复杂汇入或加塞对抗场景仍显保守。
- **离轨保真半径终究有限**：即便经过 NVR 修复，实测保真半径也仍在 `2–3 m`（航向 `10°`）量级，且不同策略的 $\delta^\star$ 需要单独标定（如 Table `tab:trust` 中 TransFuser 与 GaussianFusion 未单独标定而沿用了 UniAD 的 `3 m`，GaussianFusion 有效可信步仅 `61%`）；对于需要大范围偏离原路线重构的场景，仍需结合生成式世界模型或程序化仿真。
- **LiDAR 外观略逊专精基线**：在反射强度和掉点预测两项外观指标上，AETHER（`.0626 / .966`）仍略逊于 30k 步专用优化的 SplatAD（`.0588 / .967`），且本次未检验强感知器对反射强度细微偏差的敏感性。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-01`）**：`arXiv:2611.37062v1` 正文与全部补充材料已公开；官方代码仓库 [siyingli99/Aether](https://github.com/siyingli99/Aether) 已核验在线包含核心包、配置、测试与工具脚本。
- **最小实验**：拉取 `siyingli99/Aether`，在 5–10 个 nuScenes 留出场景上分别对纯相机规划器（如 VAD 或 Latent TransFuser）与相机-LiDAR 融合规划器（GaussianFusion）独立标定 $\delta^\star$，对比“各自标定 $\delta^\star$”与“借用 UniAD 的 `3 m` 阈值”下可信有责碰撞率的变化，同时检查是否能把 NVR 模块无缝复用到现有 `HUGSIM` / `AlpaSim` 场景。
- **成功信号**：独立标定能明确区分策略真实控制失效与离轨感知失真，且在 `2–3 m` 半径内的有责碰撞复现一致、光流位移维持亚像素级。
- **停止/转向条件**：若将 AETHER 拓展到长时域变道或红绿灯路口评测时，由于缺少信号灯状态与他车换道模型导致超半数步骤落出 $\delta^\star$ 或陷入死锁，则应将 AETHER 定位于短中期（10–20 s）高保真近轨归因测试台，而把长时域交互交给程序化/世界模型仿真器。

### 来源与核验记录

- 依据版本：`arXiv:2611.37062v1`（2026-11-27 提交，2026-12-01 公告），核验日期 `2026-12-01`。
- 全文核验范围：完整 LaTeX 源码正文与补充材料（含 Eq. 1–6、`tab:camera`、`tab:lidar`、`tab:vru`、`tab:trust`、`tab:ablation`、`tab:supp_ground`、`tab:supp_pose`、`tab:supp_lidar6`、`tab:supp_paired`）；已逐张打开核验 `public/assets/papers/aether-gaussian-closed-loop-testbed-figure-1.png`（原 `figures/overview.pdf`）与 `figure-2.png`（原 `figures/loop.pdf`）；已核验 GitHub 仓库 [siyingli99/Aether](https://github.com/siyingli99/Aether) 目录结构在线可访问。
- 相关工作一手入口：OmniRe（ICLR 2025）、SplatAD（本站已有全文报告，CVPR 2025）、HUGSIM（IEEE TPAMI 2026，DOI `10.1109/TPAMI.2025.3647952`）、DecoupleGS（本站已有全文报告，ECCV 2026）、DIFIX3D+（CVPR 2025）、PGSR（IEEE TVCG 2025，DOI `10.1109/TVCG.2024.3494046`）。
- 未执行部分：本次未在本地 GPU 上重跑 OmniRe+LiDAR 联合重建、NVR 训练或 55 场景 656 组闭环评测。
