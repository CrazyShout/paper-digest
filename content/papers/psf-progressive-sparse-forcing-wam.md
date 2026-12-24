---
{
  "id": "psf-progressive-sparse-forcing-wam",
  "tag": "world-models",
  "tags": [
    "world-models",
    "end-to-end-autonomous-driving"
  ],
  "title": "Do World-Action Models Need Dense World Context? Progressive Sparse Forcing for Action DiTs",
  "source": "ICLR 2027 (accepted; formal proceedings pending) / arXiv:2612.30683v1 (2026-12-18) / https://arxiv.org/abs/2612.30683 / Code: https://github.com/ZYT-AIM/PSF",
  "authors": [
    "Hua Hu",
    "Zikang Zhou",
    "Chengtai Cao",
    "Peiliang Li",
    "Xiaozhi Chen",
    "Jianping Wang"
  ],
  "affiliations": [
    "City University of Hong Kong",
    "Zhuoyu Technology",
    "University of Electronic Science and Technology of China"
  ],
  "comment": "揭示基于扩散 Transformer（DiT）的世界—动作模型（WAM）在全层维持稠密“动作向世界”注意力会导致深层注意力跨层同质化并锚定于任务无关背景“注意力汇点（A-to-V attention sinks）”，进而提出并开源无需任何外部接地标注或辅助损失的渐进稀疏强制框架 PSF（耦合多头打分路由器 DAAR、注意力 logit 分数注入与渐进稀疏调度 PSS）。在真实驾驶数据集 PhysicalAI-Autonomous-Vehicles（4K–100K 规模开环轨迹评测）上，DriveWAM+PSF 仅用 1 步视频 + 2 步动作去噪（436.7 ms）即较默认 DriveWAM（3 步视频 + 10 步动作，1285.6 ms）提速 2.94 倍且 FDE@4s 反而降低 9.8%（2.483 -> 2.239 m），同时在 LIBERO 闭环操作与 10,030 回合零样本空间扰动 LIBERO-Plus 上大幅提升鲁棒性（FastWAM+PSF 相机视角扰动 +17.6 个百分点）。"
}
---

## 一句话定位

基于扩散 Transformer（`DiT`）构建的世界—动作模型（World-Action Models, `WAM`）无论是只看初始观测帧的**首帧条件架构**（如 `FastWAM`），还是额外引入教师强制未来帧做逆动力学解码（`IDM-WAM`，如 `LingBot-VA`、[DriveWAM](../drivewam-world-action-model/)）乃至视频—动作联合去噪（`JD-WAM`，如 `DreamZero`）的**未来状态条件架构**，普遍在全部 `DiT` 层上让含噪动作 token 对所有候选视觉 token 执行**稠密动作向世界（Action-to-World）交叉注意力**。本文首先对两类主流 `WAM` 的深层跨模态注意力做解剖可视化（Figure 1），发现全层被动稠密访问存在两大共性退化：一是注意力分布在深层与不同任务阶段间高度僵化雷同（**跨深度与时间同质化**），二是深层动作查询反复将大量权重投向机械臂底座、桌面边缘或空旷背景等视觉突出（visually salient）却与当前控制无关的**“动作—视觉注意力汇点（A-to-V attention sinks）”**。针对这一结构缺陷，香港城市大学、卓驭科技与电子科技大学团队提出并开源获 ICLR 2027 录用的**渐进稀疏强制（Progressive Sparse Forcing, `PSF`）**框架：基于流匹配残差路径推导出的深层动作隐状态距干净动作端点读出误差上界随深度递减的理论动机（Eq. 2 & Proposition 1），在浅层保留全量视觉可见性，跨过稀疏化边界层后通过**渐进稀疏调度（PSS）**分阶段收紧保留比例（默认 `30` 层网络在第 `{10, 20, 25}` 层逐级收紧至 `{0.8, 0.6, 0.4}`），由**深度感知动作—世界路由器（DAAR）**按当前去噪状态做多头 `log-sum-exp` 相关性打分筛选每个动作 token 专属的 `Top-K` 视觉子集，并将选中路由分以 $+\lambda \hat{S}_{l,i}$ 直接注入主注意力 logits，使离散路由完全由原生流匹配去噪损失端到端驱动而**无需任何外部掩码标注或辅助重建损失**。在 `1,700` 小时真实驾驶数据集 **PhysicalAI-Autonomous-Vehicles**（`4K / 20K / 100K` 训练规模、`1,000` 测试样本开环 `3 s / 4 s` 轨迹规划）上，`DriveWAM + PSF` 全线降低 `ADE / FDE`（`100K` 最优配置 `ADE@4s` `0.83 -> 0.76 m`［`-8.4%`］、`FDE@4s` `2.38 -> 2.21 m`［`-7.1%`］）；更突出的是其去噪步效率——仅用 **1 步视频 + 2 步动作去噪（`436.7 ms`）**即比默认 `DriveWAM`（3 步视频 + 10 步动作，`1285.6 ms`）**提速 `2.94×` 且 `FDE@4s` 反而降低 `9.8%`（`2.483 -> 2.239 m`）**，并在高分辨率/多视角（`720p×3`、`1440p×1`）下将动作前向复杂度从 $\mathcal{O}(N_a\lvert V_c\rvert)$ 压至 $\mathcal{O}(N_a K)$ 实现最高 `1.42×` 单步加速；同时在具身操作闭环 `LIBERO` 与 `10,030` 回合零样本分布外基准 `LIBERO-Plus` 上，将 `FastWAM` 总体成功率提升 `+7.5` 个百分点、相机视角偏移鲁棒性跃升 **`+17.6` 个百分点**。需注意自动驾驶实验采用开环位移指标评测，且在单视角低分辨率（`480p×1`）下路由器开销会使单次动作前向微增 `10.1 ms`。

## 论文要解决的问题

### 问题与假设

在基于流匹配（Flow Matching）的 `DiT` 世界—动作模型中，动作序列 $A \in \mathbb{R}^{N_a \times D}$ 从高斯先验 $x_0 \sim \mathcal{N}(0, I)$ 出发，沿线性路径 $x_t = (1-t)x_0 + t x_1$ 经 $L$ 层 Transformer 残差更新预测目标速度场 $u = x_1 - x_0$，每层均需通过跨模态注意力 $\operatorname{Attn}_{\mathrm{dense}}(A, V_c)$ 从候选视觉世界状态 $V_c$（首帧条件模型取当前观测 $V_c = V_o$；未来状态条件模型取当前观测与未来视觉预测并集 $V_c = V_o \cup V_f$）中提取几何与动态线索（Section 2 & Appendix A.4，Eq. 1）。

