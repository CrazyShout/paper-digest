---
{
  "id": "swift-asynchronous-world-action-driving",
  "tag": "end-to-end-autonomous-driving",
  "tags": [
    "end-to-end-autonomous-driving",
    "world-models",
    "autonomous-driving-testing"
  ],
  "title": "SWIFT: Slow World, Instant Freshness, and Timely Action for Asynchronous Autonomous Driving",
  "source": "arXiv 预印本 / arXiv:2611.23813v1 / https://arxiv.org/abs/2611.23813v1 / 固定全文 https://arxiv.org/html/2611.23813v1",
  "authors": [
    "Jiazhe Wang",
    "Tianyi Yang",
    "Ruihang Li",
    "Fan Lu",
    "Xianming Zeng",
    "Jianyun Xu",
    "Xingliang Liu",
    "Lei Yang"
  ],
  "affiliations": [
    "Hello Robotaxi",
    "Zhejiang University",
    "Tongji University"
  ],
  "comment": "SWIFT 通过双 GPU 异步解耦打破大模型驱动世界-动作模型的推理延迟瓶颈：慢速 2B Video DiT 后台按 1 Hz 周期刷新只读历史世界 K/V 缓存，快速 0.3B Action DiT 在 110–198 ms 内融合缓存世界表征与不足 20 ms 编码的新鲜多摄图像生成轨迹。在 NAVSIM 上取得 94.2 PDMS（比同步方案快 4.7 倍且保持同等精度），在 Bench2Drive 达到 80.30 DS（在 100–1000 ms 注入延迟下验证了实时响应的必要性），并于 Waymo E2E 隐藏测试获 8.0050 RFS。"
}
---

## 一句话定位

