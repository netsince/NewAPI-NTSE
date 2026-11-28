<div align="center">

# NewAPI-NTSE

基于 [New API](https://github.com/QuantumNous/new-api) 的自用分支

</div>

---

## 关于这个仓库

这是 New API 的**个人分支**，不是上游官方项目，也不对外提供支持。

| 项目 | 地址 |
| --- | --- |
| 上游项目 | https://github.com/QuantumNous/new-api |
| 本仓库 | https://github.com/netsince/NewAPI-NTSE |
| 许可证 | AGPLv3（与上游一致） |

文档、Issue、讨论请看上游：

- 官方文档：https://docs.newapi.ai
- 上游仓库：https://github.com/QuantumNous/new-api

### 相对上游的改动

只调整了发布流程，功能与接口均未改动：

- 移除 Docker 发布流程（`docker-build.yml`、`docker-image-branch.yml`）
- 移除 Electron 桌面端（`electron-build.yml` 与 `electron/` 目录）

保留 `ci.yml`（PR 检查）、`release.yml`（三平台二进制发布）、`sync-release-to-gitcode.yml`（可选同步）。

---

## New API 是什么

自托管的 AI 网关。接入上游模型服务，对外暴露统一的 OpenAI / Anthropic / Gemini 兼容接口，集中管理路由、鉴权、用量与计费。

适用场景：团队内共享已授权的模型访问、切换供应商时不必改每个客户端、自建多模型服务并带 Web 控制台。

上游支持：OpenAI、Anthropic、Google Gemini、Azure OpenAI、AWS Bedrock、Vertex AI、DeepSeek、Qwen 等兼容服务。

> [!IMPORTANT]
> 请通过合法途径获取上游 API 密钥与账号，并遵守上游服务条款及所在地法律法规。
> 对外提供生成式 AI 服务时，需自行完成备案、许可、内容安全、实名、日志留存、税务与上游授权等义务。

## 支持的接口

| 接口 | 常见端点 |
| --- | --- |
| OpenAI Chat / Responses | `POST /v1/chat/completions`、`POST /v1/responses` |
| Anthropic Messages | `POST /v1/messages` |
| Gemini | `POST /v1beta/models/{model}:generateContent`、`...:streamGenerateContent` |
| Realtime / WebSocket | `GET /v1/realtime`、`GET /v1/responses`（WebSocket 升级） |
| 图像 / 音频 | `/v1/images/generations`、`/v1/images/edits`、`/v1/audio/speech`、`/v1/audio/transcriptions`、`/v1/audio/translations` |
| 嵌入 / 重排 | `POST /v1/embeddings`、`POST /v1/rerank` |
| 任务插件 | `POST /v1/tasks/{pluginKey}`、`GET /v1/tasks/{taskId}` |

[RelayKit](./relaykit/README.md) 负责四种文本协议之间的请求、响应与流式转换。

## 部署

本分支不使用 Docker，直接跑二进制。

### 1. 拿二进制

两种方式：

- 从本仓库 [Releases](https://github.com/netsince/NewAPI-NTSE/releases) 下载（推送 `v*` tag 会自动构建 Linux amd64/arm64、macOS、Windows）
- 自己编译，见下方「开发」

### 2. 准备配置

最小配置只需要数据库连接，不设 `SQL_DSN` 则使用 SQLite：

```bash
# .env（与可执行文件同目录）
SQL_DSN=user:password@tcp(127.0.0.1:3306)/newapi   # 留空则用 SQLite
SESSION_SECRET=<openssl rand -hex 32>
TZ=Asia/Shanghai
```

### 3. 启动

```bash
./new-api --port 3000 --log-dir ./logs
```

用 systemd 常驻的话，参考仓库里的 [new-api.service](./new-api.service)：改掉用户名、路径、端口后放到 `/etc/systemd/system/`。

首次访问 `http://<host>:3000` 走初始化向导创建管理员账号。

### 4. 发第一个请求

1. 添加渠道：填上游 API key、可用模型、分组，跑一次渠道测试
2. 配置模型定价，确认账号有额度
3. 在控制台创建 API key
4. 把客户端 base URL 设为 `http://<host>:3000/v1`

```bash
curl --fail-with-body http://localhost:3000/v1/models \
  -H "Authorization: Bearer ${NEW_API_KEY}"
```

## 配置

| 变量 | 作用 |
| --- | --- |
| `SQL_DSN` | 主数据库连接；不设则用 SQLite |
| `LOG_SQL_DSN` | 独立的日志库连接，也支持 ClickHouse |
| `REDIS_CONN_STRING` | Redis 连接串（可选） |
| `SESSION_SECRET` | 认证密钥，必须持久化，多节点须一致 |
| `CRYPTO_SECRET` | 默认同 `SESSION_SECRET`；共用 Redis 的节点须一致 |
| `SESSION_COOKIE_SECURE` | HTTPS 控制台设为 `true` |
| `SESSION_COOKIE_TRUSTED_URL` | Secure 模式必填，逗号分隔的精确 HTTPS 源 |
| `TRUSTED_PROXIES` | 可信反向代理 IP/CIDR，或 `none` |

数据库支持 SQLite、MySQL ≥ 5.7.8、PostgreSQL ≥ 9.6。完整说明见上游文档的[环境变量页](https://docs.newapi.ai)。

生产部署注意：

- 控制台挂 HTTPS
- 反向代理要为流式和 WebSocket 升级放行（`proxy_buffering off`，转发 `Upgrade` / `Connection` 头）
- 备份数据库和挂载目录
- 多节点必须共用主库和认证密钥；各节点独立的内存限流器不共享计数

## 开发

前端 React 19 + TypeScript + Rsbuild + TanStack + Tailwind CSS 4，用 Bun。后端 Go + Gin。

必须**先构建前端再启动后端**，因为后端把 `web/dist` 编进二进制：

```bash
cd web
bun install --frozen-lockfile
bun run build
cd ..
go run .
```

开发时另开一个终端跑前端 dev server（自动代理到 3000 端口）：

```bash
cd web
bun run dev -- --port 5173
```

提交前跑一遍：

```bash
make test
cd web && bun check -b && bun run lint && bun run test && bun run build
```

改 RelayKit 还要在 `relaykit/` 下过一遍 `GOWORK=off go build ./...`。

## 目录结构

| 位置 | 职责 |
| --- | --- |
| `router/`、`middleware/`、`controller/` | 路由、鉴权、接口处理 |
| `relay/` | 上游适配与请求转发 |
| `service/`、`model/` | 业务逻辑与持久化 |
| `relaykit/` | 可独立构建的协议 DTO 与转换模块 |
| `tokenkit/`、`pluginkit/` | 分词与插件工具模块 |
| `plugins/tasks/` | JavaScript 任务插件 |
| `web/` | Web 控制台 |
| `i18n/`、`docs/`、`assets/` | 翻译、文档、静态资源 |

## 许可证

[GNU Affero General Public License v3.0](./LICENSE)。

按 AGPLv3 第 7 条的附加条款，修改版必须保留以下两项：

- 署名：`Frontend design and development by New API contributors.`
- 指向原项目的可见链接：https://github.com/QuantumNous/new-api

本项目基于 [One API](https://github.com/songquanpeng/one-api)（MIT License）开发。

第三方依赖许可见 [NOTICE](./NOTICE) 与 [THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md)。
