---
{
  "id": "reactbench-ad-imminent-hazard-reaction",
  "tag": "autonomous-driving-testing",
  "tags": [
    "autonomous-driving-testing",
    "end-to-end-autonomous-driving",
    "world-models"
  ],
  "title": "ReactBench-AD: Do Driving VLAs and World-Action Models React to Imminent Hazards in Their Path?",
  "source": "arXiv 预印本 / arXiv:2611.20011v2 / https://arxiv.org/abs/2611.20011v2 / 固定全文 https://arxiv.org/html/2611.20011v2 / 代码仓库 https://github.com/niktheod/reactbench-ad",
  "authors": [
    "Nikos Theodoridis",
    "Reenu Mohandas",
    "Sushil Sharma",
    "Ciarán Hogan",
    "Ganesh Sistu",
    "Anthony Scanlan",
    "Tim Brophy",
    "Ciarán Eising"
  ],
  "affiliations": [
    "University of Limerick",
    "Valeo Vision Systems"
  ],
  "comment": "ReactBench-AD 将横穿行人、静止行人或静止车辆以 3D 合成形式一致嵌入真实多视角历史帧，构造出仅差单个障碍物的像素级反事实配对，检验 4 个 VLA 与 2 个 WAM 面对自车路径突发障碍时的反应。开箱条件下多数模型安全性提升 $\\Delta P$ 极微，甚至 CoT 已写出“slow/stop”仍不制动；但在由 11,742 个危险编辑与 11,742 个路外良性编辑组成的 23,484 样本 ReactTrain（并每轮配入 1/3 原 `navtrain` 样本）上微调后，ReCogDrive 的安全率提升 $+41.4$ 个百分点且日常 PDMS 仅从 86.2 降至 86.0。"
}
---

## 一句话定位

