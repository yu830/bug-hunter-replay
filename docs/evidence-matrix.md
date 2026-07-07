# Evidence Matrix

This matrix records which claims are supported by the current branch evidence. It is intentionally conservative and separates local implementation evidence from marketing claims.

Classification values:

- `supported by code and tests`: implemented and covered by automated tests or validation commands.
- `supported by code but not tested`: implemented, but direct automated test evidence is incomplete.
- `mock-only`: represented by deterministic fixtures or generated samples, not a live external capability.
- `planned`: documented as future work only.
- `unsupported`: not proven by current source, tests, docs, and artifacts.
- `contradicted`: contradicted by current implementation or documentation.
- `not inspectable`: cannot be verified from this repository state alone.

| Claim | Classification | Evidence file(s) | Notes |
|---|---|---|---|
| CLI `run` remains available. | supported by code and tests | `src/cli/index.ts`; `src/cli/commands/run.ts`; `tests/unit/run-command.test.ts`; `tests/integration/run-playwright.test.ts` | Existing command path remains implemented. |
| CLI `scan` remains available as a `run` alias. | supported by code but not tested | `src/cli/index.ts`; `tests/unit/cli.test.ts` | Help text covers `run\|scan`; direct alias execution should be added if this becomes a stronger compatibility claim. |
| CLI `smoke` remains available. | supported by code and tests | `src/cli/index.ts`; `src/commands/smoke.ts`; `tests/smoke.test.ts` | Smoke keeps route-navigation scope. |
| CLI `diff` remains available. | supported by code and tests | `src/cli/index.ts`; `src/commands/diff.ts`; `tests/diff.test.ts` | Offline file comparison only. |
| Report schema version exists. | supported by code and tests | `src/report/schema_core.ts`; `tests/unit/report-reader.test.ts`; `examples/reports/sample-report.json` | Current schema version is `1`. |
| Report issue groups exist. | supported by code and tests | `src/report/report_contract.ts`; `src/types/report.ts`; `tests/unit/report-reader.test.ts` | Optional report contract view. |
| Report action timeline exists. | supported by code and tests | `src/report/report_contract.ts`; `src/types/report.ts`; `tests/unit/report-viewer-model.test.ts` | Optional compact view plus full action model. |
| Report artifact paths exist. | supported by code and tests | `src/types/report.ts`; `src/report/run_index.ts`; `tests/unit/run-index.test.ts`; `examples/reports/sample-report.json` | Sample paths are repo-relative; runtime output paths can follow user-provided output roots. |
| Run summary fields are documented. | supported by code and tests | `docs/report-schema.md`; `src/types/report.ts`; `tests/unit/report-reader.test.ts` | Covers action, issue, and network counts. |
| `reports/index.json` exists as a sample run index. | supported by code and tests | `reports/index.json`; `tests/unit/report-viewer-model.test.ts` | Sanitized local sample; not a hosted history. |
| Run index writer records runId, mode, target/startUrl, startedAt, issuesFound, actionsExecuted, and artifact paths. | supported by code and tests | `src/report/run_index_core.ts`; `src/report/run_index.ts`; `tests/unit/run-index.test.ts` | Also records endedAt, actionsDiscovered, and networkEventsCaptured. |
| Run index update is tested. | supported by code and tests | `tests/unit/run-index.test.ts`; `tests/unit/run-command.test.ts`; `tests/smoke.test.ts` | Includes create and duplicate run replacement. |
| Viewer static build exists. | supported by code and tests | `viewer/index.html`; `src/report-viewer/main.ts`; `vite.viewer.config.ts`; `package.json` | `corepack pnpm viewer:build` is the validation command. |
| Viewer loads committed sample report. | supported by code and tests | `src/report-viewer/main.ts`; `tests/unit/report-viewer-model.test.ts`; `examples/reports/sample-report.json` | Browser-side fetch path is local. |
| Viewer loads committed run index. | supported by code and tests | `src/report-viewer/main.ts`; `tests/unit/report-viewer-model.test.ts`; `reports/index.json` | Uses `reports/index.json` first when present. |
| Viewer runs list. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts` | UI implementation plus model tests. |
| Viewer issue dashboard. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts` | Type and severity grouping. |
| Viewer action timeline. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts` | Includes skip reasons and screenshot references. |
| Viewer network summary. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts` | Failed, HTTP error, and slow request rows. |
| Viewer repro spec panel. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts`; `docs/report-viewer.md`; `examples/reports/repro.spec.ts` | Repro text is resolved from the selected report when fetchable; uploaded or non-fetchable reports show an unavailable message instead of reusing sample text. |
| Viewer diff panel. | supported by code and tests | `src/report-viewer/main.ts`; `src/report-viewer/model.ts`; `tests/unit/report-viewer-model.test.ts`; `examples/reports/diff-report.json` | Summary/list view, not a visual DOM diff. |
| Viewer uploads reports. | contradicted | `docs/report-viewer.md`; `src/report-viewer/main.ts` | It reads local files; no upload path exists. |
| Viewer runs scans. | contradicted | `docs/report-viewer.md`; `src/report-viewer/main.ts` | It only reads saved artifacts and selected JSON files. |
| MCP tool mode is part of this Report Viewer milestone. | planned | Not included in this Phase 1 PR after scope cleanup. | Keep for a future branch such as `codex/bughunter-phase2-mcp-tools`. |
| MCP implementation artifacts exist in this branch. | unsupported | Not present after scope cleanup. | Removed to keep PR #3 focused on Report Viewer and run index. |
| Hosted MCP gateway or team MCP service exists. | unsupported | Not present in source or docs. | No hosted or team service is claimed. |
| Hosted online scanner exists. | contradicted | `README.md`; `docs/limitations.md`; `docs/report-viewer.md` | No deployment claim. |
| Public crawler service exists. | contradicted | `docs/safety-boundary.md`; `src/crawler/*` | Authorized local/owned targets only. |
| Production security scanner exists. | contradicted | `README.md`; `docs/limitations.md`; `docs/safety-boundary.md` | Local validation toolkit only. |
| Login bypass, exploit testing, payment testing, or destructive action automation is implemented. | contradicted | `docs/safety-boundary.md`; `src/actions/safe_action_filter.ts`; tests | These are explicitly out of scope. |
| Cloud/team dashboard exists. | unsupported | No multi-user storage, auth, or hosted backend. | Local static viewer only. |
| npm package publication exists. | contradicted | `package.json`; `README.md`; `docs/limitations.md` | Package is private and no publication is claimed. |
| Online availability is verified. | not inspectable | No deployment URL or verified hosted run evidence in this branch. | Do not claim online page. |

## Current Safe Claim

Bug Hunter Replay currently supports a local CLI for authorized frontend validation, a local static Report Viewer for saved artifacts, a generated local run index, committed sample reports, schema/run-index validation, and offline diff viewing. It remains local-first and review-oriented.

## Claims To Avoid

Avoid claiming hosted scanning, public crawling, production security scanning, login bypass, exploit testing, cloud/team dashboards, online availability, npm publication, MCP tool mode in Phase 1, or MCP production service behavior.
