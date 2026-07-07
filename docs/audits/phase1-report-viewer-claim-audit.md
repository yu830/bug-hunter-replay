# Phase 1 Report Viewer Claim Audit

Date: 2026-07-07

Branch reviewed: `codex/bughunter-phase1-report-viewer`

Commit reviewed: `41057ec78109c28b60033ee8b4de948c21eef1de`

Base used for diff review: `origin/main`

## Audit Verdict

The local Report Viewer and run index implementation is real in source code, docs, sample artifacts, and tests. It is safe to claim a local-first report review surface for saved Bug Hunter Replay artifacts, plus a local run index used by `run`, `scan`, and `smoke`.

This phase does not make Bug Hunter Replay a hosted scanner, public crawler, production security scanner, exploit tool, cloud/team dashboard, deployment, npm release, login-bypass tool, or online service.

## Scope Reviewed

- Existing CLI entrypoints: `run` / `scan`, `smoke`, and `diff`.
- Report contract additions: schema version, issue groups, action timeline, artifact paths, and run summary fields.
- Run index implementation: `reports/index.json`, writer, parser, compatibility behavior, and tests.
- Local Report Viewer: Vite static viewer, model layer, committed sample report loading, run list, issue dashboard, action timeline, network panel, diff panel, and repro panel.
- MCP claim boundary: MCP source/docs/tests are intentionally not part of this Phase 1 Report Viewer PR after scope cleanup.
- Safety language: authorized targets, same-origin behavior, destructive-action refusal, no hosted scanner, no public crawler, no exploit testing.

## Supported Claims

