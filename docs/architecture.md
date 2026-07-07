# Architecture

Bug Hunter Replay is a local-first Playwright CLI for authorized web app debugging. It runs on a developer machine, opens only targets the operator owns or is explicitly authorized to test, captures browser/runtime/network evidence, and writes local artifacts for review.

It is not a hosted service, SaaS dashboard, vulnerability scanner, exploitation framework, login bypass tool, or cloud crawler.

## CLI Layer

- `bug-hunter run <url>` / `bug-hunter scan <url>`: bounded same-origin exploration with safe action execution.
- `bug-hunter smoke <url>`: explicit route navigation checks without discovered action execution.
- `bug-hunter diff <baseline-report-json> <current-report-json>`: offline comparison of two saved JSON reports.
- `corepack pnpm mcp:server`: local stdio MCP server for agent-triggered smoke, scan, diff, and report summary tools.

The CLI is defined in `src/cli/index.ts`. The `run` command delegates to `src/cli/commands/run.ts`; `smoke` delegates to `src/commands/smoke.ts`; `diff` delegates to `src/commands/diff.ts`.

The CLI and MCP layers are intentionally thin: they parse/validate inputs, enforce the appropriate safety boundary, call the run/smoke/diff/report modules, and return artifact locations. Report schema validation, run index maintenance, rendering, capture, and safety logic stay in lower-level modules so local UI and agent-tool surfaces can reuse them without changing command behavior.

## Runtime Data Flow

```text
URL or report input
  -> CLI or local MCP input validation
  -> run/scan bounded crawl or smoke route navigation
  -> Playwright browser context
  -> console/page/network capture
  -> screenshots and optional trace
  -> issue analyzer
  -> report.json, report.md, report.html
  -> repro.spec.ts
  -> reports/index.json
  -> optional local Report Viewer
  -> optional offline diff against another report.json
```

`diff` starts from existing `report.json` files. It does not open a browser, make network requests, crawl pages, follow artifact links, execute repro specs, or update the run index.

MCP `bughunter_diff` and `bughunter_get_report` are also offline: they read local report files inside the workspace and return structured summaries without launching Playwright.

## Module Map

- CLI: `src/cli/index.ts`
- Full run command: `src/cli/commands/run.ts`
- Smoke command: `src/commands/smoke.ts`
- Diff command: `src/commands/diff.ts`
- MCP stdio entrypoint: `src/mcp/server.ts`
- MCP tool adapters: `src/mcp/tools.ts`, `src/mcp/safety.ts`
- Bounded crawl helpers: `src/crawler/bounded_bfs.ts`, `src/crawler/same_origin.ts`, `src/crawler/url_filter.ts`
- Action discovery and execution: `src/core/action-discovery.ts`, `src/core/action-executor.ts`, `src/core/explorer.ts`
- Safety filter: `src/actions/safe_action_filter.ts` and `src/core/safety.ts`
- Browser/session helpers: `src/core/browser.ts`, `src/core/locator.ts`
- Evidence capture: `src/capture/console_capture.ts`, `src/capture/network_capture.ts`, `src/capture/page_error.ts`, `src/capture/screenshot.ts`, `src/core/recorder.ts`
- Issue analysis: `src/core/analyzer.ts`, `src/core/blank-page.ts`
- Report writers: `src/report/json_report.ts`, `src/report/markdown_report.ts`, `src/report/html_report.ts`, `src/report/repro_spec.ts`, `src/report/visited_pages.ts`
- Report schema and reader: `src/report/schema.ts`, `src/report/schema_core.ts`, backed by `src/types/report.ts`
- Report contract views: `src/report/report_contract.ts`
- Run index helper: `src/report/run_index.ts`
- Report renderers: `src/reporters/markdown.ts`, `src/reporters/html.ts`, `src/reporters/repro-spec.ts`
- Run directory helper: `src/storage/run-directory.ts`
- Shared report types: `src/types/report.ts`
- Local Report Viewer: `viewer/index.html`, `src/report-viewer/main.ts`, `src/report-viewer/model.ts`, `src/report-viewer/styles.css`

## Execution Modes

### Run / Scan

`run` and `scan` perform queue-based bounded exploration. They respect `maxDepth`, `maxActions`, and same-origin filtering. They discover candidate links, buttons, form fields, and selects, pass them through safety checks, execute safe actions, capture screenshots and events, then analyze issues. Cross-origin navigation is never executed by the integrated explorer; external targets are kept as skipped evidence rather than followed.

