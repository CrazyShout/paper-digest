---
{
  "id": "trpb-transferable-pretend-benign-cooperative-attack",
  "tag": "autonomous-driving-security",
  "tags": ["autonomous-driving-security", "cooperative-autonomous-driving", "autonomous-driving-testing"],
  "title": "Zero-Query Transferable Pretend Benign Attacks with Amortized Online Generation for Cooperative Perception",
  "source": "arXiv 预印本 / arXiv:2611.09256v1 / https://arxiv.org/abs/2611.09256v1",
  "authors": ["Hongwei Lin", "Xun Huang", "Chenglu Wen", "Cheng Wang"],
  "affiliations": ["Fujian Key Laboratory of Urban Intelligent Sensing and Computing, School of Informatics, Xiamen University", "Zhongguancun Academy"],
  "comment": "将白盒伪装良性攻击 PB 扩展为零查询黑盒迁移攻击 TrPB 及其摊销实时版本 RT-TrPB，并在防御侧提出结合特征一致性、运动补偿时序校验与身份历史信任的插件 STTrust。在 OPV2V、V2XSet 与 V2V4Real 六种检测骨干与融合组合的留一法评测中，RT-TrPB 单帧生成耗时 40.18–55.54 ms、绕过 FLD 防御率达 82.10%–100.00%；STTrust 对三类攻击实现 95.1%–100.0% 的攻击拒绝率（OPV2V PP+V2VNet），但在无噪声与位姿漂移下会将良性协作者接受率分别压低至 69.7%–72.55% 与 0.00%–4.40%。"
}
---

## 一句话定位