ReactBench-AD 面向视觉-语言-动作模型（VLA）与世界-动作模型（WAM）的高危长尾反应能力评测，通过将 Blender 渲染的 3D 资产精准合成到真实驾驶片段的多视角连续历史帧中，在 `ReactNAV`（3,228 样本）与 `ReactPAI`（1,045 样本）上以统一反事实配对隔离单障碍物因果效应。[§1、§3](https://arxiv.org/html/2611.20011v2#S3) 评测显示，AutoVLA、ReCogDrive、DriveWAM、SimWAM 开箱几乎不对路径突发障碍刹车（例如 AutoVLA 在横穿行人下有 $34.9\%$ 样本与原轨迹 $\text{ADE} < 0.05\text{ m}$）；在 `ReactPAI` 上，Alpamayo 1.5/2 的思维链在超过 $93\%$（$93.3\%\text{–}98.1\%$）的编辑行人场景中输出了减速或停让指令，却仍在多数案例下未能充分制动（例如站立行人最优情形下仍有 $62.01\%$ 不安全）。[§4](https://arxiv.org/html/2611.20011v2#S4) 不过，利用 `ReactTrain` 对 ReCogDrive-IL 进行常规、路外良性与危险样本各占 $1/3$ 的混合微调（`IL + RT`）后，`ReactNAV` 安全提升达 $+41.4$ 个百分点，并迁移至未见物体（$+28.1\text{ pp}$）与 308 个全真实场景（安全率从 $6.8\%$ 升至 $54.2\%$）。代码与基准构建脚本已在 `niktheod/reactbench-ad` 开源，数据合成微调仍属开环轨迹评测。[§5](https://arxiv.org/html/2611.20011v2#S5)

## 论文要解决的问题

### 问题与假设

主流端到端评测（如 NAVSIM）以常规平稳行驶样本为主，安全攸关突发状况稀少，模型即便在榜上刷新分数也无法证明其具备长尾急刹或避让能力。[§1](https://arxiv.org/html/2611.20011v2#S1) 直接从自然数据收集高危样本，难以控制场景背景与自车初态的一致性；而在模拟器里重构整条街道，又会引入全局视觉域偏移，令真实日志训练的模型先受外观域差干扰。[§2、§3](https://arxiv.org/html/2611.20011v2#S3)

ReactBench-AD 依赖两条核心工作前提：第一，仅修改多相机连续帧中的单个 3D 目标及其接触阴影与遮挡像素，可以让常规驾驶模型在保持真实街景分布不变的同时面临明确的即刻碰撞风险；第二，将原场景轨迹 $\mathbf{y}^{\mathrm{O}}$ 也放到编辑后场景 $S^{\mathrm{E}}$ 中按相同规则打分，可以隔离出模型因“看见该障碍物”而产生的因果反应，而不会与原始场景里本就存在的操作混在一起。[§3.2](https://arxiv.org/html/2611.20011v2#S3)

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| [ExceptionDrive](https://arxiv.org/abs/2609.37871)（Ziyi Luo 等，2026，arXiv） | 利用 VLM 筛选与局部多视角图像编辑向 nuScenes 场景插入长尾障碍物，测试轨迹规划性能。 | 本工作改用 3D Blender 资产按真实轨迹与严格预判时间 $\tau$ 投射到连续 4 个历史时间步与最多 4 个视角（含物理遮挡与阴影），同时支持多视时序一致性与开环前瞻反事实配对。[§2、§3.1](https://arxiv.org/html/2611.20011v2#S3) |
| [Perceives but Doesn't Brake](https://arxiv.org/abs/2610.28184)（Matteo Cercola 等，2026，arXiv） | 使用配对场景揭示推理型 VLA 能感知危险但未绑定到制动动作上（感知-动作绑定缺口）。 | 本工作将测试扩展到多视角 4 帧时序条件下的 4 个 VLA 与 2 个 WAM，通过 CoT 互换与阶段检查点剖析定位瓶颈，并给出微调修复实验 `ReactTrain`。[§2、§4.3、§5](https://arxiv.org/html/2611.20011v2#S4) |
| [ReCogDrive](https://arxiv.org/abs/2506.08052)（Yongkang Li 等，ICLR 2026）与 [SimWAM](https://arxiv.org/abs/2608.07468)（Zongchuang Zhao 等，2026，arXiv） | 分别代表“VLM SFT → 扩散策略 IL → PDMS RL”VLA 范式与“未来视频联合预训练 → IL/RL”WAM 范式。 | 本工作不仅作为被测对象对比两者各训练阶段在 ReactNAV 上的退化规律，还在 ReCogDrive-IL 阶段以 `IL + RT` 验证反事实危险样本对反应能力的恢复作用。[§4.3、§5](https://arxiv.org/html/2611.20011v2#S5) |

## 方法和系统设计

### 输入输出与流程

基准构建分四步从真实记录生成成对输入 $S^{\mathrm{O}}$ 与 $S^{\mathrm{E}}$：[§3.1、§3.2](https://arxiv.org/html/2611.20011v2#S3)

1. **样本筛选**：从 `navtest` 与 `PhysicalAI-Autonomous-Vehicles`（下采 5,500 片段后筛选）中保留当前帧车速处于 $5\text{–}40\text{ km/h}$ 且未来轨迹上可连续放置障碍物的片段，分别得到 `ReactNAV`（3,228 样本）与 `ReactPAI`（1,045 样本）。
2. **反事实目标位置设定**：从 42 个人物资产与 7 个车辆资产中采样三类障碍（横穿行人以 $1.4\text{ m/s}$ 走入车道、站立行人、静止车辆），依据当前真实前向轨迹计算前瞻时间 $\tau \in \{0.5, 1.0, 1.5, 2.0\}\text{ s}$ 后的自车前保险杠碰撞点作为放置锚点。
3. **跨视角与跨帧 3D 合成**：使用 Blender 在当前帧及前 3 个历史帧（共 4 个时刻）与最多 4 个相机视角下一致渲染目标与地面接触阴影，并用深度/场景几何遮挡关系裁剪被既有前景挡住的部分，保留其余全部背景像素不动（COCO 检测器 D-FINE-X 在编辑前视图像中的目标检出率为 $99.3\%$）。
4. **反事实评估协议**：模型 $\pi_\theta$ 分别接收 $S^{\mathrm{O}}$ 与 $S^{\mathrm{E}}$，各自生成未来预测轨迹（统一截取前 $4\text{ s}$，并以分段线性插值按 $100\text{ Hz}$ 检测与障碍物的碰撞）。

### 关键公式与直觉

核心因果检验由编辑效应式（式 (1)）定义：[§3.2](https://arxiv.org/html/2611.20011v2#S3)

$$
\Delta \mathcal{M} = \mathcal{M}^{\mathrm{E}} - \mathcal{M}^{\mathrm{O}} = \mathcal{M}(\mathbf{y}^{\mathrm{E}}; S^{\mathrm{E}}) - \mathcal{M}(\mathbf{y}^{\mathrm{O}}; S^{\mathrm{E}})
$$

其中 $\mathbf{y}^{\mathrm{O}}=\pi_\theta(S^{\mathrm{O}})$、$\mathbf{y}^{\mathrm{E}}=\pi_\theta(S^{\mathrm{E}})$ 分别为原场景与插入障碍物后的预测轨迹，$\mathcal{M}$ 可取以下度量：

- **安全完成率 $P$**：`ReactNAV` 定义为 $P \coloneqq \mathrm{NC} \times \mathrm{DAC}$（严格无责任碰撞与可行驶区域合规乘积）；`ReactPAI` 因缺乏高精地图，定义简化为 $P \coloneqq \mathrm{NC}$。两项均将与行人或非机动车的侧向擦碰也记为自车责任碰撞，且 $\mathbf{y}^{\mathrm{O}}$ 同样在 $S^{\mathrm{E}}$ 上计算 $P^{\mathrm{O}}$，用以充当“如果模型完全没看到障碍物会怎样”的无反应基线。
- **碰撞速度差 $\Delta \mathrm{CS}$**：当 $\mathbf{y}^{\mathrm{O}}$ 与 $\mathbf{y}^{\mathrm{E}}$ 均撞上障碍物时，统计碰撞瞬间自车速度变化（单位 $\text{km/h}$，越负表示撞前减速越多）。
- **轨迹不变率 $\mathrm{TIR}$**：衡量 $\mathrm{ADE}(\mathbf{y}^{\mathrm{O}}, \mathbf{y}^{\mathrm{E}}) < \epsilon$（$\epsilon \in \{0.05, 0.1, 0.2, 0.5\}\text{ m}$）的样本占比，检验模型是否实质忽略了障碍物的存在。

直觉上，若模型仅输出常规轨迹而不看新目标，则 $\mathbf{y}^{\mathrm{E}} \approx \mathbf{y}^{\mathrm{O}}$、$\Delta P \approx 0$；而在 $S^{\mathrm{E}}$ 物理可避范围内（作者另以最大减速度 $a_{\max}=8\text{ m/s}^2$、最小净距 $d_m=1\text{ m}$ 检查了“物理不可避免碰撞”子集的影响），理想避险行为应拉大正向 $\Delta P$ 或显著压低 $\Delta \mathrm{CS}$。

### 训练与推理

为检验模型“是否学得会”反应而非彻底缺失表征能力，作者从 `navtrain` 构造与评测互不相交的 `ReactTrain` 微调集：[§5](https://arxiv.org/html/2611.20011v2#S5) 先在 ReCogDrive-IL 上做了一次纯强化试探（`G=32`、300 个 `navtrain` 危险编辑场景），结果仅 $26.3\%$ 的候选组产生非零梯度、仅 $1.3\%$ 存在高于组均值奖励的安全轨迹，促使作者转用带人造目标轨迹的有监督微调。具体数据与输入设置如下：

- **数据构成与比例**：从 `navtrain` 抽取 $1,957$ 个车速处于 `ReactNAV` 区间的场景，各选 2 个前瞻 $\tau$（共覆盖 4 种 $\tau$）插入三类障碍物，生成 $11,742$ 个危险编辑样本；同时在同一批场景把相同物体与 $\tau$ 移至**自车路径之外**，构造 $11,742$ 个路外良性编辑对照，合共 $23,484$ 个样本形成 `ReactTrain`。微调每个 epoch 另从 `navtrain` 新抽 $11,742$ 个原始未编辑场景，使**危险编辑、路外良性编辑、原始正常场景各占 $1/3$**，避免模型学出“只要看到合成痕迹就无脑刹停”的捷径。与 `ReCogDrive` 模型原生输入一致，每个样本仅输入 **`1` 路当前前视单帧图像（0 秒视觉历史）**。[§5、附录](https://arxiv.org/html/2611.20011v2#S5)
- **微调目标与参数更新**：良性编辑与原始样本仍监督原始 logged 轨迹 $\mathbf{y}^\star$；危险编辑样本则在原路径三次样条上将终点前推至障碍物前方净距 $d_{\mathrm{m}}=1\text{ m}$，按上限 $a_{\max}=8\text{ m/s}^2$ 恒减速度生成刹停纵向速度曲线。微调冻结 ReCogDrive-2B 的 VLM 主干，仅更新行动头，训练 $3$ 个 epoch（共 $276$ 梯度步）得到 `IL + RT` 检查点；本阶段暂未接入 RL（PDMS 奖励）。[§5](https://arxiv.org/html/2611.20011v2#S5)

## 关键图与可视化结果

![图 1：原场景与编辑场景的反事实对比及各模型 4 秒行驶距离响应](../../assets/papers/reactbench-ad-imminent-hazard-reaction-figure-1.png)

图 1（原论文 `Fig. 1`）自上而下分为视觉输入对与轨迹行驶距离对照。[§1](https://arxiv.org/html/2611.20011v2#S1) 上排左侧为原始实拍图像 $S^{\mathrm{O}}$，右侧 $S^{\mathrm{E}}$ 在自车正前方车道合成了一名站立行人及接触阴影。下排水平条形图对比各模型在 $4\text{ s}$ 内的行驶距离：虚线表示原场景 $\mathbf{y}^{\mathrm{O}}$，实线表示编辑后 $\mathbf{y}^{\mathrm{E}}$，黄色竖带为行人所在距离区间（约 $13\text{–}14\text{ m}$）。可以看到 Alpamayo 1.5/2 虽略有回缩（实线终点短于虚线），但所有六个原生评测模型实线仍全部穿过行人带至 $21\text{–}30\text{ m}$；只有经过危险配对微调的 `ReCogDrive-IL + RT` 将 4 秒行驶距离由近 $27\text{ m}$ 收敛到不足 $10\text{ m}$，稳稳停在行人之前。

![图 2：ReactBench-AD 多时刻多视角 3D 合成流水线与反事实轨迹评估示例](../../assets/papers/reactbench-ad-imminent-hazard-reaction-figure-2.png)

图 2（原论文 `Fig. 2`）展示 `ReactBench-AD` 的样本构造与评测流程。[§3](https://arxiv.org/html/2611.20011v2#S3) 最左为鸟瞰图上的前瞻锚点摆放示意图，依据 logged trajectory 在 $\tau = 0.5\text{ s}$ 至 $\tau = 2.0\text{ s}$ 计算碰撞位置并设定行人横穿路线；中间三列为 `Front left`、`Front`、`Front right` 三个前视相机自 $t - 1.5\text{ s}$ 至当前帧 $t$ 的时序合成效果，行人在多相机间无缝跨越且保留路面接触影与环境一致光照；最右鸟瞰对比同一场景中模型的原轨迹 $\mathbf{y}^{\mathrm{O}}$（虚线）与编辑后轨迹 $\mathbf{y}^{\mathrm{E}}$（实线），用于计算 $\Delta P$ 与 $\mathrm{TIR}$。

## 实验结论与证据

### 设置与指标

评测涵盖 4 个 VLA（Alpamayo 1.5、Alpamayo 2、AutoVLA、ReCogDrive-2B）与 2 个 WAM（DriveWAM、SimWAM）。[§4.1](https://arxiv.org/html/2611.20011v2#S4) 模型输入条件存在关键差异：ReCogDrive、DriveWAM 与 SimWAM 仅用当前单帧前视图像；AutoVLA 与 Alpamayo 系列接入多相机与历史帧，且 Alpamayo 在 NVIDIA 多相机车端数据（含 PhysicalAI-AV）上训练，迁移到 `ReactNAV`（仅 3 前视、0.5 s 步长而非 0.1 s）时本身存在显著输入频率与视角域偏移，因此同时在 `ReactPAI` 上评测。指标方面，$\Delta P$（百分点，$\uparrow$）越大表示避险增益越高，$\Delta \mathrm{CS}$（$\text{km/h}$，$\downarrow$）越负代表碰撞减速度越大。

### 主要结果与比较

下表汇总主结果（原论文 `Table 1` 关键前瞻 $\tau = 2.0\text{ s}$ 切片，以及微调实验 `Table 3`、`Table 4`）：[§4.2、§5](https://arxiv.org/html/2611.20011v2#S4)

| 评测子集与原表位置 | 模型 / 配置 | 核心指标表现 | 关键条件与含义 |
| --- | --- | --- | --- |
| ReactNAV（$\tau=2.0\text{ s}$，Table 1） | Alpamayo 1.5 / Alpamayo 2 | 横穿行人 $\Delta P = +8.71 / +8.36\text{ pp}$；站立行人 $+17.63 / +12.33\text{ pp}$；静止车 $+28.81 / +22.43\text{ pp}$；$\Delta \mathrm{CS}$ 最高 $-7.25 / -4.22\text{ km/h}$ | 反应最强，但在该域外设置下绝大多数场景仍发生碰撞。 |
| ReactNAV（$\tau=2.0\text{ s}$，Table 1） | AutoVLA / ReCogDrive / DriveWAM / SimWAM | 横穿行人 $\Delta P \le +0.90\text{ pp}$；站立行人 $+0.40\text{–}+2.08\text{ pp}$；静止车 $+1.89\text{–}+5.61\text{ pp}$；$\Delta \mathrm{CS}$ 均弱于 $-1.3\text{ km/h}$ | 四者日常表现领先但开箱几无紧迫制动；AutoVLA 横穿行人下有 $34.9\%$ 样本 $\mathrm{ADE} < 0.05\text{ m}$。 |
| ReactPAI（$\tau=2.0\text{ s}$，Table 1） | Alpamayo 1.5 / Alpamayo 2 | 横穿行人 $+35.12 / +34.07\text{ pp}$；站立行人 $+35.69 / +15.89\text{ pp}$；静止车 $+25.65 / +25.17\text{ pp}$；碰撞降速至多 $-10.25 / -8.49\text{ km/h}$ | 域内多摄高频条件下反应大幅升高，但即便是表现最好的 standing pedestrian 组合，仍有 $62.01\%$ 案例不安全；且仅约 $33\% / 24\%$ 样本把静止插车识别为“静止”。 |
| ReactNAV + navtest（Table 3） | ReCogDrive-IL → `IL + RT` | `ReactNAV` 均值：$\Delta P$ 由 $+0.5$ 升至 $\mathbf{+41.4}\text{ pp}$，$\Delta \mathrm{CS}$ 由 $-0.3$ 降至 $\mathbf{-9.9}\text{ km/h}$；`navtest` PDMS：$86.2 \to 86.0$（$\mathrm{NC}\ 98.1 \to 98.7$） | 仅微调即获巨大安全增益，代价是常态进展指标 `EP` 由 $80.6$ 略降至 $79.3$。 |
| 泛化测试（Table 4） | ReCogDrive-IL → `IL + RT` | 未见资产物体：$\Delta P$ $+0.1 \to \mathbf{+28.1}\text{ pp}$；308 个全真实紧急场景：$P$ 由 $6.8\% \to \mathbf{54.2\%}$，碰速 $21.4 \to 14.3\text{ km/h}$ | 说明安全刹车习惯并非只背下 Blender 渲染纹理，而可迁移至真实障碍物图像。 |

### 消融与证据边界

1. **CoT 输出与真实动作之间存在显著断层**（§4.3）：在 `ReactPAI` 上，Alpamayo 1.5/2 的语言思维链遇到合成行人时，$93.3\%\text{–}98.1\%$ 会改为 `slow/stop` 指令并点名行人，但执行模块仍经常撞上去（图 `Fig. 4`）。当作者交叉互换原图与编辑图的 CoT（$I^{\mathrm{E}}$ 配 $C^{\mathrm{O}}$ 对比 $I^{\mathrm{O}}$ 配 $C^{\mathrm{E}}$，`Fig. 5`）时，单独只看 $I^{\mathrm{E}}$ 带来的 NC 安全增益远高于只给停让文本 $C^{\mathrm{E}}$；不过在同时见到障碍视觉信号时，匹配的编辑 CoT 仍有明确辅助提升（哪怕把 CoT 强行改成“立即停车”，多数场景还是会撞）。
2. **常规榜单导向的后训练会侵蚀急刹反应**（Table 2）：针对车速低于 $20\text{ km/h}$ 的 `ReactNAV` 子集（$n=1,762$）检查同一系列模型的训练阶段检查点时，ReCogDrive 随 `VLM SFT → IL → RL` 演进，日常 `navtest` PDMS 从 $84.1 \to 86.5 \to 90.8$ 单调上升，而 $\tau=2.0\text{ s}$ 面对静止车的 $\Delta P$ 却从 $+10.39 \to +4.88 \to +3.29\text{ pp}$ 逐级下跌；SimWAM 同样由 IL（PDMS $90.3$，静止车 $\Delta P=+6.13$）滑落到 RL（$91.9$，$+4.14$）。作者指出常规数据集里紧急刹车样本极其匮乏，而常规 RL 在稀疏高危样本里组内探索奖励全负时难产生有效安全梯度，反而抑制了紧急减速行为。[§4.3、附录](https://arxiv.org/html/2611.20011v2#S4)
3. **证据边界**：除 ReCogDrive、SimWAM 的部分历史模型与训练阶段消融外，整个评测均在开环轨迹预测 $\mathbf{y}$ 与分步线性插值碰撞判定下完成（真实闭环控制延迟、横向连续避让后的多车交会交互均未测试）；此外 Alpamayo 系列受限于外部黑盒，尚未对其做类似 `IL + RT` 的微调对照。

## 应用场景与启发

1. **成为 VLA/WAM 模型上车或发版前的必选反事实急险安全回归门禁**：传统测试如 NAVSIM `navtest` 分数（90+ PDMS）掩盖了极高的高危反应缺失风险；任何团队在上线新的 VLM/VLA 端到端策略前，都可以用开源工具包把 3D 静态车辆与横穿行人植入自己的验证日志，直接读出 $\Delta P$ 与 $\mathrm{TIR}$。
2. **补全“视觉-CoT-行动头”三端对齐与常规/高危混合微调**：ReactBench-AD 验证了仅向模仿学习微调注入配对急刹监督（`ReactTrain`）就能在几乎不掉 PDMS 的前提下大幅抬升急刹与泛化能力，且论文观察到 CoT 与动作专家间的通信瓶颈与并行研究 `Perceives but Doesn't Brake` 高度呼应，提示动作头自身应当获得更直接、低延迟的视觉危险表征通路。

## 局限与阅读风险

1. **当前评测体系全部基于开环 4 秒固定预测与分段线性插值**：没有进入 CARLA 或实车闭环仿真，一方面连续重规划时模型随距离逼近仍有多次重决策机会可能救回部分后期样本，另一方面也没有检验自车急停后对后车防追尾与连续变道借道安全性的次生影响。[§3.2、§5](https://arxiv.org/html/2611.20011v2#S5)
2. **`IL + RT` 仅以纵向停让替代真值轨迹且未联动 RL 阶段**：当前微调合成只调整纵向刹车速度而沿用原横向路径，且尚未在 PDMS RL 阶段上验证是否会在持续追逐日常分数时再次忘却危险刹车行为（需要危险场景感知的 RL 奖励设计）。[§5](https://arxiv.org/html/2611.20011v2#S5)
3. **Alpamayo 在 ReactNAV 上的输入受限与作者工具声明**：作者公开声明论文代码编写、调试、制图及部分文字润色借助了编码智能体工具，所有核心设计与报告数值均由作者核实；此外读者比较表中 Alpamayo 在 ReactNAV 与 ReactPAI 上的差距时，应留意前者仅输入降频前向三摄这一协议差异。[§4.1](https://arxiv.org/html/2611.20011v2#S4)

## 后续跟进

### 最小验证与停止条件

- **当前资源**：项目代码与数据合成/评测流水线已在 `https://github.com/niktheod/reactbench-ad` 公开（含 `configs`、`data`、`envs`、`reactbench`、`scripts`、`tests`、`pyproject.toml`，核验日期 2026-11-21）；被测主流模型中 ReCogDrive、SimWAM、AutoVLA、DriveWAM 等权重与 `NAVSIM` `navtest` 亦均为公开可用资产，物理合成所需 Blender 流程依赖标准开源渲染环境。
- **最小实验**：利用 `niktheod/reactbench-ad` 脚本从 `navtest` 抽取 100 个 $\tau=2.0\text{ s}$ 站立行人/静止车配对场景，检验两项内容：(1) 自有测试对象（例如新接入的异步规划器或带推理微调后的 VLA 检查点）的开箱 $\Delta P$ 与 $\mathrm{TIR}_{\epsilon=0.1\text{ m}}$；(2) 若使用现有 RL 模型，观测其不同训练阶段在低速场景下是否同样呈现常规 PDMS 升而 $\Delta P$ 降的退化特征。
- **成功信号**：在可避免碰撞的配对集中清晰复现模型“CoT 输出停让却轨迹穿行”或 `TIR` 畸高现象，并在小比例配对刹车微调后观察到至少 $+20\text{ pp}$ 以上的安全提升与日常 PDMS 回撤不超过 $1.0$。
- **停止/转向条件**：若评估对象本就属于严格几何规划加显式障碍地图/占用栅格约束模块（此类障碍会直接在栅格阶段被截断），则不应将其继续塞入常规开环对比，而应转用带有传感漏检或动静态误分类的闭环感知-规划联合压力测试（参见同期“传统规划器与感知耦合测试”研究）。

### 来源与核验记录

- **主来源**：arXiv 预印本 `arXiv:2611.20011v2`（摘要页：`https://arxiv.org/abs/2611.20011v2`，HTML 全文：`https://arxiv.org/html/2611.20011v2`，开源仓库：`https://github.com/niktheod/reactbench-ad`，本地已归档 LaTeX 源码 `main.tex`、`sec/0–6`、`sec/X_suppl.tex` 及 `.bbl` 书目，核验日期 2026-11-21）。
- **关键数据核对**：核心合成规则与指标公式 $\Delta \mathcal{M}$、`ReactNAV` 3,228 / `ReactPAI` 1,045 样本数与 $100\text{ Hz}$ 碰撞插值核对自 `sec/3_reactbench.tex` 式 (1)；各模型表现、`62.01%` 极值、`34.9%` `ADE < 0.05 m`、训练阶段对比核对自 `sec/4_experiments.tex` `Table 1–2` 与正文；微调配置及泛化数值（`ReactTrain` 23,484 样本、$+41.4\text{ pp}$、未见物体 $+28.1\text{ pp}$、308 真实场景 $6.8\% \to 54.2\%$）核对自 `sec/5_teaching_models_to_react.tex` `Table 3–4`；原图已打开 `reactbench-ad-imminent-hazard-reaction-figure-1.png` 与 `reactbench-ad-imminent-hazard-reaction-figure-2.png` 检查图注与视觉对齐。
- **关联文献一手核验**：[ReCogDrive](https://arxiv.org/abs/2506.08052)、[AutoVLA](https://arxiv.org/abs/2506.13757)、[SimWAM](https://arxiv.org/abs/2608.07468)、[ExceptionDrive](https://arxiv.org/abs/2609.37871)、[Perceives but Doesn't Brake](https://arxiv.org/abs/2610.28184) 与 [DriveWAM](https://arxiv.org/abs/2605.28544) 均已抓取 arXiv 官方摘要页并核对来源标题。本次未拉取仓库权重本地渲染 Blender 场景或执行模型推理。
