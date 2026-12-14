---
{
  "id": "glancedrive-realtime-driving-vla",
  "tag": "end-to-end-autonomous-driving",
  "tags": [
    "end-to-end-autonomous-driving",
    "agentic-driving"
  ],
  "title": "Glance to Update, One Pass to Decide: Real-Time Vision-Language-Action Models for Autonomous Driving",
  "source": "arXiv:2612.12009v1 (2026-12-07) | https://arxiv.org/abs/2612.12009 | Project: https://glancedrive.github.io",
  "authors": [
    "Arash Akbari",
    "Nirav Savaliya",
    "Vikrant Nagpure",
    "Haruya Ishikawa",
    "Yuki Kizumi",
    "Yanzhi Wang",
    "Nakul Agarwal"
  ],
  "affiliations": [
    "Honda Research Institute USA",
    "Northeastern University",
    "Honda Motor Co., Ltd."
  ],
  "comment": "针对百亿参数级驾驶 VLA 的多相机历史视觉编码与逐词自回归推理双重延迟瓶颈，提出自蒸馏增量视觉更新（Glance，2880 个视觉 token 压缩为 64 个增量 token 并经门控注意力接入最近一次 Look 的 KV 缓存）、漂移预算调度策略（Gaze Policy 动态切换 Look / Glance / Hold）与前缀树单次前向决策打分（One-Pass Decide）。在 PhysicalAI-AV 与 nuReasoning 开环上对 Alpamayo 1.5-10B 提速 9.34×–10.10×（Qwen-Drive-1.0 提速 6.06×–8.63×），并在全部 913 个 AlpaSim 场景的真实延迟闭环评测中揭露原模型主责安全分从 1.40 km/事故崩塌至 0.18，而 GlanceDrive 以 1.55–1.68 km/事故完整保持驾驶质量。"
}
---

## 一句话定位

`Alpamayo 1.5-10B` 与 `Qwen-Drive-1.0` 等推理型驾驶视觉—语言—动作（VLA）模型每步都要重编码数千个多相机历史视觉 token，再逐 token 自回归写出因果推理文本才能启动流匹配动作专家，单次推理耗时高达 `701–1,885 ms`（远超 `100 ms` 的相机帧间隔），而以往“仿真器暂停等待模型算完”的离线闭环协议完全掩盖了延迟恶果。`GlanceDrive` 不改动冻结 VLA 本体权重，从“读多少、何时读、如何做决策”三个维度同时砍掉冗余开销：**Glance 增量更新**将四相机 2,880 个视觉 token 压缩为 `64` 个增量 token，通过每层门控注意力与按需开启的 LoRA 适配器无累积误差地挂载到最近一次全量 **Look** 的 KV 缓存上；运行在 CPU 上的双 MLP **Gaze Policy** 按累积预测轨迹漂移在 `Look / Glance / Hold（直接复用上步轨迹）` 间动态切换；零训练的 **One-Pass Decide** 则用前缀树掩码在**单次前向传播**内并行给全部候选决策短语打分并直接复用最优短语的 KV 缓存。该方法在 H100 开环评测中将 `Alpamayo 1.5` 提速 `9.34×–10.10×`（`Qwen-Drive-1.0` 提速 `6.06×–8.63×`）且规划误差更低；在全部 `913` 个 AlpaSim 公开场景的**真实时间（real-time）闭环**评测中，当原 `Alpamayo 1.5` 因 `721 ms` 推理延迟使主责里程得分从离线的 `1.40 km/事故` 暴跌至 `0.18`（越界率飙升至 `0.350`）、`FlashDrive` 亦腰斩至 `0.45–0.63` 时，`GlanceDrive` 仍稳定跑出 **`1.55–1.68 km/事故`**（越界率仅 `0.078–0.088`）。目前官方项目页已上线，代码尚未开源。

## 论文要解决的问题

### 问题与假设

在 `10 Hz`（每 `100 ms` 一帧）的自动驾驶控制循环里，百亿参数推理型 VLA 的计算开销集中在两处：一是以 `Alpamayo 1.5-10B` 为例，4 路相机各取最近 4 帧会生成 `2,880` 个视觉 token（占总输入 `3,086` token 的 `93%`），哪怕相邻 `100 ms` 画面变化极小也每步全量重读；二是模型必须逐词生成形如“Keep distance to the lead vehicle since it is slowing down”的推理句子（平均 `15.5` 个 token）后，流匹配动作专家才能读取 KV 缓存生成轨迹。在 RTX PRO 6000 上，`Alpamayo 1.5` 单次推理耗时约 `701–721 ms`，即车辆在模型思考期间只能沿旧轨迹盲开约 7 帧，待新规划算出时场景早已变化。

