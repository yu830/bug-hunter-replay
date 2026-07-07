# Practical Tool Readiness Audit

Bug Hunter Replay is currently a strong local-first evidence CLI for authorized
frontend validation. The next productization goal should be to turn it into a
practical toolkit for AI-generated web apps and fast-moving frontend demos,
without changing its safety posture or marketing it as a security scanner.

This audit began as a documentation-only productization review. The current
branch adds implementation for report schema views, a sample run index, and
local Report Viewer readiness while preserving the original safety boundary.

## Scope Reviewed

- CLI commands: `run` / `scan`, `smoke`, and `diff`
- Core exploration logic and bounded BFS helpers
- URL filtering and same-origin defaults
- Safe action filtering and destructive-action skips
- Browser, page, console, network, screenshot, trace, and blank-page evidence
- JSON, Markdown, HTML, repro spec, and diff report formats
- Committed sample reports and screenshots
- Vitest coverage and GitHub Actions CI
- README claims and current local showcase artifacts

## Current Strengths

### Bounded Same-Origin Exploration

`run` and its `scan` alias perform bounded exploration with explicit
`maxDepth`, `maxActions`, `timeout`, `slowThreshold`, `output`, `headful`,
`sameOriginOnly`, and `trace` options. The queue-based explorer replays the
current action path from the original start URL, which keeps state traversal
deterministic enough for small local demos.

The URL guardrails are implemented separately in `src/crawler/url_filter.ts`
and `src/crawler/same_origin.ts`. They skip empty, invalid, non-HTTP(S),
hash-only, and cross-origin URLs by default.

### Playwright Evidence Capture

The runtime attaches browser recorders for console errors, page errors,
network failures, HTTP status signals, request durations, screenshots, and
optional Playwright traces. The analyzer normalizes those raw events into
issue types such as `console_error`, `page_error`, `request_failed`,
`http_4xx`, `http_5xx`, `slow_request`, `action_failed`, and `blank_page`.

This gives the project a useful debugging surface for AI-generated UIs, where
common failures are often runtime, route, or network issues rather than
security vulnerabilities.

### `report.json`, `report.md`, And `report.html`

Each full run and smoke check writes a JSON source of truth plus Markdown and
HTML renderings. The Markdown report is usable in GitHub issues or PR notes.
The HTML report is static and directly openable from disk, with relative
screenshot links and no external runtime dependency.

### `repro.spec.ts`

Each run writes an editable Playwright repro spec. The generator creates
assertions for stable captured signals, including console errors, page errors,
failed requests, HTTP statuses, slow requests, and blank pages. Less stable
signals are documented as `test.step` notes rather than false passing
assertions.

### Smoke Mode

`smoke` provides a faster route-checking mode for explicit paths. It opens
authorized same-origin routes, records passive evidence, skips cross-origin
routes by default, and does not click discovered actions or submit forms.

This is a strong foundation for local pre-commit or pre-demo validation.

### Diff Mode

`diff` compares two saved JSON reports offline. It does not open a browser or
make network requests. It groups issues by stable keys derived from issue
type, canonical URL, and normalized signal signatures, then reports new,
resolved, and persistent issues.

### CI

GitHub Actions currently installs pnpm, installs Playwright Chromium, and runs
build, test, lint, and typecheck on pushes to `main` and pull requests. This is
enough for the current repository shape and should remain a required gate as
the product architecture grows.

## Current Gaps For Practical Usage

### Run Index Is Local-Only

Runs now maintain `reports/index.json` with `runId`, mode, target, timestamps,
summary counts, and artifact paths. The repository commits a sanitized sample
index so the Report Viewer works from a clean checkout. This does not prove a
hosted run history, cloud database, or production monitoring backend.

### Local Report Viewer Is Static

The Report Viewer is a local Vite-served static frontend. It can load the
sample run index, committed sample reports, user-selected report JSON, user-
selected diff JSON, screenshots referenced by local paths, and repro spec
text. It does not run scans itself, upload artifacts, crawl public pages, or
provide online dashboard functionality.

