---
{
  "id": "reins-agentic-autonomous-driving",
  "tag": "agentic-driving",
  "tags": [
    "agentic-driving",
    "end-to-end-autonomous-driving",
    "autonomous-driving-testing"
  ],
  "title": "Reins: Agentic Autonomous Driving",
  "source": "arXiv:2612.22840v1 (2026-12-14) | https://arxiv.org/abs/2612.22840 | Project: https://valeoai.github.io/Reins | Code: https://github.com/valeoai/Reins",
  "authors": [
    "Ellington Kirby",
    "Elias Ramzi",
    "Éloi Zablocki",
    "Monika Wysoczańska",
    "Amaia Cardiel",
    "Andrei Bursuc",
    "Alexandre Boulch"
  ],
  "affiliations": [
    "valeo.ai",
    "APTIKAL, LIG, Université Grenoble Alpes"
  ],
  "comment": "构建并完整开源面向通用前沿代码智能体的闭环驾驶评测框架 Reins：无需任何驾驶微调，智能体在隔离原生 CLI 沙盒中阅读含车身几何与控制器前视规则的操作手册、调用纯视觉感知工具（纯相机 TransFuser v6 BEV、Depth Pro 2、SAM 3）并自编 Python 脚本核验画面与碰撞间隙后直接提交轨迹。在 CARLA 暂停等待推理的决策质量评测中（Gemini 4 Neon 中位 41 s/决策），Reins w/ Gemini 4 Neon 在 Bench2Drive 220 条路线上以 94.52 DS / 83.18% SR 刷新纯相机表现，并在 Fail2Drive 长尾泛化路线上以 89.4 HM 超越所有含激光雷达的传感器策略（BridgeDrive 78.3、TFv6 74.8）；消融同时揭示三行底层控制器跟踪说明比升级至真值感知更能决定驾驶成败。"
}
---

## 一句话定位

以往语言模型上车要么经过特定驾驶数据集微调成小型 VLA（在未见过的长尾场景上退化严重），要么只充当冻结端到端规划器的高层开关与异常恢复裁判。`Reins` 将软件工程代码智能体的脚手架（harness）思想直接引入闭环驾驶：把未经任何驾驶微调的前沿通用智能体（`Gemini 4 Neon`、`GPT-6.2 Sol`、`Claude Opus 5.5`）运行在严格文件/网络隔离的原生命令行沙盒中，仅向其提供一份文字版**车辆操作手册（Operator Guide）**、纯相机感知工具（`TransFuser v6` 纯视觉 BEV 分割、`Depth Pro 2` 度量深度、`SAM 3` 开放词表分割）、车身包络间隙计算器与 Python 代码执行环境，由智能体自主放大查看相机原图、编写几何校验脚本并亲自提交每一段局部路径点、目标车速与推进步数（每条路线约 `20–40` 次决策）。在“仿真器冻结等待智能体思考”的 CARLA 0.9.15 离线闭环协议下，`Reins w/ Gemini 4 Neon`（8 路相机输入）在 **Bench2Drive** 全部 `220` 条路线上取得 **`94.52` Driving Score（DS）与 `83.18%` 成功率（SR）**，超越此前最高纯相机 VLA `MCL-VLA`（`92.59 DS`）及纯相机 `TFv6`（`91.60 DS`）；在 **Fail2Drive** 的 `100` 条长尾泛化路线上取得 **`89.4` 调和平均分（HM）**，成为全场唯一不发生分布外性能退化的方法（较同分布 `+1.4%`，而最强激光雷达方法 `BridgeDrive` 与 `TFv6` 分别下跌 `-16.0%` 与 `-18.4%` 至 `78.3` 与 `74.8`）。该评测剥离了推理延迟（单次决策耗时中位数 `7–41 s`，单路线消耗 `2.4M–18.4M` token），完整套件、提示词与操作手册均已开源。

## 论文要解决的问题

### 问题与假设

在 CARLA 闭环基准上，通过模仿特权专家训练的端到端网络（如 `TransFuser v6`、`BridgeDrive`）或微调视觉—语言—动作模型（如 `SimLingo`、`BLUE`、`MCL-VLA`）已能在常规高频高危场景（Bench2Drive）上拿到 `90+` 的驾驶分；但一旦进入训练分布罕见的长尾场景——例如 **Fail2Drive** 泛化集中横跨路面的“印有延伸道路照片的假墙画板”（Figure 1b，Route 1097）或走上斑马线的河马（Figure 4）——专用 BEV 分割与单目深度模型会把画板误判为畅通道面，而在固定驾驶数据上微调过的小基座 VLA 也因丧失通用世界常识导致 HM 普遍暴跌 `14.6%–23.1%`（Section 1–2.3，Table 2）。

作者提出并检验两项关于具身前沿智能体的核心假设：

