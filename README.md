# Paper Digest

组内周期性论文抓取、阅读报告和简报分享站点。当前路线是：

- Codex 或抓取脚本生成 Markdown 内容源。
- Astro 7 负责静态页面生成，React 19 / Fumadocs 16 提供笔记本布局、搜索和评论交互。
- GitHub Actions 自动构建并部署到 GitHub Pages。
- Cloudflare Worker 可选接入匿名评论，把评论写回仓库。
- Idea 中心结合本库与站外文献，比较研究方法、实现路径和首项实验，保留独立评审与历史判断。
- 面向不同研究方向的读者：`/directions/` 提供近期短评、跨期对照与完整报告，再连接经典和前沿综述。Idea 与实验跟进按需阅读。

## Project Layout

```text
config/
  research-interests.json   # 组内研究兴趣配置，给后续抓取脚本使用
  runtime.json              # 前端运行时配置，例如评论 Worker URL
content/
  README.md                 # 更新简报的具体操作说明
  idea-center.json          # Idea 探索工作流、方向审计与候选课题
  idea-explorations/        # 当前研究候选、实验计划与独立投入建议
  direction-reading.json   # 按期号组织的比较理由、迁移边界和后续阅读
  research-landscape.json   # 全库趋势、热点和方向建议
  digests/                  # 每期简报 Markdown
  papers/                   # 每篇论文详细报告 Markdown
src/
  components/               # Astro 内容组件与 React 笔记本、搜索、评论
  layouts/                  # 基础 HTML 布局
  lib/content.js            # 读取 Markdown 和配置并生成页面数据
  lib/navigation.js         # 共享导航和页面数据，搜索索引单独生成
  styles/global.css         # Tailwind / Fumadocs 与内容样式
  pages/                    # 首页、论文详情页、静态数据端点
public/assets/              # Idea 交互脚本、论文原图与生成的图片预览
dist/                       # Astro 本地构建产物，不提交仓库
.github/workflows/          # GitHub Pages 自动部署 workflow
worker/                     # 评论写回仓库的 Cloudflare Worker 示例
```

GitHub Pages 已使用 Actions 发布。构建产物输出到 `dist/`，由 workflow 上传为 Pages artifact，不再提交到仓库。

## Local Development

需要 Node.js `>=22.12 <25` 和 `ripgrep`（`rg`）。综述校验会执行真实的本库检索命令，缺少 `rg` 时会直接失败；GitHub Pages workflow 会显式安装该依赖。

首次安装依赖：

```bash
npm install
```

本地开发预览：

```bash
npm run dev
```

生成静态站点：

```bash
npm run build
```

开发和构建会自动为本地图生成 640 / 960 / 1600 / 1920 像素宽度的 WebP 预览，小图不会放大。原图保留在 `public/assets/papers/`，阅读页点击图片可以打开原图；生成的 `public/assets/paper-previews/` 和 `.generated/` 不提交仓库。开发过程中替换图片后，执行 `npm run images:prepare` 更新预览。

首次引用新的远程 arXiv 图片时，运行 `npm run images:measure-remote` 测量宽高，并提交 `config/remote-figure-dimensions.json` 的更新。此命令使用 `curl` 读取官方图片头部，沿用当前环境的代理配置并缓存测量结果；普通开发和构建不依赖远程请求。

搜索保留论文全文，并对综述和 Idea 的阅读内容单独建索引，排除重复投影和审计账本。标题匹配优先，可按论文、简报、综述和 Idea 筛选，也可继续展开结果。索引正文只在加载时规范化一次。

首页提供最新一期论文、按方向阅读和研究入口，完整研究态势位于 `landscape/`。长摘要可展开阅读全文，论文元数据仍放在标题下方；侧栏默认只展开当前路径，简报归档先列近期五期。旧首页的研究态势和讨论锚点会转到对应完整页面。

只运行内容校验：

```bash
npm run validate
```

运行脚本单元测试：

```bash
npm test
```