为什么把全部视觉 token 在每一层都毫无保留地暴露给动作 token 反而不利于精确控制与泛化？作者在 Section 1（Figure 1）与 Section 4.2（Table 4–5）中给出了经验诊断与机制假设：

- **被动稠密耦合下的跨层注意力同质化与背景“A-to-V 注意力汇点”**：精确的物理动作（如抓取目标边缘、绕避邻近交通参与者或贴合车道曲率）依赖高度局部化的视觉线索，但标准 `WAM` 在第 `1` 层到第 `30` 层重复施加静态全可见掩码 $M_{\mathrm{dense}}$。Figure 1 对 `LingBot-VA` 风格未来帧模型与 `FastWAM` 首帧模型的第 `5 / 11 / 21 / 26` 层注意力热力图解剖表明，深层动作 token 的注意力并未随网络加深而向目标物体收敛，反而跨层、跨执行阶段固化在空桌面边缘或机械臂基座等静态背景区域（`A-to-V attention sinks`）。一旦测试环境遭遇相机视角偏移、背景纹理更换或物体摆放变化，锚定在这些静态背景汇点上的动作策略便会剧烈退化（如稠密 `FastWAM` 在 `LIBERO-Plus` 相机视角扰动下成功率从域内 `96.3%` 崩塌至 `18.3%`，Table 1 & Table 4）。
- **流匹配残差路径下的“浅层广域感知、深层主动聚焦”假设**：在单次前向传播（固定流时间 $t$）内部，浅层含噪动作 token 尚未形成清晰控制意图，确实需要全量视觉上下文建立全局场景感知；但随着层数 $l \to L$ 加深，动作隐状态 $h_l$ 沿残差计算图逐步逼近最终受监督的速度读出头 $P(h_L)$，其自身携带的动作去噪状态已足以反向充当“主动筛选器”，去剔除无关背景汇点、仅保留对当前去噪最关键的局部视觉子集。若在深层主动收紧可见视觉配额并打通路由打分到主去噪损失的梯度通路，模型就能在不借助任何外部分割框或辅助接地损失的情况下自发学会任务对齐的视觉聚焦。