- **“不懂自己的身体”比“看不清世界”更致命**：前沿大模型并不缺乏常规交通规则与罕见物体常识，真正阻碍它控车的是不知道自车几何尺寸（相机并非装在前保险杠上）以及底层 PID 控制器究竟如何读取路径点；如果不把车身与控制器特性讲清楚，哪怕直接喂给它仿真器无遮挡真值场景（Ground Truth），它照样会频繁撞车或半途刹停。
- **纯视觉感知工具 + 代码沙盒 + 原图交叉核验足以支撑零微调端到端控车**：只要赋予智能体编写 Python 几何测量脚本和随时调阅高分辨率相机原图的能力，智能体既能借助专用视觉工具弥补纯肉眼像素测距的误差，又能在专用工具面对分布外障碍（如假路画板、仅后视相机可见闪灯的救护车）失明时通过审视相机画面推翻错误工具输出。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| MCL-VLA（Cardiel et al.，2026，[arXiv:2612.17896](https://arxiv.org/abs/2612.17896)）与 SimLingo（Renz et al.，CVPR 2025，[DOI:10.1109/CVPR52734.2025.01120](https://doi.org/10.1109/CVPR52734.2025.01120)） | 基于中小规模预训练 VLM 在 CARLA 专家驾驶与语言对齐/多选轨迹数据上做监督微调，推理时单次前向从前视单相机直接输出路径点。 | 微调 VLA 受限于基座容量与训练场景分布，在 Fail2Drive 泛化集上 HM 分别下跌 `-14.6%`（`84.7 -> 72.3`）与 `-23.1%`（`80.9 -> 62.2`）；`Reins` 零微调调用云端前沿智能体并配合多相机（8 路）与代码工具，在 Fail2Drive 泛化集取得 `89.4 HM`（`+1.4%`），代价是离线暂停推理耗时高出两到三个数量级。 |
| LEAD / TransFuser v6（Nguyen et al.，CVPR 2026，[arXiv:2512.20563](https://arxiv.org/abs/2512.20563)）与 BridgeDrive（Liu et al.，ICLR 2026） | 通过消除专家—学生观测不对称或扩散桥策略训练专用传感器到轨迹网络（主配置含相机 + 激光雷达 ± 毫米波雷达，另有 6 相机纯视觉 TFv6）。 | `Reins` 的 `BEV` 配置仅借用纯相机 `TFv6` 的冻结感知头输出 3D 框、车道线与红绿灯（弃用其规划器）；在 Bench2Drive 上 `Reins + Gemini 4 Neon`（`94.52 DS`）反超同源纯相机 `TFv6` 自驾（`91.60 DS`），在 Fail2Drive 泛化集上更以纯视觉反超含激光雷达的 `TFv6`（`74.8 HM`）与 `BridgeDrive`（`78.3 HM`）。 |
| AutoAgent0（[本站报告](../autoagent0-runtime-recovery/)，arXiv:2610.18866）与 ROSE-Drive（[本站报告](../rose-drive-runtime-orchestration-evolution/)，arXiv:2611.30438） | 保留冻结端到端策略作为默认驾驶员，仅在候选轨迹被规则拒绝或触发特定语义场景时唤醒 VLM 选择预定义恢复动作或三通道技能契约。 | 二者的连续轨迹仍由底层已训练策略或固定技能生成器承担；`Reins` 彻底移除底层学习型驾驶策略（测试用的 `drive` 接口在所有正式评测中均禁用，Appendix A.2），每一拍的轨迹坐标、目标车速与持续步数全部由前沿智能体自主计算并给出书面理由。 |
| Comfortably Stuck（[本站报告](../comfortably-stuck-bench2drive-protocol/)）与 Fail2Drive（Gerstenecker et al.，IROS 2026，[DOI:10.1109/iros61738.2026.11777025](https://doi.org/10.1109/iros61738.2026.11777025)） | 剖析 CARLA Bench2Drive 短路线评分盲区，或通过 `100` 对同分布/长尾配对路线（动物横穿、伪装障碍、异常交通设施）量化闭环泛化压降。 | `Reins` 完全沿用两套官方排行榜计分器不做删改，并在 Appendix A.7 主动补测了官方 DS 未惩罚的**车道内横向摆动（Sway）**，诚实揭示智能体虽拿高分但轨迹平顺度（`35–48 cm`）仍逊于规则脚本（`22 cm`）。 |

## 方法和系统设计

### 输入输出与流程

`Reins` 通过一个名为 `probe daemon` 的 CARLA 排行榜插件，将 `20 Hz`（每 tick 为 `0.05 s`）同步运行的仿真器暴露为一套极简 JSON 文本命令协议（Section 3.1–3.4，Figure 2 & Appendix A.2）：

- **停表思考与单往返突发执行循环（Driving Loop，Section 3.1）**：每当没有推进时间的指令在执行时，守护进程就将整个 CARLA 世界完全冻结；智能体的思考、读图和跑脚本不消耗仿真时钟，只有其主动下令行驶的 tick 才计入路线超时预算（Bench2Drive 上限 `4,000 ticks = 200 s`，阻塞 `60 s` 判败；Fail2Drive 基础 `300 s` 随推进延展，阻塞 `180 s` 判败，Table 5）。智能体首步调用 `percept` 获取自车状态（车速表、IMU、带约 `0.5 m` 噪声的 GNSS 位姿估计）、自车坐标系 `(fwd, left)` 下的稀疏导航路径点与下一转向指令，以及各路相机最新图像的文件路径；随后调用核心动作原语 `apply_plan(waypoints, target_speed, ticks, percept=true, why="...")`，由底层 PID 控制器在指定突发长度 `ticks` 内跟踪该世界锚定路径，跑完后自动暂停并在同一条返回消息中附带执行结果与下一帧观测。每次控制命令都**强制要求填写 `why` 书面决策依据**，否则守护进程拒绝执行（返回 `ok: false`）。
- **四级可插拔感知阶梯（Perception Ladder，Section 3.3）**：保持控制循环与操作手册完全不变，仅切换智能体可调用的感知源：
  - `CAM`（纯原图）：仅 4 路 RGB 相机（前、后、左、右）+ 自车传感器与稀疏导航点，完全靠视觉读图与小孔成像公式测距。
  - `DEPSEG`（通用视觉基础模型）：在本地 `127.0.0.1:8898` 挂载仅看相机图的 `Depth Pro 2`（单目度量深度图）与 `SAM 3`（开放词表文本提示实例分割掩码）。
  - `BEV`（主实验传感器赛道配置）：接入纯相机版 `TransFuser v6` 的冻结感知输出（由其自带 6 相机环加上智能体前后共 **8 路相机**驱动），通过 `lib/scene.py` 提供道路参与者 3D 框、车道线与红绿灯状态及俯视渲染图 `scene.render`，但完全不调用 `TFv6` 的规划头。
  - `GT`（特权参考上界）：直接读取仿真器无遮挡真值目标、车道、信号灯，并额外附赠计分器判定规则、前方 `150 m` 场景预告、控制器轨迹预测器 `predict`/`plan_check` 与实时得分。
- **操作手册与私有代码沙盒（Section 3.2 & 3.4，Appendix A.2）**：每条路线都在空工作目录下启动一个全新的无头官方 CLI 智能体实例（`Claude Code`、`Codex` 或 `Antigravity`），跨路线零记忆且严禁访问路线定义、计分日志或外网。智能体仅靠阅读约 `6,252` 词的 `Operator Guide`（含坐标系与车身尺寸、PID 前视跟踪规律、源自 PDM-Lite 的“五问定速法”与救护车/红绿灯实操经验），并在受限 Python 沙盒（支持 `numpy`、`cv2`，超时 `120 s`）中自行编写图像局部裁剪放大（`zoom`）、像素反投影测距、跨帧闭合速度推算或碰撞间隙检查（`clearance`）脚本辅助决策。

### 关键公式与直觉

论文正文未设编号训练损失公式（零训练框架），但在 Section 3.2 与附录操作手册（Appendix A.1、A.2 Sections 5.1/6a/7/8 及 A.7）中给出了决定具身智能体成败的三组核心几何控制与评测定量关系：

**底层 PID 前视追踪机理与三行路径点铁律（Section 3.2 & Appendix A.2 Section 7）**：底层横向控制器并非拟合整条长轨迹，而是在每个 tick 从距自车最近的路径点出发沿折线向前走前视距离 $L(v)$（随车速 $v$ 单调增长：$1\text{ m/s}$ 时约 $2.9\text{ m}$，$3\text{ m/s}$ 时 $4.8\text{ m}$，$6\text{ m/s}$ 时 $7.8\text{ m}$，高于 $8.8\text{ m/s}$ 封顶于 $10.5\text{ m}$），**仅朝这唯一插值点打方向盘**；一旦路径终点落到车后或距自车不足 $1.5\text{ m}$，便触发 `plan_done` 在剩余 tick 内强制全力刹车（且自动变速箱在 $5.0\text{--}6.7\text{ m/s}$ 区间会频繁换挡顿挫，被控制器自动吸附至 $4.9$ 或 $6.8\text{ m/s}$）。因此当智能体提交目标车速 $v_{\mathrm{target}}$ 与持续步数 $T$（每步 $\Delta t = 0.05\text{ s}$）时，前 $10\text{ m}$ 内路径点间距必须保持 $\Delta s \in [2, 3]\text{ m}$（避免折线切弯和反向折返损耗前视距），且轨迹总延伸长度 $d_{\mathrm{reach}}$ 必须满足：

$$
d_{\mathrm{reach}} \approx v_{\mathrm{target}} \cdot T \cdot 0.05 + 10\text{ m}
$$

Table 3 消融证实，仅仅把上述路径点间距与延伸长度浓缩成**三行文字**告诉智能体，就能让原本在真值场景下只有 `55.0 DS` 的智能体直接跃升至 **`92.7 DS`**。

**非质点车身偏移与扫掠矩形包络间隙（Appendix A.2 Section 5.1 & Section 8）**：所有自车坐标系读数均以车辆中心为原点，但测试车辆实体向车头延伸 $2.44\text{ m}$、向车尾延伸 $2.45\text{ m}$、向左右各宽 $0.92\text{ m}$，且前视相机 `CAM_FRONT` 安装在中心后方 $1.5\text{ m}$ 处（距前保险杠约 $3.94\text{ m}$）。因此小孔成像沿光轴测得的距离 $z \approx f_y H / h$（$f_y$ 为像素焦距，$H$ 与 $h$ 为目标真实高度与像素高度）若只剩 $4\text{ m}$，前保险杠实际已经撞上目标。守护进程提供的 `clearance` 工具把智能体自行估计的障碍点集 $\mathcal{P}_{\mathrm{obs}}$ 与沿候选轨迹位姿 $(\mathbf{p}(\tau), \psi(\tau))$ 旋转的完整车身矩形 $\mathcal{B}_{\mathrm{ego}} = [-2.45, 2.44] \times [-0.92, 0.92]\text{ m}$ 做扫掠求距：

$$
c_{\min} = \min_{\tau \in [0, T]} \min_{\mathbf{q} \in \mathcal{P}_{\mathrm{obs}}} \operatorname{dist}_{\pm}\!\big(\mathcal{B}_{\mathrm{ego}}(\mathbf{p}(\tau), \psi(\tau)),\, \mathbf{q}\big)
$$

当带符号距离 $c_{\min} < 0$ 时即报警车身（包括转弯内轮差与车尾摆动角）将扫过障碍物。配合“五问定速法”（Q1 路口 `30 m` 慢行区限速 `7 m/s`、Q2 跟车距离 `< 4 m + 0.25 v` 匹配前车速、Q3 红黄灯或未满 `1.5 s` `< 0.1 m/s` 停牌线前停稳、Q4 未来 `2 s` 路径冲突立即刹停、Q5 车道被堵且对向 `64 m` 净空时最高 `11 m/s` 借道绕行），把模糊的连续车速选择转化为可审计的顺序规则。

**闭环计分准则与车道内横向摆动指标（Appendix A.1 & Appendix A.7）**：单路线得分由车道内完成率 $\mathrm{RC}_r \in [0, 100]$ 连乘每次违规折扣系数 $p_e$（撞行人 `0.5`、撞车 `0.6`、撞设施 `0.65`、闯红灯/未避让救护车/场景超时 `0.7`、闯停牌 `0.8`），Fail2Drive 进一步对平均 `DS` 与零违规成功率 `SR`（百分制）取调和平均 `HM`；为弥补 `DS` 对走线蛇行画龙不敏感的缺陷，作者额外在车速 $> 3\text{ m/s}$ 路段定义 `1 s` 与 `6 s` 平滑轨迹间的均方根横向摆动 `Sway`：

$$
\mathrm{DS} = \frac{1}{N_{\mathrm{route}}} \sum_{r=1}^{N_{\mathrm{route}}} \mathrm{RC}_r \prod_{e \in \mathcal{E}_r} p_e, \qquad \mathrm{HM} = \frac{2 \cdot \mathrm{DS} \cdot \mathrm{SR}}{\mathrm{DS} + \mathrm{SR}}, \qquad \mathrm{Sway} = \sqrt{\frac{1}{\lvert \mathcal{T}_{>3} \rvert} \sum_{t \in \mathcal{T}_{>3}} \left\lVert \bar{\mathbf{x}}_{1\mathrm{s}}(t) - \bar{\mathbf{x}}_{6\mathrm{s}}(t) \right\rVert_2^2}
$$

### 训练与推理

- **零参数微调与云端专有 API 推理**：所有被测大模型（`Gemini 4 Neon`、`GPT-6.2 Sol`、`Claude Opus 5.5`、`Claude Sonnet 5`、`Claude Haiku 5.5`）均通过各厂商云端 API 原样调用，无任何驾驶样本微调或跨路线强化学习。`BEV` 与 `DEPSEG` 工具使用的是冻结的公开预训练权重（纯相机 `TransFuser v6`、`Depth Pro 2`、`SAM 3`）。
- **传感器赛道与特权赛道的严格信息隔离（Section 3.3–3.4）**：在汇报主表（Table 1–2）的 `SENSORS` 赛道上，守护进程硬性拦截 `get_score`、`stop_on_collision`、真值障碍位置以及 `predict`/`plan_check` 等特权命令，智能体既看不到实时扣分也收不到碰撞通知（只能从非预期纵向负加速度尖峰自行推断是否发生擦碰）。需要注意，由于直接复用了厂商通用代码 CLI 脚手架，历史回合的所有旧图像与工具输出一直堆留在上下文中，导致 **`96.5%–98.2%` 的消耗 token 都是在重复重读缓存历史**（Appendix A.7）。

## 关键图与可视化结果

![原论文 Figure 2：Reins 闭环智能体驾驶循环概览（多传感器观测、多工具与代码沙盒交叉核验、可变步长突发轨迹执行）](../../assets/papers/reins-agentic-autonomous-driving-figure-1.png)

原论文 Figure 2 从左至右展示了单次闭环决策的数据与控制流：左侧 `Sensors` 输入多路相机画面（图中前视相机出现横穿路口的河马）、车速/IMU/GNSS 状态与红色稀疏路线点；中间黄色虚线框 `REINS` 内，智能体按需拉取上方四类视觉证据并做交叉比对——注意图中特意标出的红绿冲突标签：针对训练分布外动物，CARLA 专用 `BEV segm.` 误报红色 `✗ lane clear`（车道净空），但智能体通过 `Camera zoom` 放大确认绿色 `✓ a hippo`，并调用通用视觉工具 `Open voc. segm.`（`✓ animal`）与 `Depth`（`✓ 9 m ahead`），同时联动下方 `Python sandbox`（融合掩码与深度反推 3D 位置）、`Operator guide`（核对 `Q4: conflict in 2 s?`）和 `Clearance`（计算到车身外廓的真实净距）；右侧 `Act` 输出带自然语言理由的制动指令 `apply_plan(brake, 10)`，下方时间条清晰标出“仿真器暂停等待智能体思考（`thinks`）$\to$ 连续推进智能体自选的 `10` 个 tick $\to$ 再次暂停进入下一轮观测（每条路线约 `20–40` 次决策）”的非实时评测机制。

![原论文 Figure 4：Fail2Drive 长尾泛化路线上 GPT-6.2 Sol 在路口识别并礼让河马完整横穿的四帧连续决策过程](../../assets/papers/reins-agentic-autonomous-driving-figure-2.png)

原论文 Figure 4 展示了 `GPT-6.2 Sol` 在 Fail2Drive 泛化路线上取得 `97 DS` 的连续四步闭环决策与原始日志摘要：在 `t = 26.1 s`（右上蓝标 `continue`），智能体在远端路缘石提前发现河马，预判其可能走向斑马线，选择低速继续右转并缩短观察间隔；仅 `0.8 s` 后的 `t = 26.9 s`（红标 `brake`），观察到河马迈下左侧路缘进入斑马线朝自车车道移动，立即下令刹停并声明等待其整个躯干离开；在 `t = 28.9 s`（红标 `hold`），尽管河马头部已抵达右侧路缘，智能体准确识别出其后半身仍占据行驶车道，保持制动不抢行；直至 `t = 30.9 s`（蓝标 `resume`），联合前视与右侧视相机确认河马彻底离开路面后，才以 `4 m/s` 恢复行驶并贴黄线右侧入道。该样例直观体现了前沿智能体跨视角时空推理与语义常识对专用感知盲区的兜底作用（作为定性个例，整体泛化能力需结合下表全部 `100` 对路线的统计结果判断）。

## 实验结论与证据

### 设置与指标

- **双闭环基准与开发子集（Section 4.1 & Appendix A.1）**：全部实验基于 CARLA 0.9.15 官方计分器（背景交通由固定随机种子的 Traffic Manager 控制，偏离路线 `> 30 m` 终止）。**Bench2Drive** 含 `220` 条短路线（覆盖 `44` 类安全关键场景 $\times 5$ 条），报告平均驾驶分 `DS` 与成功率 `SR (%)`；**Fail2Drive** 在大地图 Town13 的定制版 CARLA 上构建 `100` 对同分布（In-distribution）与长尾泛化（Generalization，替换动物、伪装墙、异常障碍等 `17` 类场景）配对路线，额外报告 `DS` 与 `SR` 的调和平均 `HM` 及泛化相对同分布的变化百分比 $\Delta$（注意 Fail2Drive 中车速过慢会扣减 `DS`）。消融实验在 Bench2Drive 的 `10` 条路线开发集 **dev10** 上进行（除特别标注外均为每路线单次运行）。
- **主实验相机配置差异说明**：主表（Table 1 & Table 2）中 `Reins` 启用 `BEV` 工具配置，每步输入 **8 路相机**（智能体自身前后 2 路 + `TFv6` 感知环视 6 路），而对比的纯图像端到端/VLA 基线多为 **1 路前视相机**（如 `SimLingo`、`BLUE`、`FIVE-VLA`、`MCL-VLA`）或 **6 路环视相机**（如 `UniAD`、`ORION`、纯相机 `TFv6`）。

### 主要结果与比较

| 评测设置与原表位置 | 方法/配置（传感器） | 关键指标及单位 | 比较条件与边界 |
| --- | --- | ---: | --- |
| Bench2Drive 220 路线闭环（Table 1） | PDM-Lite（特权真值）/ BridgeDrive（1Cam+LiDAR）/ TFv6（1Cam+LiDAR+Radar） | DS：`97.02` / `96.34` / `95.20`；SR：`92.27%` / `89.25%` / `86.80%` | 特权规则专家与含激光雷达/雷达的模仿学习上界参考 |
| Bench2Drive 220 路线纯图像赛道（Table 1） | SimLingo（1Cam）/ BLUE（1Cam）/ TFv6 纯相机（6Cam）/ MCL-VLA（1Cam） | DS：`85.07` / `90.58` / `91.60` / `92.59`；SR：`67.27%` / `76.18%` / `--` / `80.76%` | CARLA 专用训练端到端与微调 VLA 最强纯相机基线 |
| Bench2Drive 220 路线纯图像赛道（Table 1） | **Reins w/ Opus 5.5 / GPT-6.2 Sol / Gemini 4 Neon**（均为 8Cam + `BEV` 工具） | DS：`82.94` / `87.10` / **`94.52`**；SR：`56.36%` / `69.55%` / **`83.18%`** | 零驾驶微调；Gemini 4 Neon 较 MCL-VLA 提升 **`+1.93 DS / +2.42 pp SR`**，较同感知源纯相机 TFv6 高 **`+2.92 DS`** |
| Fail2Drive 100 对路线：同分布 $\to$ 泛化集（Table 2） | TFv6（Cam+LiDAR）/ BridgeDrive（Cam+LiDAR） | 同分布 HM：`91.7` / `93.3` $\to$ 泛化 HM：`74.8`（`-18.4%`）/ `78.3`（`-16.0%`） | 含激光雷达的最强学习策略在分布外均下跌超 `16%` |
| Fail2Drive 100 对路线：同分布 $\to$ 泛化集（Table 2） | SimLingo（1Cam）/ BLUE（1Cam）/ FIVE-VLA（1Cam）/ MCL-VLA（1Cam） | 同分布 HM：`80.9` / `84.8` / `84.8` / `84.7` $\to$ 泛化 HM：`62.2`（`-23.1%`）/ `65.6`（`-22.7%`）/ `71.9`（`-15.3%`）/ `72.3`（`-14.6%`） | 专用微调 VLA 在长尾泛化集上 SR 普遍跌至 `55.0%–67.0%` |
| Fail2Drive 100 对路线：同分布 $\to$ 泛化集（Table 2） | **Reins w/ Opus 5.5 / GPT-6.2 Sol / Gemini 4 Neon**（8Cam + `BEV` 工具） | 同分布 HM：`76.5` / `79.2` / **`88.2`** $\to$ 泛化 HM：`73.3`（`-4.2%`）/ `72.3`（`-8.8%`）/ **`89.4`**（**`+1.4%`**，泛化 DS **`86.9`**、SR **`92.0%`**） | Gemini 4 Neon 泛化 HM 领先最强含激光雷达方法 BridgeDrive **`+11.1`**、领先最强 VLA **`+17.1`**，仅次于特权真值 PDM-Lite（`94.6`） |
| dev10 操作手册逐项消融（Table 3，GPT-6.2 Sol） | 仅命令列表 vs `+ 三行路径点规则` vs `+ 完整控制说明` vs `完整手册` | `CAM` DS：`59.3 -> 79.0 -> 86.0 -> 79.8`；`GT` 真值 DS：`55.0 -> 92.7 -> 95.3 -> 99.7` | 无控制器说明时给真值（`55.0`）反而不如给手册看纯相机（`79.8`）；仅加交通五问无增益（`59.3 / 53.3`） |
| dev10 模型规模、耗时与开销对比（Table 4，`DEPSEG`） | Sol vs **Gemini 4 Neon** vs Opus 5.5 vs Sonnet 5 vs Haiku 5.5 | DS：`84.9` vs **`96.4`** vs `81.4` vs `44.5` vs `38.8`；单步耗时：`7 s` vs `41 s` vs `19 s` vs `15 s` vs `9 s`；每路线 Token：`2.4M` vs `15.5M` vs `18.4M` vs `11.2M` vs `9.0M` | 中小模型极少自编测量脚本（`0.1–0.3` vs `0.9–1.1` 次/决策），分数跌破 `45 DS` |

### 消融与证据边界

- **具身知识 vs 感知阶梯 vs 规则脚本的因果拆解（Table 3, Figure 5, Table 10 & Appendix A.8）**：
  - 一旦补齐操作手册，三个前沿模型在特权真值 `GT` 下于 dev10 均接近满分（`Sol 97.6`、`Gemini 100.0`、`Opus 100.0` DS，Table 10），证明在暂停思考条件下，交通博弈与路径规划本身已不是前沿模型的瓶颈，**从像素提取精确三维状态才是主要失分源**（退回无工具纯相机 `CAM` 时分别降至 `79.8 / 91.7 / 85.8 DS`）。
  - 但“好感知工具 + 操作手册”本身并不能脱离大模型推理独立开车：作者用同一套 `BEV` 工具和完全相同的“五问定速法 + 统计突发参数”编写并经 5 轮调优的无大模型规则驾驶员（`Scripted driver`，Appendix A.8.1），在 dev10 上最高仅得 **`61.8 DS`**（远低于同感知下的 `Sol 92.6` 与 `Gemini 95.0`），其主要死穴在于不会像智能体那样跨两次观测自己算闭合车速并把握借道绕障或无保护汇入的时间窗。
  - 注意 `dev10` 样本量很小（仅 `10` 条路线、单次运行）：如 `CAM` 下 `Sol + control (full)` 得 `86.0 DS` 高于完整手册 `79.8 DS`，以及 `Opus 5.5` 加感知工具后从 `85.8` 微降至 `81.4–82.5 DS`，作者在正文明确指出这些几分之内的波动处于 `10` 条路线单次尝试的随机噪声范围内，不能过度解读。
- **意外的“盲驾（Blind Gemini）”消融揭示了像素与代码的互补价值（Appendix A.5，Table 11 & Figure 6）**：首轮实验中因沙盒权限拦截了 Gemini 的文件读取器，导致 `Gemini 4 Neon` 在完全看不到任何相机图像、且缺失手册第 5–9 节的情况下跑完了全部基准——它竟然靠自己写 Python 脚本把 `BEV` 3D 框渲染成 `2 m/行 × 1 m/列` 的 **ASCII 字符俯视地图**（在 Bench2Drive 220 条路线上盲驾拿到 **`87.8 DS / 67.3% SR`**，在 dev10 `DEPSEG` 上从零手写反投影管线拿到 **`93.5 DS`**）。修复读图权限（`Sighted`）后，Bench2Drive 进一步升至 `94.5 DS / 83.2% SR`（`+6.7 DS / +15.9 pp SR`），而在 Fail2Drive 泛化集上增幅高达 **`+10.2 DS / +19.0 pp SR`**（`76.7 -> 86.9 DS`、`73.0% -> 92.0% SR`），精准量化了“亲眼看相机像素”对识别超出 `BEV` 封闭类别的长尾障碍与闪烁警灯的决定性贡献。
- **违规分布、横向画龙与高昂计算账单（Table 6, Table 8, Table 12 & Table 13）**：在 220 条 Bench2Drive 路线上，`Gemini 4 Neon` 路线未完成率为 **`0.0%`**、闯停牌与未让救护车均为 **`0.0%`**，车辆碰撞率 `7.7%`（不到 `Sol 17.7%` 与 `Opus 18.2%` 的一半），最常见扣分项是短暂压出路线车道（`9.1%`）；但在速度 `> 3 m/s` 时，`Sol` 与 `Gemini` 的轨迹横向摆动 `Sway` 达 `35–48 cm`（规则脚本仅 `22 cm`），因为每次重新规划的起点连线存在轻微跳变。时间成本上，跑完 Bench2Drive 单条短路线，`Sol`、`Opus 5.5` 与 `Gemini 4 Neon` 墙钟耗时中位数分别达 **`5.7`、`12.2` 与 `19.5` 分钟**。

## 应用场景与启发

`Reins` 当然不是让人明天把云端 `41 s/步` 的代码智能体直接搬上实车方向盘，它真正切中行业痛点的落地路径有三条：

- **低成本长尾场景自动标注、接管示范合成与在车小模型冷启动教师**：正如作者在 Section 6 所指出的，当车载实时端到端模型在路测日志或高保真重放仿真中遇到罕见施工改道、异形障碍物、特种车辆而失效时，无需人工逐帧标注轨迹，可在后台离线开启 `Reins` 停表模式让前沿智能体结合多相机原图、通用分割测距与代码校验生成高通过率轨迹及结构化因果解释（`why` 字段含 Q1–Q5 显式判定），直接转化为车载 VLA 的高质量长尾后训练监督数据。
- **任何具身智能体脚手架都应优先写好“身体与执行器说明书”**：Table 3 与 Table 12（精简手册用不到三分之一字数 `1,988` 词即省去 `39%` 输入 token 并复现完整手册表现，且仅靠新增 `165` 词具体规程就把救护车礼让率从 `0/6` 拉到 `4/6`）给出了一条极具普适性的工程经验——给具身大模型灌输空泛的安全驾驶口号毫无作用，真正立竿见影的是把**传感器安装偏移、车体包络半长、底层控制器前视距离随速度的变化曲线以及特定罕见事件的动作检查单**定量写进系统提示。
- **慢速智能体监督 + 快速车载策略的异步双层架构探索**：在 `Reins` 已实现的测试接口（Appendix A.2 Section 8a `drive` 命令）中，前沿智能体还可以退居监督席，按车载 VLA（如 `SimLingo`）受训的受控短语库下发高层语义指令。结合类似本站收录的 [GlanceDrive](../glancedrive-realtime-driving-vla/) 真实时间延迟协议，评估“快策略兜底实时控制 + 慢智能体异步介入陌生场景”是极具价值的下一步方向。

## 局限与阅读风险

- **“仿真冻结等待思考”完全剥离了实时推理延迟风险**：与 [GlanceDrive](../glancedrive-realtime-driving-vla/) 所揭示的“721 ms 延迟即可令 10B VLA 闭环崩塌”形成鲜明对照，`Reins` 在智能体长达 `7–41 s` 的单次思考与脚本运行期间将 CARLA 世界彻底定格。因此本文证明的是**前沿模型在静态切片序列上的闭环决策上限**，绝不能等同于可实时上车的闭环控制能力。
- **多视角相机数量与预训练 CARLA 感知工具的不对称优势**：在主表 Table 1 与 Table 2 中，`Reins` 使用了 **8 路相机**并调用了在同一仿真器生态（CARLA）上训练过的纯相机 `TransFuser v6` 感知头（`BEV` 配置）。尽管 Fail2Drive 证明智能体能在 `TFv6` 感知失效的长尾障碍上靠读原图逆转胜局，但在常规同分布路线上，与仅使用 **1 路前视相机**且无外部三维检测工具的轻量级 VLA（如 `MCL-VLA`、`BLUE`）直接比较 DS 时，读者须计入视野覆盖度（含后视救护车视野）与领域内 BEV 工具带来的收益（纯相机无工具 `CAM` 版在全量 220 条路线上的分数未单独列出，仅在 `dev10` 上测得 `Gemini 91.7` vs `BEV 95.0 DS`）。
- **专有黑盒云端模型不可控与高 Token 冗余**：最强结果高度依赖闭源 API 模型（`Gemini 4 Neon`、`GPT-6.2 Sol`、`Claude Opus 5.5`），模型版本迭代或下线会影响精确复现；同时原生厂商 CLI 脚手架缺乏针对驾驶流的滑动窗口上下文裁剪，造成 `96.5%–98.2%` 的历史重读冗余与单路线千万级 token 账单，且智能体分步重规划导致的车道内横向摆动（`47–48 cm`）尚不满足乘用车乘坐舒适度要求。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-19`）**：论文 `arXiv:2612.22840v1`、项目主页 [valeoai.github.io/Reins](https://valeoai.github.io/Reins) 与官方代码仓库 [github.com/valeoai/Reins](https://github.com/valeoai/Reins) 均已公开可访问，仓库内已完整包含 `reins/`（守护进程、客户端与代码沙盒执行器）、`prompts/`、`OPERATOR_GUIDE.md`、`benchmark/`、`patches/` 与 `tools/`；底层评测环境 CARLA 0.9.15、Bench2Drive、Fail2Drive 以及视觉工具（TransFuser v6 / LEAD、Depth Pro 2、SAM 3）亦公开可用，前沿智能体需自备对应厂商 API 密钥。
- **最小实验**：在已开源的 `valeoai/Reins` 与 `dev10`（10 条路线）+ `DEPSEG`（`Depth Pro 2 + SAM 3`，完全不依赖 CARLA 领域内训练的 `TFv6`）配置下，开展两项低成本改进验证：（1）**滑动窗口上下文压缩**：仅保留系统操作手册、最近 `3` 次决策的观测/脚本输出与一条单步更新的结构化短期记忆摘要（用于停牌计秒与跨帧测速），对比原版全历史堆叠在 `GPT-6.2 Sol` / `Gemini` 上的单路线 token 消耗、单决策墙钟延迟与 DS；（2）**轨迹起点样条平滑约束**：在 `apply_plan` 接口层将新提交路径的前 `3 m` 与当前车头实际航向做三次样条连续过渡，复测 Table 13 的横向摆动 `Sway (cm)`。
- **成功信号**：滑动窗口裁剪将单路线平均 token 消耗降低 **`80%` 以上**（消除 `96%+` 的历史缓存重读）且单决策延迟明显缩短，同时 `dev10` DS 降幅不超过 `2` 分；起点航向连续化将智能体的横向摆动 `Sway` 从 `47–48 cm` 压降至接近规则驾驶员的 **`25 cm` 以内**。
- **停止/转向条件**：若使用可在单张车载级 GPU 本地运行的开源权重多模态/代码模型（如 `7B–32B` 级开源 VLM + 代码沙盒）接入同一 `Reins` 套件后，在 `dev10` 上复现出类似 `Sonnet 5 / Haiku 5.5`“不会自主编写几何测量脚本、DS 跌破 `50`”的能力断层，则不应强行让中小模型在线自由写脚本，而应转向把前沿智能体在 `Reins` 中高频编写的测量脚本（如跨两帧测闭合速度、车道中心线追踪、红绿灯区域放大）固化为确定性预置工具函数，或用前沿智能体生成的完整轨迹—理由日志对本地端到端模型做离线蒸馏。

### 来源与核验记录

- **依据版本与核验日期**：依据 `arXiv:2612.22840v1`（arXiv 提交日期 `2026-12-14`，PDF 首页标注 Preprint `December 15, 2026`，含正文 Sections 1–6 与完整附录 Appendix A.1–A.8），实际核验日期 `2026-12-19`。
- **核心公式、表格与图片位置**：驾驶循环、操作手册、感知阶梯与沙盒隔离机制核对自 Section 3.1–3.4 及 Appendix A.2（PDF 第 14–21 页完整 Prompt 与 `Operator Guide` Sections 1–11）；主实验与消融数据逐项核对自 Table 1（`tab:bench2drive`）、Table 2（`tab:fail2drive`）、Table 3（`tab:abl_guide`）、Figure 5 & Table 10（`fig:perception_ladder` / `tab:abl_harness`）、Table 4 & Table 6–9（行为、耗时、违规与工具调用统计）、Table 11 & Figure 6（Appendix A.5 盲驾 vs 有视觉对比）、Table 12（精简手册消融）与 Table 13（Appendix A.7 横向摆动 `Sway`）；已逐张打开核验 `public/assets/papers/reins-agentic-autonomous-driving-figure-1.png`（原论文 Figure 2）与 `figure-2.png`（原论文 Figure 4）；已核验官方项目页 [valeoai.github.io/Reins](https://valeoai.github.io/Reins)（HTTP 200）与 GitHub 仓库 [github.com/valeoai/Reins](https://github.com/valeoai/Reins) 包含完整实质代码。
- **相关工作一手入口**：MCL-VLA（Cardiel et al.，2026，[https://arxiv.org/abs/2612.17896](https://arxiv.org/abs/2612.17896)）、LEAD / TransFuser v6（Nguyen et al.，CVPR 2026，[https://arxiv.org/abs/2512.20563](https://arxiv.org/abs/2512.20563)）、SimLingo（Renz et al.，CVPR 2025，[https://doi.org/10.1109/CVPR52734.2025.01120](https://doi.org/10.1109/CVPR52734.2025.01120)）、Fail2Drive（Gerstenecker et al.，IROS 2026，[https://doi.org/10.1109/iros61738.2026.11777025](https://doi.org/10.1109/iros61738.2026.11777025)），以及本站关联报告 [AutoAgent0](../autoagent0-runtime-recovery/)、[ROSE-Drive](../rose-drive-runtime-orchestration-evolution/)、[Comfortably Stuck](../comfortably-stuck-bench2drive-protocol/) 与 [GlanceDrive](../glancedrive-realtime-driving-vla/)。
- **未执行部分**：本次已完成官方开源仓库目录与论文全文交叉核验，未在本地启动 CARLA 0.9.15 及专有大模型 API 重跑 `220` 条 Bench2Drive 或 `100` 对 Fail2Drive 路线。
