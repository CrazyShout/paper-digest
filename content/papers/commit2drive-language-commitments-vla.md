---
{
  "id": "commit2drive-language-commitments-vla",
  "tag": "end-to-end-autonomous-driving",
  "tags": [
    "end-to-end-autonomous-driving",
    "autonomous-driving-testing"
  ],
  "title": "Commit2Drive: Perception-Grounded Language Decisions as Commitments for Trajectory Planning in Vision-Language-Action Driving Models",
  "source": "arXiv:2611.34614v1 (2026-11-25) | https://arxiv.org/abs/2611.34614 (code release pending as of 2026-11-30)",
  "authors": [
    "Zikai Zhang",
    "Hubert P. Shum",
    "Toby Breckon"
  ],
  "affiliations": [
    "Department of Computer Science, Durham University"
  ],
  "comment": "诊断现有 VLA 在闭环中普遍“言行不一”（MindDrive 纵向言行差 83.5%、SimLingo 49.3%），提出以感知事实约束下的参数化承诺、运动学 Maneuver Bank 与反事实一致性损失重塑规划接口，以轻量 0.5B 模型在 Bench2Drive 达 78.50 DS / 55.91% SR 并将闭环言行差骤降至 1.8%，且支持免重训接入规则决策，但“言与物理执行差”仍高达 52.4% 且代码待发。"
}
---

## 一句话定位

`Commit2Drive` 直击驾驶 VLA 最尴尬的信任裂缝——模型口头上说“减速/保持慢速”，生成的轨迹却在加速撞向行人（作者实测 MindDrive 闭环纵向“言—规差”高达 `83.5%`，SimLingo 亦达 `49.3%`）。该方法将语言决策改写为带连续目标参数（刹停距离或终点速度）的**感知接地承诺（commitment）**，通过不含 LLM 隐状态的运动学查表器 **Maneuver Bank**、自动反事实多决策数据管线与一致性损失，训练动作专家必须服从场景中每一种合法决策；仅用轻量 `Qwen2-0.5B` 在 Bench2Drive 220 路线取得 `78.50` DS / `55.91%` SR（本地同环境复现超越 MindDrive `+5.26` DS / `+9.32%` SR），将闭环“言—规差（say-do gap）”从 `83.5%` 猛压至 `1.8%`（强制干预服从率 `≥99%`），并天然允许交通灯/防碰撞规则零重训直接驱动动作专家。需注意单步规划与重规划实际执行之间的“言—执差（say-exec gap）”仍留有 `52.4%`，且代码处于待发布状态。

## 论文要解决的问题

### 问题与假设

主流 VLA 驾驶模型（ORION、SimLingo、MindDrive 等）虽能同时输出语言解释/元动作与连续轨迹，但语言与动作之间缺乏真正的因果约束。作者对已开源的闭环 VLA 做了系统干预审计（正文 Table `tab:gap` 与附录 `supp:tab:gapfull`、`supp:tab:follow`、`supp:tab:probes`）：

- **言行严重背离**：MindDrive 在 Bench2Drive 闭环的 `24,317` 帧中，口头速度决策与规划轨迹不一致的比例高达 `83.5%`（在验证集冲突中 `71%` 是语言错了、`13%` 是轨迹错了，因为在线 RL 主要奖励轨迹而忽视了语言）；SimLingo 在 `19,149` 帧上的纵向言—规差也达 `49.3%`。
- **决策 Token 退化为无语义索引**：在 `3,434` 帧验证子集上强行切换 MindDrive 的 7 个速度 Token，`86%` 场景下它们对应的候选轨迹竟落入同一机动类别，终点平均只隔 `0.51 m`，强迫切换后的动作服从率仅 `27%–30%`（SimLingo 强行改写评述后的平均服从率也只有 `32%`）。

