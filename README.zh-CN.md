# Bug Hunter Replay

[English](README.md)

![Node.js >=20](https://img.shields.io/badge/node-%3E%3D20-339933)
![pnpm 10.24.0](https://img.shields.io/badge/pnpm-10.24.0-F69220)
![Local-first CLI](https://img.shields.io/badge/runtime-local--first-2f6f4f)

Bug Hunter Replay 是一个 local-first 的 Playwright CLI，用于在本人拥有或明确授权的本地/自有 Web 应用中进行有界页面探索、异常证据采集、报告生成、复现脚本生成、路由 smoke 检查和离线 run diff 对比。

30 秒理解：把它指向一个本地 demo 或自有应用，它会在同源和安全动作边界内探索页面，捕获 console/page/network/HTTP/slow/blank-page 等问题，然后生成一组可审查的证据文件：`report.json`、`report.md`、`report.html`、截图、可选 trace、`repro.spec.ts`，以及两次运行之间的 diff 摘要。它不是托管扫描器、安全漏洞工具、攻击框架或公开爬虫服务。

## 项目价值

AI 生成页面、快速 demo 和作品集项目经常出现一些小但关键的问题：控制台报错、空白页、路由断裂、接口慢、网络请求失败，或者一次 prompt/code 变更后 UI 行为回归。Bug Hunter Replay 的目标是把这些问题转成可审计、可复现、可分享的本地证据。

这个项目展示的工程能力包括：

- Playwright 浏览器自动化；
- 有界 BFS 页面探索；
- 同源边界和 URL 过滤；
- 危险 UI 动作过滤；
- console/page/network/HTTP/slow/blank-page 证据采集；
- JSON / Markdown / HTML 报告生成；
- Playwright repro spec 生成；
- 关键路由 smoke mode；
- 两次 saved report 的离线 diff；
- 面向本地 coding agent 的 MCP tool mode；
- Vitest 测试、阶段文档和可验证样例。

## 功能矩阵

| 功能           | 证明什么                                                                          | 输出                                   |
| -------------- | --------------------------------------------------------------------------------- | -------------------------------------- |
| `run` / `scan` | 有界同源探索和安全动作执行                                                        | JSON、Markdown、HTML、截图、repro spec |
| 安全过滤       | 跳过外部 origin、hash 循环、危险动作、密码/文件输入、未知提交                     | action timeline 和 skip reason         |
| 证据采集       | console error、page error、request failed、HTTP 4xx/5xx、slow request、blank page | normalized issues 和截图               |
| `smoke`        | 不点击页面动作的快速路由健康检查                                                  | 同一套报告格式和 smoke summary         |
| `diff`         | 离线比较两份 saved report                                                         | new / resolved / persistent issue 分组 |
| MCP mode       | 让本地 AI coding agent 调用 smoke、scan、diff 和报告摘要                          | 结构化本地 tool result                 |
| demo site      | 稳定可复现的本地演示目标                                                          | 可重复生成 sample reports              |

## 作品集证据

仓库中已经提交了可直接审查的本地样例：

- [完整展示页](reports/showcase/index.html)
- [示例 HTML 报告](examples/reports/sample-report.html)
- [示例 Markdown 报告](examples/reports/sample-report.md)
- [示例 JSON 报告](examples/reports/sample-report.json)
- [生成的 Playwright repro spec](examples/reports/repro.spec.ts)
- [Diff baseline JSON](examples/reports/diff-baseline-report.json)
- [示例 diff JSON](examples/reports/diff-report.json)
- [示例 diff Markdown](examples/reports/diff-report.md)
- [展示页截图](docs/images/showcase-page.png)
- [报告截图预览](docs/images/report-overview.png)
- [Report Viewer 截图](docs/images/report-viewer.png)
- [架构说明](docs/architecture.md)
- [报告格式说明](docs/report-format.md)
- [报告 schema 与 run index 说明](docs/report-schema.md)
- [Report Viewer 说明](docs/report-viewer.md)
- [MCP server 说明](docs/mcp-server.md)
- [MCP 配置示例](examples/mcp-config.json)
- [安全边界说明](docs/safety-boundary.md)
- [仓库审计记录](docs/repository-audit.md)

这些都是 repository 内的 local-first 示例。本项目目前不声明 npm 发布、公开托管 demo、GitHub Pages、Vercel、Cloudflare 部署，或公开扫描服务。

## 完整展示页

仓库中包含一个主页式项目展示页：[reports/showcase/index.html](reports/showcase/index.html)。这是用于本地作品集展示的 curated 页面，和每次扫描生成的普通报告输出分开管理。

在仓库根目录运行：

```bash
corepack pnpm showcase
```

然后打开：

```text
http://127.0.0.1:4172/reports/showcase/
```

如果 `4172` 端口已被占用，Vite 会打印备用本地地址。`127.0.0.1` 地址只代表本机预览；提交到仓库中的 HTML 和截图才是 GitHub 上可审查的展示证据。

![Bug Hunter Replay showcase page](docs/images/showcase-page.png)

## 报告预览

![Bug Hunter Replay report overview](docs/images/report-overview.png)

## 打开 Report Viewer

Report Viewer 是本地查看已保存 Bug Hunter Replay artifacts 的界面。默认展示已提交的 sample report；当本地运行生成 `reports/index.json` 时，会尝试读取该索引；也可以通过浏览器文件选择器选择本地 `report.json` 或 `diff-report.json`。文件只在本地浏览器中读取，不上传。

![Bug Hunter Replay Report Viewer](docs/images/report-viewer.png)

在仓库根目录运行：

```bash
corepack pnpm viewer
```

然后打开：

```text
http://127.0.0.1:4174/viewer/
```

viewer 不执行托管扫描、不爬取公开网站、不部署、不发布 npm。MCP mode 是单独的本地 stdio server。

## 技术栈

- Node.js 20+
- TypeScript
- pnpm / Corepack
- Commander
- Playwright
- MCP TypeScript SDK
- Vitest
- ESLint

## 快速开始

安装依赖并构建：

```bash
corepack pnpm install
corepack pnpm exec playwright install chromium --only-shell
corepack pnpm build
```

在一个终端启动本地 demo site：

```bash
corepack pnpm demo-site -- --port 4173
```

可选：在另一个终端启动仓库展示页：

```bash
corepack pnpm showcase
```

在另一个终端运行有界探索：

```bash
corepack pnpm dev -- run http://127.0.0.1:4173/ --max-depth 2 --max-actions 16 --slow-threshold 100 --no-trace
```

CLI 会输出生成的 `report.json` 路径，目录位于 `reports/<run-id>/`。

## 命令说明

### `run` / `scan`

`run` 会对目标 URL 进行有界同源探索，并只执行通过安全过滤的动作。`scan` 是 `run` 的别名，用于授权本地验证。

```bash
corepack pnpm dev -- run http://127.0.0.1:4173/ --max-depth 2 --max-actions 16 --slow-threshold 100 --no-trace
corepack pnpm dev -- scan http://127.0.0.1:4173/ --max-depth 1 --max-actions 2 --slow-threshold 100 --no-trace
```

常用参数：

- `--max-depth`：限制探索深度。
- `--max-actions`：限制执行的安全动作数量。
- `--same-origin-only`：默认将跨域目标记录为 skipped。集成探索器永不执行跨域导航，外部目标只作为跳过证据写入报告。
- `--slow-threshold`：标记慢请求阈值。
- `--output`：指定报告输出目录。
- `--no-trace`：关闭 Playwright trace，生成更轻量的报告。

### `smoke`

`smoke` 会打开指定路由并采集被动证据，不点击页面中发现的动作。

```bash
corepack pnpm dev -- smoke http://127.0.0.1:4173/ --routes /,/console-error,/page-error --slow-threshold 100 --no-trace
```

route 输入支持 `/` 路径、完整同源 URL、重复 route 和空项。重复和空项会被规范化；跨域 route 默认跳过，并记录在 smoke summary 中。

### `diff`

`diff` 会离线比较两份 Bug Hunter Replay JSON 报告，不打开浏览器，也不重新扫描目标。

```bash
corepack pnpm dev -- diff examples/reports/diff-baseline-report.json examples/reports/sample-report.json --output reports/diff-check
```

diff 输出包括：

- 当前报告新增的问题；
- baseline 中存在、当前已消失的问题；
- 两份报告都存在的持续问题；
- issues、visited pages、executed actions、smoke route status 的摘要变化。

匹配规则使用 issue type、canonical URL 和 normalized signal signature 构成的稳定 key，不按数组下标或 report-local id 对比。

### Local MCP Tool Mode

本地 MCP server 让 AI coding agent 可以从当前 checkout 调用 Bug Hunter Replay tools：

```bash
corepack pnpm mcp:server
```

见 [docs/mcp-server.md](docs/mcp-server.md) 和 [examples/mcp-config.json](examples/mcp-config.json)。

可用工具：

- `bughunter_smoke`
- `bughunter_scan`
- `bughunter_diff`
- `bughunter_get_report`

MCP 触发的浏览器工具默认拒绝公开远程目标，只允许 localhost 和 private-network 目标；同源和危险动作 guardrails 继续生效，并以结构化 safety error 返回拒绝原因。

## Demo Site

内置 demo site 是一个轻量本地 Node.js HTTP server，提供稳定可复现的路由：

- `/` - 带同源链接和安全触发器的首页。
- `/console-error` - 触发 `console.error`。
- `/page-error` - 触发运行时异常。
- `/network-error` - 触发失败请求。
- `/server-error` - HTTP 500 响应。
- `/slow-api` - 延迟 API 响应。
- `/blank` - 触发空白页面。
- `/form` - 安全表单控件，用于 fill/select 覆盖。

启动命令：

```bash
corepack pnpm demo-site -- --port 4173
```

## 报告输出

每次 run 或 smoke 都会在 `reports/` 下生成一个本地目录：

```text
reports/<run-id>/
  report.json
  report.md
  report.html
  repro.spec.ts
  screenshots/
    initial.png
    step-001-before.png
    step-001-after.png
  traces/
    trace.zip
```

`traces/trace.zip` 只有在 trace 开启时才会生成。默认开启，可以通过 `--no-trace` 关闭。

文件用途：

- `report.json`：结构化机器可读数据，适合进一步分析和 diff。
- `report.md`：适合 GitHub issue、PR 或 code review 的 Markdown 摘要。
- `report.html`：可直接离线打开的 HTML 报告，包含相对截图链接。
- `repro.spec.ts`：可编辑 Playwright 复现脚本。
- `screenshots/`：初始页面和动作前后截图。
- `traces/trace.zip`：Playwright trace，用于时间线级调试。

## Repro Spec

每次 scan 和 smoke 会在报告目录旁生成 `repro.spec.ts`。目标应用保持同一 URL 可访问时，可以运行：

```bash
corepack pnpm exec playwright test reports/<run-id>/repro.spec.ts
```

生成器会为 console errors、page errors、failed requests、HTTP 4xx/5xx、slow requests 和 blank pages 等可稳定捕获的信号生成断言。对于不适合强断言的问题，会写成 `test.step` 注释说明，避免制造虚假的 passing assertion。

## 安全边界

Bug Hunter Replay 只能用于本人拥有或明确授权的网站、本地 demo 和应用。

它不是安全扫描器、漏洞利用工具、攻击框架、dashboard、云平台或 AI debugging SaaS。它是一个 local-first 的调试/验证工具，用于有界浏览器探索、运行时证据采集、网络证据采集、截图、trace 和本地报告生成。

默认安全行为：

- 默认同源探索。
- 默认跳过外部 origin。
- 跳过 `mailto:`、`tel:`、`javascript:`、`data:`、`blob:` 等非 HTTP(S) URL。
- 跳过 hash-only 链接，避免同页循环。
- 跳过危险英文和中文关键词。
- 对 `href`、form action、button text、`aria-label`、`name`、`id` 中的危险信号做风险判断。
- 默认跳过 submit input、submit button、form 内默认 submit、password input、file input。
- 不执行未知表单提交。

详细边界见 [docs/safety-boundary.md](docs/safety-boundary.md)。

## 架构

```mermaid
flowchart TD
  CLI[CLI: bug-hunter run] --> Config[Run config]
  Smoke[CLI: bug-hunter smoke] --> Config
  Diff[CLI: bug-hunter diff] --> Saved[Saved report.json files]
  Config --> Browser[Playwright browser context]
  Browser --> Trace[Optional trace.zip]
  Browser --> Explorer[Queue-based bounded BFS explorer]
  Explorer --> Discovery[Action discovery]
  Discovery --> Safety[Safety filter]
  Safety --> Executor[Safe action execution]
  Browser --> Recorder[Console, page, and network capture]
  Executor --> Screenshots[Screenshot artifacts]
  Executor --> Blank[Blank-page checks]
  Recorder --> Analyzer[Issue analyzer]
  Blank --> Analyzer
  Analyzer --> Reports[JSON, Markdown, HTML, repro.spec.ts]
  Screenshots --> Reports
  Trace --> Reports
  Saved --> DiffReports[diff-report.json and diff-report.md]
  Demo[Built-in demo site] --> CLI
```

完整模块说明见 [docs/architecture.md](docs/architecture.md)。

## 快速验证流程

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm build
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm dev -- --help
corepack pnpm dev -- diff examples/reports/diff-baseline-report.json examples/reports/sample-report.json --output reports/diff-check
```

浏览器级验证可以先启动 demo site，再执行 `run` 或 `smoke`：

```bash
corepack pnpm demo-site -- --port 4173
corepack pnpm dev -- run http://127.0.0.1:4173/ --max-depth 2 --max-actions 16 --slow-threshold 100 --no-trace
corepack pnpm dev -- smoke http://127.0.0.1:4173/ --routes /,/console-error,/page-error --slow-threshold 100 --no-trace
```

## 开发检查

```bash
corepack pnpm build
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm audit
```

## 项目状态

早期已审查的作品集基线已经合并到 `main`，包含 Phase 1 审计文档和 Phase 2-5 功能链路。当前产品化工作，包括本地 Report Viewer 和 MCP tool mode，位于 `codex/mcp-tool-mode`，尚未合并到 `main`。下一步应由项目总监决定：从产品化分支链向 `main` 创建 PR、保留分支链作为审查证据，或另开独立 release / 部署 / npm / CI 任务。项目尚未发布 npm，也尚未作为公开托管 demo 部署。
