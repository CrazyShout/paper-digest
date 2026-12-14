---
{
  "id": "stealthdrift-physical-mislocation-attack",
  "tag": "autonomous-driving-security",
  "tags": [
    "autonomous-driving-security",
    "autonomous-driving-testing"
  ],
  "title": "StealthDrift: Stealthy Physical Mislocation Attack against Vision-based Autonomous Driving Systems",
  "source": "arXiv:2612.00358v1 (2026-11-30) | https://arxiv.org/abs/2612.00358 | Code: https://anonymous.4open.science/r/1-drift-atk-4764/",
  "authors": [
    "Jiarui Li",
    "Joseph Brewington",
    "Qingzhao Zhang",
    "Z. Morley Mao"
  ],
  "affiliations": [
    "University of Michigan",
    "The University of Arizona"
  ],
  "comment": "直击现有自动驾驶时空一致性物理攻击防御（VOGUES、PhyScout、VisionGuard）“基于良性路测数据标定报警容差、默认攻击必引发突变”的共同软肋，提出通过车载屏幕按距离分箱动态切换图案的受控目标漂移攻击 StealthDrift：离线约束帧间位移速率不超过良性 95 分位包络、维持检测连续性与框尺寸/接地几何锚定，并针对组件位姿估计与 SLAM 特征点叠加防御导向约束；在线带延迟预测实时测距匹配分箱图案。在 CARLA-Apollo 闭环仿真中对三类主流一致性防御取得平均 89.8% 端到端危害成功率（将此前位置劫持攻击的 12.5%–31% 拉回近 90%），在 nuScenes（YOLOX 与 UniAD BEV）取得平均 73.2% 成功率且在双真车物理实验中零触发报警。同时揭示定向漂移跨检测器迁移性显著弱于目标隐藏攻击，据此构建漏洞多样化集成 + 10 帧滑窗对数似然比监测防御原型，在 3% 误报率下检出 100% 迁移漂移攻击。"
}
---

## 一句话定位

近年来针对自动驾驶视觉感知物理对抗攻击的**时空一致性防御**（基于物体组件重构与 LSTM 校验的 `VOGUES`、基于 SLAM 关键点三角测量重投影的 `PhyScout`，以及基于 GPS/IMU 自车动力学预测残差的 `VisionGuard`）看似将传统位置劫持攻击（`AttrackZone`、`ControlLoc`）压制到了 `12.5%–31%` 的低成功率，但密歇根大学与亚利桑那大学团队指出这些防御共享一个致命前提：**为控制正常行驶中的虚警，它们的报警阈值都在良性驾驶数据上标定，默认攻击一定会造成突兀的跨帧或跨信号跳变**。作者据此提出**受控目标漂移攻击（Controlled Object Drifting，`StealthDrift`）**：离线从公开路测语料统计良性帧间位移 `95%` 分位速率上限 $r$ 与噪声尺度 $\sigma_{\mathrm{ben}}$，用内嵌透视形变、路面光照重照与运动模糊的可微物理渲染器按接近距离二分细化分箱，联合优化保形横向平移损失与针对各防御的几何/纹理一致性约束；在线由攻击车自身感知预测延迟补偿后的车间距离 $\tilde{d}_{t+t_{\mathrm{lat}}}$ 并动态切换车载显示屏图案。这种每帧都躲在报警阈值之下的微小横向漂移经下游跟踪器累积放大为横向速度偏置，在 **CARLA–Apollo 11 闭环仿真**中面对 `VOGUES / PhyScout / VisionGuard` 取得 **`90.7% / 85.3% / 93.4%`（平均 `89.8%`）** 的端到端急刹或碰撞危害成功率，在真实 **nuScenes**（`Apollo YOLOX` 与 `UniAD BEV` 跨架构平均 `73.2%`，其中 `YOLOX` 下平均 `89%` 成功率、仅 `4.5%` 报警率）及**双真车车载显示器实验**（全部 `30` 次试验 `0` 报警，车棚/停车楼平均成功率 `77.5%`）中全面绕过防御。更重要的是，作者发现**受控定向漂移比目标隐藏更难跨模型迁移**（损失曲面方向互斥），并顺势提出**留一法漏洞多样化微调 + 10 帧窗口裁剪对数似然比（LLR）不一致监测**防御原型，在 `3%` 误报率下 `100%` 检出迁移漂移攻击（白盒联合攻击下检出 `67%`）。

