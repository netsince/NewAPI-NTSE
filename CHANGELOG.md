# Changelog

本文件记录 NewAPI-NTSE（[QuantumNous/new-api](https://github.com/QuantumNous/new-api) 的分支）相对上游的变更。

格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循[语义化版本](https://semver.org/lang/zh-CN/)。

## [Unreleased]

## [v1.0.0-ntse.1] - 2026-11-28

分支起点：上游 `v1.0.0-rc.52`（commit `04dfcbb71`）。

### 移除

- Docker：`Dockerfile`、`Dockerfile.dev`、`docker-compose.yml`、`docker-compose.dev.yml`、`.dockerignore`，以及 `docker-build.yml`、`docker-image-branch.yml` 两条发布流水线。
- Electron：`electron/` 目录与 `electron-build.yml`。
- 界面语言：法语、日语、俄语、越南语，以及对应的翻译词汇表文档。
- 多语言 README：`README.en.md`、`README.fr.md`、`README.ja.md`、`README.zh_CN.md`、`README.zh_TW.md`，统一为单份 `README.md`。

### 变更

- 界面语言包改为按需加载：每种语言是独立的 chunk，运行时用动态 `import()` 请求，只有当前语言会被下载。首屏主包因此减少约 1.2 MB（gzip）。首次渲染等待导出的 `i18nReady`，避免闪现原始 key。
- 保留界面语言：English、简体中文、繁体中文。后端 `i18n/locales` 原本就只有 en、zh-CN、zh-TW，未改动。
- `makefile` 去掉 docker-compose 依赖：`dev-api` 改为本地 `go run`，删除 `dev-api-rebuild`，`reset-setup` 只保留 SQLite 分支。
- `docs/installation/BT.md` 从 Docker 图文教程改写为宝塔面板 + 二进制部署流程。
- `README.md` 改写为分支自用版本，去掉上游赞助与推广内容，保留接口表、配置说明、开发流程与目录结构。

### 修复

- `.gitattributes` 固定 `makefile` 行尾为 LF，避免 `core.autocrlf` 下在 Linux 上 `make` 因续行带 `\r` 失败。
- 清掉 `AGENTS.md`、`.gitattributes` 中指向已删除目录的引用。

### 说明

- 本次改动只涉及构建流程、文档与前端资源加载方式；网关功能、接口协议、计费逻辑、数据库结构均未改动。
- 从上游同步代码时，`web/src/i18n/config.ts`、`web/src/i18n/languages.ts`、`web/AGENTS.md` 的语言相关部分会冲突，需保留本分支的动态加载实现。