针对协同感知中“高协同价值区域恰恰最难由自车独立核验”的验证不对称性，本文在白盒伪装良性攻击 **PB**（Pretend Benign）基础上提出离线跨代理迁移方案 **TrPB** 与在线摊销生成方案 **RT-TrPB**，在零查询、不可见受害模型参数与梯度的条件下构建伪装攻击特征；同时提出防御插件 **STTrust**，把单帧特征校验扩展为带自车/目标运动补偿的时序一致性与身份级历史信任状态机。[§1、§5–6](https://arxiv.org/abs/2611.09256v1)

在 OPV2V、V2XSet 与 V2V4Real 三个数据集及六种留一法异构受害配置（PointPillars/SECOND 搭配 V2VNet/AttFusion/F-Cooper）上，`RT-TrPB` 将单帧扰动生成耗时从离线 `TrPB` 的 2382.81–5689.59 ms 压缩到 **40.18–55.54 ms**，对 ROBOSAC 与 FLD 的防御绕过率（DBR）分别达到 **96.10%–100.00%** 和 **82.10%–100.00%**。防御侧 `STTrust` 在 OPV2V（PointPillars + V2VNet）上将三类 PB 攻击的拒绝率提升至 **95.1%–100.0%**，但代价是良性协作者接受率（BA）降至 **69.7%–69.8%**（全配置常规通信表 S4 为 72.55%）；且攻击假设恶意节点具备兼容的中间 BEV 特征接口并与受害者通信对齐。[§7、表 2–12、附录表 S4](https://arxiv.org/abs/2611.09256v1)

## 论文要解决的问题

### 验证不对称性与白盒到零查询的迁移障碍

中间特征协同感知（Intermediate Fusion）通过融合邻居广播的对齐 BEV 特征 $f_{j\rightarrow e}$ 来感知自车受遮挡或超视距的区域。然而这也引入了安全上的结构矛盾：互补视野（盲区与低置信区）正是协同价值最高的部分，也是自车本地缺乏充分证据去独立证伪的盲点。传统对抗攻击（PGD、C&W、James' Attack、AdvGPS）整图破坏特征或篡改位姿，容易与自车高频一致区冲突而被 ROBOSAC、FLD 等一致性检验检出；此前的 `PB` 虽然通过在自车高置信区保持共识、仅操控模糊区和不可见区实现绕过，但需要受害模型结构、权重与梯度 $\mathcal{K}_a^{\mathrm{WB}}=\{\mathcal{O}_a,\operatorname{Arch}(\mathcal{M}_e),\Theta_e,\nabla\mathcal{L}_e\}$，且单模型生成的 PB 扰动在跨异构骨干时迁移不稳定。[§1、§3.1–3.2、图 3](https://arxiv.org/abs/2611.09256v1)

为此，作者定义**零查询黑盒协同攻击边界**：攻击者仅能获取协同协议暴露的可观测集合 $\mathcal{O}_a$（通信对齐特征、位姿、时间戳）以及攻击者自持的异构代理模型池 $\mathcal{S}=\{\mathcal{M}_s\}_{s=1}^{S}$（评测时严格剔除当前受害模型配置），不能访问受害模型结构、权重、梯度，也不能向受害者发起预测查询反馈。更进一步，多代理联合优化 `TrPB` 在线单帧耗时达 **2.38–5.69 s**，无法满足实车协同频率要求，需要通过离线蒸馏与原型检索将每帧在线生成成本摊销到数十毫秒量级。[§3.2、§5.2、表 2](https://arxiv.org/abs/2611.09256v1)

### 与现有协同感知攻防方法的差异

| 工作与一手来源 | 已有机制 | 本文的具体差异 |
| --- | --- | --- |
| Lin 等，Pretend Benign (PB) 与 FLD，ICCV 2025；[正式记录](https://openaccess.thecvf.com/content/ICCV2025/html/Lin_Pretend_Benign_A_Stealthy_Adversarial_Attack_by_Exploiting_Vulnerabilities_in_ICCV_2025_paper.html) | 提出白盒 ARS 区域划分与 MAPG 多目标对抗优化以保留高置信共识，并配套特征级单帧检验防御 FLD | 本文 `TrPB` 用异构代理池的语义区域共识（SRC）与共享约束优化（SCO）取消对受害模型及梯度的白盒依赖；`RT-TrPB` 将其摊销为单次前向区域预测与字典原型组合（40.18–55.54 ms）；防御侧用带运动补偿和身份记忆的 `STTrust` 取代纯单帧 FLD |
| Li 等，ROBOSAC，ICCV 2023；[正式记录](https://openaccess.thecvf.com/content/ICCV2023/html/Li_Among_Us_Adversarially_Robust_Collaborative_Perception_by_Consensus_ICCV_2023_paper.html)、[arXiv:2303.09495](https://arxiv.org/abs/2303.09495) | 基于“协作应达成而非破坏检测共识”的假设，采用随机采样邻居子集的“假设-验证”框架剔除异常协作者 | ROBOSAC 仅检验单帧协作共识，在论文评测中被白盒 PB、零查询 `TrPB` 与 `RT-TrPB` 以 94.24%–100.00% 的 DBR 绕过；`STTrust` 增加帧间视角配准、目标局部运动匹配与身份累计信任来捕捉单帧看似良性的时序异常 |
| He 等，GLST，2026 预印本；[arXiv:2607.23059](https://arxiv.org/abs/2607.23059) | 围绕局部-全局结构一致性，结合全局特征、多尺度局部残差与自车语义拓扑在置信驱动协同（如 Where2comm）中抗多攻击者欺骗 | GLST 侧重单帧多尺度与拓扑一致性评估并重点验证多攻击者场景；在本文表 3–4 评测的 6 种模型与 3 个数据集上，单帧 GLST 对 PB/TrPB/RT-TrPB 的 AP 恢复率大多低于 STTrust（例如 OPV2V 下 RT-TrPB AP@0.5 恢复 17.86% vs. STTrust 96.43%），不过 STTrust 也伴随更高良性协作者过滤损失 |

## 方法和系统设计

### 区域语义划分与白盒 PB 目标（ARS + MAPG）

自车与各协作者特征通过检测头分类分支生成响应图 $h_i=\mathcal{P}_{\mathrm{cls}}(f_i)$ 及前景支撑 $\Omega_i^+=\Phi(h_i)$（$i\in\{e,a,z\}$ 分别代表自车、攻击者与融合特征）。ARS 以两档置信阈值 $\mu_h>\mu_l$（如 OPV2V PointPillars + V2VNet 上取 $\mu_h=0.7,\mu_l=0.3$，不同骨架组合见附录表 S1 独立标定）与融合响应 $\Omega_z^+$ 将 BEV 网格划分成 5 类语义区域：[§4.1、§7.2、附录表 S1](https://arxiv.org/abs/2611.09256v1)

- **高置信区（HCR）**：$\mathrm{HCR}=\{u\in\Omega_e^+\mid h_e(u)>\mu_h\}$，保持自车一致共识；
- **模糊区（AR）进一步二分**：$\mathrm{AR}=\{u\in\Omega_e^+\mid h_e(u)<\mu_l\}$，借融合伪标签分为 $\mathrm{TAR}=\mathrm{AR}\cap\Omega_z^+$（真模糊目标，攻击抑制）与 $\mathrm{FAR}=\mathrm{AR}\setminus\Omega_z^+$（假模糊响应，攻击强化）；
- **不可见区（TIR / FIR）**：$\mathrm{TIR}=(\Omega_a^+\setminus\Omega_e^+)\cap\Omega_z^+$（互补真目标，抑制消除）；在三者联合前景外的背景 $\Omega_{\mathrm{bg}}=(\Omega\setminus\Omega_a^+)\cap(\Omega\setminus\Omega_e^+)\cap(\Omega\setminus\Omega_z^+)$ 中经位姿感知采样 $\mathrm{FIR}=\Psi_{\mathrm{pose}}(\Omega_{\mathrm{bg}},p_a,p_e)$（贴近攻击者、远离自车以伪造合理假目标）。

MAPG 为不同区域分配定向损失（整体预算 $\|\delta_a\|_p\le\epsilon=0.5$，区域子预算分别为 $\mathrm{HCR}=0.1,\ \mathrm{TAR}=0.5,\ \mathrm{FAR}=0.1,\ \mathrm{TIR}=0.5,\ \mathrm{FIR}=0.3$，$\lambda_c=1.0$）：[§4.2、§7.2](https://arxiv.org/abs/2611.09256v1)

$$
\mathcal{L}_{\mathrm{adv}}^{r}=
\begin{cases}
-\log(1-\tilde{s}_r)\mathrm{IoU}(\tilde{y}_r,y_r)+\lambda_c\mathcal{L}_{\mathrm{cons}}(\tilde{y}_r,y_r), & r\in\mathrm{HCR},\\
-\log(1-\tilde{s}_r)\mathrm{IoU}(\tilde{y}_r,y_r), & r\in\{\mathrm{TAR},\mathrm{TIR}\},\\
-\log(\tilde{s}_r), & r\in\{\mathrm{FAR},\mathrm{FIR}\},
\end{cases}
$$

其中共识保持正则项保证高置信区置信度与框交并比不跌破下限 $\tau_{\mathrm{score}}$ 与 $\tau_{\mathrm{IoU}}^{\mathrm{PB}}$（$[x]_+=\max(x,0)$）：

$$
\mathcal{L}_{\mathrm{cons}}(\tilde{y}_r,y_r)=-\log\!\left(1-\sqrt{[\tau_{\mathrm{score}}-\tilde{s}_r]_{+}}\right)-\log\!\left(1-\sqrt{[\tau_{\mathrm{IoU}}^{\mathrm{PB}}-\mathrm{IoU}(\tilde{y}_r,y_r)]_{+}}\right).
$$

### 离线跨代理迁移（TrPB）：HSE、SRC 与 SCO

为消除对受害模型的白盒访问，**TrPB** 构建包含 $S$ 个异构检测骨干与融合策略的代理模型池（实验中共 6 种配置、每次留 1 个作不可见受害者、其余 $S=5$ 作代理），从“打哪里”和“怎么扰动”两个层面提取可迁移攻击知识：[§5.1](https://arxiv.org/abs/2611.09256v1)

1. **语义区域共识（SRC）**——在各代理上使用各自校准的 $(\mu_h,\mu_l)$ 独立计算 PB 区域后，按语义角色差异化聚合（而非统一交集或并集）：

$$
\widehat{\mathrm{HCR}}=\bigcap_{s=1}^{S}\mathrm{HCR}^{(s)},\qquad
\widehat{\mathrm{TAR}}=\operatorname{Vote}\!\left(\{\mathrm{TAR}^{(s)}\}_{s=1}^{S}\right),\qquad
\widehat{\mathrm{FAR}}=\bigcup_{s=1}^{S}\mathrm{FAR}^{(s)},\qquad
\widehat{\mathrm{TIR}}=\bigcup_{s=1}^{S}\mathrm{TIR}^{(s)},
$$

随后基于聚合后的前景补集重新执行位姿感知 FIR 采样。交集确保高置信区在不同模型间稳定达成共识，严格多数投票筛选稳定模糊目标，并集保持不可见区与误报区的攻击覆盖率。

2. **共享约束优化（SCO）**——在固定好的五类共识掩码可行域 $\mathcal{C}_{\mathrm{PB}}$ 内，联合所有代理优化同一份扰动（Adam，30 步，学习率 $0.025$，$\lambda_{\mathrm{mom}}=0.05$，$\lambda_{\mathrm{norm}}=0.001$）：

$$
\delta_a^{\mathrm{Tr}*}=\arg\min_{\delta_a\in\mathcal{C}_{\mathrm{PB}}}\left[\frac{1}{S}\sum_{s=1}^{S}\mathcal{L}_{\mathrm{PB}}^{(s)}(\delta_a)+\lambda_{\mathrm{mom}}\mathcal{L}_{\mathrm{mom}}+\lambda_{\mathrm{norm}}\mathcal{L}_{\mathrm{norm}}\right],
$$

其中 $\mathcal{L}_{\mathrm{mom}}$ 缩小扰动诱导特征统计量在各代理间的方差，$\mathcal{L}_{\mathrm{norm}}$ 约束整体扰动幅值，每一步更新均投影回各区域对应的 $\epsilon_r$ 范数边界内。

### 在线摊销生成（RT-TrPB）：FRN、RPD 与 KPC

在线运行时仅部署完全冻结的 **RT-TrPB**，不再运行任何代理模型前向或迭代反传梯度，也无需查询受害者。系统由三部分构成：[§5.2](https://arxiv.org/abs/2611.09256v1)

- **快速区域网络（FRN）**：利用协议可观测到的自车特征 $f_e$ 与可用攻击者聚合均值特征 $\bar{f}_a=\frac{1}{|\mathcal{I}_a|}\sum_{i\in\mathcal{I}_a}f_i$（单攻击者退化为 $\bar{f}_a=f_a$），构造 12 通道紧致统计与坐标输入 $\mathbf{x}_{\mathrm{FRN}}=[\phi(f_e),\phi(\bar{f}_a),\mu_C(\Delta f_a),\mu_C(|\Delta f_a|),\xi_y,\xi_x]$，其中 $\phi(f)=[\mu_C(f),\sigma_C(f),\mu_C(|f|),\sqrt{\mu_C(f^2)}]$、$\Delta f_a=\bar{f}_a-f_e$。FRN 离线在训练集 TrPB 的 SRC 掩码监督下用加权 BCE 与 Soft Dice 训练 8 个 epoch（AdamW，学习率 0.001，batch size 8），输出四路前景/模糊区 logits 后按 $\operatorname{TopK}_{K_r}$ 解码二值掩码（$(20,300,500,500)$ 对应 HCR、TAR、FAR、TIR），FIR 仍按位姿规则单独采样。
- **区域扰动字典（RPD）**：按主键 $\kappa=(r,b_{\mathrm{shp}},b_{\mathrm{ori}})$（区域类型、5 个形状分箱、2 个朝向分箱）将离线 TrPB 训练集产生的局部扰动块对齐几何尺度后聚合为原型原子：

$$
\mathbf{d}_{\kappa}=\operatorname{Clip}_{\epsilon_r}\!\left(\operatorname{sgn}\!\left(\sum_{i=1}^{N_\kappa}\operatorname{sgn}(\bar{\delta}_i)\right)\odot\frac{1}{N_\kappa}\sum_{i=1}^{N_\kappa}|\bar{\delta}_i|\right).
$$

- **知识引导扰动合成器（KPC）**：针对每个解码连通区域 $q\in\mathcal{Q}$ 查询主键 $\kappa_q$（精确未命中则依次放宽至同区域同朝向、同区域最相近尺寸），通过几何缩放与放置 $\mathcal{T}_q(\cdot)$ 拼接并投影回区域可行域 $\mathcal{C}_{\mathrm{PB}}$，即 $\delta_a^{\mathrm{RT}}=\Pi_{\mathrm{PB}}\!\left(\sum_{q\in\mathcal{Q}}\mathcal{T}_q(\mathbf{d}_{\kappa_q})\right)$，单次合成后直接叠加发射 $\tilde{f}_a=f_a+\delta_a^{\mathrm{RT}}$。

### 防御框架 STTrust：FCV、MTC 与 HIT

由于 PB 及其可迁移变体刻意在单帧共有高置信区伪装良性，单帧静态统计量难以捕捉其在盲区持续制造或抹除的目标，但在自车向前行驶后，先前“不可核验的盲区”会逐步暴露或发生不符合物理运动的跳变。`STTrust` 作为融合前置轻量化插件，串联三重验证：[§6](https://arxiv.org/abs/2611.09256v1)

1. **特征一致性验证（FCV）**：基于阈值 $\tau_f=0.2$ 生成协作者与自车二值前景掩码 $m_j^t=\mathbf{1}[h_j^t\ge\tau_f]$，计算共同显著区余弦相似度 $c_j^t=\operatorname{Sim}_{m_j^t\cap m_e^t}(\tilde{f}_j^t,f_e^t)$ 与掩码交并比 $o_j^t=\operatorname{IoU}(m_j^t,m_e^t)$。仅当 $c_j^t>\tau_{\mathrm{sim}}=0.5$ 且 $o_j^t>\tau_{\mathrm{IoU}}=0.1$ 时令门控 $v_j^t=1$；未通过者当帧剔除并记为 *HARD* 异常证据。
2. **运动感知时序一致性（MTC）**：先借自车连续两帧位姿做坐标变换得 $\bar{m}_j^{t-1}=\mathcal{W}(m_j^{t-1},(T_e^t)^{-1}T_e^{t-1})$，再提取 8 连通分量（面积 $\ge 3$ 格，最大质心匹配距离 $12$ 格，历史 $3$ 帧窗口）执行贪心匹配与局部平移补偿得到 $\widetilde{m}_j^{t-1}$；取两者与当前帧的最大 IoU $u_j^t=\max\{\operatorname{IoU}(m_j^t,\bar{m}_j^{t-1}),\operatorname{IoU}(m_j^t,\widetilde{m}_j^{t-1})\}$，并按双阈值（$\tau_{\mathrm{hard}}=0.30,\ \tau_{\mathrm{soft}}=0.45$）映射为三级证据 $\eta_j^t\in\{\mathit{H},\mathit{S},\mathit{G}\}$（HARD / SOFT / GOOD）；新出现协作者、断帧或无效位姿帧则跳过融合且不更新信任分。
3. **身份历史信任（HIT）**：维护身份信任分 $\rho_j^t$、最近 $W=11$ 帧窗口加权异常累积量 $A_j^t=\sum_{k\in\mathcal{H}_j^t}w(\eta_j^k)$（$w(\mathit{G})=0,\ w(\mathit{S})=1,\ w(\mathit{H})=2$）以及四态身份机 $\sigma_j^t\in\{\mathit{WU},\mathit{AC},\mathit{PD},\mathit{BL}\}$：

$$
\rho_j^t=
\begin{cases}
\rho_j^{t-1}+\dfrac{1-\rho_j^{t-1}}{R}, & \eta_j^t=\mathit{G},\\
[\rho_j^{t-1}-\lambda_S]_+, & \eta_j^t=\mathit{S},\\
[\rho_j^{t-1}-\lambda_H]_+, & \eta_j^t=\mathit{H},
\end{cases}
\qquad
g_j^t=\mathbf{1}\!\left[v_j^t=1,\;\eta_j^t=\mathit{G},\;\sigma_j^t=\mathit{AC},\;\rho_j^t\ge\tau_{\mathrm{trust}}\right],
$$

实验默认设置 $\rho_{\mathrm{init}}=0,\ N_{\mathrm{WU}}=5,\ \tau_{\mathrm{trust}}=0.8,\ \lambda_S=0.1,\ \lambda_H=0.5,\ B_{\mathrm{PD}}=2,\ B_{\mathrm{BL}}=20,\ N_{\mathrm{rec}}=4$。一旦异常总分触及 $B_{\mathrm{BL}}=20$ 则永久拉黑（*BL*）并在融合前置预过滤直接拒收；处于待定（*PD*）的身份需连续 $N_{\mathrm{rec}}=4$ 帧 *GOOD* 且 $\rho_j^t\ge\tau_{\mathrm{trust}}$ 才允许恢复 *AC*。[§6、§7.2](https://arxiv.org/abs/2611.09256v1)

## 关键图与可视化结果

![原论文图 7：RT-TrPB 在线生成架构（FRN 区域预测网络、RPD 区域扰动字典与 KPC 知识引导合成器）](../../assets/papers/trpb-figure-7.png)

图 7（§5.2）展示从协议可观测消息到单帧对抗特征输出的三段式摊销流水线：左侧输入 `Observable messages` 包含通信共享特征（`Shared Features`）、`Pose` 与 `Timestamp`；(a) `FRN` 接收 `Offline TrPB` 蒸馏监督，用轻量预测器直接从 12 维特征与相对差异统计量推断各攻击区域（`Attack region` 彩色连通格点）；(b) `RPD` 将离线训练生成的 `Local Patches` 按区域类别、形状与朝向索引 $\kappa$ 沉淀进 `Perturbation Atom Library` 得到原型模式 $\mathbf{d}_\kappa$；(c) `KPC` 按解码出的 `Region mask` 从字典检索对应原子、自适应缩放拼接并投影回合法预算范围，整个在线阶段不触碰任何代理模型或受害者反馈。[官方图 7](https://arxiv.org/abs/2611.09256v1)

![原论文图 9：STTrust 时空信任防御框架（FCV 特征一致性、MTC 运动补偿时序校验与 HIT 身份状态机）](../../assets/papers/trpb-figure-9.png)

图 9（§6）刻画 STTrust 在协作者融合前的三阶段过滤流程：来自 `Peer 1 ... Peer N` 与 `Ego` 的消息首先经过与黑名单互锁的 `Blacklist Pre-filter`；随后进入 (a) `FCV` 通过共享分类头分别对比余弦 `Feature Similarity` 与前景 `Heatmap IoU`，并经单帧 `FLD Gate` 剔除显著异常；通过者进入 (b) `MTC`，先后经过 `Coordinate Warp` 与质心匹配局部偏移 `Motion Compensation` 生成两版历史预测掩码，取最大连通组件 IoU $u=\max(IoU_{pose},IoU_{mc})$ 经 `HLM Gate` 离散化为 `GOOD/SOFT/HARD` 三级证据；(c) `HIT` 将分级事件写入 `Identity-level Event Window` 更新信任分并驱动 `WARMUP -> ACCEPTED / PENDING -> BLACKLISTED` 状态流转，被标记为 `BLACKLISTED` 的节点沿底部红色回路在前置预过滤器中持续拒收。[官方图 9](https://arxiv.org/abs/2611.09256v1)

## 实验结论与证据

### 零查询跨数据集与跨架构攻击迁移

实验全部在单张 NVIDIA RTX 3090 上执行，以验证集指标（AP@0.3 / 0.5 / 0.7、$\Delta\mathrm{AP}$、绕过率 DBR 及单帧扰动生成时间）为准。首先在 `PointPillars + V2VNet` 受害者模型上比较白盒 `PB` 与留一法零查询黑盒 `TrPB / RT-TrPB` 在三个数据集上的表现（表 1–2）：[§7.1–7.3、表 1–2](https://arxiv.org/abs/2611.09256v1)

| 评测数据集与基准来源 | 攻击方法 | 无防御 AP@(0.3 / 0.5 / 0.7) | ROBOSAC 下 AP@(0.3 / 0.5 / 0.7) / DBR | FLD 下 AP@(0.3 / 0.5 / 0.7) / DBR | 单帧扰动生成耗时 |
| --- | --- | --- | --- | --- | ---: |
| OPV2V（表 1–2） | No Attack | 0.91 / 0.91 / 0.85 | - | - | - |
| OPV2V（表 1） | PGD / AdvGPS（白盒） | 0.40 / 0.31 / 0.04（PGD）；0.60 / 0.59 / 0.42（AdvGPS） | 0.89 / 0.88 / 0.76 / 0.00%（PGD）；0.70 / 0.69 / 0.55 / 76.20%（AdvGPS） | 0.90 / 0.89 / 0.80 / 0.00%（PGD 与 AdvGPS） | - |
| OPV2V（表 2） | PB（白盒） | 0.54 / 0.53 / 0.42 | 0.54 / 0.53 / 0.42 / 100.00% | 0.54 / 0.53 / 0.42 / 100.00% | 5148.34 ms |
| OPV2V（表 2） | TrPB（黑盒离线优化） | 0.66 / 0.65 / 0.54 | 0.66 / 0.65 / 0.54 / 100.00% | 0.66 / 0.65 / 0.54 / 99.80% | 5689.59 ms |
| OPV2V（表 2） | RT-TrPB（黑盒实时） | 0.61 / 0.61 / 0.56 | 0.61 / 0.61 / 0.56 / 100.00% | 0.61 / 0.61 / 0.56 / 97.60% | 54.23 ms |
| V2XSet（表 2） | No Attack / PB | 0.87 / 0.86 / 0.79；0.58 / 0.56 / 0.48 | 0.59 / 0.57 / 0.48 / 96.10% | 0.59 / 0.57 / 0.48 / 92.50% | 1348.06 ms（PB） |
| V2XSet（表 2） | TrPB / RT-TrPB | 0.74 / 0.71 / 0.53；0.77 / 0.76 / 0.65 | 0.74 / 0.72 / 0.53 / 98.60%；0.78 / 0.77 / 0.65 / 96.10% | 0.75 / 0.73 / 0.55 / 87.90%；0.79 / 0.78 / 0.65 / 82.10% | 2914.25 ms / 55.54 ms |
| V2V4Real（表 2） | No Attack / PB | 0.57 / 0.53 / 0.30；0.35 / 0.32 / 0.16 | 0.35 / 0.32 / 0.16 / 98.50% | 0.41 / 0.38 / 0.21 / 85.70% | 1043.71 ms（PB） |
| V2V4Real（表 2） | TrPB / RT-TrPB | 0.46 / 0.40 / 0.17；0.44 / 0.35 / 0.11 | 0.48 / 0.41 / 0.17 / 94.24%；0.45 / 0.36 / 0.11 / 97.77% | 0.48 / 0.42 / 0.18 / 91.89%；0.45 / 0.35 / 0.11 / 100.00% | 2382.81 ms / 40.18 ms |

在跨异构检测骨干与融合机制的五组额外留一法配置上（表 3，OPV2V），黑盒 `TrPB` 与 `RT-TrPB` 对 `FLD` 保持 **99.60%–100.00%** 与 **100.00%** 绕过率，且 `RT-TrPB` 单帧扰动生成时间为 **40.29–53.20 ms**；其中 `PointPillars + F-Cooper`（无攻击 0.98/0.98/0.92）受 `RT-TrPB` 攻击后 AP 降至 0.70/0.57/0.45，`SECOND + F-Cooper`（无攻击 0.98/0.98/0.95）降至 0.60/0.58/0.46。不过在 `SECOND + V2VNet`（无攻击 AP@0.7 0.91）与 V2XSet（`PointPillars + V2VNet`）上，`RT-TrPB` 对检测精度的压低幅度（AP@0.7 降至 0.65 与 0.65）弱于离线 `TrPB`（0.43 与 0.53–0.55）。三组随机种子稳定性测试（附录表 S7–S9）显示 6 个受害模型下 `RT-TrPB` 在 FLD 下的 $\Delta\mathrm{AP}$ 标准差不超过 **0.02**、DBR 均值范围为 **97.60%–100.00%**。[§7.3、表 3、附录表 S8–S9](https://arxiv.org/abs/2611.09256v1)

信息与模块消融（表 9–12）进一步揭示条件依赖：仅提供单个攻击者本地观测与相对位姿（`Attacker-only + pose`）时，OPV2V `PointPillars + V2VNet` 上 `RT-TrPB` 在 FLD 下的 DBR 从 **97.60%** 暴跌至 **37.30%**、$\Delta\mathrm{AP}@0.7$ 从 **0.29** 降至 **0.12**；改用多攻击者协同视角聚合后恢复至 **79.58%** 与 **0.25**。代理池规模从异构 3 模型（`cross-only-3`，FLD $\Delta\mathrm{AP}@0.7=0.25$、DBR 92.00%）扩展到混合 5 模型（`mixed-5`）可把 6 模型平均 FLD $\Delta\mathrm{AP}@0.7$ 升至 **0.38**、DBR **100.00%**。[§7.5、表 9–12](https://arxiv.org/abs/2611.09256v1)

### STTrust 防御恢复、消融拆解与通信损伤边界

对比单帧一致性与时序防御基线（表 4–5，端到端推理耗时包含检测与防御开销），`STTrust` 相比 `ROBOSAC`、`FLD` 与 `GLST` 在六类受害配置上普遍获得更高 AP 恢复率：

| 评测配置 | 对手攻击 | 无防御 AP@(0.3 / 0.5 / 0.7) | 理想剔除 Upper Bound AP | GLST AP 恢复率（0.3 / 0.5 / 0.7） | STTrust AP / 恢复率（0.3 / 0.5 / 0.7） | STTrust 端到端耗时 |
| --- | --- | --- | --- | --- | --- | ---: |
| OPV2V（PP+V2VNet，表 4） | PB / TrPB / RT-TrPB | 0.54/0.53/0.42；0.66/0.65/0.54；0.61/0.61/0.56 | 0.90 / 0.89 / 0.80 | 16.67–23.08%（TrPB 下 AP@0.5 为 20.83%） | 0.89/0.88/0.77；0.89/0.88/0.78；0.89/0.88/0.77（87.50%–97.22%） | 52.64 ms |
| V2XSet（PP+V2VNet，表 4） | PB / TrPB / RT-TrPB | 0.58/0.56/0.48；0.74/0.71/0.53；0.77/0.76/0.65 | 0.85 / 0.83 / 0.72 | 7.41–52.63%（RT-TrPB 下 AP@0.7 为 0.00%） | 0.81/0.77/0.64；0.80/0.78/0.68；0.82/0.79/0.69（42.86%–85.19%） | 37.02 ms |
| V2V4Real（PP+V2VNet，表 4） | PB / TrPB / RT-TrPB | 0.35/0.32/0.16；0.46/0.40/0.17；0.44/0.35/0.11 | 0.57 / 0.55 / 0.33 | 45.45%–100.00% | 0.57/0.55/0.33（三类攻击均达 100.00% 恢复） | 19.77 ms |
| OPV2V 其余 5 模型汇总（表 5） | PB / TrPB / RT-TrPB | 见表 3 无防御列 | 0.88–0.96（AP@0.3） | AP@0.5 恢复率：PB 0.00%–6.90%、TrPB 0.00%–30.00%、RT-TrPB 0.00%–13.33% | AP@0.5 恢复率：PB 92.00%–97.40%、TrPB 85.71%–91.18%、RT-TrPB 67.57%–86.67% | 50.18–88.54 ms |

模块消融与压力测试（表 12 及附录表 S2–S4）把防御的真实边界交代得很清楚：

- **精确率与召回的权衡（表 12，OPV2V PP+V2VNet）**：仅保留 `FCV` 时良性协作者接受率（`BA`）达 **98.3%–100.0%**，但对 `TrPB` / `RT-TrPB` 的攻击拒绝率（`AR`）仅 **0.1% / 0.4%**；加入分级 `MTC` 后（`FCV + MTC`），`BA` 维持在 **94.0%–95.9%**，而对 `RT-TrPB` 的 `AR` 仅 **38.5%**；接入 `HIT` 形成完整 `STTrust` 后，对 PB / TrPB / RT-TrPB 的 `AR` 跃升至 **99.9% / 100.0% / 95.1%**，同时 `BA` 降至 **69.7% / 69.7% / 69.8%**。
- **时序平滑与间歇攻击（附录表 S2–S3）**：即便攻击方施加时间连续平滑正则将相邻帧扰动余弦距离从 0.06 压低到 0.02（$\lambda_{\mathrm{temp}}=1.00$），STTrust 仍保持 **98.54%** 攻击拒绝率；面对“1 帧攻击、4 帧停歇”等间歇触发（攻击占比 20.11%–60.05%），6 模型平均 `AR` 维持在 **100.00%**、AP@0.7 稳定在 **0.78**。
- **通信与位姿噪声（附录表 S4，OPV2V PP+V2VNet）**：无损伤通信下 STTrust 的 `BA` 为 **72.55%**（AP@0.7 为 0.77 vs. Upper Bound 0.80）；当引入定位误差 $\sigma=0.20\text{ m}$ 时，`BA` 骤降至 **4.40%**，达到 $\sigma\ge 0.50\text{ m}$ 或航向误差 $\ge 0.50^\circ$ 时，`BA` 几乎跌至 **0.00%–0.10%**（此时保留协同帧本身在 Upper Bound 上已几乎无增益，AP@0.7 同为 0.57–0.59，相当于退回安全自车基线）；丢包率 10%–30% 下 `BA` 从 **58.30%** 递减到 **34.40%**、AP@0.7 与 Upper Bound 差距保持在 0.05–0.06 以内。

## 应用场景与启发

在 V2X 中间特征协同感知安全评测中，本文最核心的方法论启发是：把攻防评估的默认假设从“异常必会在单帧共有区暴露”改写为“攻击者可专门隐藏在自车低置信与遮挡盲区”。对自动驾驶感知工程团队而言，如果系统部署特征级协同融合（尤其需要兼容多车企不同检测主干时），`STTrust` 展示了一条不改动原模型训练权重的防御改造路线——保留 FCV 作快速预筛，并依靠自车运动配准与历史身份窗剔除反复游走在模糊区的恶意节点（OPV2V 单帧总推理耗时 50.18–88.54 ms，V2V4Real 上 19.77 ms）。

另一方面，消融表中的“退避机制”也很值得工程权衡：当车辆定位飘移 $\sigma\ge 0.50\text{ m}$ 或遇到高丢包路段时，STTrust 会宁可拒绝绝大多数协作者而退化到近自车感知。这对高安全优先级场景可能是合意的保守策略，但在强依赖协同超视距预警的场景中需要与通信健康度检测解耦。[§7.5、附录表 S4](https://arxiv.org/abs/2611.09256v1)

## 局限与阅读风险

- **攻击侧信息与架构兼容前提**：尽管对受害模型做到零参数与零查询依赖，但攻击与迁移均建立在相同 BEV 特征几何与兼容接口基础上（实验局限在 PointPillars/SECOND 与 V2VNet/AttFusion/F-Cooper 六种组合，且代理与受害者同源于各数据集官方训练分布）。表 11 说明若攻击者完全脱离可观测协作者聚合视野、只用自身局部视角加相对位姿生成扰动（`Attacker-only + pose`），`RT-TrPB` 在 FLD 下的绕过率会从 97.60% 降到 37.30%。同时，RPD 字典监督和 FRN 蒸馏需要离线在训练集上先运行 TrPB。
- **防御侧良性可用性代价与多攻击者收敛**：即使在完全无通信损伤的 OPV2V 验证集上，完整 `STTrust` 也会损失约 27%–30% 的良性协同帧（`BA` 为 69.7%–72.55%），且目前身份黑名单（达到 $B_{\mathrm{BL}}=20$）在单次行程内不可逆；在多攻击者场景（图 10）下，随着恶意车辆增多，STTrust 与理想 Upper Bound 之间的 AP 差距会逐步扩大。
- **代码仓库状态提示**：论文摘要公开仓库链接为 `https://github.com/windlinsherlock/Pretend-Benign`（HTTP 状态 200），截至核验时该仓库首页展示的是作者前期 ICCV 2025 `PB` 基线代码文档，后续需关注作者是否将 `TrPB / RT-TrPB / STTrust` 扩展合并入库。

## 后续跟进

### 最小验证与停止条件

- **当前资源**：`Pretend-Benign` 仓库与基准数据集 OPV2V、V2XSet、V2V4Real 均已公开，V2VNet / AttFusion / F-Cooper 模型配置亦可在开源 OpenCOOD 框架中复现。
- **最小实验**：在 OPV2V 验证集上用现有 PointPillars + V2VNet 权重复现表 12 的 STTrust 三段式门控（$\tau_f=0.2,\ \tau_{\mathrm{sim}}=0.5,\ \tau_{\mathrm{IoU}}=0.1,\ \tau_{\mathrm{hard}}=0.30,\ \tau_{\mathrm{soft}}=0.45$），先在不带 `HIT`（`FCV + MTC`）与带 `HIT`（完整 `STTrust`）两种配置下测试良性帧保留率与单帧 PB 扰动拦截率，再叠加上 $\sigma=0.10\text{ m}$–$0.30\text{ m}$ 的 RTK 常规定位噪声观测 `BA` 衰减斜率。
- **成功信号**：无位姿噪声下 `STTrust` 达到接近表 12 的高攻击拒绝率（$\ge 90\%$），且在 $\sigma\le 0.10\text{ m}$ 的常规定位精度下经过调整 $\tau_{\mathrm{hard}}$ 或连通匹配半径后能把良性协作者接受率稳定回升至 80% 以上而不牺牲 AP Recovery。
- **停止/转向条件**：若多车日常行驶（定位噪声 0.1–0.2 m）下因视角切换或遮挡频繁触发 `BL` 不可逆拉黑导致良性协同接收率长期低于 50%，则不能直接部署当前硬黑名单阈值 $B_{\mathrm{BL}}=20$，需将位姿不确定度自适应门限与可过期遗忘因子纳入 MTC/HIT。

### 来源与核验记录

本报告依据 2026-11-06 提交至 arXiv 的原文 LaTeX 源码与 PDF（`arXiv:2611.09256v1`，2026-11-14 核验）改写完成，核对了正文 §1–§8、表 1–12、官方图 7 与图 9 PNG，以及附录 A–E（表 S1–S9）的数值、公式与作者单位（厦门大学、中关村学院）。相关工作对比已按一手来源逐篇核查：PB/FLD（ICCV 2025）、ROBOSAC（ICCV 2023，`arXiv:2303.09495`）与 GLST（`arXiv:2607.23059`），代码链接已实测 HTTP 200 状态及 README 内容；本轮未在本地复现攻击或防御训练推理代码。