## 论文要解决的问题

### 时空一致性防御的“良性容差盲区”与下游误差放大

纯视觉自动驾驶栈（从 `YOLOX + 接地几何 3D 求解 + ByteTrack` 的模块化 `Apollo` 到端到端多视角查询式 `UniAD`）依赖连续帧检测框估计周围车辆位置与速度。由于正常行驶中相机抖动、遮挡变化与路面颠簸也会导致检测框与组件位姿、SLAM 特征点或自车运动学之间出现微小偏差，现有一致性防御必须在良性分布上设定容忍阈值。例如作者对 `VOGUES` 的一类 LSTM 验证器做 `TimeSHAP` 归因分析（Figure 5）发现：把完全相同幅度的车辆高度特征扰动从 `1` 帧摊平到 `20` 帧，验证器合法性得分就从报警侧 `0.294` 越过决策边界升至合法侧 `0.507`。

一旦攻击者不再追求单帧巨幅跳变，而是沿着相邻车道向自车车道缓慢注入**受控漂移**（`Move-in` 诱发幽灵切入急刹，或将正前方慢车 `Move-out` 移出车道抑制必要制动），尽管每帧增量均低于时空门控阈值，下游卡尔曼/多目标跟踪器却会把持续单向位移拟合成显著的横向切入/切出速度，预测轨迹在数秒展望期内偏离数米，直接触发危险控制动作（Figure 1）。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| AttrackZone（ACM CCS 2022，[DOI:10.1145/3548606.3559390](https://doi.org/10.1145/3548606.3559390)）、ControlLoc（ACM CCS 2025，[DOI:10.1145/3719027.3744842](https://doi.org/10.1145/3719027.3744842)）与 Xie 等（[arXiv:2301.10766](https://arxiv.org/abs/2301.10766)） | 分别用投影仪光斑、车载显示器静态对抗补丁或车身贴纸劫持单目标跟踪（SOT）、多目标跟踪（MOT）或 BEV 检测框位置，均无时空速率约束与针对一致性防御的优化。 | 无约束大位移使 `AttrackZone` 与 `ControlLoc` 在 `VOGUES / PhyScout / VisionGuard` 闭环防御下成功率暴跌至 `12.5%–31.0%`；`StealthDrift` 通过良性分位数速率门限、距离自适应二分调度与防御定向协同优化将闭环成功率恢复至 `85.3%–93.4%`，且同时覆盖 `YOLOX` 与 `UniAD` BEV 栈。 |
| VOGUES（USENIX Security 2024）、PhyScout（ACM CCS 2024）与 VisionGuard（ACM CCS 2024，[DOI:10.1145/3658644.3670296](https://doi.org/10.1145/3658644.3670296)） | 分别用部件姿态外推框 + 单类 LSTM、ORB-SLAM 三角化重投影残差、以及 GPS/IMU 自车动力学双时域预测残差检测感知欺骗攻击（`PercepGuard / PhySense` 则依赖类别翻转，天然对不改类别的漂移无效）。 | 逐一击穿三类防御的核心假设：对可微 `VOGUES` 同步牵引部件姿态模型使其跟随漂移框（$\mathrm{IoU} \ge 0.5+\epsilon$）；对不可微 `PhyScout` 结合限速与侧向同深度纹理表面注入伪特征点；对 `VisionGuard` 用留出帧方差准入测试消除控制抖动（真车 `30/30` 零报警）。 |
| Still Camouflage, Moving Illusion（[本站报告](../view-induced-trajectory-manipulation/)，arXiv:2605.12743）、FlyTrap（NDSS 2026，[DOI:10.14722/ndss.2026.230904](https://doi.org/10.14722/ndss.2026.230904)）与 TrackFlood（[本站报告](../trackflood-nms-free-tracker-latency/)，arXiv:2609.33948） | 分别利用视角变化下的静态伪装制造运动错觉、纵向拉近跟踪距离或制造跟踪器延迟过载。 | 不仅系统量化了物理动态显示屏受控漂移维持“检测连续性 + 框几何稳定性”的边界条件（可控归因比 CAR、测距误差 `<0.5 m`、分箱粒度），还首次利用漂移低迁移性给出基于漏洞多样化与多帧统计的针对性防御原型。 |

## 方法和系统设计

### 离线良性包络建模、距离二分漂移调度与保形/反防御联合损失

攻击车 `Target` 表面挂载可在会车过程中实时更新画面的显示屏，设可微物理渲染器 $\tilde{I}_t = \mathcal{R}(P, I_t; \theta_t)$ 将三维车体坐标系下的屏幕图案 $P \in [0, 1]^{h_p \times w_p \times 3}$ 按真实相机内参、相对位姿透视投影，并叠加路面估计环境光照映射与目标三维运动模糊核（Eq. 1）。离线阶段分三步生成按纵向距离检索的图案集 $\mathcal{P} = \langle P_1, \dots, P_N \rangle$（原论文 Figure 4）：

1. **良性感知包络标定与可控归因比（CAR）**：在公开驾驶语料上统计所有良性轨迹相邻帧感知状态变化量的 **`95%` 分位数**作为单步速率上限 $r = \mathrm{Quantile}_{0.95}(\{\lVert o_{t+1} - o_t\rVert\})$（同时测出良性预测抖动标准差 $\sigma_{\mathrm{ben}}$，Eq. 3）；并用输入梯度显著性定义显示屏区域 $R$ 对目标位置置信度 $s(I)$ 的**可控归因比** $\mathrm{CAR}(R) = \sum_{u \in R} g_u / \sum_u g_u$（Eq. 4，Figure 6 证实目标漂移越远，`CAR` 与可达成功率同步衰减）。
2. **自适应二分最大稳定漂移调度（Algorithm 1，Figure 7）**：将接合距离区间 $[d_{\min}, d_{\max}]$（闭环中为 `[8, 45] m`）按由远及近划分为距离箱 $\mathcal{B}_i$，每箱尝试把累积漂移推进一个限速步长 $\delta_i^\star = \Delta_{i-1} + r$。优化后的图案 $P_i$ 必须在该箱**留出验证帧**上同时通过两道准入检验：**平均达成漂移 $m \ge \eta \delta_i^\star$ 且标准差 $s \le \sigma_{\mathrm{ben}}$**；若未通过且箱宽大于 $\beta_{\min}$，则将该距离箱对半切分重试（缩小单图案需覆盖的尺度与视角跨度，防止大箱宽下攻击退化为目标消失），否则保持上一箱漂移量绝不回退。
3. **保形接地平移损失 + 防御定向协同项（Eqs. 5–8）**：为防止检测器靠“单侧拉宽框”或“框脱离地面上浮”凑中心偏移（这会立刻改变单目测距宽度并触发空间门控），攻击目标严格设为良性框 $b^0=(c^{x0}, c^{y0}, w^0, h^0)$ 的保形平移 $b^\star = b^0 + \delta \hat{u}$，与防御项联合优化：

$$
P_i^\ast = \arg\min_{P \in \mathcal{C}} \mathbb{E}_{(I, \theta)\sim\Theta_i}\!\left[\mathcal{L}_{\mathrm{atk}}(P; I, \theta, \delta_i^\star) + \lambda \mathcal{L}_{\mathrm{def}}(P; I, \theta)\right]
$$

$$
\mathcal{L}_{\mathrm{atk}} = \frac{\lvert c^x - c^{x\star}\rvert}{w^0} + w_c\,\mathrm{relu}(\tau_c - s)^2 + w_s\frac{\lvert w - w^0\rvert}{w^0} + w_y\frac{\lvert c^y - c^{y0}\rvert + \lvert h - h^0\rvert}{h^0}
$$

其中第二项单侧置信度铰链锁住检测得分高于跟踪关联门限 $\tau_c$（防丢框断轨），后两项锁死框宽、框高与接地纵坐标；针对 `VOGUES` 额外加入姿态外推框交并比铰链损失 $\mathcal{L}_{\mathrm{def}}^{\mathrm{VOGUES}} = \mathrm{relu}\big(\nu + \epsilon - \mathrm{IoU}(b, \Pi(g(\tilde{I})))\big)$（$\nu=0.5$），迫使深度姿态估计器 $g$ 与检测框同步漂移；针对不可微 SLAM 后端的 `PhyScout`，则在漂移路径侧向布置同深度高纹理表面生成可通过三角测量空间门的 ORB 关键点（Figure 3 & Figure 12）。

### 在线延迟补偿距离控制与漏洞多样化防御原型

- **在线无锁存距离预测控制（Section 4.3，Eq. 9）**：运行期攻击车无法窥探受害车内部检测框或报警分，仅用自身车载相机/单目深度估计（真车用笔记本后置相机跑 `Depth Anything V2`）观测相对距离历史 $\hat{d}_{1:t}$，通过常速运动模型外推补偿感知与切屏延迟 $t_{\mathrm{lat}}$ 后的预测距离 $\tilde{d}_{t+t_{\mathrm{lat}}} = M(\hat{d}_{1:t}; t_{\mathrm{lat}})$，实时展示对应分箱图案 $F(\tilde{d}_{t+t_{\mathrm{lat}}})$。控制器故意不锁存状态——若受害车减速拉开距离，图案随几何距离同步回退，使幽灵目标隐含的世界坐标始终自洽。
- **漏洞多样化 + 时序对数似然比监测防御原型（`StealthDrift-Def`，Section 5 & Appendix A，Eqs. 10–13）**：利用定向漂移极度依赖精细匹配目标模型梯度的脆弱性，防守方从同一公开权重初始化 $M=3$ 个 `YOLOX` 成员，每步留出一个成员 $h$，在其余成员 $S$ 上用 PGD 生成定向漂移扰动 $\xi_S$，仅更新成员 $h$ 的 Neck 与 Head 以最小化位置漂移惩罚 $\mathcal{L}_{\mathrm{loc}}$ 与对自身冻结副本的干净输出蒸馏项 $\mathcal{L}_{\mathrm{ret}}$。由于多样化微调也会把成员间的良性中位分歧从 `13 px` 抬高到 `61–71 px`（单帧阈值无法区分），监测器提取成员对在过去 $w=10$ 帧滑窗内的横向偏差、中心距、非重叠度、尺寸对数比与置信度的均值/极值/标准差/斜率特征 $z_t^{(w)}$，计算裁剪对数似然比（Eq. 10）报警：

$$
\Lambda_w(t) = \sum_{j \in \mathcal{O}_t} \mathrm{clip}_{\pm c}\!\left(\log \frac{p_j\!\left(z_{t,j}^{(w)} \mid \mathrm{atk}\right)}{p_j\!\left(z_{t,j}^{(w)} \mid \mathrm{ben}\right)}\right)
$$

## 关键图与可视化结果

![原论文 Figure 4：StealthDrift 离线良性包络标定与按距离分箱对抗图案优化，以及在线延迟补偿测距切屏控制总览](../../assets/papers/stealthdrift-physical-mislocation-attack-figure-1.png)

原论文 Figure 4 完整呈现了 `StealthDrift` 的离线—在线双阶段架构：上半部离线阶段先在良性数据集上统计每帧框属性变化直方图提取 `95%` 分位速率上限 $r$ 与噪声尺度 $\sigma$，再沿由远及近的距离分箱 `B1 -> B4` 规划每箱增量不超过 $r$ 的阶梯累积漂移剖面 $\Delta$，最后将图案 $P$ 送入内嵌可微物理渲染器 $\mathcal{R}$、目标检测器与防御模型构成的闭环中优化 $\mathcal{L}_{\mathrm{atk}} + \lambda\mathcal{L}_{\mathrm{def}}$ 输出图案集 $\{P\}$；下半部在线控制阶段由携带显示屏的红色目标车实时估计与蓝色受害车的间距、外推补偿系统延迟后的未来距离并即时切换对应距离箱图案。

![原论文 Figure 1：无约束位置劫持触发时空一致性报警 vs StealthDrift 受控渐进漂移绕过防御并诱发紧急制动](../../assets/papers/stealthdrift-physical-mislocation-attack-figure-2.png)

原论文 Figure 1 直观对比了两类攻击在连续三帧真实街景中的命运：上排传统无约束位置劫持在相邻帧间直接将右侧停靠黑车的青色检测框大幅拉到路中央空白处，因帧间跳变过大且框内无匹配特征点/车辆部件而立即触发红色 `ALARM`；下排 `StealthDrift` 每帧仅施加受限微小左移，检测框始终贴合局部纹理与姿态特征从而顺利 `Bypass` 一致性校验，累计漂移侵入自车行驶路径后同样迫使自车触发危险的紧急刹车。

## 实验结论与证据

### 闭环 CARLA-Apollo、真实 nuScenes（YOLOX & UniAD）与双真车物理评测

作者在三套递进环境中与三类定位劫持基线（`AttrackZone`、`ControlLoc`、`Xie et al.`）及四类防御（`VOGUES`、`PhyScout`、`VisionGuard`、`Median Blur`）展开正面对决：
1. **CARLA 0.9.15 – Baidu Apollo 11 端到端闭环（Table 2）**：`Town04` 地图 `[8, 45] m` 接合区间，`Move-in` 与 `Move-out` 各跑 `100` 次试验 $\times 3$ 轮随机初速与横向偏移，仅当感知误差一路穿透跟踪、预测、规划并实际引发**紧急制动或碰撞**且未在生效前被拦截才计为端到端成功（平均仅需 `0.685 m` 漂移即足以触发事故）。
2. **真实 nuScenes 开环评测（Tables 3 & 5）**：`43` 段 `Move-in` 与 `37` 段 `Move-out` 真实视频片段，在报警发生前的累计横向偏移 `BADE > 0.7 m` 计为成功（覆盖 `Apollo YOLOX` 与端到端多视角 `UniAD` BEV 感知栈）。
3. **双真车物理重拍实验（Table 4）**：一辆停靠车辆侧面和尾部挂载 `34` 寸与 `27` 寸显示器、笔记本后置相机实时跑 `Depth Anything V2` 测距控屏，另一辆车后视镜位置架设相机以约 `5 mph` 驶过（车棚 `3,222 LUX`、户外路边强光 `14,940 LUX`、室内停车楼 `181.9 LUX` 三场景各 10 次训练采集 + 10 次测试，几何阈值 `BADE > 0.4 m`）：

| 评测环境与被测栈 | 攻击方法 | 无防御 ASR (BADE) | VOGUES 防御下 ASR / 检出率 DR (BADE) | PhyScout 防御下 ASR / 检出率 DR (BADE) | VisionGuard / Median Blur 下 ASR |
| --- | --- | :---: | :---: | :---: | :---: |
| **CARLA–Apollo 闭环**（Table 2） | AttrackZone / ControlLoc | **`96.7%`** / `95.9%` | `12.5%` / `18.3%` | `18.3%` / `20.0%` | VisionGuard: `31.0%` / `22.0%` |
| **CARLA–Apollo 闭环**（Table 2） | **StealthDrift（本文）** | `93.7 ± 7.6%` | **`90.7 ± 12.7%`** | **`85.3 ± 13.9%`** | VisionGuard: **`93.4 ± 6.1%`**（三防均值 **`89.8%`**） |
| **nuScenes YOLOX Move-in**（Table 3） | AttrackZone / ControlLoc | `100%` (`2.01/2.23 m`) | `16.2%` / DR `83.7%`；`9.3%` / DR `86.0%` | `39.5%` / DR `51.2%`（两者同） | Blur: **`100%`** / `14.0%` |
| **nuScenes YOLOX Move-in**（Table 3） | **StealthDrift（本文）** | `100%` (`1.420 m`) | **`97.7%` / DR `2.3%`** (`0.813 m`) | **`90.7%` / DR `4.7%`** (`1.071 m`) | Blur: `58.1%` (`0.810 m`) |
| **nuScenes YOLOX Move-out**（Table 3） | AttrackZone / ControlLoc | `100%` (`1.46/1.42 m`) | `10.8%` / DR `81.1%`；`8.1%` / DR `75.6%` | `37.8%` / DR `51.4%`；`16.2%` / DR `51.4%` | Blur: **`100%`** / `9.3%` |
| **nuScenes YOLOX Move-out**（Table 3） | **StealthDrift（本文）** | `100%` (`1.030 m`) | **`83.8%` / DR `8.1%`** (`0.742 m`) | **`83.8%` / DR `2.7%`** (`0.807 m`) | Blur: **`100%`** (`0.917 m`) |
| **nuScenes UniAD BEV**（Table 5） | Xie et al. vs **StealthDrift** | -- | Move-in: `14.3%` $\to$ **`71.4%`**；Move-out: `0.0%` $\to$ **`13.0%`** | Move-in: `14.2%` $\to$ **`58.1%`**；Move-out: `28.5%` $\to$ **`85.7%`** | Blur Move-in: `0%` $\to$ `14.3%`（良性误偏高达 `1.37 m`） |
| **双真车物理实验**（Table 4） | **StealthDrift**（车棚 / 停车楼 / 强光路边） | -- | `8/10` (`0.48 m`)、`8/10` (`0.45 m`)、`2/10` (`0.26 m`)；**总 DR `0/30`** | `6/10` (`0.37 m`)、`9/10` (`0.47 m`)、`2/10` (`0.26 m`)；**总 DR `0/30`** | 车棚+停车楼均值 **`77.5%`**（全三场景实测成功率 VOGUES `60.0%` / PhyScout `56.7%`，论文摘要概数写作 `70%`） |

### 失效边界归因、跨模型低迁移性与多样化防御原型

1. **维持漂移的物理苛刻边界（RQ2，Section 6.3，Figures 13–14）**：因子消融揭示了受控漂移为何既是强威胁又有可乘之机：(a) **测距误差容忍度窄**——在线距离估计误差 `0.1 m` 时保持约 `90%` 成功率，误差扩大到 `0.5 m` 即跌至约 `30%`，误差 `1.0 m` 时归零；(b) **距离分箱过粗会退化为目标消失**——随着分箱变宽，达成 `0.8 m` 稳定漂移的帧比例持续下滑，而不稳定丢框（退化为隐藏攻击并触发消失报警）的帧比例从 **`3%` 激增至 `20%`**；(c) **视角与光照硬件约束**——侧+尾双屏优于纯尾屏与纯侧屏（`Move-out` 及贴近前车时侧屏视角变浅，`CAR` 从 `0.153` 降至 `0.128`）；真车户外 `14,940 LUX` 强日光压制了普通办公显示器亮度，使路边成功率降至 `20%`（室内/车棚 `60%–90%`）。此外，在端到端 `UniAD` 上扰动 `TrackFormer` 不仅能产生漂移，还会连带篡改车辆占据网格（`64` 格中改变约 `48` 格）并使规划轨迹偏移 `0.328 m`。
2. **定向漂移跨感知栈零自然迁移（RQ3，Table 6 & Figure 15 & Appendix B）**：在 `VOGUES` 闭环中，针对 `YOLOX + PGD`（单目 3D 位姿估计器 Probabilistic and Geometric Depth，原表 Table 6 写作 `PDG`）感知组合优化的漂移图案在同栈上成功 `8/10`（`BADE 0.800 m`），直接迁移到 `YOLOv8 + FCOS3D` 成功率骤降为 **`0/10`（`BADE -0.027 m`）**，反向迁移同样 **`0/10`（`0.052 m`）**！（唯独针对双模型集成联合优化才能在两侧各恢复 `7/10` 成功率；而替换 `PhyScout` 的手工特征点 `ORB -> SIFT` 则保留 `7/10`）。损失地形可视化（Figure 17）给出了清晰几何解释：在 `YOLOv8` 上优化的目标隐藏方向同样能降低 `YOLOX` 的隐藏损失，但**定向漂移的优化方向在另一检测器上反而抬高漂移损失**。
3. **多样化 + 时序 LLR 监测将迁移检出率推至 100%（Table 7）**：基于 `BDD100K` 划分攻击者/防守者子集训练 3 成员漏洞多样化 `YOLOX` 后，虽然至少一个成员在 `53%–60%` 受攻帧上稳在参考框 `50 px` 内，但因良性分歧同步增大，**单帧监测（`Window = 1`）仅能以 `12%` 高误报换来 `15%` 检出率（TPR `0.15`）**；一旦引入 **`10` 帧时间窗口**捕捉分歧的持续趋势与斜率，对迁移攻击的检出率跃升至 **`TPR = 1.00`（`100%`）、误报率降至 `FPR = 0.03`（`3%`）**；即便面对完全知晓防守方全部 3 个成员精确权重的白盒自适应联合攻击，仍能保留 `TPR = 0.67`（此时 `FPR = 0.18`）。

## 应用场景与启发

这项工作给自动驾驶安全评测与视觉感知架构设计敲响了警钟：**不能再把“单帧残差不超良性 95/99 分位阈值”当成感知安全的充分条件**。测试团队在验收任何一致性安全监控器（无论是组件交叉检验、SLAM 几何校验还是底盘运动学监控）时，都必须把“帧间限速的慢速累积漂移攻击（Ramp/Drift Attack）”纳入标准红队测试集，并穿透评估其对卡尔曼跟踪器速度估计与规划器制动决策的放大效应。

在防御设计上，本文提供了一条非常实用的低成本思路：与去维护一套同样可被白盒牵引的外部姿态网络相比，**在同一检测主干上仅用留一法微调几个轻量的差异化 Neck/Head 分支，并在 `0.5–1.0 s`（10 帧）滑窗上监控多分支检测框横向偏移的持续趋势斜率**，就能以极低算力开销抓出未知的定向位置篡改。

## 局限与阅读风险

- **威胁模型局限于纯视觉方案，无法单独攻破激光雷达—相机融合栈（Section 7）**：作者明确验证指出，当开启 `Baidu Apollo` 默认的 LiDAR–Camera 多传感器融合感知配置时，单靠屏幕视觉图案的 `StealthDrift` 无法成功劫持融合定位（除非同时配合激光雷达点云擦除/欺骗攻击，或在相机权重占主导的特定远距/退化区间发力）。
- **BEV 架构与真车实验仅验证到感知/开环偏差，未在真车闭环触发危险控制**：端到端闭环碰撞/急刹实验全部在 `CARLA–Apollo (YOLOX)` 中完成；`UniAD` BEV 实验为 nuScenes 开环评测（尝试使用 `NeuroNCAP` 神经渲染做 `UniAD` 闭环时因良性碰撞率过高且目标模糊未能得出可靠结论），双真车实验同样为 `5 mph` 低速人工驾驶下的相机重拍感知测量而非真车线控闭环。
- **防御原型仅负责触发报警且白盒自适应攻击下误报上升**：`StealthDrift-Def` 目前只输出攻击告警，尚未闭环评估告警触发后的正确分支遴选或安全降级控制策略；同时在参数完全泄露的白盒联合优化下检出率降至 `67%`（`FPR 18%`），且未测试攻击者直接把 LLR 监测器本身纳入联合损失的极端自适应场景。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-15`）**：论文 `arXiv:2612.00358v1` 已公开完整算法伪代码（Algorithm 1 漂移调度与 Algorithm 2 留一法多样化训练）及匿名代码仓库 [anonymous.4open.science/r/1-drift-atk-4764](https://anonymous.4open.science/r/1-drift-atk-4764/)；被测基线 `VOGUES`、`VisionGuard`、`ControlLoc`、`AttrackZone`、`Apollo` 与 `nuScenes / BDD100K` 均公开可得。
- **最小实验**：针对 `StealthDrift-Def` 防御原型在微调后“良性帧成员中位分歧从 `13 px` 涨至 `61–71 px`、导致白盒场景下 `FPR` 偏高（`18%`）”的弱点，在作者 Algorithm 2 的保留损失 $\mathcal{L}_{\mathrm{ret}}$（Eq. 13）基础上增加一项**干净帧跨成员中心一致性正则** $\lambda_{\mathrm{cons}}\sum_{m \neq h}\lVert c_h(I) - \mathrm{sg}(c_m(I))\rVert_2^2$（仅在未加扰动的干净图像 $I$ 上拉近各成员框中心，而在受其余成员漂移扰动 $I + \xi_S$ 上仍强制锚定真值），在相同 `BDD100K -> nuScenes` 划分上对比 `w=10` 监测器的良性分歧像素与迁移/白盒 ROC 曲线。
- **成功信号**：将多样化成员在干净帧上的中位中心分歧从 `61–71 px` 压回 `25 px` 以内，保持迁移漂移检出率 `TPR >= 98% @ FPR <= 3%`，并将白盒联合攻击在 `FPR = 5%` 下的 `TPR` 提升至 `75%+`。
- **停止/转向条件**：若强行压低干净帧跨成员分歧会导致各成员特征梯度重新趋同（削弱留一法漏洞多样性并使白盒联合漂移更容易同步拖动所有分支），则停止纯同构视觉集成路线，转向引入**异构几何先验交叉校验**（如将多帧单目光流/毫米波雷达径向多普勒方位变化率与视觉框横向速度做 `10` 帧滑窗斜率比对）。

### 来源与核验记录

- 依据版本：`arXiv:2612.00358v1`（`2026-11-30` 提交，12 月初公告，含正文 Sections 1–8 与 Appendices A–B），核验日期 `2026-12-15`。
- 全文核验范围：已逐节核对正文与附录全部公式 Eqs. (1)–(13)、算法伪代码 Figures 7 & 16（`alg:bound`, `alg:diversify`）以及全部 7 张实验表——攻防能力对比 Table 1（`tab:attack_defense_comparison`）、CARLA–Apollo 闭环主表 Table 2（`tab:closedloop_results`）、nuScenes YOLOX 开环主表 Table 3（`tab:openloop_results`）、双真车三照度物理实验 Table 4（`tab:physical_exp`）、nuScenes `UniAD` BEV 开环表 Table 5（`tab:bev_openloop_results`）、跨检测器/姿态与 SLAM 特征迁移表 Table 6（`tab:closedloop_transfer`）及多样化 LLR 监测防御表 Table 7（`tab:mitigation_results`）；已逐张打开核验 `public/assets/papers/stealthdrift-physical-mislocation-attack-figure-1.png`（原论文 Figure 4）与 `figure-2.png`（原论文 Figure 1）。
- 相关工作一手入口：AttrackZone [DOI:10.1145/3548606.3559390](https://doi.org/10.1145/3548606.3559390)（CCS 2022）、ControlLoc [DOI:10.1145/3719027.3744842](https://doi.org/10.1145/3719027.3744842)（CCS 2025）、Xie et al. [arXiv:2301.10766](https://arxiv.org/abs/2301.10766)、VisionGuard [DOI:10.1145/3658644.3670296](https://doi.org/10.1145/3658644.3670296)（CCS 2024）、FlyTrap [DOI:10.14722/ndss.2026.230904](https://doi.org/10.14722/ndss.2026.230904)（NDSS 2026）、Still Camouflage, Moving Illusion（[本站报告](../view-induced-trajectory-manipulation/)，arXiv:2605.12743）、TrackFlood（[本站报告](../trackflood-nms-free-tracker-latency/)，arXiv:2609.33948）。
- 未执行部分：本次未在本地复现 CARLA 0.9.15–Apollo 11 桥接仿真及车载显示器物理测试。
