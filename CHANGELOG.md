# Changelog

本文件记录 NewAPI-NTSE（[QuantumNous/new-api](https://github.com/QuantumNous/new-api) 的分支）相对上游的变更。

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循[语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

## [v1.0.0-ntse.14] - 2026-12-05

### 变更

- 钱包页在「仅兑换码」模式下把购买入口做成主按钮：当未配置任何在线支付、启用了兑换码、且配置了商店链接时，兑换码输入框上方出现整宽主按钮「购买兑换码」+ 一句说明，替代原来那行小字链接。
- 同一条件下不再显示「在线充值未启用」的提示条，避免与主按钮重复。

### 说明

- 三种条件同时满足才触发：没有任何在线支付渠道、`enable_redemption` 为真、`topup_link` 非空。任一不满足则维持原有布局。
- 该判断完全在前端，依据 `/api/user/topup/info` 返回的渠道开关，未改动后端。

## [v1.0.0-ntse.13] - 2026-12-03

### 新增

- 兑换码编辑表单新增「不参与邀请返佣」开关，对应 `exclude_rebate` 字段，默认关闭（即默认参与）。
- 封号回收：管理员禁用或删除被邀请人时，自动从其邀请人余额中收回此前发放的返佣。

### 说明

- 回收以兑换码上的 `rebate_quota` 为准，并用 `rebate_reclaimed` 做一次性抢占，重复禁用不会重复扣款。
- 邀请人余额扣到 0 为止，不出现负余额；实际回收金额记入管理审计（`rebate_reclaimed` / `rebate_inviter_id`）。
- 删除用户路径在删除前回收，避免邀请人关系丢失后无法追账。

### 测试

- 新增 `TestSettleRedemptionRebateConcurrent`（8 并发只发一次）、`TestReclaimRedemptionRebate`、`TestReclaimRedemptionRebateFloorsAtZero`。
- 新增 `.github/workflows/test.yml`：手动触发的 Go 测试流水线，返佣用例失败即中断。

## [v1.0.0-ntse.12] - 2026-12-03

### 新增

- 兑换码返佣：被邀请人**首次**兑换时，按其兑换额度的比例返给邀请人，一次为限。
- 新增设置组 `redemption_rebate_setting`：`enabled`（默认关闭）、`rate`（默认 0.3）、`cap_quota`（默认 50000000，即 100 单位）。后台位置：运营设置 → 系统行为 →「兑换码返佣」。
- 兑换码新增 `exclude_rebate` 字段（默认 false，即默认参与激励）与 `rebate_quota` 审计字段。
- 用户新增 `redemption_rebate_paid` 标记，确保每个被邀请人只触发一次返佣。

### 说明

- 返佣在兑换事务内结算：兑换成功才发，且用 `redemption_rebate_paid` 的 CAS 抢占，两个码同时兑换不会重复发放。
- 邀请人为空或与兑换人相同（自我邀请）时不发放。
- 返佣上限可用 `cap_quota` 配置，0 表示不封顶。
- 兑换码编辑表单暂未提供 `exclude_rebate` 开关，该字段需通过接口设置；为避免编辑时被重置，更新语句不包含此列。

## [v1.0.0-ntse.11] - 2026-12-03

### 合并上游

合入上游 `04dfcbb71..5911c8cca` 共 7 个修复，无冲突（上游改动的 27 个文件与本分支改动的 136 个文件无交集）。

1. `5911c8cca` Redis 限流检查在客户端取消时返回 499，超时与 Redis 故障仍为 500。本站未启用 Redis，无运行时影响。
2. `5f56c685d` Gemini 流式只在终止块输出一次 `finish_reason`，不再每个含 functionCall 的块都置 `tool_calls`。本站无 Gemini 类型渠道。
3. `16369071a` 归一化 `/pg/` Playground 路径，修复 Playground 下 advanced custom / vLLM / provider plugin 渠道被路由过滤拒绝的问题。本站两个 type 58 渠道此前在 Playground 不可用，此修复对其生效。
4. `1c0b4d647` 订阅结算改为按上限截断而非整笔拒绝，避免超出部分导致后续请求免费。本站未启用订阅。
5. `0d0d396f4` 未完成任务查询改为围绕终态的状态区间，使 PostgreSQL/SQLite 能命中 `idx_tasks_status`。本站无异步任务。
6. `b69778632` OpenAI 流式在首个非空输出才记录首字节时间，此前首个空 chunk 就记时。影响模型广场的性能统计。
7. `f0c94957f` 启用 VolcEngine 上游模型发现。本站无此渠道。

### 说明

- 上游未包含任何 CVE 编号或安全公告类修复。
- 上游新增的 Go 测试文件（`stream_first_response_test.go`、`subscription_settle_test.go`、`stream_scanner_test.go`）未被本项目 CI 执行——发布流水线只有 `go build`。

## [v1.0.0-ntse.10] - 2026-12-03

### 新增

- 注册页新增「查看允许的邮箱范围」：邮箱域名受限时，邮箱输入框下方可出现可展开面板，列出允许的域名与命名规则（不含 `+`/`.`、QQ 必须纯数字）。
- 发送验证码被拒时该面板自动展开，访客不用猜什么地址能注册。
- `/api/status` 增加 `email_domain_restriction_enabled`、`email_domain_whitelist`、`email_alias_restriction_enabled` 三个字段。

### 修复

- 声明 `/api/register-ip-guard` 两个接口的 access token 作用域，此前用访问令牌调用会返回 `ACCESS_TOKEN_ROUTE_UNDECLARED`。

## [v1.0.0-ntse.9] - 2026-12-02

### 新增

- QQ 邮箱注册风控：`@qq.com` 地址的本地部分必须是纯数字，否则在发验证码与改绑两条路径上都会被拒绝（`validateQQMailboxLocalPart`）。
- 注册 IP 限流：同一 IP 每个自然日最多完成 2 次注册，达到上限后锁定 24 小时；锁定期内注册请求在进入业务逻辑前即被拒绝，并返回解锁时间。
- 用户管理页新增「注册风控」入口：列出被锁定或被计数的地址、当日注册次数、锁定截止时间，可逐个解封（解封同时清零当日计数）。
- 新增表 `register_ip_guards`（自动迁移）与接口 `GET /api/register-ip-guard/`、`POST /api/register-ip-guard/unlock`。

### 说明

- 读取锁状态出错时按「未锁定」放行，避免数据库抖动挡住全部注册；计数写入失败只记日志，不影响已完成的注册。
- 本地部分禁止 `+` 与 `.` 由既有开关 `EmailAliasRestrictionEnabled` 控制，本站已开启。
- Cap 验证码本版未实现，见交付说明。

## [v1.0.0-ntse.8] - 2026-12-02

### 变更

- 模型卡片重排：名称改单行截断（悬停显示全名），复制按钮改为悬停显现，厂商名降为 11px 辅助信息。
- 价格区成为视觉主角：`Input / Output / Cached` 标签改为 10.5px 大写字距，数值升到 15px 等宽；动态计价、按次计价的区块同步统一。
- 卡片底部「分组 / 端点」从两列定义列表改为一条可换行的细字元信息行，保留全部取值与 `+N` 折叠，去掉多余列宽。
- 底部操作条改为细边一行：性能徽章与「详情」同行，按钮降为次要样式。
- 工具栏去掉外框与内边距，改为无边框行，减少一层视觉容器。

### 说明

- 未删减任何字段：描述、标签、计价模式徽章、供应商数量、分组、端点、性能数据、详情入口全部保留。
- 表格视图与详情抽屉本版未改动。

## [v1.0.0-ntse.7] - 2026-12-02

### 变更

- 模型广场页头压缩：大标题从 `clamp(1.75rem, 4vw, 2.75rem)` 降到 `clamp(1.25rem, 2.4vw, 1.6rem)`，标题文案从「本站当前启用了 N 个模型」改为「模型广场」。
- 删除页头那段解释性长文案（「发现精选 AI 模型…」），换成一行紧凑数据：模型数 / 厂商数 / 分组数。信息量增加，字数减少。
- 顶部留白 `pt-16` 收紧到 `pt-8 / sm:pt-10`，页头下边距与列表间距同步收紧，首屏能直接看到第一排模型。

### 说明

- 搜索框、筛选侧栏、排序、计价模式、token 单位、视图切换、模型数量等原有功能全部保留，未删减任何信息入口。

## [v1.0.0-ntse.6] - 2026-12-01

### 修复

- 模型广场的「充值价」改为按真实货币显示：配置了 `payment_setting.currency_symbol` 后，充值价用该符号且不再乘额度展示货币的汇率。
- `/api/status` 增加 `payment_currency_symbol`，供前台读取。

### 说明

- 未配置符号时行为完全不变（沿用 `price × priceRate / usdExchangeRate × 显示汇率`），因此默认安装与既有测试语义不变。
- 充值页（预设面额、实付、确认弹窗）与模型广场充值价现在共用同一符号设置。

## [v1.0.0-ntse.5] - 2026-12-01

### 新增

- 新增设置 `payment_setting.currency_symbol`（计费设置 →「充值货币符号」，默认 `¥`）。充值金额按真实货币结算，不再跟随额度展示货币。
- 充值信息接口 `/api/user/topup/info` 增加 `currency_symbol` 字段。

### 修复

- 站点把额度显示改为自定义货币后，充值页金额失去货币符号，读起来像是自定义单位。预设面额、实付金额、节省金额与支付确认弹窗现统一使用充值货币符号。
- 支付确认弹窗不再使用 `formatLocalCurrencyAmount`（会套用额度展示货币），改用充值货币符号。

## [v1.0.0-ntse.4] - 2026-11-30

### 新增

- 新增管理员开关 `ModelMappingVisibleEnabled`（运营设置 → 系统行为 →「模型映射可见性」），控制用量日志是否暴露请求被映射到哪个上游模型。默认开启。
- `/api/status` 增加 `model_mapping_visible_enabled` 字段。

### 说明

- 关闭后三处一起收起：日志列表里模型名的点击弹层、「实际模型」行、日志详情与手机端的「模型映射」区块；日志不再可点开查上游模型名。
- 只影响展示。路由、`is_model_mapped` / `upstream_model_name` 的记录照旧，管理员仍可从管理侧审计映射关系。
- 与 `ResponseModelWarningEnabled` 相互独立：前者管「实际模型/映射」，后者管「响应模型不一致提示」。

## [v1.0.0-ntse.3] - 2026-11-30

### 新增

- 新增管理员开关 `ResponseModelWarningEnabled`（运营设置 → 系统行为 →「响应模型提示」），控制用量日志是否显示「响应模型不一致」提示。默认开启。
- `/api/status` 增加 `response_model_warning_enabled` 字段，供前端决定是否渲染该提示。

### 说明

- 开关只影响展示，不改动中继观测与判定：`ObserveResponseModel` 的诊断数值照常记录，关掉后只是不写进日志、前端不渲染。
- 关闭时后端不再写入 `response_model` 字段（新日志），前端同时按开关隐藏历史日志里的该提示；两层都在，只关一层不会漏。
- 字段缺省（旧版 localStorage 快照、`/api/status` 未返回）一律按开启处理，避免空值吞掉真实告警。

## [v1.0.0-ntse.2] - 2026-11-29

### 变更

- 检查更新改为指向本分支的 Releases：新增 `RELEASE_REPOSITORY` 常量（`netsince/NewAPI-NTSE`），Release 列表接口与「查看发布页」链接都从它派生。
- `parseSystemVersion` 增加 `ntse` 通道。此前只识别 `alpha` / `beta` / `rc` / `patch`，`v1.0.0-ntse.N` 会被判为无效标签，`selectLatestRelease` 会跳过本仓库全部 release，检查更新会静默停在「已是最新」。

### 说明

- 本版本仅前端改动，后端、接口协议、计费逻辑、数据库结构均未改动。

## [v1.0.0-ntse.1] - 2026-11-29

分支起点：上游 `v1.0.0-rc.52`（commit `04dfcbb71`）。

### 移除

- Docker：`Dockerfile`、`Dockerfile.dev`、`docker-compose.yml`、`docker-compose.dev.yml`、`.dockerignore`，以及 `docker-build.yml`、`docker-image-branch.yml` 两条发布流水线。
- Electron：`electron/` 目录与 `electron-build.yml`。
- 界面语言：法语、日语、俄语、越南语，以及对应的翻译词汇表文档。
- 多语言 README：`README.en.md`、`README.fr.md`、`README.ja.md`、`README.zh_CN.md`、`README.zh_TW.md`，统一为单份 `README.md`。

### 新增

- 首页改为整屏「编辑网格 + 滚动叙事」：首屏满视口大标题，细线网格分三层以不同速率随滚动位移。
- 章节改为 pinned 场景：每章约 1.9 屏高，内容用 `sticky` 钉在视口，滚动只推进该章的进度；左侧章节轨指示当前所在章。
- 登录页左栏加入星空跃迁：canvas 三维星场，星点按焦距投影、按前后帧位移画成光轨；每 9 秒一次「跃迁」加速（速度爬升后在约 0.95 秒内回落），伴随中心辉光；星点白/主题蓝两色，文字区叠一层柔和遮罩保证可读性。`prefers-reduced-motion` 下只画一帧静态星场，不启动动画循环。
- 登录页改为左右分栏：左侧品牌陈述（细线网格 + 大标题 + 协议条），右侧表单；`lg` 以下隐藏品牌面板，只保留一行紧凑的身份栏。账号、密码输入框与登录按钮改为方角。
- 模型广场改为与首页同一套视觉：去掉顶部三团径向渐变，标题改为左对齐的编辑式排版（序号 + 细线 + 小标签），搜索框移到标题右侧；筛选侧栏、工具栏、搜索框、模型卡全部改为方角细线，卡片网格用 `gap-px` 画分隔线。
- 右上角公告：从锚定小气泡改为半屏弹窗（`h-[50dvh]`，移动端接近满宽），背景加 `backdrop-blur-lg` 虚化；正文区域改为自适应高度的滚动容器。
- 手机端头部的操作区补上公告铃铛（此前只在 `lg` 以上的桌面行里渲染）。
- 三章各用不同的滚动机制，避免每段都是同一套「渐次淡入」：02 是两排反向横移的跑马灯（纵向滚动变横向位移），03 是一次只显示一项的聚焦轮播（带 05 / 08 计数），04 是三张卡横向平移并让横线随之画出。边缘用渐隐遮罩，避免出现生硬的裁切。
- 章节动画只用一个 CSS 变量（`--p`）驱动，逐层用 `calc`/`clamp` 求值，避免为每个元素绑定动画值；`prefers-reduced-motion` 下仍保留布局但不再有位移。
- 去掉通用 AI SaaS 装饰（径向彩色光斑、渐变标题、呼吸圆点徽章、渐变 CTA）与右侧请求面板。
- 首页瘦身：删除「50+ 上游服务适配 / 100+ 模型计费支持」统计区；首屏去掉大段说明文字；核心功能与工作流程改为只有名称的细线列表（原来的插画卡片与逐条说明移除）；CTA 改为左对齐单行标题加按钮。

### 变更

- 界面语言包改为按需加载：每种语言是独立的 chunk，运行时用动态 `import()` 请求，只有当前语言会被下载。首屏主包因此减少约 1.2 MB（gzip）。首次渲染等待导出的 `i18nReady`，避免闪现原始 key。
- 保留界面语言：English、简体中文、繁体中文。后端 `i18n/locales` 原本就只有 en、zh-CN、zh-TW，未改动。
- `makefile` 去掉 docker-compose 依赖：`dev-api` 改为本地 `go run`，删除 `dev-api-rebuild`，`reset-setup` 只保留 SQLite 分支。
- `docs/installation/BT.md` 从 Docker 图文教程改写为宝塔面板 + 二进制部署流程。
- `README.md` 改写为分支自用版本，去掉上游赞助与推广内容，保留接口表、配置说明、开发流程与目录结构。

### 修复

- 性能指标接口返回 `data: null`（该模型在统计窗口内没有采样）时，`metricsQuery.data?.data.summary` 只对第一层做了可选链，会抛 `Cannot read properties of null (reading 'summary')` 并让页面落到错误边界。四处读取（模型详情、详情性能页、仪表盘两处）以及模型卡的 `perfQuery.data?.data.*` 统一补上加一层可选链；无数据时指标显示为 `—`。

- 语言包懒加载的 backend 回调此前返回整个 `{ translation: ... }` 包装对象，而 i18next 期望的是所请求命名空间的载荷，导致所有翻译键查不到；因为键本身就是英文原文，界面只是静默回退成英文，不易察觉。现改为返回 `json[namespace]`。
- 首页统计的滚动计数动画在首帧可能算出负值或停在 0（`-0+` / `0+`）；统计区整体移除，问题随之消失。
- 首屏标题此前的逐行裁切入场在 `leading` 小于 1 时会把中文字形上下切掉，已改为不裁切的淡入上浮。
- 删除首页不再使用的聊天终端模拟组件。
- `.gitattributes` 固定 `makefile` 行尾为 LF，避免 `core.autocrlf` 下在 Linux 上 `make` 因续行带 `\r` 失败。
- 清掉 `AGENTS.md`、`.gitattributes` 中指向已删除目录的引用。

### 说明

- 本次改动只涉及构建流程、文档与前端资源加载方式；网关功能、接口协议、计费逻辑、数据库结构均未改动。
- 从上游同步代码时，`web/src/i18n/config.ts`、`web/src/i18n/languages.ts`、`web/AGENTS.md` 的语言相关部分会冲突，需保留本分支的动态加载实现。
- 本版本为分支首个发布版本，由 `release.yml` 构建 Linux / macOS / Windows 三个平台的二进制。注意：本仓库的 `push` 事件不会触发 Actions（fork 的触发限制），打标签后需显式对标签触发：`gh workflow run release.yml -R netsince/NewAPI-NTSE --ref <tag>`。