测试编排器会运行所有可移植测试。少数研究审计回放绑定了生成证据时的 Node/平台、本地 Python 或未入库的固定数据资产；当前机器缺少对应前提时会在日志中明确标记并只跳过相关回放，不会把缺失资产误报为实现失败。在保留这些固定资产的证据机上，`npm test` 会自动执行完整测试集。

预览构建产物：

```bash
npm run preview
```

只想快速看静态结果，也可以直接打开：

```text
dist/index.html
```

## Content Model

日常更新先读 [写作与发布要求](content/templates/publication-checklist.md)，再按内容说明操作：

```text
content/README.md
```

研究方向统一放在：

```text
config/research-interests.json
```

这个文件主要服务后续论文抓取和筛选。页面顶部的 tag 不做固定筛选下拉，而是每期简报根据实际入选论文动态生成。

Idea 中心位于 `/ideas/`。新轮次使用 `research-lit`、`idea-creator`、`novelty-check` 和 `research-review`，先从本库及外部文献展开方法，再由独立评审者比较首项实验的投入价值。`pilot`、`develop`、`park` 分别表示优先试验、继续展开和暂存；未运行的实验明确标注。旧正式盲评的分数与判定单独保留，不用全员满分替代当前探索。长期格式见：

```text
content/templates/idea-exploration-template.md
```

每篇论文一个 Markdown：

```text
content/papers/cooperative-driving-planning.md
```

示例：

```md
---
{
  "id": "cooperative-driving-planning",
  "tag": "cooperative-autonomous-driving",
  "title": "Cooperative Planning for Connected Autonomous Vehicles",
  "source": "arXiv / project page",
  "authors": ["Yifan Zhang", "Mei Chen", "Daniel Park"],
  "affiliations": ["Tsinghua University", "Stanford University", "MIT CSAIL"],
  "comment": "一句简评",
  "tags": ["cooperative-autonomous-driving", "driving-world-model"]
}
---

## 核心问题

这里写详细阅读报告。
```

新建或重写报告时，正文使用 [深读版固定模板](content/templates/paper-report-template.md)，保留八个章节，并补齐方法与关键公式、相关工作差异、实验条件与消融、独立判断和最小验证计划。[DA-WAM 报告](content/papers/da-wam-decision-aligned-world-model.md)是完整样例。

页面支持管道表格、行内代码与 LaTeX 公式（`$...$` / 独立的 `$$` 块）。公式在构建时由 KaTeX 渲染；宽公式与表格在窄屏中可以横向滚动。正文仍不支持原始 HTML、围栏代码块和 Obsidian 专用语法。完整语法约定与人工核验清单见上述模板。

每期简报一个 Markdown：

```text
content/digests/2026-05-11.md
```

示例：

```md
---
{
  "id": "2026-05-11",
  "date": "2026-05-11",
  "title": "本期标题",
  "summary": "本期摘要",
  "keywords": ["关键词1", "关键词2"],
  "papers": ["cooperative-driving-planning", "driving-world-model"],
  "notes": []
}
---
```

## GitHub Pages Deploy

本仓库已经加入：

```text
.github/workflows/deploy-pages.yml
```

workflow 会在 push 到 `main` 后执行：

1. `npm ci`
2. `npm test`
3. `npm run build`（包含内容去重、研究态势证据和索引校验）
4. 上传 `dist/`
5. 部署到 GitHub Pages

要启用 Actions 发布，需要在 GitHub 仓库页面操作：

```text
Settings -> Pages -> Build and deployment -> Source -> GitHub Actions
```

日常更新不需要提交构建产物，只提交 `content/`、`config/`、`src/`、`public/` 等源码文件。