### No Issue-Centric Dashboard

The current reports include issue cards and timelines, but the workflow is not
issue-centric yet. A practical tool should support grouping by issue type,
severity, URL, action path, and persistence across diffs. It should help a
developer answer "what broke, where, and since when" faster than scanning a
long report.

### No Stable Plugin/API Layer

The code already has separable modules, but there is no declared public API or
stable SDK surface. Programmatic users must import internal command functions
or parse CLI output. This increases coupling and makes later MCP or IDE
integration harder.

### MCP Mode Is Local Stdio Only

The repository has local MCP stdio tools for smoke, scan, diff, and report
summary workflows. These tools reuse existing CLI/core paths and preserve the
same authorized-target and same-origin safety language. This does not prove a
hosted MCP gateway, team server, cloud service, or production scanner. The
current tests cover the SDK tool registry and tool executor behavior, while an
end-to-end external client launching the stdio process remains a useful
additional validation step.

### Limited Seeded Evaluation

The demo site provides deterministic local issue routes and committed sample
reports, but there is no broader seeded evaluation matrix for different app
shapes, route depths, network patterns, flaky UI behavior, or report schema
compatibility. Product confidence will need more fixtures before larger
refactors.

### Limited Frontend UX

The Report Viewer provides a practical local review surface, but it remains a
static local artifact browser. It does not yet support persistent notes,
triage state, cross-run search, multi-user review, or automated remediation.

## Claim Boundary Notes

- CLI: implemented for local `run` / `scan`, `smoke`, and offline `diff`.
- Local Report Viewer: implemented as a Vite-served static viewer for saved
  artifacts and committed samples.
- MCP mode: implemented as local tool adapters with a stdio entrypoint, not a
  hosted server or public API. Keep it out of Report Viewer resume wording
  unless the claim is specifically about local MCP tooling and cites its tests.
- Future MCP/server work: any hosted gateway, persistent service, or team
  workflow would need separate implementation, security review, and evidence.
- Production scanner: not implemented and not claimed.
- Online availability: not implemented and not claimed.

## Safety Boundaries To Preserve

The following boundaries are product requirements, not temporary limitations:

- Use only on local apps, owned sites, or explicitly authorized targets.
- Keep same-origin exploration enabled by default.
- Skip non-HTTP(S), invalid, empty, hash-only, and cross-origin URLs by
  default.
- Preserve destructive-action filtering across labels, selectors, hrefs, form
  actions, aria labels, names, ids, and input metadata.
- Do not submit unknown forms.
- Do not interact with password inputs or file inputs.
- Do not bypass login, solve authentication, upload files, test payments, or
  execute logout/account-reset flows.
- Do not claim the project is a public hosted scanner, vulnerability scanner,
  exploit tool, attack framework, or cloud crawler.
- Keep diff mode offline and file-based.
- Treat reports, screenshots, and traces as potentially sensitive local
  artifacts.

The README currently respects these boundaries. It explicitly describes the
project as local-first, authorized-use only, and not a hosted scanner, security
product, exploit tool, or public crawling service. The local showcase page also
states that it does not imply npm release, hosted deployment, remote CI badge,
or public scanning service.

## Proposed Product Architecture

The repository can evolve without immediately becoming a monorepo. The next
steps can use `src/` boundaries first, then move to `packages/` or `apps/`
only if the internal boundaries become stable.

### Core Package Or Core Module

Ownership:

- exploration
- safety filters
- recorder and evidence capture
- analyzer
- report model
- diff logic
- run index writer
- report schema validation

The core layer should not depend on Commander or terminal formatting. It
should expose TypeScript functions that can be called by the CLI, viewer, MCP
server, or optional SDK.

### CLI Package Or CLI Module

Ownership:

- command parsing
- option normalization
- safety notices
- terminal summaries
- exit behavior

