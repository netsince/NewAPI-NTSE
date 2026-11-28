# 宝塔面板部署教程（二进制）

本文档说明用宝塔面板 + 二进制方式部署 New API，不使用 Docker。

***

## 前置要求

| 项目 | 要求 |
| --- | --- |
| 宝塔面板 | ≥ 9.2.0 |
| 系统 | Ubuntu 20.04+ / Debian 11+ / CentOS 7+ |
| 服务器 | 至少 1 核 2G 内存 |
| 数据库 | MySQL ≥ 5.7.8、PostgreSQL ≥ 9.6，或直接用 SQLite |

***

## 步骤一：安装宝塔面板

1. 从 [宝塔官网](https://www.bt.cn/new/download.html) 下载对应系统的安装脚本
2. 运行脚本完成安装，用给出的地址和账号登录

***

## 步骤二：准备数据库

宝塔面板 → **数据库** → **添加数据库**，记下库名、用户名、密码，访问权限选「本地服务器」。

不想单独装数据库的话，跳过这一步，不设 `SQL_DSN` 时程序会自动用 SQLite。

***

## 步骤三：上传二进制

在宝塔 **文件** 里建目录，例如 `/www/wwwroot/new-api`，把对应平台的 `new-api` 二进制传进去，然后加执行权限：

```bash
chmod +x /www/wwwroot/new-api/new-api
```

二进制从本仓库的 Releases 下载。

***

## 步骤四：写配置文件

在二进制同目录创建 `.env`：

```bash
SQL_DSN=用户:密码@tcp(127.0.0.1:3306)/库名
SESSION_SECRET=用 openssl rand -hex 32 生成
PORT=3000
TZ=Asia/Shanghai
TRUSTED_PROXIES=127.0.0.1
SESSION_COOKIE_SECURE=false
```

要点：

- `SQL_DSN` 留空则使用 SQLite，数据库文件落在工作目录
- `SESSION_SECRET` 必须持久化，重启后换了值会导致所有人掉登录
- 走 nginx 反代时 `TRUSTED_PROXIES` 要设成 `127.0.0.1`，否则拿不到真实客户端 IP
- 配好 HTTPS 后再把 `SESSION_COOKIE_SECURE` 改成 `true`

文件权限建议 `chmod 600 .env`，里面是数据库密码。

***

## 步骤五：用宝塔启动进程

宝塔面板 → **网站** → **其他项目**（或 **Go 项目**）→ **添加项目**：

| 字段 | 值 |
| --- | --- |
| 项目名称 | `new-api` |
| 项目目录 | `/www/wwwroot/new-api` |
| 启动方式 | 自定义命令 |
| 启动命令 | `./new-api --log-dir ./logs` |
| 运行用户 | `www` |
| 项目端口 | `3000` |

**不要用 `pkill` + `su` 之类的方式手动拉起**，那样宝塔这边看不到进程状态，就没法在面板里启停了。

***

## 步骤六：绑定域名与 HTTPS

宝塔面板 → **网站** → **添加站点**，绑定域名，纯静态即可，然后：

1. 在站点的 **反向代理** 里把目标设为 `http://127.0.0.1:3000`
2. 在 **SSL** 里申请 Let's Encrypt 证书并开启强制 HTTPS

反代必须关掉缓冲，否则流式接口会卡住几十秒再一次性吐完。在站点配置里加上：

```nginx
proxy_buffering off;
proxy_cache off;
```

***

## 步骤七：初始化

访问站点域名，按向导创建管理员账号。然后：

1. **渠道** → 添加渠道：填上游 API key、可用模型、分组，跑一次渠道测试
2. **模型定价** → 配置价格，确认账号有额度
3. **令牌** → 创建 API key
4. 客户端 base URL 设为 `https://你的域名/v1`

***

## 配置说明

| 变量 | 说明 | 必填 |
| --- | --- | --- |
| `SESSION_SECRET` | 会话密钥，多机部署必须一致 | **必填** |
| `CRYPTO_SECRET` | 加密密钥，共用 Redis 时必填，默认同 SESSION_SECRET | 条件必填 |
| `SQL_DSN` | 数据库连接串，不设则用 SQLite | 可选 |
| `LOG_SQL_DSN` | 独立日志库，也支持 ClickHouse | 可选 |
| `REDIS_CONN_STRING` | Redis 连接串 | 可选 |
| `TRUSTED_PROXIES` | 可信反代 IP/CIDR，或 `none` | 走反代时必填 |
| `SESSION_COOKIE_SECURE` | HTTPS 下设为 `true` | 可选 |

生成密钥：

```bash
openssl rand -hex 32
```

***

## 常见问题

### Q1：端口访问不通？

依次检查：程序是否在跑（`ss -lnt | grep 3000`）、宝塔 **安全** 页面是否放行、云厂商安全组是否放行。

### Q2：登录后提示会话失效？

`SESSION_SECRET` 没设或每次启动都变。设一个固定值后重启。

### Q3：数据在哪？

用 MySQL/PostgreSQL 时在数据库里；用 SQLite 时是工作目录下的 `.db` 文件。日志在 `--log-dir` 指定的目录。两者都要纳入备份。

### Q4：怎么升级？

1. 备份数据库和 `.env`
2. 在宝塔里停掉项目
3. 用新的二进制替换旧文件（`chmod +x` 别忘了）
4. 启动项目，看日志确认迁移执行成功

### Q5：流式接口没反应，等很久才一次性输出？

反代缓冲没关。加 `proxy_buffering off;` 和 `proxy_cache off;`，然后重载 nginx。

### Q6：日志里客户端 IP 全是 127.0.0.1？

`TRUSTED_PROXIES` 没配。走本机反代时设为 `127.0.0.1`。

***

## 相关链接

- [上游仓库](https://github.com/QuantumNous/new-api)
- [上游文档](https://docs.newapi.ai)
- [环境变量说明](https://docs.newapi.ai)
