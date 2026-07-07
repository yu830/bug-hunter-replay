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
- MCP claim boundary: local MCP source/docs/tests are present, but MCP is not part of the Phase 1 Report Viewer safe resume claim.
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
| Viewer supports repro spec display. | supported by code but not tested | `src/report-viewer/main.ts`; `viewer/index.html`; `docs/report-viewer.md` | The committed repro text is loaded into a panel; dynamic repro loading for arbitrary selected reports is not separately tested. |
| Viewer supports diff report display. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts`; `examples/reports/diff-report.json` | It renders summary and issue lists, not a visual side-by-side DOM diff. |
| MCP tool adapters are implemented. | supported by code and tests | `src/mcp/tools.ts`; `src/mcp/safety.ts`; `tests/unit/mcp-tools.test.ts`; `docs/mcp-server.md` | This is real local MCP tooling, but it is outside the Report Viewer safe resume claim. |
| MCP stdio server entrypoint exists and is documented. | supported by code but not tested | `src/mcp/server.ts`; `package.json`; `docs/mcp-server.md`; `examples/mcp-config.json` | Tests use SDK in-memory transport for tool listing, not an end-to-end stdio process smoke. |

## Unsupported Or Unsafe Claims

| Claim | Classification | Evidence | Safe wording |
|---|---|---|---|
| Hosted online scanner is available. | contradicted | `README.md`; `docs/limitations.md`; `docs/report-viewer.md` | "Local-first CLI and local viewer." |
| Public crawler service is available. | contradicted | `docs/safety-boundary.md`; `src/crawler/*`; `src/mcp/safety.ts` | "Authorized local or owned targets only." |
| Production security scanner or vulnerability verifier. | contradicted | `README.md`; `docs/limitations.md`; `docs/safety-boundary.md` | "Local frontend validation and debugging evidence toolkit." |
| Login bypass, exploit testing, payment testing, or destructive workflow testing. | contradicted | `docs/safety-boundary.md`; `src/actions/safe_action_filter.ts`; tests | "Same-origin and destructive-action guardrails remain enabled." |
| Cloud/team dashboard or hosted run history. | unsupported | No server-side storage, user accounts, or deployment in this branch. | "Local static Report Viewer and local sample run index." |
| Online availability. | unsupported | No verified deployment evidence. | "Run locally with Vite." |
| Report Viewer runs scans by itself. | contradicted | `docs/report-viewer.md`; `src/report-viewer/main.ts` | "Viewer reads saved artifacts and selected JSON files." |
| Phase 1 resume claim should include MCP tool mode. | unsupported | MCP exists in branch, but this phase review target is Report Viewer/run index. | Keep resume wording focused on viewer/run-index/report contracts. |
| End-to-end stdio MCP runtime was smoke-tested in this audit before validation. | not inspectable | Source and unit tests exist; no stdio process smoke result was present in the reported validation list. | "MCP tool adapters are implemented and tested; stdio process smoke remains a validation gap unless run separately." |

## MCP Claim Boundary

MCP mode is not merely a doc-only claim: this branch includes `src/mcp/server.ts`, `src/mcp/tools.ts`, `src/mcp/safety.ts`, `docs/mcp-server.md`, `examples/mcp-config.json`, and `tests/unit/mcp-tools.test.ts`.

However, the safe Phase 1 Report Viewer claim should not include MCP mode. The tests prove SDK tool registration and tool executor behavior with in-memory transport. They do not, by themselves, prove an end-to-end external client launching the stdio process from `corepack pnpm mcp:server`.

## Safe Resume Wording

Bug Hunter Replay：将本地前端验证 CLI 扩展为可审计的 Report Viewer 与 run index 工作流，支持读取已保存的 report.json / diff-report.json、展示 runs list、issue dashboard、action timeline、network summary、repro spec 和 diff 摘要；补充 schema / run index 校验、样例报告与测试，明确仅面向授权本地或自有目标，不声称在线扫描、安全扫描器、MCP 生产服务或云端团队仪表盘。

## Audit Boundary

This audit did not add product features, browser actions, scanner behavior, MCP tools, or deployment code. It only adds claim-boundary documentation.
