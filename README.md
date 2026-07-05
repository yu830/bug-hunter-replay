# Bug Hunter Replay

[简体中文](README.zh-CN.md)

![Node.js >=20](https://img.shields.io/badge/node-%3E%3D20-339933)
![pnpm 10.24.0](https://img.shields.io/badge/pnpm-10.24.0-F69220)
![Local-first CLI](https://img.shields.io/badge/runtime-local--first-2f6f4f)

Bug Hunter Replay is a local-first Playwright CLI for checking authorized local or owned web apps. It performs bounded same-origin exploration, captures browser/runtime/network evidence, writes shareable reports, generates editable repro specs, runs route smoke checks, and compares saved runs offline.

In 30 seconds: point it at a local demo or owned app, let it explore within explicit safety limits, and get a reviewable evidence package: `report.json`, `report.md`, `report.html`, screenshots, optional trace, `repro.spec.ts`, and diff summaries between runs. It is not a hosted scanner, security product, exploit tool, or public crawling service.

## Why This Project Exists

AI-generated pages and fast-moving demos often fail in small but costly ways: console errors, blank pages, broken routes, slow endpoints, failed network calls, or UI actions that regress after a prompt or code change. Bug Hunter Replay turns those failures into local, auditable artifacts that can be reviewed by a developer, interviewer, or project owner.

The project is designed to show practical engineering signals:

- browser automation with Playwright;
- bounded crawl design and same-origin safety;
- action filtering for destructive or risky UI elements;
- browser/page/network evidence capture;
- report generation in machine-readable and human-readable formats;
- reproducible Playwright specs;
- smoke testing for key routes;
- offline diffing between saved report JSON files;
- local MCP tool mode for coding agents;
- Vitest coverage and staged project documentation.

## What It Can Do

| Capability       | What it proves                                                                                           | Output                                        |
| ---------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `run` / `scan`   | Bounded same-origin exploration with safe action execution                                               | JSON, Markdown, HTML, screenshots, repro spec |
| Safety filters   | Skips external origins, hash loops, destructive actions, password/file inputs, and unknown risky submits | Action timeline with skip reasons             |
| Evidence capture | Console errors, page errors, request failures, HTTP 4xx/5xx, slow requests, blank pages                  | Normalized issues and screenshots             |
| `smoke`          | Fast route health checks without clicking discovered actions                                             | Same report format plus smoke summary         |
| `diff`           | Offline comparison of two saved runs                                                                     | New, resolved, persistent issue groups        |
| MCP mode         | Local AI-agent tool access to smoke, scan, diff, and report summary                                      | Structured local tool results                 |
| Demo site        | Deterministic local showcase routes                                                                      | Reproducible sample reports                   |

## Portfolio Evidence

Verified local evidence is committed in this repository:

- [Full showcase page](reports/showcase/index.html)
- [Sample HTML report](examples/reports/sample-report.html)
- [Sample Markdown report](examples/reports/sample-report.md)
- [Sample JSON report](examples/reports/sample-report.json)
- [Generated Playwright repro spec](examples/reports/repro.spec.ts)
- [Diff baseline JSON](examples/reports/diff-baseline-report.json)
- [Sample diff JSON](examples/reports/diff-report.json)
- [Sample diff Markdown](examples/reports/diff-report.md)
- [Showcase page screenshot](docs/images/showcase-page.png)
- [Report overview screenshot](docs/images/report-overview.png)
- [Report Viewer screenshot](docs/images/report-viewer.png)
- [Architecture notes](docs/architecture.md)
- [Report format notes](docs/report-format.md)
- [Report schema and run index notes](docs/report-schema.md)
- [Report viewer notes](docs/report-viewer.md)
- [MCP server notes](docs/mcp-server.md)
- [Example MCP config](examples/mcp-config.json)
- [Safety boundary](docs/safety-boundary.md)
- [Repository audit](docs/repository-audit.md)

These are local-first examples committed in the repository. This project does not currently claim an npm release, hosted public demo, GitHub Pages, Vercel, Cloudflare deployment, or public scanning service.

## Full Showcase Page

The repository includes a homepage-style project showcase at [reports/showcase/index.html](reports/showcase/index.html). It is the curated page used for local portfolio presentation, separate from generated scan output.

Preview it locally from the repository root:

```bash
corepack pnpm showcase
```

Then open:

```text
http://127.0.0.1:4172/reports/showcase/
```

If port `4172` is already in use, Vite prints the alternate local URL. The `127.0.0.1` address is intentionally local-only; the committed HTML and screenshot are the portable evidence for GitHub review.

![Bug Hunter Replay showcase page](docs/images/showcase-page.png)

## Report Preview

![Bug Hunter Replay report overview](docs/images/report-overview.png)

## Open the Report Viewer

The Report Viewer is a local-only interface for saved Bug Hunter Replay artifacts. It defaults to committed sample reports, tries `reports/index.json` when that generated file exists, and lets you select local `report.json` or `diff-report.json` files in the browser. Files are read locally; they are not uploaded.

![Bug Hunter Replay Report Viewer](docs/images/report-viewer.png)

Start it from the repository root:

```bash
corepack pnpm viewer
```

Then open:

```text
http://127.0.0.1:4174/viewer/
```

The viewer does not run hosted scans, crawl public sites, deploy anything, or publish an npm package. MCP mode is a separate local stdio server.

## Tech Stack

- Node.js 20+
- TypeScript
- pnpm / Corepack
- Commander
- Playwright
- MCP TypeScript SDK
- Vitest
- ESLint

## Quick Start

Install dependencies and build:

```bash
corepack pnpm install
corepack pnpm exec playwright install chromium --only-shell
corepack pnpm build
```

Start the deterministic demo site in one terminal:

```bash
corepack pnpm demo-site -- --port 4173
```

Optional: start the repository showcase page in another terminal:

```bash
corepack pnpm showcase
```

Run bounded exploration from another terminal:

```bash
corepack pnpm dev -- run http://127.0.0.1:4173/ --max-depth 2 --max-actions 16 --slow-threshold 100 --no-trace
```

The CLI prints the generated `report.json` path under `reports/<run-id>/` and updates the local `reports/index.json` run registry.

## Command Reference

### `run` / `scan`

`run` explores a target URL with bounded same-origin crawl and safe action execution. `scan` is an alias for authorized local validation.

```bash
corepack pnpm dev -- run http://127.0.0.1:4173/ --max-depth 2 --max-actions 16 --slow-threshold 100 --no-trace
corepack pnpm dev -- scan http://127.0.0.1:4173/ --max-depth 1 --max-actions 2 --slow-threshold 100 --no-trace
```

Common options:

- `--max-depth`: limits crawl depth.
- `--max-actions`: limits executed safe actions.
- `--same-origin-only`: keeps cross-origin targets skipped by default. The integrated explorer never executes cross-origin navigation; external targets are recorded as skipped evidence.
- `--slow-threshold`: marks slow requests.
- `--output`: chooses the report output root.
- `--no-trace`: disables Playwright trace collection for lightweight runs.

### `smoke`

`smoke` opens explicit routes and captures passive browser/page/network evidence. It does not click discovered page actions.

```bash
corepack pnpm dev -- smoke http://127.0.0.1:4173/ --routes /,/console-error,/page-error --slow-threshold 100 --no-trace
```

Route input accepts `/` paths, full same-origin URLs, repeated routes, and empty entries. Repeated and empty routes are normalized. Cross-origin routes are skipped by default and recorded in the smoke summary.

### `diff`

`diff` compares two saved Bug Hunter Replay JSON reports without opening a browser.

```bash
corepack pnpm dev -- diff examples/reports/diff-baseline-report.json examples/reports/sample-report.json --output reports/diff-check
```

Diff mode reads local JSON reports only. It reports:

- new issues in the current report;
- resolved issues that existed only in the baseline;
- persistent issues that appear in both reports;
- summary deltas for issue count, visited pages, executed actions, and smoke route status when available.

Issue matching uses a stable key derived from issue type, canonical URL, and normalized signal signature. It does not compare issues by array index or report-local id.

### Local MCP Tool Mode

The local MCP server lets an AI coding agent call Bug Hunter Replay tools from this checkout:

```bash
corepack pnpm mcp:server
```

See [docs/mcp-server.md](docs/mcp-server.md) and [examples/mcp-config.json](examples/mcp-config.json).

Available tools:

- `bughunter_smoke`
- `bughunter_scan`
- `bughunter_diff`
- `bughunter_get_report`

MCP-triggered browser tools refuse public remote targets by default. They allow localhost and private-network targets, keep same-origin and destructive-action guardrails, and return structured safety errors instead of hiding refusals.

## Demo Site

The demo site is a lightweight local Node.js HTTP server with stable routes for showcasing the capture pipeline:

- `/` - homepage with same-origin links and safe triggers.
- `/console-error` - button-triggered `console.error`.
- `/page-error` - button-triggered runtime exception.
- `/network-error` - failed request trigger.
- `/server-error` - HTTP 500 response.
- `/slow-api` - delayed API response.
- `/blank` - button-triggered blank page.
- `/form` - safe form controls for fill/select coverage.

Start it with:

```bash
corepack pnpm demo-site -- --port 4173
```

## Report Output

Each run creates a directory under `reports/` and updates a generated local run index:

```text
reports/
  index.json
  <run-id>/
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

`traces/trace.zip` is only written when trace collection is enabled. It is enabled by default and disabled with `--no-trace`.

Artifact roles:

- `report.json` - structured run data for tools or deeper inspection.
- `report.md` - readable Markdown summary for GitHub issues, PR notes, or review handoff.
- `report.html` - offline HTML report with inline CSS and relative screenshot links.
- `repro.spec.ts` - editable Playwright spec with assertions for supported captured signals and `test.step` notes for unstable signals.
- `screenshots/` - initial and before/after step screenshots.
- `traces/trace.zip` - Playwright trace for timeline-level debugging when enabled.
- `reports/index.json` - generated local registry for `run`, `scan`, and `smoke` outputs. It is ignored by Git by default; `diff` does not write it because diff compares saved files offline.

## Repro Spec

Each scan and smoke run writes `repro.spec.ts` beside the reports. The generated spec uses Playwright Test and can be run while the target app is reachable at the same URL:

```bash
corepack pnpm exec playwright test reports/<run-id>/repro.spec.ts
```

The generator creates assertions for supported captured signals: console errors, page errors, failed requests, HTTP 4xx/5xx, slow requests, and blank pages. For issue types that are not stable enough for generated assertions, it writes a `test.step` note instead of a false passing assertion.

## Safety Boundary

Use Bug Hunter Replay only on websites you own or have explicit permission to test.

This project is not a security scanner, vulnerability exploitation tool, attack framework, dashboard, cloud platform, or AI debugging product. It is a local debugging/demo utility for bounded browser exploration, runtime capture, network capture, screenshots, traces, and local report generation.

Default safety behavior:

- Same-origin exploration is enabled by default.
- External origins are skipped by default and are not executed by the integrated explorer.
- `mailto:`, `tel:`, `javascript:`, `data:`, `blob:`, and other non-HTTP(S) URLs are skipped.
- Hash-only links are skipped to avoid same-document crawl loops.
- Dangerous English and Chinese keywords are skipped.
- Destructive-looking `href`, form action, button text, `aria-label`, `name`, and `id` values are treated as risk signals.
- `input[type=submit]`, `button[type=submit]`, default submit buttons inside forms, password inputs, and file inputs are skipped by default.
- Unknown form submission is not performed.

See [docs/safety-boundary.md](docs/safety-boundary.md) for the detailed safety boundary.

## Architecture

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

See [docs/architecture.md](docs/architecture.md) for the full module map and data flow.

## Quick Verification Flow

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm build
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm dev -- --help
corepack pnpm dev -- diff examples/reports/diff-baseline-report.json examples/reports/sample-report.json --output reports/diff-check
```

For browser-backed verification, start the demo site and run `run` or `smoke` from another terminal:

```bash
corepack pnpm demo-site -- --port 4173
corepack pnpm dev -- run http://127.0.0.1:4173/ --max-depth 2 --max-actions 16 --slow-threshold 100 --no-trace
corepack pnpm dev -- smoke http://127.0.0.1:4173/ --routes /,/console-error,/page-error --slow-threshold 100 --no-trace
```

## Development Checks

```bash
corepack pnpm build
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm audit
```

## Project Status

The earlier reviewed portfolio baseline has been merged into `main` with the Phase 1 audit documents and Phase 2-5 implementation chain. The current productization work, including the local Report Viewer and MCP tool mode, is on `codex/mcp-tool-mode` and has not yet been merged into `main`. The next step is a project-director decision: open a PR from the productization branch line to `main`, keep the branch chain as review evidence, or start a separate release/deployment/npm/CI task. The project has not been published to npm or deployed as a hosted public demo.