### Smoke

`smoke` accepts explicit route input such as `/,/dashboard,/settings`. It normalizes repeated and empty routes, skips cross-origin routes by default, opens each allowed route, captures passive browser/page/network evidence, and writes the same report artifact family. It does not click discovered page actions.

### Diff

`diff` accepts two local JSON reports. It validates the report shape, groups issues by a stable key derived from issue type, canonical URL, and normalized issue signature, then reports:

- new issues only in the current report;
- resolved issues only in the baseline report;
- persistent issues in both reports;
- issue, visited page, executed action, and smoke route summary changes.

Slow-request matching ignores exact duration so the same endpoint remains persistent when timing changes from one run to the next.

### MCP Tool Mode

MCP mode exposes four local tools:

- `bughunter_smoke`
- `bughunter_scan`
- `bughunter_diff`
- `bughunter_get_report`

The MCP server uses stdio and does not start an HTTP service. Browser-running tools reject public remote targets by default, require same-origin behavior, and reuse existing `runSmoke` / `runBugHunter` paths rather than accepting arbitrary selectors or action steps. Offline tools reuse `runDiff` and `readBugHunterReport`.

## Safety Boundaries

- Same-origin exploration is enabled by default.
- External origins and non-HTTP(S) URLs are skipped by the integrated crawler.
- Hash-only links are skipped to avoid same-document crawl loops.
- Destructive-looking actions are skipped by keyword and element metadata.
- Password inputs, file inputs, default submit buttons, unknown form submissions, logout/sign-out, upload, checkout, payment, billing, delete, remove, and destroy flows are skipped by default.
- The tool does not bypass login, solve authentication, submit destructive forms, upload files, or perform cross-origin exploration by default.

Diff mode inherits the safety boundary by being offline: it only compares files that already exist.

MCP mode adds an agent-facing boundary: localhost and private-network targets are allowed by default, public remote targets require both `BUGHUNTER_ALLOW_REMOTE_OWNED=1` and `allowRemoteOwned: true`, and report paths must stay inside the current workspace.

## Artifact Lifecycle

Each run or smoke check writes a local run directory:

```text
reports/
  index.json
  <run-id>/
    report.json
    report.md
    report.html
    repro.spec.ts
    screenshots/
    traces/trace.zip
```

`reports/index.json` is a local registry of browser validation runs. It records compact run metadata and grouped artifact paths so the local Report Viewer can list runs without scanning every report directory. The repository commits a sanitized sample index that points at `examples/reports/`; generated run directories remain ignored by Git.

`traces/trace.zip` is optional and can contain sensitive page snapshots. The committed portfolio examples live under `examples/reports/` instead of `reports/` so they can be reviewed without running the CLI first.

The local Report Viewer is a Vite-served static frontend. It defaults to the committed sample run index, falls back to committed sample artifacts, and can read user-selected local report JSON or diff JSON files through the browser file picker. It does not upload artifacts, call external services, or run browser validation. MCP mode is a separate local stdio server.

Diff mode writes these files when `--output` is provided:

```text
<output>/
  diff-report.json
  diff-report.md
```

## Extension Points

- Add issue types in `src/types/report.ts` and `src/core/analyzer.ts`, then update report and diff tests.
- Add report schema changes through `src/report/schema.ts` and document compatibility in `docs/report-schema.md`.
- Add local viewer display logic in `src/report-viewer/model.ts` first so transforms stay testable outside the DOM.
- Add MCP tools in `src/mcp/tools.ts` while keeping browser execution routed through existing run/smoke APIs.
- Add safer action handling in `src/actions/safe_action_filter.ts` and `src/core/safety.ts`.
- Add new report renderers beside existing renderer wrappers instead of embedding large formatting logic in the CLI.
- Add more diff summary fields in `src/commands/diff.ts` while keeping the command file-input-only.

## Non-Goals

- No unauthorized scanning.
- No login bypass or credential handling.
- No exploit execution.
- No SaaS dashboard or hosted crawler.
- No npm publication claim; `package.json` is private.
- No GitHub Pages, Vercel, Cloudflare, or public hosted demo claim unless separately implemented and verified.
