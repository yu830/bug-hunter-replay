# Bug Hunter Replay

![Node.js >=20](https://img.shields.io/badge/node-%3E%3D20-339933)
![pnpm 10.24.0](https://img.shields.io/badge/pnpm-10.24.0-F69220)
![Local-first CLI](https://img.shields.io/badge/runtime-local--first-2f6f4f)

Bug Hunter Replay is a local-first Playwright CLI that performs bounded web page exploration, captures browser/runtime/network signals, and writes shareable bug evidence reports.

In 30 seconds: it opens an authorized local or owned web app, explores bounded same-origin actions, captures evidence for browser/runtime/network problems, writes offline reports and screenshots, generates editable Playwright repro specs, and compares two saved runs with diff mode. It is not a hosted scanner or an attack tool.

## Features

- Runs from the command line against a URL you own or are authorized to test.
- Performs queue-based bounded BFS exploration with `maxDepth`, `maxActions`, and same-origin guardrails.
- Captures console errors, page errors, failed requests, HTTP errors, slow requests, and blank-page states.
- Executes safe discovered actions such as same-origin links, buttons, fills, and selects.
- Skips destructive-looking actions, unknown form submits, password inputs, and file inputs by default.
- Saves screenshots for the initial page and action steps.
- Optionally records a Playwright trace at `traces/trace.zip`; use `--no-trace` to disable it.
- Generates local `report.json`, `report.md`, and `report.html` evidence reports.
- Generates editable `repro.spec.ts` files for supported captured signals.
- Provides smoke mode for quick same-origin route checks without clicking page actions.
- Compares two saved `report.json` files with offline diff mode.
- Includes a built-in demo site for deterministic local showcase runs.

## Tech Stack

- Node.js 20+
- TypeScript
- pnpm / Corepack
- Commander
- Playwright
- Vitest
- ESLint

## Quick Start

```bash
corepack pnpm install
corepack pnpm exec playwright install chromium --only-shell
corepack pnpm build
```

Run the built-in demo site in one terminal:

```bash
corepack pnpm demo-site -- --port 4173
```

Generate a v0.1.0 demo report from another terminal:

```bash
corepack pnpm dev -- run http://127.0.0.1:4173/ --max-depth 2 --max-actions 16 --slow-threshold 100
```

The `scan` command is an alias for `run` for authorized local validation:

```bash
corepack pnpm dev -- scan http://127.0.0.1:4173/ --max-depth 1 --max-actions 2 --slow-threshold 100 --no-trace
```

Disable Playwright trace collection when you only need lightweight reports:

```bash
corepack pnpm dev -- run http://127.0.0.1:4173/ --max-depth 2 --max-actions 16 --slow-threshold 100 --no-trace
```

The CLI prints the generated `report.json` path under `reports/<run-id>/`.

Run smoke mode against key local routes:

```bash
corepack pnpm dev -- smoke http://127.0.0.1:4173/ --routes /,/console-error,/page-error --slow-threshold 100 --no-trace
```

Smoke mode opens the requested routes, captures browser/page/network signals, and writes the same `report.json`, `report.md`, `report.html`, and `repro.spec.ts` artifacts. It does not execute discovered page actions.

Compare two existing reports without opening a browser:

```bash
corepack pnpm dev -- diff examples/reports/diff-baseline-report.json examples/reports/sample-report.json --output reports/diff-check
```

Diff mode reads local JSON reports only and prints new, resolved, and persistent issue counts. With `--output`, it writes `diff-report.json` and `diff-report.md`.

Generate committed sample reports from a real local demo run:

```bash
corepack pnpm sample-report
```

This writes:

```text
examples/reports/sample-report.json
examples/reports/sample-report.md
examples/reports/sample-report.html
examples/reports/repro.spec.ts
examples/reports/diff-baseline-report.json
examples/reports/diff-report.json
examples/reports/diff-report.md
examples/reports/screenshots/
```

## Report Preview

![Bug Hunter Replay report overview](docs/images/report-overview.png)

## Portfolio Evidence

Verified local evidence lives in this repository:

- [Sample HTML report](examples/reports/sample-report.html)
- [Sample Markdown report](examples/reports/sample-report.md)
- [Sample JSON report](examples/reports/sample-report.json)
- [Generated Playwright repro spec](examples/reports/repro.spec.ts)
- [Diff baseline JSON](examples/reports/diff-baseline-report.json)
- [Sample diff JSON](examples/reports/diff-report.json)
- [Sample diff Markdown](examples/reports/diff-report.md)
- [Architecture notes](docs/architecture.md)
- [Report format notes](docs/report-format.md)

These are local-first examples committed in the repository. This project does not currently claim an npm release, hosted public demo, GitHub Pages, Vercel, Cloudflare deployment, or a verified passing remote CI badge.

## Quick Verification Flow

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm build
corepack pnpm test
corepack pnpm dev -- --help
corepack pnpm dev -- diff examples/reports/diff-baseline-report.json examples/reports/sample-report.json --output reports/diff-check
```

For browser-backed verification, start the demo site and run `run` or `smoke` from another terminal:

```bash
corepack pnpm demo-site -- --port 4173
corepack pnpm dev -- run http://127.0.0.1:4173/ --max-depth 2 --max-actions 16 --slow-threshold 100 --no-trace
corepack pnpm dev -- smoke http://127.0.0.1:4173/ --routes /,/console-error,/page-error --slow-threshold 100 --no-trace
```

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

Each run creates a directory under `reports/`:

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

`traces/trace.zip` is only written when trace collection is enabled. It is enabled by default and disabled with `--no-trace`.

Artifact roles:

- `report.json` - structured run data for tools or deeper inspection.
- `report.md` - readable Markdown summary.
- `report.html` - offline HTML report with inline CSS and relative screenshot links.
- `repro.spec.ts` - editable Playwright spec with assertions for supported captured signals and manual `test.step` notes for issue types that cannot be asserted reliably.
- `screenshots/` - initial and step screenshots captured during the run.
- `traces/trace.zip` - Playwright trace for timeline-level debugging.

Report usage:

- Open `report.html` in a browser for a readable offline report. Keep its `screenshots/` directory beside it so relative images resolve.
- Use `report.json` for machine inspection. It includes run metadata, visited pages, actions, raw events, network events, issues, screenshots, and artifact paths.
- Use `report.md` for GitHub issues, pull requests, or code review notes.
- Redact reports, screenshots, and traces before sharing outside the authorized project. They may contain local URLs, request paths, console messages, page text, screenshots, and Playwright snapshots from the tested app.

## Repro Spec

Each scan and smoke run writes `repro.spec.ts` beside the reports. The generated spec uses Playwright Test and can be run while the target app is reachable at the same URL:

```bash
corepack pnpm exec playwright test reports/<run-id>/repro.spec.ts
```

The generator creates assertions for supported captured signals: console errors, page errors, failed requests, HTTP 4xx/5xx, slow requests, and blank pages. For issue types that are not stable enough for generated assertions, it writes a `test.step` note instead of a false passing assertion.

## Smoke Mode

Smoke mode is for quick authorized checks of important routes:

```bash
corepack pnpm dev -- smoke http://127.0.0.1:4173/ --routes /,/console-error,/page-error --slow-threshold 100 --no-trace
```

Route input accepts `/` paths, full same-origin URLs, repeated routes, and empty entries. Repeated and empty routes are normalized. Cross-origin routes are skipped by default and recorded in the smoke summary.

## Run Diff

Diff mode compares two saved Bug Hunter Replay JSON reports:

```bash
corepack pnpm dev -- diff reports/baseline/report.json reports/current/report.json --output reports/diff-check
```

It does not make network requests or re-scan the target. Issue matching uses a stable key derived from issue type, canonical URL, and a normalized signal signature so timing changes such as slow-request duration do not turn the same endpoint into false new/resolved issues. The command reports:

- new issues in the current report;
- resolved issues that existed only in the baseline;
- persistent issues that appear in both reports;
- summary deltas for issues, visited pages, executed actions, and smoke route status changes when both reports include smoke data.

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

## Development Checks

```bash
corepack pnpm build
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
```