发布前按 [验收清单](content/templates/publication-checklist.md#验收与上线) 运行预检、内容校验、测试和正式 Pages 构建；发布完成以最终提交对应的成功工作流及线上资源核验为准。

## Anonymous Comments

纯 GitHub Pages 不能安全地直接写仓库，因为前端不能暴露 GitHub token。本项目用可选的 Cloudflare Worker 作为后端：

```text
GitHub Pages frontend
  -> Cloudflare Worker
    -> GitHub Contents API
      -> comments/YYYY-MM-DD.json
```

部署 Worker 后，把 URL 写入：

```text
config/runtime.json
```

```json
{
  "commentsEndpoint": "https://paper-digest-comments.your-name.workers.dev"
}
```

然后重新构建：

```bash
npm run build
```

Worker 文件：

```text
worker/comments-worker.mjs
```

部署时可以复制示例配置：

```bash
cp worker/wrangler.toml.example worker/wrangler.toml
cd worker
wrangler secret put GITHUB_TOKEN
wrangler deploy
```

`GITHUB_TOKEN` 建议使用 GitHub fine-grained personal access token，只给当前仓库 `Contents: Read and write` 权限。不要把 token 写进前端代码或提交到仓库。

Worker 需要这些变量：

- `GITHUB_OWNER`：例如 `CrazyShout`
- `GITHUB_REPO`：例如 `paper-digest`
- `GITHUB_BRANCH`：通常是 `main`
- `COMMENTS_DIR`：默认 `comments`
- `ALLOWED_ORIGIN`：建议填 `https://crazyshout.github.io`

注意：匿名评论没有登录鉴权，任何能访问页面的人理论上都能提交评论。前后端共享 1200 字符限制，超长输入会被明确拒绝；同步失败时完整保存在本机，本机存储也失败时保留输入草稿。Worker 已做长度和字段校验；公开使用后建议再加 Cloudflare Turnstile、限流或人工 review。

## Feishu Wiki Publishing

本项目可以把某期简报发布为飞书知识库父页面，并把每篇详细论文报告发布为其子页面，便于组内直接在飞书里阅读和评论。

先在本机设置环境变量，不要把密钥提交到仓库：

```bash
export FEISHU_APP_ID="cli_xxx"
export FEISHU_APP_SECRET="xxx"
export FEISHU_WIKI_URL="https://my.feishu.cn/wiki/xxx"
export FEISHU_WEBHOOK_URL="https://open.feishu.cn/open-apis/bot/v2/hook/xxx" # 可选
```

如果脚本无法从 `FEISHU_WIKI_URL` 自动解析知识库空间，可以额外设置：

```bash
export FEISHU_SPACE_ID="xxx"
export FEISHU_WIKI_PARENT_TOKEN="xxx"
```

注意：飞书开放平台里的 API 权限只表示应用允许调用接口；知识库本身还要给应用/机器人授权。若发布时报：

```text
permission denied: node permission denied, tenant needs edit permission
```

需要在飞书知识库的成员/权限设置中，把这个自建应用或应用机器人加入知识库空间，或至少加入目标父节点，并授予可编辑权限。仅把你本人设为知识库管理员不等于应用有写权限。

发布前先预览将要发布的 Markdown 源内容：

```bash
npm run feishu:preview -- 2026-05-16
```

发布到飞书知识库：

```bash
npm run feishu:publish -- 2026-05-16
```

飞书发布结构为一篇父简报加多篇子页面：

- 父页面是当期简报，标题格式为 `YYYY-MM-DD - 简报标题`，开头先列“方向导航”。
- “方向导航”每个方向只保留一个链接，链接到下方对应的方向分区；方向分区里再列该方向的论文入口。
- 每篇论文报告会发布为父页面下的一个子页面，标题带 `01`、`02` 等序号以保持阅读顺序。
- 父页面中的论文标题会链接到对应子页面；子页面顶部会链接回父简报。
- 跨方向论文会像网页版一样出现在多个方向下，但只维护一个子页面。

发布记录写入：

```text
config/feishu-publications.json
```

如果同一期已经发布，脚本会复用 `config/feishu-publications.json` 中的父页面 `documentId` 和每篇论文的 `paperReports` 记录，更新同一组飞书页面。确实需要重新创建一套新页面时：

```bash
npm run feishu:publish -- 2026-05-16 -- --force-new
```

只修改父简报结构或导航、不需要重写每篇论文子页面时：

```bash
npm run feishu:publish -- 2026-05-16 -- --parent-only
```

当前发布脚本会先调用飞书 Markdown 转 Block 接口，再写入飞书原生 Docx blocks，因此标题、列表、链接和图片不会以 Markdown 语法裸露显示。图片会优先上传为飞书图片块；如果 Node fetch 访问远程图片超时，脚本会自动使用 `curl` 兜底下载；若仍不可访问，才会把该图片降级成可点击链接，避免整次发布失败或留下空白图片块。组内评论直接使用飞书文档原生评论能力。

## Email Digest Notifications

邮件通知是每次简报更新的固定步骤：完成部署和线上核验后，向当前订阅者发送一次更新邮件。用户已授权这一持续发布流程，无需每次另行确认；只有当次明确要求不发邮件时才跳过。收件人必须保存在本地邮件列表中，项目不会在源码里保留默认地址。

推送 `main` 后，`Deploy GitHub Pages` 完成才会触发 `Notify digest subscribers`。通知工作流核对完整提交 SHA、成功部署和该次实际构建包，再逐项比较线上简报、报告、综述入口、搜索 JSON/gzip、原图、响应式图片及 CSS/JS。检查通过后，按当前订阅名单密送；任何一步失败都会使通知工作流失败，不会标记为已通知。

去重按“期号＋简报、所引报告及本地图像的内容指纹”执行，修改发布脚本或重跑同一工作流不会重发。发送前先写持久记录；发送后保存消息 ID、服务端接受／拒收信息和正文指纹。记录存放在 GitHub Deployments 的 `paper-digest-email` 环境，完整回执以 AES-256-GCM 加密；Actions 另外保留 90 天的加密回执副本和不含私人地址的核验摘要。去重不依赖 Actions 缓存或这份副本的保留期。

GitHub Actions 使用三个仓库 Secrets：`DIGEST_SMTP_JSON`、`DIGEST_RECIPIENTS_JSON`、`DIGEST_RECEIPT_KEY`，分别对应 SMTP 配置、当前订阅名单、32 字节 base64 回执密钥。订阅名单更新时须同时更新本地配置及 `DIGEST_RECIPIENTS_JSON`。回执密钥保存在本地忽略文件 `config/notification-secrets.local.json`，须妥善备份，不能提交到仓库。配置缺失、认证失败、线上内容过期或回执不明确时均停止发信。

首次配置、变更订阅名单或 SMTP 设置后，运行 `npm run email:sync-config`，通过 `gh` 将当前本地配置写入这三个仓库 Secrets；命令不会输出密钥或发送邮件。它只在本地密钥文件缺失时生成回执密钥，后续同步复用同一密钥。

已有内容在 `config/digest-notification-baseline.json` 中保存一次性迁移基线；它不声称历史邮件已送达，也不能为了清空待发送项而重建。已确认发送的 2026-10-18 通知另迁入真实回执。同一期内容后续变化仍会发送一封标明更新内容的邮件。

先准备本地收件人列表（文件不会提交）：

```bash
cat > config/email-recipients.local.json <<'JSON'
{
  "recipients": [
    "your-recipient@example.com"
  ]
}
JSON
```

该文件缺失、为空或包含非法地址时，发送命令会直接失败，避免意外回退到其他收件人。群发使用密送，订阅者不会看到其他人的邮箱地址。

如果你用的是 **Google 邮箱（Gmail）**，推荐用「应用专用密码」，避免账号主密码外泄。

获取步骤（Google 侧）：

1. 先到 Google 账户启用「两步验证」。
2. 访问「应用专用密码」页面，创建一个新应用密码（比如 `paper-digest`）。
3. 复制 16 位密码（不带空格），只会显示一次。
4. 将下面配置写入本地文件 `config/smtp.local.json`（该文件已被 `.gitignore` 忽略，不会提交）：

```bash
cat > config/smtp.local.json <<'JSON'
{
  "host": "smtp.gmail.com",
  "port": 587,
  "secure": false,
  "user": "你的邮箱@gmail.com",
  "pass": "16位应用专用密码",
  "from": "你的昵称 <你的邮箱@gmail.com>",
  "siteUrl": "https://crazyshout.github.io/paper-digest"
}
JSON
```

你也可以继续沿用环境变量方式（优先级低于本地配置文件）：

```bash
export SMTP_HOST="smtp.gmail.com"   # Gmail 推荐也可用 465 + SMTP_SECURE=true
export SMTP_PORT="587"
export SMTP_SECURE="false"          # 若改用 465，这里可设为 "true"
export SMTP_USER="your-email@gmail.com"
export SMTP_PASS="your-16-digit-app-password"
export EMAIL_FROM="你的发件人 <your-email@gmail.com>"
export PAPER_DIGEST_SITE_URL="https://crazyshout.github.io/paper-digest"
export SMTP_REJECT_UNAUTHORIZED="true"   # 一般不需要改
export SMTP_RETRIES="2"                  # 仅对投递前的 DNS/连接故障重试
```

可选：

- `SMTP_REJECT_UNAUTHORIZED=false`：本地内网 SMTP 测试时关闭证书校验（不建议生产环境启用）。
- `EMAIL_FROM` 不设置时默认使用 `SMTP_USER`（或本地配置中的 `from`）。
- `from` 未设置且 `user` 为 `xxx@gmail.com` 时，邮件发件人会显示该邮箱地址。
- `SMTP_RETRIES` 默认为 `2`。脚本只重试明确发生在投递前的 DNS 或连接故障，避免服务端已经收信时产生重复邮件。

先验证本地配置能否完成 DNS、TLS 和 SMTP 认证；该命令不会发送邮件，也不会输出密码：

```bash
npm run email:check
```

若提示配置文件已读取、但 DNS 或网络拦截了 SMTP，请换到允许访问 `smtp.gmail.com:587`（或服务商对应端口）的执行环境后重试。受限容器或沙箱即使密钥正确，也可能禁止 SMTP 外连。

预览邮件内容：

```bash
npm run email:preview -- 2026-05-30
```

正常发布不再需要手工执行邮件命令。补跑某期通知时，以下命令会请求同一条受保护的 Actions 流程，不会在本机直接绕过去重发信；输出“已排队”不代表发送成功：

先确认线上页面为本次更新的最终版本，并检查对应期号及发布版本的发送回执。简报更新已包含发信授权，不能因为当次没有再次提到邮件而省略通知。当前订阅者放在 BCC；保存消息 ID、服务端接受／拒收结果或未知状态，投递结果不明确时不重发。邮件未完成时须明确报告，不能将整期发布标为完成。完整规则见 [邮件通知](content/templates/publication-checklist.md#邮件通知)。

```bash
npm run email:publish -- 2026-05-30
```

工作流若显示 `unknown`、`partial` 或缺少最终回执，先查看对应运行和加密回执，不能直接再发一遍。解密只输出到指定的本地私有文件：

```bash
npm run email:receipt:decrypt -- /private/path/encrypted.json /private/path/receipt.json
```

若邮件服务商已明确确认发送，可保存核对后的证据，再运行 `node scripts/digest-notify.mjs reconcile /private/path/verified-receipt.json <attempt-id>`，补齐原尝试的回执；该命令不会发送邮件。部分拒收和无法确认的发送仍须人工核查，不自动整批重发。

仅在用户明确要求本次不发邮件时，提交该内容版本的例外：`node scripts/digest-notify.mjs exclude <digest-id> '用户明确要求不发邮件的说明'`。这会写入 `config/digest-notification-exclusions.json`，不影响下一次内容更新。

添加订阅者时，默认自动发送一封欢迎邮件，介绍项目并附上最新一期已部署简报。用户已授权这一流程，无需另行确认。统一使用：

```bash
npm run email:add -- reader@example.com
```

命令会校验并去重邮箱、保存本地名单、同步 GitHub Actions Secrets，再触发受保护的欢迎任务并等待回执。发送由 GitHub Actions 执行，先确认对应 Pages 部署与线上资源一致；每封邮件只投递给一位新用户，不给发件人留副本，也不抄送老用户。多个新邮箱分别发送。

欢迎邮件按邮箱去重，不按简报期号去重。重复添加、重复执行任务或发布下一期，都不会再次发送已确认的欢迎邮件。发送前先保存尝试记录，完整回执以 AES-256-GCM 加密存入独立的 `paper-digest-welcome` Deployment 记录，公开日志不包含地址。中断、拒收或结果不明确时停止，保留回执并核查；不能盲目重发。

日常查询与补齐未完成任务：

```bash
npm run email:welcome:status
npm run email:welcome
```

`email:welcome` 也只请求同一受保护流程，始终使用最新已部署简报，不广播普通简报邮件。正常 Pages 通知任务也会检查遗漏的欢迎邮件。若添加命令超时，先检查任务和回执，再用状态命令收口，不能把“已排队”当作“已发送”。

仅欢迎任务可以使用较新的自动化代码读取最近一次成功部署的内容：工作流恢复该提交的内容文件，核对来源指纹，再比对线上构建产物。若短期保存的 Pages 包已过期，只接受同一内容提交下成功通知工作流保存的资源哈希清单，并逐个重新核对线上字节；两种证据均不可用时停止。普通简报发布仍要求当前提交的完整构建和复核通过。记录中分别保存代码提交与内容提交，不把自动化更新写成网站重新部署。

迁移时仅执行一次 `node scripts/subscribers.mjs initialize`，把既有 `onboardedRecipients` 固定为私有的 `welcomeBaselineRecipients`。它只表示原有用户不需要重新欢迎，不证明历史投递。后续不得扩充该迁移名单；新增用户完成发送后由回执更新 `onboardedRecipients`。初始化后同步 Secrets。已有可验证的欢迎邮件回执可以用 `npm run email:welcome:receipt:import -- <encrypted-file> [attempt-id]` 导入，不会重新发送。导入期间不要并行启动欢迎任务；未决尝试必须提供对应 ID。

回执密钥同时用于生成不公开邮箱的去重标识；密钥不一致时流程会停止，不能通过更换密钥重置已发送状态。本地名单写入使用互斥锁；若进程中断，先检查锁内 PID 已退出，再清理 `config/.env.subscriber-lock`。

综述中心完成新一轮复核并部署后，可预览并请求受保护的 Actions 通知流程向全部订阅者发送更新通知：

```bash
npm run email:review-update:preview
npm run email:review-update
```

`email:review-update` 核对当前提交对应的成功 Pages 部署后触发 `Notify digest subscribers`（`review_update_only=true`），不广播普通简报或欢迎邮件。正式发送前，工作流校验全部方向的独立复核状态、实际构建产物及线上综述中心内容指纹；去重与加密回执保存在独立的 `paper-digest-review` Deployment 记录中，批量收件人仅放在 BCC 中，公开日志不回显收件人地址。

Idea 中心完成全方向检索、候选盲评和全局终审并部署后，可发送本轮审计与界面更新通知：

```bash
npm run email:idea-update:preview
npm run email:idea-update
```

Idea 更新允许全局终审得出“不通过”，但要求所有方向均已完成候选检索、至少两名独立评审和一次全局终审。正式发送前还会核对线上 Idea 中心的完整内容指纹，避免在 Pages 尚未部署时提前通知用户。

若执行环境只能访问 GitHub API、无法稳定连接 `github.io`，可显式启用严格的 Actions 部署证明：

```bash
PAPER_DIGEST_ACTIONS_DEPLOYMENT_FALLBACK=true npm run email:idea-update
```

该备用路径只处理直播地址的网络传输失败，并同时要求本地 `dist/ideas/index.html` 内容指纹匹配、Git `HEAD` 与 `origin` 身份有效、GitHub 官方 API 中同一完整 SHA 的 Pages 工作流已成功。若站点返回 HTTP 错误或旧内容指纹，仍会拒绝发信。

## References

- [Astro GitHub Pages guide](https://docs.astro.build/en/guides/deploy/github/)
- [GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