The CLI should remain behavior-compatible for:

- `run` / `scan`
- `smoke`
- `diff`

### Report Viewer UI

Ownership:

- local report directory reading
- runs list
- issue dashboard
- action timeline
- network panel
- diff viewer
- repro spec viewer
- trace helper commands

The viewer must be local-first and should work with committed sample reports
before supporting arbitrary directories.

### Optional MCP Server

Ownership:

- local agent-facing tools for smoke, scan, diff, and report summary
- structured input validation
- conservative URL refusal for non-localhost/private-network targets unless an
  explicit owned-remote override is configured
- structured errors

The MCP server should call the same core APIs as the CLI and must not weaken
existing safety filters.

### Optional SDK

Ownership:

- stable TypeScript imports for programmatic use
- documented report and run result types
- compatibility wrappers for report schema evolution

The SDK should come after the core API is stable enough to avoid locking in
poor boundaries too early.

## Phased Implementation Plan

### Phase 2.1: Product Readiness Audit

Deliverable:

- `docs/audits/practical-tool-readiness.md`

Rules:

- No implementation changes.
- Flag inaccurate README claims if found.
- Preserve local-first and authorized-use positioning.

Validation:

```bash
git diff --check
corepack pnpm build
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
```

### Phase 2.2: Core / CLI / Report Schema Foundations

Deliverables:

- Stable report schema module.
- JSON report validation with either a small hand-rolled validator or a
  carefully justified schema dependency.
- Backward-compatible report shape.
- `reports/index.json` writer for run history.
- Tests for run index writes, report compatibility, and diff compatibility.
- `docs/report-schema.md`.
- Updated `docs/architecture.md`.

Validation:

```bash
corepack pnpm build
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm dev -- diff examples/reports/diff-baseline-report.json examples/reports/sample-report.json --output reports/diff-check
```

Acceptance criteria:

- Existing CLI commands keep their current names and behavior.
- Existing sample reports still parse.
- `report.json` remains backward compatible.
- If schema evolution becomes necessary, `schemaVersion` and migration notes
  are added before changing readers.

### Phase 2.3: Local Report Viewer

Deliverables:

- Vite + TypeScript static report viewer.
- Runs list from `reports/index.json` or selected report directory.
- Issue dashboard grouped by type and severity.
- Action timeline with before/after screenshots where available.
- Network panel.
- Diff viewer for saved diff outputs.
- Repro spec viewer and local run command.
- Trace helper command when `trace.zip` exists.
- `docs/report-viewer.md`.
- README section: "Open the Report Viewer".
- Screenshot if feasible.

Validation:

```bash
corepack pnpm build
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
```

Acceptance criteria:

- Viewer works with committed sample reports.
- Viewer does not upload reports or require login.
- Viewer does not claim hosted scanning.

### Phase 2.4: Local MCP Tool Mode

Deliverables:

- MCP server entrypoint.
- `bughunter_smoke` tool.
- `bughunter_scan` tool.
- `bughunter_diff` tool.
- `bughunter_get_report` tool.
- Conservative URL safety checks for agent-triggered runs.
- `docs/mcp-server.md`.
- `examples/mcp-config.json`.
- README MCP usage section.

Validation:

```bash
corepack pnpm build
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
```

Additional validation when feasible:

```bash
# Tool-list smoke test through the local MCP runtime
# smoke tool against the existing demo site
# diff tool against committed sample reports
# unsafe remote target refusal
# malformed input refusal
```

Acceptance criteria:

- Agent tools return structured paths and summaries.
- Unsafe remote targets are rejected by default.
- Existing destructive-action filters are reused, not bypassed.
- MCP mode remains local-first and authorized-use only.

## Recommended Next Step

Open this implementation branch for review after the local validation gate
passes. Do not market the project as a security scanner, hosted service,
online page, or production QA platform. Future work should focus on small
evidence-backed improvements such as more seeded fixtures, viewer regression
tests, or clearer MCP smoke validation.