作者通过补充实验（Supplementary Section D.3，Table S14–S15）先验证了一个关键前提：在 `3,000` 个时间步、`18,000` 条采样推理中，把句尾“since...”解释性从句裁掉、仅保留前半句决策短语（如“Keep distance to the lead vehicle.”），开环 $\mathrm{minADE}_1$ 反而显著降低 `3.8 cm`（`1.667 -> 1.629 m`），闭环主责碰撞率亦完全持平（`0.02`）——**动作专家真正需要的只是离散决策短语的 KV 表征，生成解释性理由纯属耗时负担**。在此基础上，论文进一步假设：相邻全量刷新（Look）之间的视觉变化可用极少量自蒸馏增量 token 锚定在同一份 Look KV 缓存上表达而避免自回归误差累积，且全量刷新的时机可由预期轨迹漂移积分动态触发。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| FlashDrive（[本站报告](../flashdrive-vla-inference/)，arXiv:2608.12932） | 复用上一时间步已编码的历史帧视觉 token、用小型草稿模型投机采样推理文本，并结合 4-bit 权重量化与流匹配步缓存。 | FlashDrive 每帧仍固定调用主干且依赖相邻步共享帧（因此无法迁移到帧间隔 `0.5 s` 无重叠帧的 [Qwen-Drive-1.0](../qwen-drive-foundation-model/)），在 24 GB RTX 4090 上 16-bit 版本直接显存溢出（OOM）；GlanceDrive 保持 16-bit 原权重适配两大家族，在 AlpaSim 真实时间闭环下主责里程得分达 `1.55–1.68`（FlashDrive 仅 `0.45–0.63`）。 |
| BLUE（EMNLP 2026，[arXiv:2606.08684](https://arxiv.org/abs/2606.08684)）与 AutoVLA（NeurIPS 2025） | 学习何时跳过文本推理以节省解码步数，但在需要推理的时间步仍逐 token 自回归生成文本，且每步仍全量读取多相机视觉 token。 | GlanceDrive 在视觉侧将非刷新步的 `2,880` 个视觉 token 缩减为 `64` 个增量 token（甚至在 `Hold` 步完全跳过 GPU 模型调用），在推理侧用前缀树单次前向并行打分彻底取代逐词生成，且与 BLUE 的跳过机制正交兼容。 |
| Think at 5 Hz, Act at 20 Hz（[arXiv:2607.15621](https://arxiv.org/abs/2607.15621)） | 以固定低频运行慢速 VLM 主干，高频控制步异步插值或微调快分支。 | 固定频率刷新在红灯静止时浪费算力、在密集交通突变时又响应过慢；GlanceDrive 的 Gaze Policy 根据累积预测轨迹漂移 $S_t > B$ 自适应触发全量 `Look`，并在 AlpaSim 100 场景受控对比中以同等于固定 `8` 步刷新（`294` vs `291 ms`）的速度取得接近 `4` 步高频刷新的主责安全性（Table S12）。 |
| Alpamayo-R1 / 1.5（[arXiv:2511.00088](https://arxiv.org/abs/2511.00088)）与 Qwen-Drive-1.0（[本站报告](../qwen-drive-foundation-model/)，arXiv:2609.00111） | 先编码多相机多帧历史、自回归写出因果推理文本，再由流匹配动作专家读取完整 KV 缓存去噪未来轨迹（分别为 `6.4 s` 与 `5 s`）。 | 二者正是本文加速的冻结基座模型：GlanceDrive 完全不改动基座原始权重（仅在 Glance 步挂载 77M 增量编码器、每层标量门控与 LoRA），单份权重同时服务 `Look` 与 `Glance`。 |

## 方法和系统设计

### 三模块协同推理管线

设冻结驾驶 VLA 在时间步 $t$ 接收 $C$ 路相机各 $F$ 帧视觉特征 $V_t^c$、自车运动历史 $m_t$ 与导航指令，经语言主干生成 KV 缓存 $\mathcal{M}_t$ 与推理文本后，由流匹配动作专家 $u_\theta(z_s, s \mid \mathcal{M}_t)$ 去噪产出未来 $H$ 步轨迹点 $\hat{Y}_t$（Section 3.1）。如图 2 所示，`GlanceDrive` 在每个时间步执行以下三段协同机制：

1. **CPU 端 Gaze Policy 预选阅读模式（`Look / Glance / Hold`）**：在调用 GPU 模型之前，两个仅 `38 -> 128 -> 128 -> 1` 的极轻量 CPU MLP 读取当前已知的 `38` 维状态特征 $\boldsymbol{\xi}_t$（含距上次 Look 的步龄 $k=t-t_0$、相对自车位姿/车速变化、$40\times 72$ 灰度缩略图像素绝对差、上次 Look/Glance 的决策熵与轨迹变化等，Table S2），决定本步是全量刷新 **Look**、增量更新 **Glance**，还是完全不跑模型、直接沿用上一次预测轨迹下一路径点的 **Hold**。
2. **锚定式 Glance 增量视觉更新（无级联误差累积）**：在 $t_0$ 步执行 `Look` 时，关闭所有适配器，按原模型完整编码 `2,880` 个视觉 token 并缓存 $\mathcal{M}_{t_0}$。此后任意 `Glance` 步 $t$（步龄 $k=t-t_0$）**始终以最近一次 Look 的 $\mathcal{M}_{t_0}$ 为起点**（绝不串接更早的 Glance，从而杜绝时序误差滚雪球）：一个 `77M` 参数的 4 层 Transformer **Glance 编码器**为每路相机设置 $N_\Delta=16$ 个携带相机与跨步自车相对运动嵌入的可学习查询（4 相机共 `64` 个增量 token $\Delta_t$），对当前 $F$ 帧与 $t_0$ 最新帧的冻结视觉 token 做交叉注意力，再加上当前帧 $4\times 4$ 空间池化残差，送入挂载了条件 LoRA（秩 16）的主干与动作专家。
3. **One-Pass Decide 前缀树并行决策与无噪规划**：收集基座模型在训练集上自身高频写出的决策短语集合 $\mathcal{D}$（释放版 `Alpamayo 1.5` 为 `82` 条、nuReasoning 微调版为 `56` 条），将其合并为一棵共享公共前缀 token 的**前缀树（prefix tree）**一次性拼在提示词之后，配合树状注意力掩码与对齐位置编码，在**单次前向传播**中同时算出每条短语的精确生成对数概率；选出最高分短语 $v_t^\star$ 后，因其句号与推理结束符已在同次前向中写入 KV 缓存，流匹配动作专家立刻从全零初始态（noise-free planner，替代随机高斯噪声以消除帧间轨迹抖动）配合步缓存（8 步流匹配复用第 3 步速度 4 次）输出平滑轨迹。在 `Look` 步评分全部 `82` 条短语并缓存前 `8` 名，后续 `Glance` 步仅需对这 `8` 条候选建微型树评分。

### 关键公式与设计直觉

**双路解耦门控注意力（Eq. 1）**：若直接将 `64` 个增量 token 混入主干原有 softmax 注意力，即便场景静止未变，它们也会分流原有 Look KV 缓存的注意力权重。作者因此在主干（36 层）与动作专家（36 层）的每一层 $\ell$ 保持原有缓存读取不变，通过可学习门控 $g_\ell = \tanh(\alpha_\ell)$（半开初始化 $\alpha_0=0.5$，避免零初始化阻断梯度）叠加独立的增量注意力：

$$
o = \operatorname{Attn}\!\big(q, \mathbf{K}^{\ell}, \mathbf{V}^{\ell}\big) + g_\ell \, \operatorname{Attn}\!\big(q, \mathbf{K}^{\ell}_{\Delta}, \mathbf{V}^{\ell}_{\Delta}\big)
$$

其中 $(\mathbf{K}^\ell, \mathbf{V}^\ell)$ 来自上次 Look 的 KV 缓存与当前步自车运动/指令 token，$(\mathbf{K}^\ell_\Delta, \mathbf{V}^\ell_\Delta)$ 来自增量 token $\Delta_t$。受控消融（Table S11）证实，相比共享单一 softmax 注意力，该门控在 AlpaSim 闭环中将单次事故行驶里程提升了 `31%–42%`。

**无人工标签的自蒸馏损失（Eq. 2）**：训练 Glance 模块参数 $\phi$（仅含 Glance 编码器、门控与条件 LoRA）完全不需要人类驾驶轨迹标签，直接以同一时刻 $t$ 冻结原模型执行新鲜 `Look` 的决策分布 $p_t^{\mathrm{L}}$ 及前 $J$ 个高概率决策下的流匹配速度场 $\mathbf{u}_{s_i}^{\mathrm{L}(i)}$ 为教师目标（$\lambda=10$）：

$$
\mathcal{L}_t(\phi) = \mathrm{KL}\!\left(p_t^{\mathrm{L}} \,\middle\|\, p_t^{\mathrm{G}}\right) + \frac{\lambda}{J}\sum_{i=1}^{J} \left\lVert \mathbf{u}_{s_i}^{\mathrm{G}(i)} - \mathbf{u}_{s_i}^{\mathrm{L}(i)} \right\rVert^2
$$

**漂移预算积分调度规则与单次决策打分（Eq. 3–6）**：Gaze Policy 的漂移网络预测每步 Glance 相对新鲜 Look 的重尾轨迹偏差对数 $\log(d_t+\epsilon)$（Huber 损失训练，$\epsilon=5\text{ cm}$），在线累加自上次 Look 以来的预测漂移 $S_t = \sum_{t'=t_0+1}^{t}\hat{d}_{t'}$；保持网络（hold network）则预测沿用旧轨迹比执行 Glance 相对人类轨迹恶化超过 $\mu=15\text{ cm}$ 的概率 $p_t$。每步调度规则为（Eq. 4）：

$$
\pi_t = \begin{cases} \text{Look} & \text{if } k \ge k_{\max} \text{ or } \big(k \ge k_{\min} \text{ and } S_t > B\big), \\ \text{Hold} & \text{else if } p_t < \tau, \\ \text{Glance} & \text{otherwise,} \end{cases}
$$

其中 $k_{\min}=4$ 为单次 Look 在 H100 上所需时间步上限，$k_{\max}=W=16$ 为训练最大缓存步龄；最优预算与阈值 $(B^\star, \tau^\star)$ 在与 Glance 训练集完全互斥的配对窗口上通过五折交叉离线回放自动选出（在额外误差不超过固定周期版 `GlanceDrive-static` 加 $\eta=1\text{ cm}$ 的前提下最小化平均耗时，Eq. 5）。对于候选决策短语 $v=(w_1,\dots,w_{\lvert v\rvert})$，One-Pass Decide 的前缀树精确打分为（Eq. 6）：

$$
\rho(v) = \sum_{m=1}^{\lvert v\rvert} \log p_\theta(w_m \mid x_t, w_{<m}) + \log \sum_{w \in \mathcal{T}(v)} p_\theta(w \mid x_t, v)
$$

第二项汇总短语合法结束符集合 $\mathcal{T}(v)$（如句号、“since”等，且排除会延续为集合内另一更长短语的词）的概率，从数学上消除了“短前缀永远比以其开头的长短语对数概率更高”的长度偏置。

### 训练开销、显存优化与真实时间闭环协议

- **极低训练数据量与显存压缩**：Glance 模型仅需 `2,000` 段 PhysicalAI-AV 训练片段（`4,000` 个 16 步窗口）在 `4` 张 GPU 上训练 `1,000` 步（1 个 epoch；Table S16 证明扩增到 `5,904` 段片段并不会进一步提升精度）；Gaze Policy 在另外互斥的 `1,886` 段训练片段（`452,640` 个配对样本）上仅训练 12 个 epoch 的微型 MLP。推理引擎通过裁剪词嵌入表（仅保留提示词与决策集实际用到的 `4,166 / 155,697` 行）与单缓冲区打包，让 **16-bit 无量化 `Alpamayo 1.5 + GlanceDrive` 直接装进 `24 GB` 显存的消费级 RTX 4090**（Jetson AGX Thor 峰值显存仅 `22.9–23.0 GiB`，比 16-bit FlashDrive 省 `2.1–2.2 GiB`，Table S10）。
- **配对离线 vs 真实时间 AlpaSim 闭环协议（Section 4.1 & Supp. B.3）**：在全部 `913` 个公开 AlpaSim 场景（`20 s @ 10 Hz`，前 `1.7 s` 热身接管，背景交通为非反应式日志回放，采用首次碰撞/越界或偏离人类路径 `4 m` 双规则计分）上，除了常规“仿真器停表等待每步推理”的**离线模式**外，作者在同一台工作站上用一张 RTX PRO 6000 跑模型、另一张 GPU 跑渲染与物理，按实测推理耗时推进仿真时钟——模型计算期间车辆只能继续跟踪上一次输出的旧轨迹，从而直接测出计算延迟在道路闭环中的真实代价。

## 关键图与可视化结果

![原论文 Figure 2：GlanceDrive 总体架构（Gaze Policy 三态调度、门控注意力增量更新与前缀树单次前向决策）](../../assets/papers/glancedrive-realtime-driving-vla-figure-1.png)

原论文 Figure 2 清晰拆解了三大模块的数据通路：左上决策流与顶部主干通路展示 CPU 上的漂移网络与保持网络在每个时间步前动态选择 `Look`（全帧编码 + One-Pass Decide）、`Glance`（仅将最新帧压成少量增量 token）或 `Hold`（零模型调用沿用旧轨迹块）；左下角（模块 A）展示 `Glance` 步内部结构——每一层在读取上次 `Look` 冻结 KV 缓存的同时，通过学习门控 $g_\ell$ 叠加对增量 token 的独立注意力并开启条件 LoRA；右下角（模块 B）展示 `One-Pass Decide` 如何将多条共享前缀的候选决策短语（如图中 `keep -> distance to the lead vehicle / lane`、`slow -> down for the curve`、`stop -> at the red light / for the pedestrian`）编成前缀树掩码序列，单次前向同步读出所有短语概率并直接把最高分短语的 KV 缓存交给动作专家。

![原论文 Figure 1：离线暂停评测掩盖延迟风险 vs 真实时间闭环下的帧漏读对比](../../assets/papers/glancedrive-realtime-driving-vla-figure-2.png)

原论文 Figure 1 直观揭示了为什么开环与离线闭环会误判慢速 VLA：(a) 顶部为 `Gaze Policy` 在 $t_1 \dots t_4$ 按场景变化切换 `Look / Hold / Glance` 的示意；(b) 标准离线闭环在 `0–500 ms` 墙钟轴上于 `Alpamayo` 全量推理（`Full`，示意约 `400 ms`）期间强行暂停仿真世界（`Simulation paused`），让慢模型白拿“零延迟瞬时响应”的假象；(c) 在真实时间闭环（`0–500 ms` 场景/墙钟轴，图像每 `100 ms` 连续到达）中，`Alpamayo` 单次 `Full` 推理（约 `400 ms` 示意条）期间车辆只能复用旧规划，直接漏掉 `100 / 200 / 300 ms` 到达的 `3` 帧新图像（红叉 `Missed image`）才在 `400 ms` 产出一次规划（而在 Section 4.3 / Supp. C.2 的 RTX PRO 6000 实测中，`721 ms` 耗时更对应每 `7` 帧仅规划 `1` 次、漏掉中间 `6` 帧），相比之下 `GlanceDrive`（`Ours`）在同一时间窗内通过 `Look -> Hold -> Glance` 高频更新紧跟新帧。

## 实验结论与证据

### 跨家族开环与双协议闭环主要结果

论文在两个不同架构的开源推理型驾驶 VLA（`Alpamayo 1.5-10B` 与 `Qwen-Drive-1.0`）上测试同一套框架，涵盖开环连续流式评测 **PhysicalAI-AV**（3 组互斥国家分块抽样 $\times 100$ 段 `12 s @ 10 Hz` 片段，共 $3\times 11,900$ 步，另附 NVIDIA 官方 `644` 片段测试集核验）、长尾推理基准 **nuReasoning**（`1,000` 段验证集长尾片段）以及 **AlpaSim** 全部 `913` 个公开闭环场景：

| 评测基准与原表位置 | 模型与加速方法 | 核心规划 / 安全指标 | 单步延迟与加速比 |
| --- | --- | --- | ---: |
| AlpaSim 真实时间闭环 913 场景（RTX PRO 6000，Table 4 & Table S8） | Alpamayo 1.5 原始模型 | 碰撞 `0.188`（主责 `0.158`）/ 越界 `0.350` / AlpaSim 分（总 / 主责）：`0.17` / `0.18 km`（较离线暴跌 `-0.64 / -1.22`） | 推理耗时 `721 ms`（每 7 帧仅规划 1 次） |
| AlpaSim 真实时间闭环 913 场景（RTX PRO 6000，Table 4 & Table S8） | + FlashDrive（4-bit / 16-bit） | 主责碰撞 `0.066 / 0.100`，越界 `0.165 / 0.192`，主责得分 `0.63 / 0.45 km`（较离线跌 `-0.64 / -0.82`） | 推理耗时 `354 / 462 ms` |
| AlpaSim 真实时间闭环 913 场景（RTX PRO 6000，Table 4 & Table S8） | **+ GlanceDrive-static / -dynamic** | 主责碰撞 **`0.023 / 0.021`**，越界 **`0.078 / 0.088`**，总分 **`1.06 / 1.00 km`**，主责得分 **`1.68 / 1.55 km`**（较离线 `+0.23 / -0.04`） | 推理耗时 **`113 / 126 ms`**（dynamic 仅 50% 帧调 GPU） |
| AlpaSim 离线等待闭环 913 场景（H100，Table 1） | Alpamayo 1.5 vs FlashDrive vs **GlanceDrive-dynamic** | 主责碰撞：`0.024` vs `0.042` vs **`0.019`**；主责得分：`1.31` vs `1.33` vs **`1.52 km`**（总分 FlashDrive `1.02` vs 本文 `0.89`） | 整步含渲染 `1,320` vs `463` vs **`294 ms`**（**`4.49×`**） |
| AlpaSim 离线等待闭环 913 场景（H100，Table 1） | Qwen-Drive-1.0 vs **GlanceDrive-static / -dynamic** | 主责碰撞：`0.116` vs **`0.100`** / `0.107`；越界：`0.175` vs **`0.152`** / `0.156`；主责得分：`0.26` vs **`0.30 / 0.29 km`** | 整步 `1,326` vs `365 / 340 ms`（**`3.63× / 3.90×`**） |
| PhysicalAI-AV 开环流式（H100，Table 2） | Alpamayo 1.5 vs FlashDrive vs **GlanceDrive-static / -dynamic** | $\mathrm{minADE}_1$：`1.784` vs `1.715` vs **`1.452 / 1.458 m`**（$\mathrm{minADE}_6$：原模型 **`0.808`** vs `0.836 / 0.848`） | `1,284` vs `271` vs `166` / **`137 ms`**（**`7.74× / 9.34×`**） |
| PhysicalAI-AV 开环流式（H100，Table 2） | Qwen-Drive-1.0 vs **GlanceDrive-dynamic** | $\mathrm{minADE}_1$：`1.145` vs `1.160 m`（仅差 `1.5 cm`） | `1,414` vs **`233 ms`**（**`6.06×`**） |
| nuReasoning 1,000 长尾片段（H100，Table 3） | Alpamayo 1.5 vs FlashDrive vs **GlanceDrive-static / -dynamic** | 综合规划分 NPS：`68.55` vs `66.52` vs **`70.72 / 70.68`**；ADE：`1.50` vs `1.53` vs **`1.32 / 1.33 m`** | `1,615` vs `350` vs `193` / **`160 ms`**（**`8.36× / 10.10×`**） |
| nuReasoning 1,000 长尾片段（H100，Table 3） | Qwen-Drive-1.0 vs **GlanceDrive-static / -dynamic** | NPS：`63.68` vs **`64.67 / 64.47`**（ADE：`1.39` vs `1.42 / 1.43 m`） | `1,885` vs `260` / **`218 ms`**（**`7.26× / 8.63×`**） |

- **跨硬件边缘部署实测（Section 4.4，Figure 3 & Table S9）**：在工作站 RTX PRO 6000、消费级 24 GB RTX 4090 与车载嵌入式 **Jetson AGX Thor** 上，`GlanceDrive-dynamic`（保持 16-bit 权重）将 `Alpamayo 1.5` 每步延迟分别从 `701 / 1,056 / 3,098 ms` 压缩至 **`91 / 155 / 399 ms`**（加速 `7.70× / 6.83× / 7.77×`，较 4-bit FlashDrive 仍快 `1.4×–2.1×`），而 16-bit FlashDrive 在 RTX 4090 上直接 OOM。

### 逐步增益拆解与诚实的边界披露

- **速度与精度分别来自哪里（Table 5 & Table 6 逐步消融）**：作者在 PhysicalAI-AV 上把基础工程优化与算法创新严格逐行拆开——
  1. CUDA Graphs、静态 KV 缓存与单帧单次视觉编码（`+ Inference optimizations`）在精度不变下先把延迟从 `1,284 ms` 砍到 `590 ms`（`2.18×`）；注意论文坦承基线 `Alpamayo 1.5` 按 NVIDIA 官方发布代码运行（未开 CUDA Graphs），因此 `9.34×` 总加速比中约 `2.18×` 来自底层推理引擎工程优化，而相对已高度优化的 `FlashDrive`（`253–271 ms`）仍快约 `2×`。
  2. 流匹配步缓存（`590 -> 539 ms`，$\mathrm{minADE}_1$ `1.767 -> 1.621 m`）与零噪声初始化规划器（延迟不变，`1.621 -> 1.444 m`）是**单轨迹开环误差反超原模型的主要来源**（消除了随机噪声采样带来的帧间抖动，代价是多模态覆盖度 $\mathrm{minADE}_6$ 从 `0.807` 略升至 `0.850 m`）。
  3. **One-Pass Decide** 将延迟从 `539 ms` 直降至 `343 ms`（省去 `196 ms` 逐词解码），同时进一步把 $\mathrm{minADE}_1$ 从 `1.444` 改善至 `1.405 m`、$\mathrm{minADE}_6$ 改善至 `0.837 m`。
  4. **Glance 增量更新（static）** 再把延迟砍半至 `166 ms`（$\mathrm{minADE}_1$ 微升 `4.7 cm` 至 `1.452 m`）；最后加入 **Gaze Policy（dynamic）** 以 `23% Look / 43% Glance / 34% Hold` 的比例再省 `29 ms` 至 **`137 ms`**（误差仅变 `0.6 cm`）。若砍掉 Glance 只允许 `Look + Hold`（Table 6），虽能压到 `101 ms`，但 $\mathrm{minADE}_1$ 恶化至 `1.514 m`，无法满足误差容忍约束。
- **离线闭环中的非反应式追尾现象**：在离线 AlpaSim（Table 1）中，`FlashDrive` 的“全部事故里程分”（`1.02 km`）略高于 `GlanceDrive`（`0.86–0.89 km`），但拆解碰撞构成（Supp. C.2）可见：`GlanceDrive` 在 `913` 场中的主责前/侧碰仅 `17–18` 次（不到 `FlashDrive` `38–49` 次的一半），其余 `70–74` 次全是被不响应自车速度的日志回放后车追尾（因为 `FlashDrive` 平均车速略快）。一旦切入计入真实推理延迟的 Table 4，`FlashDrive` 因延迟越界与主责碰撞激增，总分反跌至 `0.41–0.54 km`，被 `GlanceDrive`（`1.00–1.06 km`）反超两倍左右。

## 应用场景与启发

`GlanceDrive` 最具实战价值的贡献有两层：其一是**应该成为今后所有驾驶 VLA 论文标配的“真实时间（real-time）闭环评测协议”**——模型参数量扩到 10B、思维链拉到几十个词后，如果只在暂停等待的仿真器或开环片段上刷分，就会完全漏掉 `Alpamayo 1.5` 越界率从 `8.5%` 暴涨到 `35.0%` 的灾难性延迟退化。任何面向实车部署的推理型驾驶模型，都应成对报告离线暂停分与计入实测推理延迟的闭环分。

其二是**“前缀树单次决策打分 + 锚定式增量 KV 更新”的免重训改造范式**：许多量产团队已投入重金训练好带思维链与扩散/流匹配动作专家的 VLA 基座，不愿再花数千 GPU 小时重训小模型。`One-Pass Decide` 无需任何训练、直接提取模型自身高频决策短语建前缀树即可砍掉自回归文本生成延迟；而以最近一次 `Look` 为固定锚点、配合双路门控注意力与按需 LoRA 的 `Glance` 机制，也为多模态世界模型与机器人 VLA 的高频流式视觉更新提供了现成模板。当车载端要求严格确定性最坏延迟时可选 `GlanceDrive-static`（`166 ± 4 ms`），追求多任务共享 GPU 平均能耗与吞吐时则选 `GlanceDrive-dynamic`。

## 局限与阅读风险

- **封闭决策短语集无法自由表达罕见复合因果**：`One-Pass Decide` 将开放式文本生成替换为对训练集高频短语集合（`82` 或 `56` 条）的并行分类打分。虽然实验证明这对常规及 nuReasoning 长尾轨迹规划足够有效，但它放弃了为从未见过的极端复合异常生成新颖自然语言解释与组合指令的能力，同时也截断了供人类事后审计的“since...”因果解释文本。
- **嵌入式端距真 10 Hz 仍有缺口且单次 Look 峰值延迟仍在**：尽管平均时间步延迟在 H100 / RTX PRO 6000 上压到了 `137 / 91 ms`，但在车载级 Jetson AGX Thor 上平均仍需 `399 ms/步`（Table S9）；且每当触发全量 `Look` 时，单次调用本身仍需约 `343 ms`（H100），在算力受限设备上后台异步流水排布与最坏尾延迟保障仍需系统级协同设计。
- **非反应式交通与未开源代码限制**：AlpaSim 的 `913` 个场景采用非反应式背景交通回放（且在偏离人类轨迹 `4 m` 处截断计分），尚未在背景车会主动博弈让行的反应式闭环或实车上检验；截至 `2026-12-15`，官方项目页 [glancedrive.github.io](https://glancedrive.github.io) 已上线，但推理引擎与训练代码尚未正式开源。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-15`）**：论文 `arXiv:2612.12009v1`（含完整补充材料 Sections A–D 与 Tables S1–S16）与项目主页 [glancedrive.github.io](https://glancedrive.github.io) 已公开；基座模型 [nvidia/Alpamayo-1.5-10B](https://huggingface.co/nvidia/Alpamayo-1.5-10B)、[QwenLM/Qwen-Drive-1.0](https://github.com/QwenLM/Qwen-Drive-1.0)、数据集 [PhysicalAI-AV](https://huggingface.co/datasets/nvidia/PhysicalAI-Autonomous-Vehicles)、仿真器 [NVlabs/alpasim](https://github.com/NVlabs/alpasim) 与对照基线 [z-lab/flashdrive](https://github.com/z-lab/flashdrive) 均已公开，本文 `GlanceDrive` 代码待发布。
- **最小实验**：无需等待 Glance 编码器开源，可先在公开的 `Alpamayo-1.5-10B` 与 `AlpaSim` 上直接复现**零训练的 `One-Pass Decide` + 无噪流匹配规划器 + 真实时间延迟计费闭环协议**：从训练片段采样提取约 80 条高频决策短语构建前缀树注意力掩码，在 RTX 4090 / H100 上对比“原始逐词生成推理”“截断仅生成决策短语”与“前缀树单次前向打分”在 `100` 个 AlpaSim 真实时间延迟场景下的推理耗时与主责碰撞/越界率。
- **成功信号**：零训练的 `One-Pass Decide` 单模块将单次全量 `Look` 延迟降低 `30%` 以上，且在 AlpaSim 真实时间闭环协议下显著降低原模型高达 `0.350` 的越界率与 `0.158` 的主责碰撞率，同时开环 $\mathrm{minADE}_1$ 不劣于完整推理文本。
- **停止/转向条件**：若在脱离 PhysicalAI-AV 分布的外部罕见交互场景（如交警手势指挥或逆行占道绕行）中，固定 `82` 条决策短语树频繁出现高熵平票并导致规划轨迹逊于自由文本推理，则应引入“低置信度回退机制”——仅在前缀树最高短语后验概率或裕度低于阈值时动态退回完整自回归因果推理。

### 来源与核验记录

- 依据版本：`arXiv:2612.12009v1`（`2026-12-07` 提交发布，含正文与完整 Supplementary Material），核验日期 `2026-12-15`。
- 全文核验范围：已完整核对正文 Sections 1–5 与补充材料 Sections A–D，包括 Eq. 1–6、Table 1（`tab:alpasim_nodelay`）、Table 2（`tab:paiav`）、Table 3（`tab:nureasoning`）、Table 4（`tab:alpasim_rt`）、Table 5（`tab:ablation`）、Table 6（`tab:calls`）及补充表 Tables S1–S16；已逐张打开核验 `public/assets/papers/glancedrive-realtime-driving-vla-figure-1.png`（原论文 Figure 2）与 `figure-2.png`（原论文 Figure 1）；已在线核验官方项目页 [glancedrive.github.io](https://glancedrive.github.io) 可访问且尚无公开代码仓库链接。
- 相关工作一手入口：FlashDrive（[本站报告](../flashdrive-vla-inference/)，arXiv:2608.12932）、Qwen-Drive-1.0（[本站报告](../qwen-drive-foundation-model/)，arXiv:2609.00111）、Alpamayo-R1 [arXiv:2511.00088](https://arxiv.org/abs/2511.00088) 与 [Alpamayo-1.5-10B Model Card](https://huggingface.co/nvidia/Alpamayo-1.5-10B)、BLUE [arXiv:2606.08684](https://arxiv.org/abs/2606.08684)（EMNLP 2026）、Think at 5 Hz [arXiv:2607.15621](https://arxiv.org/abs/2607.15621)。
- 未执行部分：官方 `GlanceDrive` 代码与权重尚未开源，本次未在本地 GPU 上重训 77M Glance 编码器或运行 913 场景 AlpaSim 闭环评测。