问题根源有二：其一，训练数据中每帧只有“一条专家轨迹配一条未经轨迹核验的语言标签”，动作专家仅凭视觉隐状态就能抄近路复现专家轨迹、完全无视语言条件；其二，决策以隐状态或无语义索引接入规划器，无法对其施加可验证的运动学边界约束。Commit2Drive 假设：只要用确定性规则 $\Phi(a)$ 从轨迹双向绑定离散机动类别与连续数值目标，并在同一画面里把所有安全合法的反事实决策与对应轨迹一起喂给动作专家训练，就能迫使动作专家真正听命于决策承诺。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| MindDrive（ECCV 2026，[arXiv:2512.13636](https://arxiv.org/abs/2512.13636)） | 共享 Qwen2-0.5B 双 LoRA（决策专家 + 动作专家），用在线 RL 按轨迹奖励优化决策选择，Bench2Drive 报告 `78.04` DS / `55.09%` SR（本文 RTX 4090 复现 `73.24` / `46.59%`）。 | Commit2Drive 沿用其 0.5B 双专家底座与两阶段 IL+RL 流程，但将无语义索引替换为 Maneuver Bank 承诺查表 + 反事实多决策一致性训练，把纵向言—规差从 `83.5%` 降至 `1.8%`，强制干预终点间距从 `0.51 m` 拉开到 `8.38 m`。 |
| SimLingo（Renz et al., CVPR 2025，[arXiv:2503.09594](https://arxiv.org/abs/2503.09594)） | 基于 InternVL2-1B，在私有扩展数据上用 Action Dreaming 训练指令跟随，Bench2Drive 达 `85.07` DS / `67.27%` SR，指令跟随率 `94%–99.9%`。 | 作者干预实验发现 SimLingo 仅服从“外部指令”，而自身自由生成的评述与规划轨迹言—规差仍高达 `49.3%`（强制改评述服从率仅 `32%`）；Commit2Drive 直接把模型自己的决策输出变成硬接口承诺，且仅在标准 1000-clip base set 训练。 |
| DriveMA（2026，[arXiv:2605.31271](https://arxiv.org/abs/2605.31271)） | 从专家未来运动标定可验证元动作并在 RL 阶段奖励元动作与轨迹一致。 | DriveMA 仍未在训练期对同一场景的多条反事实可执行轨迹联合监督动作专家，也未建立免 LLM 隐状态解耦的规则直驱查表器。 |
| Rethink-CF（[本站报告](../rethink-cf-vlm-counterfactual-shortcut/)，NeurIPS 2026）与 Cartender（[本站报告](../cartender-counterfactual-language-driving/)） | Rethink-CF 揭露纯文本 CF 监督会沦为与视觉脱节的保守捷径；Cartender 亦通过学习“未采取的驾驶反事实”实现可验证语言条件规划。 | Commit2Drive 在闭环 Bench2Drive 端到端架构上用“感知检测事实文本化 + 占格碰撞过滤反事实 + VLM 盲审修错 + Maneuver Bank 查表解耦”闭环落地了这一路线，并精确拆出了“言—规差（`1.8%`）”与“言—执差（`52.4%`）”两段剩余边界。 |

## 方法和系统设计

### 输入输出与流程

Commit2Drive 基于 `EVA-02-L` 视觉编码器与 `Qwen2-0.5B` 双 LoRA 底座（决策专家 $\pi_d$ 与动作专家 $\pi_g$，LoRA rank `16`），规划未来 `3 s`（$N_s=6$ 个 `2 Hz` 速度航点），数据流分为四步：

- **感知事实接地与合法决策集**：感知检测头实时提取交通灯状态、前方最多 6 个关键目标、前车跟车时距及走廊内弱势交通参与者，按固定模板渲染为简短感知事实句 $F$（如 `"Traffic light: red, affects ego."`）注入决策专家提示词；交通规则与安全可行性共同界定合法决策集 $\mathcal{D}_F \subseteq \{\mathrm{STOP}, \mathrm{SLOW}, \mathrm{KEEP}, \mathrm{ACCEL}\}$。
- **参数化语言承诺（Commitment）**：决策专家在特殊符号 `<commit>` 处同步生成自然语言决策句与结构化承诺 $c = (d, \theta)$，其中 $d \in \mathcal{D}_F$ 为四类纵向机动之一，$\theta$ 为连续目标参数（对 `stop` 为刹停距离 $0\text{–}80\text{ m}$ 按 `2 m` 离散化，对其他三类为终点速度 $0\text{–}15\text{ m/s}$ 按 `1 m/s` 离散化）。确定性规则 $\Phi(a)$ 反向读出任意轨迹的机动类别：终点速度 $<0.5\text{ m/s}$ 为 `stop`，速度变化幅度 $>1\text{ m/s}$ 为 `slow`/`accel`，否则为 `keep`。
- **运动学 Maneuver Bank 查表映射**：决策承诺 $c=(d,\theta)$ 连同当前车速 $v_0$ 进入不含任何 LLM 隐状态的查表模块，先查得 64 维类别嵌入 $\mathbf{E}[d]$，加上经 4 频傅里叶编码 $\gamma(\cdot)$ 映射的参数偏移得到承诺码 $z$；再由接地头 $G$ 解码出 6 步标称速度曲线 $\hat{w}$，连同 $z$ 和 $v_0$ 经零初始化残差融合 MLP $f$ 注入动作专家的速度分支 $g$（路径分支保持冻结），生成最终轨迹 $a$。
- **反事实数据管线与免重训规则接管**：在 Bench2Drive 官方 base set（`950` 训练 / `50` 验证 clip，共 `196,769` / `10,806` 标注帧）上，规则函数先从专家未来 3 s 读取真值承诺，再保持专家路径几何不变、对其余决策重定时长生成 `422,141` 条反事实轨迹，并在占格图上回放碰撞与红灯/停车线禁令，保留 `334,315` 条合法反事实执行；随后由 `Qwen3-VL` 充当盲审员与编辑员抽审修错并回溯修正生成规则。由于 Maneuver Bank 仅读 $(d, \theta)$ 而不碰 LLM 隐状态，推理时任意规则模块 $r(s)$（如红灯停车或 TTC 紧急避撞规则）触发即可绕过决策专家直接下发承诺驱动同一动作专家，无需微调。

### 关键公式与直觉

**带一致性约束的规划目标与 Maneuver Bank 查表（论文 Eq. 3–4）**：作者将原 MindDrive 的无语义索引选择改写为显式决策约束形式，并通过查表模块落地：

$$
a^* = \arg\max_{a \in A, \, d \in \mathcal{D}} \pi_d(d \mid V, L) \cdot \mathbb{I}\left[\Phi(a) = d\right] \cdot \pi_g(a \mid V, L, d)
$$

$$
z = \mathbf{E}[d] + \psi\left(d, \gamma(\theta), \gamma(v_0)\right), \qquad \hat{w} = G(z, v_0), \qquad a = g\left(h_a + f([h_a; z; \hat{w}; v_0])\right)
$$

其中 $\mathbb{I}[\Phi(a)=d]$ 要求规划轨迹经确定性读出函数 $\Phi$ 后必须兑现所承诺的决策 $d$（推理期不设硬投影，靠训练松弛习得，因此并非数学绝对保证）；查表公式把语言侧的 $(d, \theta)$ 彻底隔离于决策专家隐状态，既杜绝了信息泄漏捷径，又保证了规则函数 $r(s)$ 可无缝接管。

**全合法反事实集合上的一致性损失（论文 Eq. 5–6）**：对每帧的全部合法决策 $k \in \mathcal{D}_F$（专家决策取专家轨迹，其余取反事实轨迹 $\bar{a}_k$），同时施加三项约束：

$$
\mathcal{L}_{\mathrm{ground}} = \lVert \hat{w}_k - w(\bar{a}_k) \rVert_1, \qquad \mathcal{L}_{\mathrm{sem}} = \left[m - \rho_k(\hat{w}_k)\right]_+
$$

$$
\mathcal{L}_{\mathrm{exec}} = \lambda_p \lVert a_k - \bar{a}_k \rVert_1 + \left[m - \rho_k(w(a_k))\right]_+ + \lvert \Theta(a_k) - \theta_k \rvert
$$

总一致性损失在 $\mathcal{D}_F$ 上取平均（超参数 $m = 0.3\text{ m/s}, \lambda_p = 3$）。这里 $w(\cdot)$ 为速度曲线，$\rho_k(\cdot)$ 为速度曲线到决策 $k$ 分类边界的有符号距离，$\Theta(\cdot)$ 读取轨迹终点参数。直觉上，$\mathcal{L}_{\mathrm{ground}}$ 与 $\mathcal{L}_{\mathrm{sem}}$ 确保查表码 $z$ 解码出的标称速度曲线本身就严格属于决策 $k$，而 $\mathcal{L}_{\mathrm{exec}}$ 强迫同一视觉场景在喂入不同决策 $k$ 时产出截然不同且参数精准的轨迹，从而彻底堵死“只看画面忽略决策”的训练捷径。

### 训练与推理

模型在 4 张 NVIDIA A100 上经 IL 与在线 RL 两阶段训练：动作专家以公开的 MindDrive 纯 IL 权重初始化；IL 阶段先用 LoRA 微调决策专家学习在感知事实下做承诺，再冻结其余全部模块、在每三个训练 clip 取一（`317/950` clip、`65,398` 标注帧）上只训练 Maneuver Bank、融合 MLP $f$ 与速度分支 $g$（40 epochs）；在线 RL 阶段沿用 MindDrive 的 PPO 设置并增加完赛进度奖励更新决策专家 LoRA。闭环评测于单张 RTX 4090 上运行（多随机种子取中位数）：纯模型单步中位耗时 `259.8 ms`（感知 `189.8 ms` + 决策 `35.5 ms` + 规划 `33.1 ms`），与 MindDrive（`246.2 ms`）与 ORION（`251.1 ms`）相当；当外部规则触发替代决策专家时，决策耗时由 `35.5 ms` 降至 `5.4 ms`（总模型时间 `216.7 ms`）。代码仓库目前尚未公开。

## 关键图与可视化结果

![Figure 2：Commit2Drive 感知接地承诺、Maneuver Bank 与一致映射框架](../../assets/papers/commit2drive-language-commitments-vla-figure-1.png)

原论文 Figure 2（`fig/fig2_framework.pdf`）以颜色清晰区分三大模块：上方蓝色虚线框为决策专家，读取冻结检测头渲染的感知事实 $F$ 与指令 $L$，在合法集（红灯禁选 `KEEP`/`ACCEL`）内输出文本句与承诺 `STOP · 17 m`（亦可由灰框规则函数 $r(s)$ 旁路下发）；中部紫色框展示 Maneuver Bank 查表、解码标称速度 $\hat{w}$ 及三项一致性损失；底部绿色框显示只训练融合层 $f$ 与速度分支 $g$、保持视觉编码器与路径分支冻结，形成低成本高一致的耦合接口。

![Figure 4：Bench2Drive 路线 11381 行人横穿场景闭环对照](../../assets/papers/commit2drive-language-commitments-vla-figure-2.png)

原论文 Figure 4（`fig/fig4_qualitative_tokens.pdf`）直击闭环安全后果：在 Town12 `VehicleTurningRoutePedestrian` 场景中，MindDrive 连续 5 帧嘴上说着 `Maintain Slow/Moderate Speed`，实际速度航点却持续 `Accelerate`，最终在末帧 `0.4 s` 后撞上行人，且底部速度曲线图显示其 7 个速度 Token 里仅有 1–2 个能兑现对应语义；而 Commit2Drive 沿 `Keep Speed -> Slow Down -> Stop` 逐帧严格言行一致、成功礼让行人，且底部面板显示其在每帧强制遍历所有合法决策时（`4/4` 或 `2/2`）均能产出清晰分离、完全达标的速度曲线。

## 实验结论与证据

### 设置与指标

评测基于 **Bench2Drive**（CARLA 闭环），训练与开环验证用官方 1,000 clip base set（950/50，生成 `234,769 / 12,806` 帧，有标签 `196,769 / 10,806` 帧），闭环主评测为全部 **220 条官方交互短路线**（44 类场景），一致性和延迟深度诊断额外在 DriveTransformer 的 **Dev10**（10 条代表路线，`1,769` 帧）上运行。核心指标为 **DS（$\uparrow$）**、**SR（%，$\uparrow$）**、**五维 Multi-Ability 均值（%，$\uparrow$）**、**2 s 开环 L2（m，$\downarrow$）**，以及本文主推的 **Say-do 差（言—规差，%，$\downarrow$）** 与 **Say-exec 差（言—执差，%，$\downarrow$）**。

### 主要结果与比较

| 评测设置与原表位置 | 方法/配置 | 关键指标及单位 | 比较条件与边界 |
| --- | --- | ---: | --- |
| Bench2Drive 220 路线（Table `tab:main`，已发表口径） | ORION (0.5B / 7B) / MindDrive (0.5B, RL) | DS `72.89 / 77.74 / 78.04`；SR `45.83 / 54.62 / 55.09%` | 均训于官方 base set；AutoVLA (3B) `78.84 / 57.73%`，UniDrive-WM (7B) `79.22 / 56.36%`；SimLingo (1B，自有数据) `85.07 / 67.27%` |
| Bench2Drive 220 路线（Table `tab:main`，同机 RTX 4090 复现） | ORION$^\ddagger$ (7B) / MindDrive$^\ddagger$ (0.5B, RL) | DS `75.40 / 73.24`；SR `49.55 / 46.59%`；Ability `51.83 / 49.57%` | 同仿真器构建、同 RTX 4090 多随机种子中位数 |
| Bench2Drive 220 路线（Table `tab:main`，同机 RTX 4090） | **Commit2Drive（0.5B，IL / Online RL）** | DS `76.50` / **`78.50`**；SR `50.00%` / **`55.91%`**；Ability **`59.48%`**；L2 `0.685 / 0.60 m` | 较同机复现 MindDrive 提 `+5.26` DS / `+9.32%` SR；较论文发表值仅小幅领先（`+0.46` DS） |
| 闭环一致性（Table `tab:gap` & `tab:gapfull`） | MindDrive（全量 / Dev10） | Say-do Lon. `83.5% / 80.1%`；Say-exec Lon. `69.6% / 80.2%` | 礼让决策 Say-do `19.8% / 18.8%` |
| 闭环一致性（Table `tab:gap` & `tab:gapfull`） | SimLingo（全量 / Dev10） | Say-do Lon. `49.3% / 59.6%`；Say-exec Lon. `21.0% / 19.4%` | 礼让 Say-do `43.4% / 51.9%`，但其 Say-exec 最低 |
| 闭环一致性（Table `tab:gap` & `supp:tab:gapfull`） | **Commit2Drive（Dev10，IL）** | Say-do Lon. **`1.8%`** / Yield **`0.8%`**；Say-exec Lon. `52.4%` / Yield `39.8%` | 纵向 Say-do（2.5 s 公共闭环时域，原生 3 s 时域 `0.0%`）较 219 路线 MindDrive 降 `-81.7 pp`、较同 Dev10 MindDrive 降 `-78.3 pp`（`80.1% -> 1.8%`）；开环验证集仅 `0.4%`；但 Say-exec 仍留 `52.4%` |
| 强制决策干预（Table `supp:tab:follow`，10,806 帧） | MindDrive vs **Commit2Drive** | 服从率 `24.6–35.5%`（间距 `0.63 m`） vs **`99.1–100.0%`**（间距 **`8.20 m`**） | 3,434 帧子集对应 `27.4–30.3%`（`0.51 m`） vs `99.4–99.9%`（`8.38 m`） |

### 消融与证据边界

- **三项组件消融（Table `tab:ablation`，IL 阶段）**：完整 Commit2Drive（Say-do `2.0%`，DS `76.5`，SR `50.00%`）依次移除单个模块——**去掉反事实数据**打击最大，Say-do 暴涨 `+23.0 pp` 至 `25.0%`、DS 跌 `-2.9` 至 `73.6`（SR `46.82%`）；**去掉 Maneuver Bank**（改传无语义索引）使 Say-do 恶化至 `15.0%`（DS `75.2`）；**去掉一致性损失**使 Say-do 升至 `8.0%`（DS `75.6`）。这有力印证：反事实多决策监督是打破视觉抄近路的第一关键。
- **规则即插即用的真实代价**：在 Dev10 上插入红灯与 TTC 两条零重训规则后，推理决策提速（`35.5 -> 5.4 ms`），但 DS 从 `53.09` 略降至 `51.57`（`-1.52`），说明粗粒度硬规则虽可被动作专家忠实执行，却未必自动提升综合驾驶分，仍需精细调校触发条件。
- **直面剩余的 `52.4%` 言—执差（Say-exec gap）**：作者在结论与局限中非常坦诚——Commit2Drive 把模型内部的“言—规差”压到了 `1.8%`，但闭环下“当前帧说出的 3 s 承诺”与“随后 3 s 在每步高频重规划 + 控制器追踪下实际跑出的运动”之间仍有 `52.4%` 的落差（甚至高于 SimLingo 的 `21.0%`）。原因在于闭环重规划会在后续帧不断根据新路况修改决策，而当前约束只管单步规划不跨帧锁定承诺。

## 应用场景与启发

Commit2Drive 与上一期 [ReactBench-AD](../reactbench-ad-imminent-hazard-reaction/)（发现 Alpamayo 超过 93% 嘴说停让却撞行人）和 [Rethink-CF](../rethink-cf-vlm-counterfactual-shortcut/)（发现纯文本 CF 思维链流于表面捷径）恰好构成“诊断 → 治疗”的完整闭环。其核心工程启示是：**要让 VLA 的语言输出真正具有可信度与可控性，不能把语言当成事后旁白或无语义索引，而必须把它降维成可由确定性物理函数 $\Phi(a)$ 反向核验的参数化承诺，并用同画面反事实执行迫使动作头按令行事**。

此外，剥离 LLM 隐状态的 Maneuver Bank 架构极具工程想象力：它实际上在“慢速高层语义/规则决策层”和“连续多模态轨迹执行层”之间架起了一条干净、可审计的窄带协议接口，使合规安全规则、人类语音接管指令与轻量 VLM 共享同一套执行器。

## 局限与阅读风险

- **仅覆盖纵向速度决策**：承诺空间 $\mathcal{D}$ 当前只包含 `stop / slow / keep / accel` 四类纵向机动，横向路径分支完全冻结（沿用 MindDrive 导航指令选路），尚不支持“向左绕行障碍”或“提前切入右车道”等横向承诺约束。
- **言—执差（`52.4%`）未解决**：模型单步规划言行一致（`1.8%`），但跨步重规划与底层控制器跟踪造成的执行偏离依然高达 `52.4%`；且一致性的约束在推理期是“软习得”而非硬投影保证。
- **驾驶性能净增量有限且一致性评测限于 Dev10**：相对 MindDrive 论文原发表值（`78.04` DS / `55.09%` SR），Commit2Drive 的绝对提分非常温和（`78.50` / `55.91%`，主要优势来自同硬件复现差与可信度暴涨）；此外闭环言—规差仅在 Dev10 的 10 条路线（`1,769` 帧、IL 权重）而非全量 220 路线 RL 权重上汇报。
- **代码待发与仿真边界**：全部实验局限于 CARLA Bench2Drive 仿真；截至 `2026-11-30`，作者标注“Code will be released soon”，尚无公开仓库链接。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-11-30`）**：论文 `arXiv:2611.34614v1` 全文、公式、模板（附录 Table `supp:tab:templates`、`supp:tab:prompts`）与超参数表（`supp:tab:hparams`）均已公开；代码、反事实标注数据与模型权重均处于 `release pending` 状态。
- **最小实验**：待代码公开后，优先在 Bench2Drive 全量 220 路线上复测 RL 最终权重（而不仅限于 Dev10 IL 权重）的纵向 Say-do 与 Say-exec 差；随后构造带路障的突发制动场景（参考 ReactBench-AD），比较“VLM 自主承诺”与“规则 $r(s)$ 强制下发 `STOP · d m`”的真实碰撞率与执行延迟。
- **成功信号**：全量 220 路线 RL 权重维持 `<3%` 纵向 Say-do 差且在强制下发 `STOP` 承诺时实际刹停距离误差可控、不引发控制器追踪发散。
- **停止/转向条件**：若在突发近距障碍下，`52.4%` 的重规划/控制“言—执差”导致尽管每步规划都承诺刹停、车辆依然刹不住，则需将一致性约束延伸至跨帧滚动时域（承诺滞回保持）与闭环底层控制器接口。

### 来源与核验记录

- 依据版本：`arXiv:2611.34614v1`（2026-11-25 提交），核验日期 `2026-11-30`。
- 全文核验范围：完整 LaTeX 源码、正文与全部附录（含 Eq. 1–8、Table `tab:main`、`tab:gap`、`tab:rule`、`tab:ablation`、`supp:tab:stats`、`supp:tab:follow`、`supp:tab:gapfull`、`supp:tab:hparams`、`supp:tab:probes`、`supp:tab:runtime`、`supp:tab:strata`）；已逐张打开核验 `public/assets/papers/commit2drive-language-commitments-vla-figure-1.png`（原 Figure 2）与 `figure-2.png`（原 Figure 4）。
- 相关工作一手入口：MindDrive [arXiv:2512.13636](https://arxiv.org/abs/2512.13636)、SimLingo [arXiv:2503.09594](https://arxiv.org/abs/2503.09594)、ORION [arXiv:2503.19755](https://arxiv.org/abs/2503.19755)、DriveMA [arXiv:2605.31271](https://arxiv.org/abs/2605.31271)、Alpamayo-R1 [arXiv:2511.00088](https://arxiv.org/abs/2511.00088)。
- 未执行部分：因代码与数据待发布，本次未在本地 CARLA 仿真中运行闭环复现。