| Claim | Classification | Evidence | Notes |
|---|---|---|---|
| Existing `run` command remains present. | supported by code and tests | `src/cli/index.ts`; `src/cli/commands/run.ts`; `tests/unit/run-command.test.ts`; `tests/integration/run-playwright.test.ts` | `scan` is registered as a Commander alias for `run`. |
| Existing `scan` alias remains present. | supported by code but not tested | `src/cli/index.ts`; `tests/unit/cli.test.ts` | Help output covers `run\|scan`; no dedicated alias execution test was found. |
| Existing `smoke` command remains present and compatible. | supported by code and tests | `src/cli/index.ts`; `src/commands/smoke.ts`; `tests/smoke.test.ts` | Smoke writes reports and updates the run index. |
| Existing `diff` command remains present and compatible. | supported by code and tests | `src/cli/index.ts`; `src/commands/diff.ts`; `tests/diff.test.ts` | Diff remains offline and does not update the run index. |
| Report schema version exists. | supported by code and tests | `src/report/schema_core.ts`; `src/report/schema.ts`; `tests/unit/report-reader.test.ts`; `examples/reports/sample-report.json` | Missing `schemaVersion` is treated as legacy v1. |
| Issue groups exist in the report contract. | supported by code and tests | `src/report/report_contract.ts`; `src/types/report.ts`; `tests/unit/report-reader.test.ts`; `examples/reports/sample-report.json` | Grouping is by issue type and severity counts. |
| Action timeline model exists. | supported by code and tests | `src/report/report_contract.ts`; `src/types/report.ts`; `tests/unit/report-reader.test.ts`; `tests/unit/report-viewer-model.test.ts` | Viewer also derives timeline rows from full actions. |
| Artifact paths exist in reports and run index. | supported by code and tests | `src/types/report.ts`; `src/report/run_index.ts`; `tests/unit/run-index.test.ts`; `reports/index.json` | Runtime paths follow the configured output root; committed samples are repo-relative. |
| Run summary fields are documented. | supported by code and tests | `docs/report-schema.md`; `src/types/report.ts`; `tests/unit/report-reader.test.ts` | Summary covers discovered/executed actions, issues, and network events. |
| `reports/index.json` sample exists. | supported by code and tests | `reports/index.json`; `tests/unit/report-viewer-model.test.ts` | Sample is sanitized and points to committed sample reports. |
| Run index records `runId`, mode, target/start URL, timestamps, issue/action counts, and artifact paths. | supported by code and tests | `src/report/run_index_core.ts`; `src/report/run_index.ts`; `tests/unit/run-index.test.ts`; `reports/index.json` | Writer replaces duplicate `runId` entries. |
| Run index is updated by `run` / `scan` and `smoke`. | supported by code and tests | `src/cli/commands/run.ts`; `src/commands/smoke.ts`; `tests/unit/run-command.test.ts`; `tests/smoke.test.ts` | `diff` intentionally remains offline and does not write the run index. |
| Local Report Viewer builds as a Vite static app. | supported by code and tests | `viewer/index.html`; `src/report-viewer/main.ts`; `vite.viewer.config.ts`; `corepack pnpm viewer:build` | Validation should be run before merge. |
| Viewer can load committed sample reports. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts` | It loads sample report, sample diff, sample repro, and committed run index. |
| Viewer supports a runs list. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts` | UI-level rendering exists; tests focus on model conversion. |
| Viewer supports an issue dashboard. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts` | Grouping/filtering is implemented in UI and model tests. |
| Viewer supports an action timeline. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts` | Includes status, URLs, skip reasons, and screenshot paths. |
| Viewer supports network problem rows. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts` | It summarizes failed, HTTP error, and slow requests. |
| Viewer supports artifact references. | supported by code and tests | `src/report-viewer/model.ts`; `src/report-viewer/main.ts`; `tests/unit/report-viewer-model.test.ts` | Screenshot URLs are resolved for local paths; this is not a general artifact file browser. |
| Viewer supports repro spec display. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts`; `viewer/index.html`; `docs/report-viewer.md` | The committed sample can show sample repro text; non-fetchable and uploaded reports show an unavailable message instead of reusing sample text. |
| Viewer supports diff report display. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts`; `examples/reports/diff-report.json` | It renders summary and issue lists, not a visual side-by-side DOM diff. |
| MCP tool mode is included in this Phase 1 PR. | planned | Not included after scope cleanup. | Keep for a future branch such as `codex/bughunter-phase2-mcp-tools`. |

## Unsupported Or Unsafe Claims

| Claim | Classification | Evidence | Safe wording |
|---|---|---|---|
| Hosted online scanner is available. | contradicted | `README.md`; `docs/limitations.md`; `docs/report-viewer.md` | "Local-first CLI and local viewer." |
| Public crawler service is available. | contradicted | `docs/safety-boundary.md`; `src/crawler/*` | "Authorized local or owned targets only." |
| Production security scanner or vulnerability verifier. | contradicted | `README.md`; `docs/limitations.md`; `docs/safety-boundary.md` | "Local frontend validation and debugging evidence toolkit." |
| Login bypass, exploit testing, payment testing, or destructive workflow testing. | contradicted | `docs/safety-boundary.md`; `src/actions/safe_action_filter.ts`; tests | "Same-origin and destructive-action guardrails remain enabled." |
| Cloud/team dashboard or hosted run history. | unsupported | No server-side storage, user accounts, or deployment in this branch. | "Local static Report Viewer and local sample run index." |
| Online availability. | unsupported | No verified deployment evidence. | "Run locally with Vite." |
| Report Viewer runs scans by itself. | contradicted | `docs/report-viewer.md`; `src/report-viewer/main.ts` | "Viewer reads saved artifacts and selected JSON files." |
| Phase 1 resume claim should include MCP tool mode. | unsupported | MCP implementation, docs, config, and tests are intentionally removed from this PR. | Keep resume wording focused on viewer/run-index/report contracts. |
| End-to-end stdio MCP runtime was smoke-tested in this audit before validation. | not inspectable | No MCP runtime is included in this Phase 1 PR. | Validate in a separate MCP-focused phase before making any MCP claim. |

## MCP Claim Boundary

MCP tool mode is planned for a later phase and is not part of this Report Viewer milestone. This PR should not include MCP implementation files, MCP docs, MCP config examples, MCP-specific tests, MCP package dependencies, or README claims that present MCP as implemented.

## Safe Resume Wording

Bug Hunter Replay：构建 local-first Playwright 验证工具链，保留 run / smoke / diff CLI，并新增 saved-run index 与本地 Report Viewer；支持样例报告中的 issue 分组、action timeline、artifact 路径、repro spec 与 diff 摘要展示，配套 schema 文档、viewer build 和单元测试。

## Audit Boundary

This audit did not add product features, browser actions, scanner behavior, MCP tools, or deployment code. It only adds claim-boundary documentation.