SWIFT 面向大型生成式世界-动作模型（WAM）在实车高延迟下的异步实时规划问题，利用“慢速世界更新 + 瞬时新鲜特征载体 + 快速动作生成”的双卡协同架构，在背景 GPU 运行 2B Video DiT 提取 2 秒前瞻世界上下文的同时，令前景 GPU 依托不足 $20\text{ ms}$ 的轻量编码器持续为每一决策步注入实时环视观测。[§1、§3](https://arxiv.org/html/2611.23813v1#S3) 在两张 H20 上，SWIFT 在开环 NAVSIM `navtest` 上以 $198.4\text{ ms}$（含 5.2M 候选评分器）取得 $94.2$ PDMS（无评分器 $102.3\text{ ms}$ 达 $90.7$ PDMS），相比同架构单卡同步方案提速 $4.7\times$；在 Bench2Drive 闭环下以 $109.9\text{ ms}$ 达到 $80.30 \pm 0.32$ Driving Score 并证明动作延迟升至 $1\text{ s}$ 时系统将崩溃（降至 $11.32$）；在 Waymo E2E 隐藏测试获得 $8.0050$ RFS。论文未公开代码与权重仓库链接，且异步机制本身需要双 GPU 并行算力支撑。[§4、§5](https://arxiv.org/html/2611.23813v1#S4)

## 论文要解决的问题

### 问题与假设

在千万级片段上预训练视频扩散模型（例如从头训练 71.4 PDMS → 载入 Cosmos-Predict2.5 权重 88.5 → 10M 驾驶片段联合预训练 90.7 PDMS）能带来极强的物理动态先验，但也带来了无法忽视的部署算力墙。[§1](https://arxiv.org/html/2611.23813v1#S1) 在 6–7 路环视图像上，即便省去解码视频帧步骤，2B 级 Video DiT 单次世界前向耗时仍逼近 $1\text{ s}$（NAVSIM $760.6\text{ ms}$、Bench2Drive $941.5\text{ ms}$）。同步按块（chunk）执行不仅把控制周期拖垮到近 1 秒，还使计算窗口内新采集的车端画面完全无法影响即将落地的转向与刹车决策。[§1、§4](https://arxiv.org/html/2611.23813v1#S4)

本文核心前提在于两点：第一，若把 Video DiT 的训练目标设为覆盖整个“后台计算延时 + 缓存复用间隔”的未来前瞻时间窗，那么在前景复用其旧时刻产生的只读 K/V 缓存仍能保留场景演变趋势；第二，突发近距离险情可通过仅占 $0.13\%\text{–}0.34\%$ 算力的冻结轻量级视觉编码器（新鲜特征载体）逐帧旁路注入，无需破坏或重刷慢速世界 K/V 库。[§3.1–3.3](https://arxiv.org/html/2611.23813v1#S3)

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| [Fast-WAM](https://arxiv.org/abs/2603.16666)（Tianyuan Yuan 等，2026，arXiv） | 提出推理阶段跳过视频生成去噪步骤、只利用带世界监督的共享表征做规划以提速。 | SWIFT 延续“推理不解码视频”思路，进一步针对环视驾驶中世界前向本身仍需近 1 秒的瓶颈，将其移入后台异步执行并增设前景瞬时新鲜分支。[§2、§3.1](https://arxiv.org/html/2611.23813v1#S3) |
| [SV-WAM](https://arxiv.org/abs/2609.03602)（Jinyang Wang 等，2026）与 [SimWAM](https://arxiv.org/abs/2608.07468)（Zongchuang Zhao 等，2026，arXiv） | 分别探索 6 视角环视高效世界-动作建模或利用未来视频仅作辅助训练目标，仍在单条决策关键路径上同步运行主干（NAVSIM 耗时 341.6 ms / 518.0 ms）。 | SWIFT 将 7 视角 2B Video DiT 移出决策关键路径，在同等精度甚至更高 PDMS（94.2 对 90.2/91.9）下把前景响应时间降至 198.4 ms / 102.3 ms（无需重编码世界缓存）。[§2、§4](https://arxiv.org/html/2611.23813v1#S4) |
| [AHA-WAM](https://arxiv.org/abs/2606.09811)（Jisong Cai 等，2026，arXiv） | 在 1–3 视角机械臂操作中使用观测引导的路由查询自适应调整已缓存规划 K/V。 | SWIFT 保持慢速世界 K/V 严格只读（互不污染），把最新观测通过轻量载体映射成独立并行的门控新鲜 K/V 组与 3D RoPE 连续时序坐标，直接适配 6–7 路自动驾驶多视角高延时场景。[§5、Table 24](https://arxiv.org/html/2611.23813v1#S5) |

## 方法和系统设计

### 输入输出与流程

系统分为并行在两块专用 GPU 上的慢、快双支路，协同工作在两个离散时间尺度上：[§3.1–3.4](https://arxiv.org/html/2611.23813v1#S3)

1. **后台慢速世界分支（GPU 1，更新周期 $T_{\mathrm{upd}} = 1.0\text{ s}$）**：每隔 $1\text{ s}$ 接收新一帧环视历史编码隐槽 $Z_s^{\mathrm{obs}}$（来自流式冻结因果 VAE），连同固定长度 $H$ 槽的历史滑窗输入 28 层、2B 参数的 Cosmos-Predict2.5 Video DiT $W_\theta$。模型采用块因果可见性掩码（仅能看当下及更早干净历史槽），产出只读多层 K/V 缓存 $\mathcal{C}_s = \{(K_{\mathrm{w},s}^{\ell}, V_{\mathrm{w},s}^{\ell})\}_{\ell=1}^{L}$ 以及末层残差流特征 $X_s \in \mathbb{R}^{N_{\mathrm{w}} \times 2048}$，通过 NVLink P2P 推送至前景；推理阶段彻底省略视频扩散去噪与像素解码。[§3.1、§4](https://arxiv.org/html/2611.23813v1#S3)
2. **前景瞬时新鲜分支（GPU 0，决策步长 $\Delta$：NAVSIM 0.5 s / Bench2Drive 0.1 s）**：在每个控制步 $t$，冻结的轻量载体 $E_{\mathrm{car}}$（实验验证了 3 类载体：重建型 Wan2.1 轻量自编码器 TAEW 耗时 $17.84\text{ ms}$、语义型 DINOv3 $16.97\text{ ms}$、TransFuser $19.23\text{ ms}$）将当前 6–7 路图像 $\mathbf{I}_t$ 编码为块特征 $Z_{\mathrm{f},t}$，再经可训练适配器加上相机空间嵌入与零初始化层门控 $g^\ell$ 生成新鲜特征 K/V 库 $\mathcal{F}_{t|s} = (K_{\mathrm{f},t|s}, \{V_{\mathrm{f},t|s}^{\ell}\})$。
3. **快速动作生成与可选评分（GPU 0，单步欧拉积分 $N_{\mathrm{ODE}} = 1$）**：28 层 0.3B Action DiT（匹配 $N_h=16, d_{\mathrm{head}}=128$ 的注意力头配置）读入加噪 $\mathrm{SE}(2)$ 航点增量 $A_\sigma$ 与当前自车条件 $e_t$（速度/运动学/导航），同时交叉关注世界缓存 $\mathcal{C}_s$ 与瞬时新鲜库 $\mathcal{F}_{t|s}$。当开启多候选排序时，Action DiT 以同一上下文在单批内并发去噪 $K=53$ 条轨迹（$21$ 个轨迹词典锚点先验 + $32$ 个高斯采样），交由一个 $5.2\text{ M}$ 参数的 4 层轻量 Transformer 评分器打分选优。[§3.4](https://arxiv.org/html/2611.23813v1#S3)

### 关键公式与直觉

SWIFT 能够把后台大模型的耗时与前台高频控制解耦，依赖三条调度守恒约束以及连续时序拼接机制：[§3.2、§3.3](https://arxiv.org/html/2611.23813v1#S3)

- **异步覆盖与不排队条件（式 (4)）**：设后台世界模型完成计算与跨卡传输耗时 $\tau_{\mathrm{w}}$，首次使用该快照的延迟为向上对齐到控制网格的 $\tau_{\mathrm{d}} = \lceil \tau_{\mathrm{w}} / \Delta \rceil \Delta$，于是前台读取缓存时的上下文年龄为 $a_t = t - s \in \{\tau_{\mathrm{d}}, \dots, \tau_{\mathrm{d}} + T_{\mathrm{upd}} - \Delta\}$（式 (3)）。为保证后台任务不积压且缓存始终落在训练时监督过的前瞻范围 $T_{\mathrm{pred}}$ 内，系统须满足：

$$
T_{\mathrm{pred}} \ge T_{\mathrm{upd}} + \tau_{\mathrm{w}}, \qquad \tau_{\mathrm{w}} \le T_{\mathrm{upd}}, \qquad \tau_{\mathrm{a}} \le \Delta
$$

  实验中均令 $T_{\mathrm{upd}} = 1.0\text{ s}$、$T_{\mathrm{pred}} = 2.0\text{ s}$（$H_b = 2$ 个未来目标槽）；NAVSIM 测得 $\tau_{\mathrm{w}} = 760.6\text{ ms}$（$T_{\mathrm{upd}}+\tau_{\mathrm{w}}=1.76\text{ s} \le 2.0\text{ s}$），Bench2Drive 测得 $\tau_{\mathrm{w}} = 941.5\text{ ms}$（$1.94\text{ s} \le 2.0\text{ s}$），从而覆盖全部复用时刻；唯 Bench2Drive 前台延迟 $\tau_{\mathrm{a}} = 109.9\text{ ms}$ 略超出 $\Delta = 100\text{ ms}$ 约 $10\text{ ms}$，后文通过人为注入延迟量化其实际影响。[§3.2、§4](https://arxiv.org/html/2611.23813v1#S4)

- **连续 RoPE 时序位置对齐与联合注意力（式 (5)）**：为了避免在后台每新推一槽并驱逐最旧历史槽时重新旋转整块世界 K/V，系统维持缓存中世界键 $\mathcal{C}_s$ 原有的绝对 3D 旋转位置不变；若最新缓存快照槽编号为 $p_s$，则当前新鲜特征键与动作查询分别旋转至连续时间坐标 $r_{\mathrm{f}}(t) = p_s + f_{\mathrm{v}} a_t$ 与 $r_{\mathrm{a}}(t+j\Delta) = p_s + f_{\mathrm{v}}(a_t + j\Delta)$。第 $\ell$ 层动作注意力输出统一写为：

$$
O_{\mathrm{a}}^{\ell} = \mathrm{softmax}\!\left(\frac{Q_{\mathrm{a}}^{\ell}[K_{\mathrm{w},s}^{\ell}; K_{\mathrm{f},t|s}; K_{\mathrm{a}}^{\ell}]^{\top}}{\sqrt{d_{\mathrm{head}}}} + M_{\mathrm{a}}\right)\![V_{\mathrm{w},s}^{\ell}; V_{\mathrm{f},t|s}^{\ell}; V_{\mathrm{a}}^{\ell}]
$$

  掩码 $M_{\mathrm{a}}$ 确保同一控制步下相互独立的 $K$ 组候选动作彼此隔离，既共享同一个 $\mathcal{C}_s$ 与 $\mathcal{F}_{t|s}$，又禁止世界查询反向读取动作与新鲜令牌，维持世界缓存纯粹只读。[§3.3](https://arxiv.org/html/2611.23813v1#S3)

- **轨迹联合优化与评分代理（式 (6) 评分聚合与式 (7) 联合损失）**：第一阶段冻结 $\mathcal{E}_{\mathrm{VAE}}$ 与 $E_{\mathrm{car}}$，联合优化 $W_\theta$、动作流速度场 $v_\eta$ 及新鲜适配器，总损失为式 (7) $\mathcal{L} = \lambda_{\mathrm{v}}\mathcal{L}_{\mathrm{v}} + \lambda_{\mathrm{a}}\mathcal{L}_{\mathrm{a}} + \lambda_{\mathrm{traj}}\mathcal{L}_{\mathrm{traj}}$（权重取 $(1, 10, 3)$，分别对应未来视频隐槽流匹配、动作流匹配与 $\mathrm{SE}(2)$ 解码路径 $L_1$ 损失），期间动作梯度直接反传进 $W_\theta$ 以塑造更利规划的世界隐状态。第二阶段冻结生成器，单独利用双源场景内存 $[X_s; Z_{\mathrm{f},t}]$ 训练 $5.2\text{ M}$ 评分器预测 NAVSIM 6 项子指标概率 $\hat y_{i,m}$，并按式 (6) 的 PDMS 公式聚合 $u_i = \hat y_{i,\mathrm{NC}}\hat y_{i,\mathrm{DAC}}(5\hat y_{i,\mathrm{TTC}}+5\hat y_{i,\mathrm{EP}}+2\hat y_{i,\mathrm{Comfort}})/12$ 择优。[§3.4、§3.5](https://arxiv.org/html/2611.23813v1#S3)

### 训练与推理

预训练阶段从公开 Cosmos-Predict2.5-2B 初始化并在 1M 与 10M 无重叠开源视频-轨迹片段上联合预训练世界与动作头（无须任何 3D 框或高精地图标签）。[§1、§5.1](https://arxiv.org/html/2611.23813v1#S5) 在下游 NAVSIM、Bench2Drive 与 Waymo E2E 上进一步微调时，显式按预定上下文年龄范围（例如 NAVSIM 为 $a_t \in \{1.0, 1.5\}\text{ s}$，Bench2Drive 为 $1.0\text{–}1.9\text{ s}$）打包联合序列。推理时，NAVSIM 多候选模式需依赖由仿真器派生子指标监督训练出的轻量评分器；而 `w/o scorer` 与 Bench2Drive 闭环模式则全程零人工派生规则标签运行（单步 $K=1$ 采样，结合 0.1 s 滚动时域执行）。[§3.4、§4](https://arxiv.org/html/2611.23813v1#S4)

## 关键图与可视化结果

![图 1：SWIFT 慢世界-瞬时新鲜-快动作双卡异步架构总览](../../assets/papers/swift-asynchronous-world-action-driving-figure-1.png)

图 1（原论文 `Fig. 3`）全景呈现了 SWIFT 的数据与张量流动：[§1、§3](https://arxiv.org/html/2611.23813v1#S3) 左上方 7 路环视历史帧经 VAE 送入蓝色框 28 层 `Slow Video DiT (2B)` 生成 `World K/V`，注意红色虚线叉标识 `Video Q` 严格禁止回看 `Action K/V`；左中 `Current ego`（含 `Navi.` 与 `Goal`）沿蓝色虚线分别注入 `Slow Video DiT` 前端的 `Observation + condition` 以及 `Fast Action DiT (0.3B)` 顶部的 `Condition embedding`。左下角同一时刻的实时 7 路图像则进入橙色 `Freshness Carrier`（<20 ms），单独经 `Freshness adapter`（配合相机空间嵌入）生成橙色新鲜 K/V 库。中央粉色 `Fast Action DiT (0.3B)` 将 `World`、`Fresh`、`Action` 三组 K/V 拼接执行联合注意力，输出未来轨迹并经右上 `Scorer` 从多模态候选（Wait/Follow/Overtake 等）择优；右下角展示的是由 `Slow Video DiT (2B)` 末端的 `Future context` 经 `VAE decoder` 解码出的自回归未来视频示意图（明确注明 `Visualization only`，不进入规划闭环）。

![图 2：跨双 GPU 的异步世界计算、前瞻复用窗口与前景高频率控制时间轴](../../assets/papers/swift-asynchronous-world-action-driving-figure-2.png)

图 2（原论文 `Fig. 4`）详细刻画双 GPU 时刻对齐逻辑与不等式约束：[§3.2](https://arxiv.org/html/2611.23813v1#S3) 上部蓝轴为慢速视频计算轴，冷启动完毕后每隔 $T_{\mathrm{upd}}$（如 `Tv1`、`Tv2`）触发一次耗时 $\tau_{\mathrm{w}}$ 的世界更新（`World update context 1, 2, ...`）；其下三条水平覆盖带清晰说明为何每组生成上下文 `Future context k` 在训练期必须具备不小于 $T_{\mathrm{upd}} + \tau_{\mathrm{w}}$ 的前瞻跨度——才能无缝罩住后台在算下一版缓存、前台复用当前 `Reuse C0/C1/C2` 的每一帧。下部红轴上（`Ta0–Ta1` 处标有 `Ego state and freshness` 等待缓存），快动作模块在每个控制点 `Ta2, Ta3, ...` 同步叠加左侧行名对应的橙色 `Current inputs`（新鲜视觉与自车状态输入），滚动输出平滑衔接的执行与重规划轨迹（实心圆/空心圆）。

## 实验结论与证据

### 设置与指标

实验在三大权威基准开展：[§4](https://arxiv.org/html/2611.23813v1#S4)

1. **NAVSIM v1（`navtest`）**：7 视角图像、0.5 s 步长，对比标准 PDMS（满分 100）及其子项（NC、DAC、EP、TTC、Comfort）与双 H20 前台推理耗时（包含 H2D/编码/去噪/评分/回传，CUDA 同步测得 200 次均值，另附同期方法对照的论文报告与同硬件复测说明）。
2. **Bench2Drive 闭环仿真（CARLA，220 条标准路线）**：6 视角 $288\times 512$ 输入、0.1 s 控制步长，采用 DINOv3 载体 + $K=1$ 方案（无评分器，报告 3 个随机种子均值与样本标准差），对比路线得分 DS（$\uparrow$）、成功率 SR（% $\uparrow$）、急刹与让行专项率及 $d \in \{0, 100, 500, 1000\}\text{ ms}$ 人为控制延迟注入实验。
3. **Waymo E2E 公开验证集（含载体分辨率消融的 478 场景）与隐藏测试集**：评测 Rater Feedback Score（RFS $\uparrow$）与 $\mathrm{ADE}_3 / \mathrm{ADE}_5$（$\downarrow$）。

### 主要结果与比较

| 评测设置与原表位置 | 方法 / 配置 | 关键指标及单位 | 比较条件与边界 |
| --- | --- | --- | --- |
| NAVSIM `navtest`（Table 2） | DriveLaW / SV-WAM / SimWAM（已有 WAM） | PDMS：$89.1$（710.0 ms）/ $90.2$（341.6 ms）/ $91.9$（518.0 ms） | 各对照按原论文硬件测得同步延迟，SimWAM 使用 1 视角且需派生标注。 |
| NAVSIM `navtest`（Table 2 & 20） | `SWIFT w/o scorer` / `SWIFT w/ scorer` | PDMS：$\mathbf{90.7}$（$102.3\text{ ms}$，零标注）/ $\mathbf{94.2}$（$198.4\text{ ms}$，含评分器） | 使用 7 视角 7 秒历史；相同模型下同架构单卡同步对照耗时 $927.6\text{ ms}$ 得 $93.9$ PDMS，异步快 $4.7\times$（Table 20）。 |
| Bench2Drive（Table 3） | PerlAD / UniDrive-WM | DS / SR：$78.70$ / $57.27\%$；$79.31$ / $56.42\%$（2500 ms） | UniDrive-WM 耗时 $2.5\text{ s}$，Emergency Brake $79.98\%$，Give Way $40.00\%$。 |
| Bench2Drive（Table 3 & 21） | `SWIFT`（0 ms 协议 / 100 ms 注入 / 1000 ms 注入） | 标准：DS $\mathbf{80.30 \pm 0.32}$，SR $56.36 \pm 0.79\%$，Emerg. Brake $\mathbf{88.33\%}$，Give Way $\mathbf{60.00\%}$，$109.9\text{ ms}$；100 ms：$75.62$ DS；500 ms：$50.24$；1000 ms：$11.32$ | 注入延迟 $d=1000\text{ ms}$（贴近 $941.5\text{ ms}$ 同步世界更新耗时）时 660 趟运行仅完成 6 趟，实证亚百毫秒响应刚需。 |
| Waymo E2E 隐藏测试（Table 4 & 6） | AutoVLA / Poutine / SimWAM + RL / `SWIFT (fine-tuned)` | RFS / $\mathrm{ADE}_5$：$7.5566$ ($2.9580$) / $7.9860$ ($2.7419$) / $7.84$ ($2.68$) / $\mathbf{8.0050}$ ($\mathbf{2.5969}\text{ m}$) | Waymo 公开验证零样本对比：`SWIFT` $7.7841$ 对 `Poutine-Base (CoVLA)` $7.74$；公开验证微调 `SWIFT` $8.2723$。 |

### 消融与证据边界

1. **核心组件有效性**（Table 15，`K=1` 基准 $90.7$ PDMS）：若训练期去掉慢世界上下文 $\mathcal{C}_s$（纯前景决策），PDMS 跌至 $87.9$；若在评估期屏蔽新鲜载体 $E_{\mathrm{car}}$（只能依靠至少 $1.0\text{ s}$ 前的旧缓存），PDMS 跌至 $89.0$；取消零初始化层门控直接固定 $g^\ell=1$ 则略降至 $90.1$；采用六头评分器（$94.2$）优于单一 PDMS 预测头（$93.7$）。[§4](https://arxiv.org/html/2611.23813v1#S4)
2. **载体通用性与延迟量化边界**：在 Waymo 公开验证集全部 478 场景（479 个决策步）上，当强制注入非零缓存年龄 $a_t = 0.1\text{–}0.7\text{ s}$ 时，启用新鲜载体后的 8 视角 `480x832` RFS 从 $a_t=0$ 时的 $8.1348$ 仅轻度回落至 $8.0795$（Table 13），且对比证明重建系特征（TAEW）与语义系特征（DINOv3）均可担当载体。[§3.3、§4](https://arxiv.org/html/2611.23813v1#S4) 不过，NAVSIM 标准对比的耗时口径与部分对照不完全同卡（且双卡异步仍需并行占满两张 H20，两卡折合每步计算总消耗约 $578.7\text{ ms}$ 对单卡同步 $927.6\text{ ms}$），且目前未测试超过 $1\text{ s}$ 以上的极长后台卡顿或单卡显存缩水版本下的退化表现。[§4](https://arxiv.org/html/2611.23813v1#S4)

## 应用场景与启发

1. **大参数驾驶世界模型低延迟上车的可行解耦模板**：对于已训练好重型时序视频主干（2B–7B DiT）的研发团队，SWIFT 给出了无需推翻原有世界预训练的并行工程接口——利用“读/写严格分离的双卡世界 K/V 缓存 + $15\text{–}20\text{ ms}$ 小型图像适配器 + 连续时间坐标 3D RoPE 注入”，直接把原本近 $1\text{ s}$ 的规划闭环响应缩短至 $100\text{ ms}$ 量级。
2. **结合反事实急险考验评估实时避险潜力**：鉴于 ReactBench-AD 等基准表明单靠常规开环分数无法确保避障（`w/o scorer` 在 NAVSIM 分数高达 90.7），下一步若将 SWIFT 的瞬时新鲜载体直接接入紧急制动与横穿行人反事实测试集，将很有望验证该快通道相比同步重主干方案是否在突发近障下保留更好的灵敏度。

## 局限与阅读风险

1. **硬件与工程依赖较重，且开源情况待确认**：主实验依赖两张通过 NVLink P2P 通讯的 NVIDIA H20（并配合 `torch.compile` 与 CUDA Graphs），尚未评估在算力更紧凑的车端芯片上的并行切分与显存带宽收益；论文全文未提供代码、权重或预训练 10M 清洗配方链接。[§4](https://arxiv.org/html/2611.23813v1#S4)
2. **Bench2Drive 109.9 ms 前台延迟仍略高出 100 ms 步长**：如文中注入 100 ms 延迟实验中 DS 即从 $80.30$ 降至 $75.62$，意味着即便有异步框架，前景 Action DiT（0.3B）连同图像传输的端到端延迟在 $10\text{ Hz}$ 高频控制下仍需继续压缩，或通过动作块微步补偿消除这 $10\text{–}100\text{ ms}$ 间隙。[§3.2、§4](https://arxiv.org/html/2611.23813v1#S4)
3. **非零缓存陈旧度在部分极罕见高速转折场景下的失效未单独拆解**：新鲜载体（约 $17\text{–}19\text{ ms}$）通常冻结且容量远小于 2B 世界模型，若环境结构在后台更新周期 $1\text{ s}$ 内发生强非局部拓扑突变，仅凭零初始化门控旁路能够纠正多大规模的高阶规划偏差仍欠缺专题强干扰评测。

## 后续跟进

### 最小验证与停止条件

- **当前资源**：论文主方法代码、10M 联合预训练世界模型与 SWIFT 检查点尚未随 `arXiv:2611.23813v1` 公开（release pending，核验日期 2026-11-21）；其基础依赖组件如 Cosmos-Predict2.5 2B、Wan2.1 TAEW、DINOv3 以及 NAVSIM/Bench2Drive/Waymo E2E 基准均为公开可用资产。
- **最小实验**：在拥有公开代码与权重的单步 WAM 基线（如 SimWAM/DriveWAM 或同类 DiT 规划器）上自建轻量验证：固定世界特征快照在 $t-1.0\text{ s}$ 缓存不变（模拟 $a_t = 1.0\text{ s}$ 陈旧缓存），对比“无实时特征旁路”与“加入一个冻结 DINOv3/TAEW 小编码器 + 连续 RoPE 注入 + 零初始化门控层”在常规与紧急制动/突然插车片段上的表现与单步推理耗时。
- **成功信号**：冻结主干在世界缓存滞后 $1.0\text{–}1.5\text{ s}$ 条件下接入轻载体微调后，能保住 $a_t = 0$ 基线 $98\%$ 以上的开环与闭环分值，且在突发近景干扰（例如急停测试集）下的反应率显著高于屏蔽新鲜载体的消融分支，同时前景计算时延 $< 25\text{ ms}$（加上 Action DiT 控制在 $120\text{ ms}$ 内）。
- **停止/转向条件**：若在延迟注入大于 $1\text{ s}$ 或单卡部署受限条件下，单靠轻载体不足以处理动态交互博弈转弯且两卡开销不可接受，则应转向蒸馏精简单卡小世界模型或混合几何规划安全包络（shield）方向。

### 来源与核验记录

- **主来源**：arXiv 预印本 `arXiv:2611.23813v1`（摘要页：`https://arxiv.org/abs/2611.23813v1`，HTML 全文：`https://arxiv.org/html/2611.23813v1`，本地已归档 LaTeX 源码 `sections/0–9`、`tables/` 及 `main.bbl`，核验日期 2026-11-21）。
- **关键数据核对**：核心异步调度公式（式 (3)–(7)）、连续 RoPE 位置与联合注意力公式核对自 `sections/3_method.tex`；H20 耗时与同步/异步对比数据（`760.6 ms` / `941.5 ms` / `102.3 ms` / `198.4 ms` / `927.6 ms`）核对自 `§4` 对应 `sections/6_runtime.tex` 与 `Table 1`（`timing.tex`）；NAVSIM `94.2` / `90.7`、Bench2Drive `80.30±0.32`、延迟注入 `75.62 / 50.24 / 11.32`、Waymo 隐藏测试 `8.0050` 与消融数据核对自 `Table 2–4, 6, 13, 15, 20–21, 24`（`tables/*.tex`）；原图已打开 `swift-asynchronous-world-action-driving-figure-1.png` 与 `swift-asynchronous-world-action-driving-figure-2.png` 核查图注与结构连接。
- **关联文献一手核验**：[Fast-WAM](https://arxiv.org/abs/2603.16666)、[SV-WAM](https://arxiv.org/abs/2609.03602)、[SimWAM](https://arxiv.org/abs/2608.07468)、[AHA-WAM](https://arxiv.org/abs/2606.09811)、[DriveWAM](https://arxiv.org/abs/2605.28544) 及 `main.bbl` 中的 [DriveLaW](https://arxiv.org/abs/2512.23421) 均已核对原始出处。本次未执行硬件性能剖析或端到端重训实验。