### 相关工作与差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| DriveWAM（[本站报告](../drivewam-world-action-model/)，Shi et al.，2026，[arXiv:2605.28544](https://arxiv.org/abs/2605.28544)）与 LingBot-VA（Li et al.，2026，[arXiv:2601.21998](https://arxiv.org/abs/2601.21998)） | 基于 `Wan2.2-5B` 初始化的逆动力学未来状态条件 `WAM`：先对未来视频潜变量执行若干步去噪（`DriveWAM` 从流时间 $1$ 走至截断比例 $f=0.6$），再让动作分支在全部 `30` 层上对历史与未来视觉潜变量执行**稠密交叉注意力**生成轨迹（`DriveWAM` 另在跨 4s 片段间做历史 KV 缓存淘汰）。 | `PSF` 直接无缝插入 `LingBot-VA`（`IDM-WAM`）与 `DriveWAM` 的深层动作向世界注意力通路，不改动骨干、KV 协议或损失权重；在 `PhysicalAI-AV` 上不仅跨 `4K/20K/100K` 规模全面降低 `DriveWAM` 规划误差，还将达到更优 `FDE@4s` 所需的去噪步从 `(3, 10)` 压缩至 `(1, 2)`，总延迟从 `1285.6 ms` 降至 `436.7 ms`（Table 3）。 |
| Fast-WAM（Yuan et al.，2026，[arXiv:2603.16666](https://arxiv.org/abs/2603.16666)）与 DreamZero（Ye et al.，2026，[arXiv:2602.15922](https://arxiv.org/abs/2602.15922)） | 分别代表另外两类主流 `WAM` 视觉暴露范式：`Fast-WAM` 在训练期共训视频预测、测试期完全跳过未来视频想象而仅对首帧观测 $V_o$ 做稠密注意力；`DreamZero`（`JD-WAM`）在异步噪声时间下对含噪未来视频与动作流做全层稠密联合去噪。 | 本文验证了上述两类布局同样存在深层 `A-to-V` 背景汇点问题（Figure 1），仅需更换暴露给路由器 `DAAR` 的候选集 $V_c$（$V_o$ 或 $V_o \cup V_f$）即可在同一套 `{10, 20, 25}` 渐进稀疏日程下统一增强三类布局，尤其使仅靠首帧的 `FastWAM` 在 `LIBERO-Plus` 零样本鲁棒性上大幅提升 `+7.5` 个百分点（Table 4）。 |
| SpecPrune-VLA（Wang et al.，2026，[arXiv:2509.05614](https://arxiv.org/abs/2509.05614)）、COMPACT-VA（[本站报告](../compact-va-planning-token-compression/)，arXiv:2606.07464）与 Adaptive-WAM（[本站报告](../adaptive-wam-early-exit-planning/)，arXiv:2608.06008） | 均从计算压缩切入：`SpecPrune-VLA` 在 VLA 推理期按动作速度启发式做免训练视觉 token 剪枝；`COMPACT-VA` 用离散未来规划意图码本辅助监督多帧历史视觉 token 压缩；`Adaptive-WAM` 训练独立 DINOv2 评分器在中间 `DiT` 层做轨迹早退。 | `PSF` 不把稀疏化仅当作推理期省算力的后处理剪枝（受控消融 Table 5 证明直接按骨干注意力权重剪枝 `Attention Top-K` 会使 OOD 成功率从 `53.2%` 跌至 `51.6%`），也无需像 `COMPACT-VA` / `Adaptive-WAM` 那样引入额外意图编码器或外部质量评分器，而是让每个动作查询按当前去噪状态学习专属视觉子集，同时收获更高精度、更少去噪步与更低大上下文计算量。 |
| ReconVLA（Song et al.，AAAI 2026）与 MaskWAM（Yu et al.，2026，[arXiv:2606.13515](https://arxiv.org/abs/2606.13515)） | 针对动作模型视觉接地发散问题，`ReconVLA` 额外引入目标图像区域重建辅助损失，`MaskWAM` 引入基础模型分割掩码提示与掩码预测联合训练。 | `PSF` 完全零外部空间标注、零分割预处理、零辅助训练损失（Eq. 7），仅凭渐进收紧可见预算 + 路由分注入主注意力 logits，依靠原始动作/视频流匹配去噪损失即端到端涌现出任务相关的视觉聚焦（Figure 4 & Appendix Table 8）。 |

## 方法和系统设计

### 输入输出与流程

`PSF` 不改变宿主 `WAM` 的视觉编码器（`48` 通道 `WanVideoVAE`）、文本指令编码器（`T5`）、本体状态/自车状态 MLP 以及 `L = 30` 层双流/共享 `DiT` 主干结构，仅对深层**动作向世界交叉注意力通路**实施三步结构重组（Section 2–3 & Appendix C.1–C.3，见下文 Figure 2 与 Algorithm 1）：

- **浅层全量视觉感知阶段（层索引 $l < l_s$，默认 $l_s = b_1 = 10$）**：在前 `9` 层标准 `DiT` 块中，`Sparse = False`，含噪动作查询 $A$ 先经多头自注意力交互，再在原始布局定义的基线可见掩码 $M_{\mathrm{dense}} \in \{0, -\infty\}^{N_a \times \lvert V_c\rvert}$（保留原有的因果或时间块有效约束）下对全量候选视觉上下文 $V_c$ 执行标准稠密交叉注意力（Eq. 1），为动作流建立全局空间场景锚点。
- **稀疏化边界层上的 `DAAR` 多头动作—世界打分与子集抽取（$l = b_k \in \mathcal{B}$）**：当网络前向传播到达**渐进稀疏调度（PSS）**预设的稀疏化边界层集合 $\mathcal{B} = \{b_1, b_2, b_3\} = \{10, 20, 25\}$（对应单调递减的目标保留率 $\{\rho_1, \rho_2, \rho_3\} = \{0.8, 0.6, 0.4\}$）时，激活**深度感知动作—世界路由器（DAAR）**——（1）读取该层注意力之前已经过扩散时间步调制的当前动作隐状态 $h^a_{l,i} \in \mathbb{R}^D$（$i = 1, \dots, N_a$）与有效候选视觉隐状态 $h^v_{l,j} \in \mathbb{R}^D$（$j \in \mathcal{V}_i = \{j \mid M_{\mathrm{dense}, ij} \neq -\infty\}$）；（2）通过轻量线性投影将动作与视觉隐状态映射至 $H_r = 4$ 个路由头（每头路由维度 $d_r = 128$），并由动作隐状态生成每个动作 token 自适应的头偏好权重 $\omega_{l,i} \in \mathbb{R}^{H_r}$，经 `log-sum-exp` 软投票聚合出动作—世界相关性打分矩阵 $S_l \in \mathbb{R}^{N_a \times \lvert V_c\rvert}$（Eq. 3；在联合去噪 `JD-WAM` 训练时额外向相关性分数注入微量高斯噪声以适应异步视频—动作噪声水平，Appendix D.1）；（3）对每个动作 token $a_i$ 独立在其合法视觉候选集 $\mathcal{V}_i$ 内按保留配额 $N_{l,i} = \lfloor \rho_k \lvert\mathcal{V}_i\rvert \rfloor$ 选取分数最高的视觉索引子集 $\mathcal{K}_{l,i}$ 及对应路由分向量 $\hat{S}_{l,i} = S_{l,i}[\mathcal{K}_{l,i}]$（Eq. 4）。
- **区间持久复用的稀疏强制注意力层（`SF-DiT layer`，$l \in [b_k, b_{k+1})$）**：在边界层 $b_k$ 到下一边界层 $b_{k+1}$ 之间的所有连续层（三个稀疏阶段分别覆盖 `10`、`5`、`5` 层，加权平均保留率为 `65%`），**固定复用**边界层选出的索引集 $\mathcal{K}_{b_k, i}$ 与路由分 $\hat{S}_{b_k, i}$（Eq. 6），仅按 $\mathcal{K}_{b_k, i}$ 收集**当前第 $l$ 层最新更新的视觉特征** $\hat{H}^v_{l,i} = h^v_{l, \mathcal{K}_{l,i}}$ 计算主干 $K, V$，并将 $\lambda \hat{S}_{l,i}$ 作为可微加性偏置直接加到主干交叉注意力 logits 上完成聚合（Eq. 5）。这种“索引跨若干层持久保持、视觉特征逐层实时收集”的设计既消除了逐层频繁重选造成的注意力抖动，又将每层跨模态注意力复杂度从 $\mathcal{O}(N_a \lvert V_c\rvert)$ 严格降至 $\mathcal{O}(N_a K)$。

### 关键公式与直觉

**流匹配深度残差路径误差上界与稀疏上下文保持界（Eq. 2 & Appendix A.3 Propositions 1–2）**：在线性流匹配路径 $x_t = (1-t)x_0 + t x_1$ 下，任意速度估计 $\hat{u}$ 均对应一个干净动作端点估计 $\hat{x}_1 = x_t + (1-t)\hat{u}$。若将最终第 $L$ 层的 $L_P$-Lipschitz 速度读出算子 $P$ 诊断性地作用于第 $l$ 层动作隐状态 $h_l$（残差分解 $h_{k+1} = h_k + \Delta_k$，注意 `PSF` 实际训练与推理并不添加任何中间层读出头），记最终层速度均方根误差为 $\epsilon_t = (\mathbb{E}[\lVert P(h_L) - u\rVert^2 \mid t])^{1/2}$、第 $k$ 层残差更新范数为 $d_{k,t} = (\mathbb{E}[\lVert \Delta_k \rVert^2 \mid t])^{1/2}$，则第 $l$ 层动作状态蕴含的干净动作端点误差满足条件上界（Eq. 2 & Appendix Eq. 15，Proposition 1）：

$$
\left(\mathbb{E}\!\left[\lVert \hat{x}_{1,l} - x_1 \rVert^2 \;\middle|\; t\right]\right)^{1/2} \le (1 - t)\!\left(\epsilon_t + L_P \sum_{k=l}^{L-1} d_{k,t}\right)
$$

随着层深度 $l$ 增大，右侧残差尾和 $\sum_{k=l}^{L-1} d_{k,t}$ 的项数严格减少，从理论上解释了为何越深的动作隐状态越贴近受监督的干净动作语义、越适合承担高选择性的稀疏视觉路由（作者严谨注明该上界提供结构动机，并不声称每个单样本中间层表征必然严格单调变优）。同时 Appendix Proposition 2（Eq. 21–22）进一步给出局部扰动界：设视觉值向量范数不超过 $B$、后续映射为 $L_G$-Lipschitz，记动作查询 $a_i$ 被裁掉的未选视觉 token 在全集打分注意力下的遗漏概率质量为 $\mu_i = \sum_{j \in \mathcal{V}_i \setminus \mathcal{K}_i} \pi_{ij}$，则稀疏输出相对全集参考的干净动作端点偏差满足 $\lVert \hat{x}_1^{\mathrm{PSF}} - \hat{x}_1^{\mathrm{full}} \rVert \le (1-t)\,2 L_G B \lVert \boldsymbol{\mu} \rVert_2$——只要路由器学会把高概率质量集中在保留集 $\mathcal{K}_i$ 内使 $\lVert\boldsymbol{\mu}\rVert_2$ 趋小，大幅裁剪背景 token 就不会损失有效控制信息。

**`DAAR` 多头软投票打分与打通离散 Top-$K$ 梯度的稀疏强制注意力（Eq. 3–5 & Appendix Eq. 19）**：对第 $l$ 层动作隐状态 $h^a_{l,i}$ 与视觉隐状态 $h^v_{l,j}$，线性投影出 $H_r$ 组查询/键 $[q^1_{l,i}, \dots, q^{H_r}_{l,i}] = h^a_{l,i}W_A^r$、$[k^1_{l,j}, \dots, k^{H_r}_{l,j}] = h^v_{l,j}W_V^r$ 及动作依赖头偏置 $\omega_{l,i} = h^a_{l,i}W_\omega^r$，按 `log-sum-exp` 计算相关性并抽取前 $N_{l,i} = \lfloor r_l\lvert\mathcal{V}_i\rvert \rfloor$ 个视觉子集，再以可学习强度 $\lambda$ 注入主干交叉注意力（Eq. 3–5）：

$$
S_{l,ij} = \log \sum_{h=1}^{H_r} \exp\!\left(\frac{\langle q^h_{l,i},\, k^h_{l,j}\rangle}{\sqrt{d_r}} + \omega^h_{l,i}\right), \qquad \mathcal{K}_{l,i} = \operatorname{TopK}_{j \in \mathcal{V}_i}\!\left(S_{l,ij},\, N_{l,i}\right), \qquad \hat{S}_{l,i} = S_{l,i}[\mathcal{K}_{l,i}]
$$

$$
\operatorname{Attn}_{\mathrm{PSF}}(a_i, V_c) = \operatorname{Softmax}\!\left(\frac{(h^a_{l,i}W_Q)(\hat{H}^v_{l,i}W_K)^\top}{\sqrt{d_k}} + \lambda \hat{S}_{l,i}\right)\big(\hat{H}^v_{l,i}W_V\big)
$$

为什么必须把 $\lambda \hat{S}_{l,i}$ 加进主注意力 logits？因为单纯的离散算子 $\operatorname{TopK}$ 本身对 $S_{l,ij}$ 不可导！一旦将选中的路由分 $s_j \in \hat{S}_{l,i}$ 加到主干注意力 logit $a_j$ 上生成注意力权重 $p_j$ 与输出 $o = \sum_{j \in \mathcal{K}_i} p_j w_j$，原生流匹配损失 $\mathcal{L}_{\mathrm{FM}}$ 对任一被选中视觉 token 路由分 $s_j$ 的精确局部偏导数即为（Appendix A.3 Eq. 19）：

$$
\frac{\partial \mathcal{L}_{\mathrm{FM}}}{\partial s_j} = \lambda\, p_j\, \big\langle \nabla_o \mathcal{L}_{\mathrm{FM}},\, w_j - o \big\rangle, \qquad j \in \mathcal{K}_i
$$

该内积具有极其直观的物理意义：若某个被选入子集的视觉值向量 $w_j$ 相对当前聚合均值 $o$ 能顺着负梯度方向降低动作去噪误差（$\langle -\nabla_o \mathcal{L}_{\mathrm{FM}}, w_j - o \rangle > 0$），梯度更新就会推高其路由分 $s_j$ 使其在后续训练中更稳固地留在 `Top-K` 内；反之，混进来的无用背景汇点会被压低路由分并在后续迭代中跌出 `Top-K` 门限。

### 训练与推理

- **零辅助损失端到端训练与早期稀疏度线性预热（Eq. 7 & Appendix C.2 Eq. 25）**：总训练损失完全沿用宿主 `WAM` 原有的 $\mathcal{L}_{\mathrm{WAM}} = \mathcal{L}_a + \beta_v \mathcal{L}_v$（Eq. 7，无需任何掩码、接地标签或 token 重要性蒸馏）。为防止训练初期路由器尚未学会相关性就过早裁掉关键视觉线索，在前 `2,000` 个训练步（`DriveWAM` 同步启用稀疏预热）对保留率执行线性退火 $r_k(\tau) = (1 - \alpha_\tau)\cdot 1 + \alpha_\tau \cdot \rho_k$（$\alpha_\tau$ 从 `0` 线性增至 `1`，Eq. 25），使网络平滑地从全稠密过渡到 `{0.8, 0.6, 0.4}` 渐进稀疏配置。三个稀疏阶段的可学习强制系数 $\lambda$ 在操作模型上初始化为 `{0.02, 0.05, 0.10}`，在 `DriveWAM` 上初始化为 `{0.10, 0.15, 0.20}`（Appendix D.1）。
- **自动驾驶双域对齐配置（`DriveWAM` 基座，Appendix D.1 Table 7）**：初始化自预训练 `LingBot-VA`（`30` 层 `DiT`，隐藏维度 `3,072`，24 头，FFN `14,336`），以 `bf16`、batch size `48`、恒定学习率 $1\times 10^{-5}$ 训练 `50,000` 步；模型以 `10 Hz` 预测未来 `12 s` 共 `120` 步自车轨迹（划分为 3 个 `4 s / 40` 步动作块，评估时每块结束后用真实观测刷新视觉 KV 缓存，汇报块内 `3 s` 与 `4 s` 的 `ADE / FDE`）。推理期视频流去噪截止比例保持与基线一致的 $f = 0.6$。
- **具身操作双域对齐配置（`FastWAM` / `IDM-WAM` / `JD-WAM`，Appendix D.1 Table 7）**：基于 `Wan2.2-TI2V-5B + ActionDiT` 双流 Mixture-of-Transformers（30 层，视频/动作隐藏维度 `3,072 / 1,024`），双视角 $224\times 224$（第三人称相机 + 腕部相机），动作周期 `1.6 s`、每 `10` 步重规划，以 batch size `256`、峰值学习率 $1\times 10^{-4}$ 训练 `10` 个 epoch，每个基线与 `+PSF` 配对均独立训练 **3 个随机种子**。

## 关键图与可视化结果

![原论文 Figure 2：Progressive Sparse Forcing（PSF）总体架构——浅层保持全量视觉上下文，深层在稀疏化边界激活 DAAR 多头打分选出视觉子集并向 SF-DiT 层注入路由分偏置反传动作损失梯度](../../assets/papers/psf-progressive-sparse-forcing-wam-figure-1.png)

阅读原论文 Figure 2 可从底部蓝色演进长箭头切入，对照左、中、右三个上部放大框跟踪张量与梯度流向：左侧虚线以左为浅层阶段 `Shallow layers` $l < l_s$，含噪动作经多头自注意力生成 $Q$，与全量 `Visual Context (Dense Visibility)` 的 $K, V$ 执行标准多头交叉注意力并重复 $l_s$ 层；跨过垂直虚线进入深层阶段 `Deep layers` $l_s$ 及 $l_s + l_n$ 后，中上部放大框 `Action-world projection and scoring (Eq. (3))` 展示 `DAAR` 模块将当前动作 token $a_0 \dots a_{N_a}$ 与候选视觉 token $v_0 \dots v_{V_c}$ 分别做线性投影，算出两两相关性矩阵 $S_{0,0} \dots S_{N_a, V_c}$，再按 `Eq. (4)` 分出两路输出——粉色 `Visual subsets` $\mathcal{K}_{l,i}$ 与 `Routing scores` $\hat{S}_{l,i}$；右上部放大框 `Sparse-forcing DiT layer (Eq. (5))` 中，$\mathcal{K}_{l,i}$ 从视觉上下文仅挑出聚焦在机械臂夹爪与目标碗盘接触区的局部高亮网格（其余无关背景被灰色遮蔽）映射为紧凑的 $K, V$，而 $\hat{S}_{l,i}$ 直接送入 `Add & Softmax` 节点与 `Attention Logits` 相加；顺着图右侧与下方的**红色虚线 `Gradient` 箭头**逆向回看，最右端 `Action loss` $\mathcal{L}_a$ 的梯度穿过 `SF-DiT layer` 内的 `MatMul -> Add & Softmax` 沿 `Routing scores` $\hat{S}_{l,i}$ 直达每一级 `DAAR`，直观呈现了无需任何外部接地监督的端到端路由学习闭环。

![原论文 Figure 3：PhysicalAI-Autonomous-Vehicles 测试集上固定 1 步视频去噪、动作去噪步数从 2 步变化至 10 步时 DriveWAM 与 DriveWAM+PSF 的 ADE@4s 与 FDE@4s 效率对比曲线](../../assets/papers/psf-progressive-sparse-forcing-wam-figure-2.png)

原论文 Figure 3（对应附录 Table 10 中固定视频去噪步 $v=1$ 的完整扫描行）用深灰蓝圆点曲线（`DriveWAM`）与红方块曲线（`DriveWAM+PSF`）对比了横轴动作去噪步数 $a \in \{2, 3, 5, 8, 10\}$ 下的 `4 s` 轨迹误差：在左图 `ADE@4s ↓` 中，稠密基线 `DriveWAM` 在低步数 $a=2$ 时误差劣化至 `0.945 m`，必须一路堆到 $a=8$ 步才达到其最佳星标水平 `0.822 m`（灰蓝水平点线）；而 `DriveWAM+PSF` 在**仅跑 $a=2$ 步**时即达到红色星标 **`0.793 m`**，甚至比稠密基线的 8 步最优值还低 **`3.5%`**（图中双箭头标注 `2-step ↓3.5%`），到 $a=5$ 步更触及黄心红星最优值 **`0.755 m`**（较基线最优值低 **`8.2%`**）；在右图 `FDE@4s ↓` 中，两者的步数—精度反差同样鲜明——`DriveWAM` 在 $a=5$ 步达到最优星标 `2.382 m`（注意继续增至 10 步反而回升至 `2.446 m`），而 `DriveWAM+PSF` 在 $a=2$ 步即取得 **`2.239 m`**（比稠密基线 5 步最优水平线直接低 **`6.0%`**，比同为 2 步的基线 `2.465 m` 低 `9.2%`），在 $a=3$ 步达到黄心红星全场最低 **`2.211 m`**（较基线最优低 **`7.2%`**），有力印证了主动视觉聚焦能让单次 `DiT` 去噪步提取到更纯净的控制信号、减少反复多步迭代修正的负担。

## 实验结论与证据

### 设置与指标

- **自动驾驶开环长时域规划评测（Section 4.1–4.2 & Appendix D.1–D.2）**：严格对齐 [DriveWAM](../drivewam-world-action-model/) 的数据划分与评测协议，在 `1,700` 小时真实世界驾驶数据集 **PhysicalAI-Autonomous-Vehicles** 的 `4K`、`20K` 与 `100K` 三个官方发布训练规模上分别训练，并在相同的 `1,000` 个策划测试样本上评测未来 `3 s`（前 30 步）与 `4 s`（前 40 步）的自车轨迹平均位移误差 **`ADE (m)`** 与终点位移误差 **`FDE (m)`**（越低越好；默认推理配置为 $v=3$ 步视频去噪 + $a=10$ 步动作去噪，后缀 `-b` 代表各自跨步数扫描的最佳配置，即 `DriveWAM-b` 取 $(1, 5)$、`+PSF-b` 取 $(1, 3)$）。
- **机器人操作闭环与零样本空间扰动评测（Section 4.1–4.2 & Appendix D.1）**：在 **LIBERO** 四大任务套件（`Spatial / Object / Goal / Long`，每任务 50 次闭环推演）上汇报 3 个独立训练随机种子的平均闭环成功率与标准差（`mean ± SD`）；随后**不经任何微调或适配**，直接把同批检查点放到 **LIBERO-Plus** 的全部 **7 个分布外扰动维度**（背景、相机视角、语言改写、光照、物体布局、初始状态、传感器噪声，**每个检查点高达 `10,030` 个测试回合**）上评测零样本闭环成功率。

### 主要结果与比较

| 评测基准与原表位置 | 方法 / 去噪预算配置 | 关键精度、成功率或延迟指标 | 比较条件与边界 |
| --- | --- | ---: | --- |
| PhysicalAI-AV `100K` 驾驶规划（Table 2 左半） | Alpamayo-1.5（公开参考）/ DriveWAM† `(3,10)` vs **`+PSF` `(3,10)`** | 3s ADE/FDE：`0.80/2.31` / `0.48/1.35` vs **`0.44 (-8.3%) / 1.29 (-4.4%) m`**；4s ADE/FDE：`1.44/4.18` / `0.84/2.48` vs **`0.79 (-6.0%) / 2.39 (-3.6%) m`** | 完全相同的 30 层骨干、训练超参与 `(3,10)` 默认去噪步；开环轨迹评测（单随机种子） |
| PhysicalAI-AV `100K` 最优步数与数据规模扩展（Table 2 左右两栏） | DriveWAM-b† `(1,5)` vs **`+PSF-b` `(1,3)`**；`4K` / `20K` 规模 `(3,10)` FDE@4s | 100K 最优 3s ADE/FDE：`0.48/1.31` vs **`0.44 (-8.3%) / 1.22 (-6.9%) m`**；4s ADE/FDE：`0.83/2.38` vs **`0.76 (-8.4%) / 2.21 (-7.1%) m`**；`4K` FDE@4s：`2.95 ->` **`2.69 m (-8.8%)`**；`20K` FDE@4s：`2.65 ->` **`2.42 m (-8.6%)`** | 从 `4K` 到 `100K` 数据量增长 25 倍，`PSF` 的 `ADE@4s` 相对降幅始终稳定在 `5.3%–6.0%` |
| PhysicalAI-AV 去噪步数与端到端延迟权衡（Table 3 & Appendix Table 10） | DriveWAM `(3,10)` / `(1,5)` / `(1,2)` vs **`+PSF` `(1,2)`** / **`+PSF` `(1,3)`** | 总延迟：`1285.6` / `936.9` / **`409.1`** vs `436.7` / `573.1 ms`；ADE@4s：`0.844` / `0.832` / `0.945` vs **`0.793`** / **`0.761 m`**；FDE@4s：`2.483` / `2.382` / `2.465` vs **`2.239`** / **`2.211 m`** | `+PSF (1,2)` 较默认 `(3,10)` **提速 `2.94×` 且 FDE@4s 降 `9.8%`**，较更慢的 `(1,5)` 稠密基线亦**提速 `2.15×`** 并全面胜出；同为 `(1,2)` 时路由增加 `27.6 ms` 但 ADE@4s 降 `16.0%` |
| 视觉上下文规模推理扩展性（Table 6，纯动作前向 p50） | DriveWAM vs **`+PSF`**（`480p×1` / `1080p×1` / `720p×3` / `1440p×1`） | p50 延迟：`96.7->106.8 ms`（`0.91×`）/ `135.1->119.3 ms`（`1.13×`）/ `145.4->122.5 ms`（`1.19×`）/ `184.5->`**`129.9 ms`（`1.42×`）**；节省算力：`17.5` / `41.4` / `55.2` / **`73.6 GFLOPs`** | 小分辨率单图下路由/收集算子开销大于注意力节省；多视角或高分辨率下取得实质净加速 |
| LIBERO 域内闭环操作成功率（Table 1，3 训练种子 `mean ± SD`） | IDM-WAM / JD-WAM / FastWAM（各组稠密基线 $\to$ **`+PSF`**） | Overall：`98.1±0.4 ->` **`98.5±0.2%`** / `98.3±0.2 ->` **`98.7±0.1%`** / `96.3±0.7 ->` **`97.3±0.6%`**；长程 `Long` 套件：JD-WAM `96.1 ->` **`97.5%`**，FastWAM `92.9 ->` **`95.0%`** | 在已接近饱和（`96%–98%`）的三类布局基线上一致降低方差并提升多阶段长程操作成功率 |
| LIBERO-Plus 零样本 OOD 闭环鲁棒性（Table 4，每检查点 10,030 回合，3 种子） | JD-WAM / IDM-WAM / **FastWAM**（稠密基线 $\to$ **`+PSF`**） | Overall：`66.2±1.4 ->` **`66.7±1.1%`** / `66.7±0.3 ->` **`68.0±0.3%`** / `51.4±1.9 ->` **`58.9±2.8% (+7.5)`**；相机视角扰动 `Camera`：`38.0->`**`39.5%`** / `36.2->`**`40.7% (+4.5)`** / `18.3->`**`35.9% (+17.6)`**；传感器噪声（FastWAM）：`36.9->`**`50.7% (+13.8)`** | 三种视觉暴露架构在相机视角与物体布局两项空间扰动上**全部一致获益** |
| 受控机制剥离消融（Table 5 右半，FastWAM 单种子） | 稠密基线 / 稠密+路由偏置 / 随机 Top-$K$ / 骨干注意力 Top-$K$ / 恒定 65% 稀疏度 / **完整 PSF** | LIBERO 域内：`96.6` / `97.3` / **`97.6`** / `96.0` / `96.7` / **`97.6%`**；LIBERO-Plus OOD：`53.2` / `53.7` / `54.1` / `51.6` / `52.7` / **`62.4%`** | 揭穿三大替代假说：仅加打分偏置不裁剪、随机裁剪、按原注意力裁剪或非渐进恒定 65% 裁剪在 OOD 上均停留在 `51.6%–54.1%`，唯有“渐进稀疏 + 学习路由偏置”跃升至 **`62.4%`** |

### 消融与证据边界

- **为什么随机裁剪域内不掉分、却在分布外彻底现原形（Table 5 右半）**：Table 5 右栏给出了一组极具洞察力的对照——按相同渐进比例 `{0.8, 0.6, 0.4}` 做 `Random Top-K` 随机丢弃视觉 token，在域内 `LIBERO` 上竟然也能拿到与 `PSF` 相同的 `97.6%`（说明稠密视觉 token 内部冗余度极高，随机打破背景汇点甚至略微缓解了域内过拟合），但一到 `LIBERO-Plus` 分布外测试立刻跌回 `54.1%`；而直接按主干交叉注意力权重选 `Attention Top-K` 则连域内与分布外一起双双跌破基线（`96.0% / 51.6%`），直接坐实了主干原始注意力本身已被无关背景汇点劫持！反过来，保留 `DAAR` 学习路由与偏置注入、但把 `{0.8, 0.6, 0.4}` 换成层加权预算完全相等的恒定 `65%` 保留率（`Const. sparsity`），OOD 得分也仅有 `52.7%`，证明**随深度逐步收紧可见窗口的“渐进压力”**是迫使路由器筛出真正任务因果线索的必要条件。同时左栏阶段数消融显示 `3-stage PSS`（`97.6%`）优于 1 阶段（`96.7%`）、2 阶段（`97.4%`）和过密的 5 阶段（`97.2%`）。
- **超越注意力热力图的因果干预证据（Appendix D.3 Table 8）**：针对“注意力图高亮不等于决策真正依赖该特征”的经典质疑，作者在 `16` 条 `LIBERO` 序列（3 个评估种子）上设计了严格配对的特征噪声干预实验：先跑一遍干净推理记录第一级路由器选中的视觉集合与未选集合，再在 `DiT` 入口的同一特征位置分别对相同数量（`10` 个或 `15` 个）的**已选 token** 或**未选 token** 注入同分布高斯噪声（幅值为干净特征均方根 RMS 的 `0.5× / 1.0× / 2.0×`）并重跑完整路由与推理。在 `10` 个 token、`1.0× RMS` 扰动下，污染已选 token 使动作 $L_1$ 误差激增 **`+16.55%`**（MSE 激增 **`+46.67%`**），而污染等量未选 token 仅使动作 $L_1$ 微增 **`+1.19%`**（MSE `+4.63%`），在 `15` 个 token、`2.0× RMS` 下差距更达 `+70.98%` vs `+9.73%`，从行为因果层面证实策略输出确实高度依赖 `DAAR` 选出的视觉子集。
- **驾驶域评测与统计边界**：需要清晰区分两套实验领域的证据强度——具身操作实验（`LIBERO` 与 `LIBERO-Plus`）采用了 3 个独立训练种子的闭环交互评测，而**自动驾驶实验（`PhysicalAI-AV`）完全沿用 `DriveWAM` 的 `1,000` 个测试片段开环轨迹 `ADE / FDE` 协议（单次训练运行，每 4 秒块用日志真实观测刷新 KV 缓存）**，尚未在 `NAVSIM`、`AlpaSim` 或 `CARLA` 等闭环驾驶仿真器中测试碰撞率、道路合规率与反应式交通博弈表现；此外，`DriveWAM` 基座本身的段落粗导航指令源自未来 4 秒真值航向角变化分类（详见本站 [DriveWAM 报告](../drivewam-world-action-model/)），这一基线协议边界在两者的公平配对比较中同等保留。

## 应用场景与启发

`PSF` 对多视角高分辨率端到端自动驾驶大模型与世界—动作策略的工程落地具有直接实用价值：

- **用“两步高质量聚焦去噪”打破车载 `WAM` 的秒级推理延迟墙**：此前以 `Wan2.2-5B` 等数十亿参数视频扩散模型为底座的驾驶 `WAM` 动辄需要 `1.2 s` 以上的单次规划耗时（如默认 `DriveWAM (3, 10)` 达 `1285.6 ms`），难以满足车载实时控制节拍。Appendix Tables 9–10 的 `3 × 6` 全网格扫描揭示了两条重要工程规律：（1）推理期把未来视频流去噪从 `3` 步砍到 `1` 步（在 $f=0.6$ 截止）不仅省掉两次重型视频前向，反而略微降低了轨迹误差；（2）在此基础上接入 `PSF` 后，动作流仅需 **`2` 步 Euler 去噪（总耗时 `436.7 ms`，提速 `2.94×`）**即可在 `ADE@4s` 与 `FDE@4s` 上全面超越稠密基线跑满 `5–10` 步的最佳精度。
- **多相机高分辨率环视扩展的注意力减负利器**：自动驾驶正普遍转向多路 `720p / 1080p` 环视高清输入，视觉 token 数 $\lvert V_c \rvert$ 随相机路数与分辨率平方暴涨。`PSF` 在不改动视觉 VAE 与浅层特征融合的前提下，把后三分之二深层网络（第 `10–30` 层）的跨模态注意力削减至 `80% -> 60% -> 40%`，在 `720p × 3` 多视角与 `1440p × 1` 高清输入下分别带来 `1.19×`（省 `55.2 GFLOPs`）与 `1.42×`（省 `73.6 GFLOPs`）的实测前向加速（Table 6），且完全不需要人工标注前景车辆/车道掩码。

## 局限与阅读风险

- **小视觉上下文（单相机低分辨率）下存在路由与 gather 算子负加速（Section 4.2 Table 6 & Section 5）**：由于 `PSF` 采用**每个动作查询独立选取专属视觉子集**（$\mathcal{K}_{l,i}$ 随动作 token $i$ 而异，而非全序列共享同一裁剪集），在 PyTorch 标准实现下收集（gather）每个动作 token 对应的键/值张量 $\hat{H}^v_{l,i}$ 并计算多头 `log-sum-exp` 打分会引入额外显存访存开销。在 `480p × 1` 单相机低分辨率设置下，尽管理论浮点运算减少了 `17.5 GFLOPs`，但动作单步 p50 延迟反而从 `96.7 ms` 增至 `106.8 ms`（`0.91×`），正如作者在 Section 5 所讨论，仍需定制融合稀疏注意力 CUDA 算子才能在小上下文下兑现墙钟加速。
- **理论界仅覆盖残差路径与局部近似，不构成物体级语义接地的严格数学保证（Section 5 & Appendix A.3）**：作者在 Section 5 与 Proposition 2 后客观指出，式 (2) 与式 (22) 仅刻画了距最终速度读出的残差尾项随深度缩短及低遗漏注意力质量下的输出扰动上界，并不能从理论上证明路由器必然收敛到人类语义定义的物体边界；同时未来状态条件模型（`IDM-WAM / JD-WAM`）在 `LIBERO-Plus` 上的总体 OOD 增益（`+1.3 / +0.5` 点）明显小于无未来帧兜底的首帧模型 `FastWAM`（`+7.5` 点，Table 4）。
- **自动驾驶闭环交互与极端遮挡记忆有待验证**：如前所述，本文在驾驶域仅汇报了 `PhysicalAI-AV` 开环 `3 s / 4 s` 位移误差；当车辆进入连续闭环控车（如结合 [R-CSD](../rcsd-closed-loop-flow-matching-driving/) 所在的 `AlpaSim` 神经渲染闭环）或遭遇短暂出现后被遮挡的横穿行人时，深层 `40%` 稀疏截断是否会在复杂多目标路口误裁次要潜在冲突源，仍需通过闭环碰撞率与违规率实验进一步检验。

## 后续跟进

### 最小验证与停止条件

- **当前资源（核验日期 `2026-12-24`）**：论文 `arXiv:2612.30683v1`（arXiv 元数据声明 ICLR 2027 录用，正式会议页待上线，含正文与完整附录 A–D）及官方开源代码仓库 [github.com/ZYT-AIM/PSF](https://github.com/ZYT-AIM/PSF) 均已正式上线；经核实该仓库**已包含 `driving` 与 `manipulation` 两大完整代码目录**，公开数据集 [PhysicalAI-Autonomous-Vehicles](https://huggingface.co/datasets/nvidia/PhysicalAI-Autonomous-Vehicles)、`LIBERO` / `LIBERO-Plus` 及底层 `Wan2.2-TI2V-5B` 权重均公开可获取（需查阅仓库子目录说明确认 `DriveWAM+PSF` 预训练检查点是否直接提供下载或需在 `4K` 子集上微调）。
- **最小实验**：拉取 `ZYT-AIM/PSF` 仓库，分两步开展低成本核验：（1）直接运行 `driving` 目录下的动作分支前向基准脚本，在本地单张数据中心或消费级 GPU（如 A100 / H100 / RTX 4090，`bf16`）上扫描 `480p×1`、`720p×3` 与 `1440p×1` 三档视觉输入尺寸，实测复核 Table 6 的 **稠密 vs `PSF` 前向 p50 毫秒耗时拐点**以及 `(1, 2)` vs `(3, 10)` 去噪步总延迟比；（2）在 `PhysicalAI-AV` 最小的 **`4K` 训练划分**（Table 2 右栏）上运行 `DriveWAM` 与 `DriveWAM+PSF` 配对训练（或在已有检查点上直接推理 `1,000` 测试集），对比 `(1, 2)`、` (1, 3)` 与 `(3, 10)` 下的 `ADE@4s / FDE@4s`，并可视化十字路口多车交互样本在第 `10 / 20 / 25` 层保留的 `40%` 视觉 token 空间分布图（检验驾驶场景中是否同样剔除天空/建筑汇点并聚焦车道线与邻车）。
- **成功信号**：在 `720p×3` 及更高视觉 token 规模下复现 `> 1.15×` 的单步动作前向净加速；在 `PhysicalAI-AV` 测试集上，`+PSF (1, 2)` 的 `FDE@4s` 稳定优于同配置 `DriveWAM (1, 2)` **`8%` 以上**且不劣于默认 `DriveWAM (3, 10)`，同时深层保留的 `40%` 视觉网格稳定覆盖前方可行驶车道与交互交通参与者。
- **停止/转向条件**：若在车载目标部署分辨率（如单路或双路小尺寸输入，视觉 token 总数 `< 500`）下实测逐动作查询独立 `gather` 导致总延迟始终慢于稠密 FlashAttention，或在高密度多交通参与者路口闭环评测中发现 `40%` 硬比例截断遗漏了远端快速切入车辆，则应停止逐查询非结构化 `Top-K gather` 实现，转向将相邻时间步动作 token 分组共享同一块级（Block-sparse）视觉索引以适配 FlashAttention 硬件块核，或根据场景复杂度自适应调节最深层保留率 $\rho_3$。

### 来源与核验记录

- **依据版本与核验日期**：严格依据 `arXiv:2612.30683v1`（`2026-12-18` 提交，PDF 首页编译日期 `December 21, 2026`，arXiv 元数据声明 ICLR 2027 录用、正式会议页待上线，共 28 页，含正文 Sections 1–6 与完整附录 Sections A–D），实际核验日期 `2026-12-24`。
- **核心公式、表格与图片位置**：方法与理论公式逐项核对自编译后 PDF 的 Section 2–3 Eq. (1)–(7) 及 Appendix A.2–A.3 Eq. (8)–(24)（含 Proposition 1 条件深度残差上界 Eq. 15、路由分局部梯度 Eq. 19、Proposition 2 稀疏上下文保持界 Eq. 21–22）、Appendix C.1 Algorithm 1 与 Appendix C.2 Eq. (25)（稀疏度线性预热）；全部定量实验结果逐项核对自正文 Table 1（LIBERO 闭环）、Table 2（PhysicalAI-AV `100K` 及 `4K/20K/100K` 扩展）、Table 3（不同去噪步精度与延迟）、Table 4（LIBERO-Plus 10,030 回合 7 轴零样本 OOD）、Table 5（渐进阶段数与受控机制消融）、Table 6（不同分辨率×视角推理扩展性）以及附录 Table 7（训练评估超参）、Table 8（配对已选 vs 未选视觉特征扰动干预）、Table 9–10（PhysicalAI-AV `3 s` 与 `4 s` 全步数网格）；已亲自打开并逐项核验 `public/assets/papers/psf-progressive-sparse-forcing-wam-figure-1.png`（对应原论文 Figure 2）与 `figure-2.png`（对应原论文 Figure 3，数值与附录 Table 10 $v=1$ 行完全吻合），并核实官方 GitHub 仓库 `https://github.com/ZYT-AIM/PSF` 目录状态。
- **相关工作一手入口**：LingBot-VA（Li et al.，2026，[arXiv:2601.21998](https://arxiv.org/abs/2601.21998)）、Fast-WAM（Yuan et al.，2026，[arXiv:2603.16666](https://arxiv.org/abs/2603.16666)）、DreamZero（Ye et al.，2026，[arXiv:2602.15922](https://arxiv.org/abs/2602.15922)）、SpecPrune-VLA（Wang et al.，2026，[arXiv:2509.05614](https://arxiv.org/abs/2509.05614)）、MaskWAM（Yu et al.，2026，[arXiv:2606.13515](https://arxiv.org/abs/2606.13515)）、ReconVLA（Song et al.，AAAI 2026，Vol. 40, pp. 18549–18557），以及本站关联报告 [DriveWAM](../drivewam-world-action-model/)、[COMPACT-VA](../compact-va-planning-token-compression/)、[Adaptive-WAM](../adaptive-wam-early-exit-planning/) 与 [R-CSD](../rcsd-closed-loop-flow-matching-driving/)。
- **未执行部分**：本次已完成论文全文、附录理论证明与官方开源仓库目录核验，未在本地 GPU 集群上运行 `PhysicalAI-AV` 或 `LIBERO-Plus` 训练与推理计时实验。
