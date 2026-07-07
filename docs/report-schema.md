# Report Schema

Bug Hunter Replay treats `report.json` as the machine-readable source of truth for local validation runs. The runtime types live in `src/types/report.ts`; the shared reader and validator live in `src/report/schema.ts`; the generated run registry lives in `src/report/run_index.ts`.

This document describes the current local contract. It is not a public hosted API, SaaS scanner API, or npm package contract.

## Schema Version

Current schema version: `1`.

Newly generated reports include:

```json
{
  "schemaVersion": 1
}
```

Older committed reports may omit `schemaVersion`. The reader treats a missing version as legacy version `1` so existing sample reports and saved local artifacts remain readable.

If a future report format needs breaking changes, add a new schema version and keep a migration or compatibility note before changing the reader behavior. Do not silently reinterpret older report fields.

## JSON Report Contract

Required core fields for the current reader:

- `runId`: run directory identifier.
- `mode`: optional report mode, currently `scan` or `smoke`.
- `startUrl`: URL supplied to `run`, `scan`, or `smoke`.
- `startedAt` / `endedAt`: ISO timestamps for the validation run.
- `summary`: aggregate counts for discovered actions, executed actions, issues found, and captured network events.
- `issueGroups`: optional generated grouping by issue type, count, highest severity, issue ids, and severity counts.
- `actionTimeline`: optional generated compact timeline with action id, index, type, label, status, URL transition, screenshot references, skip reason, and error message.
- `visitedPages`: URLs reached or checked during the run.
- `actions`: action timeline. In smoke mode this records route navigation actions only.
- `issues`: normalized issue list.
- `artifacts`: report paths for JSON, Markdown, HTML, repro spec, optional trace, and screenshots.

The reader intentionally validates the fields needed by current report consumers without requiring every possible TypeScript field. That preserves compatibility with older local reports that predate `schemaVersion` or optional report sections.

## Issue Contract

Each issue must include:

- `type`: one of `console_error`, `page_error`, `request_failed`, `http_4xx`, `http_5xx`, `action_failed`, `slow_request`, or `blank_page`.
- `severity`: one of `info`, `warning`, `error`, or `critical`.
- `title`: short issue title.
- `message`: captured signal or summary.
- `url`: associated URL.

Optional issue fields include `id`, `dedupeKey`, `stepId`, `actionPath`, `screenshot`, `timestamp`, and issue-specific `metadata`.

## Smoke Summary

Smoke reports include a `smoke` object with:

- `routes`: per-route status, URL, optional HTTP status, skip reason, screenshot, and issue count.
- `routesChecked`, `routesPassed`, `routesFailed`, `routesSkipped`: explicit route totals.
- `passed`, `failed`, `skipped`: backward-compatible aliases.
- `issueCount`: total issues associated with the smoke run.

Smoke mode does not click discovered page actions and does not bypass login or cross origin by default.

## Run Index

`run`, `scan`, and `smoke` maintain a generated local run index at:

```text
reports/index.json
```

The index is a generated runtime artifact for day-to-day runs. The repository also commits a sanitized sample `reports/index.json` that points to committed sample reports so the local Report Viewer works from a clean checkout. Tests use temporary output directories for writer behavior.

Current index shape:

```ts
{
  schemaVersion: 1,
  updatedAt: string,
  runs: Array<{
    runId: string,
    mode: 'run' | 'scan' | 'smoke',
    target: string,
    startUrl: string,
    startedAt: string,
    endedAt: string,
    issuesFound: number,
    actionsDiscovered: number,
    actionsExecuted: number,
    networkEventsCaptured: number,
    artifactPaths: {
      reportJsonPath: string,
      reportMarkdownPath: string,
      reportHtmlPath: string,
      reproSpecPath: string,
      tracePath?: string
    },
    reportJsonPath: string,
    reportMarkdownPath: string,
    reportHtmlPath: string,
    reproSpecPath: string,
    tracePath?: string
  }>
}
```

When a run writes the same `runId` again, the index replaces the old entry instead of appending duplicates.

`diff` does not update `reports/index.json` because it compares existing report files offline and does not perform a browser validation run.

## Consumers

- Markdown and HTML renderers read the in-memory `BugHunterReport` produced by run or smoke.
- Repro spec generation consumes the same report object and writes `repro.spec.ts`.
- Diff mode reads two saved `report.json` files through the shared schema reader and compares normalized issue keys.
- The local Report Viewer reads `reports/index.json` first when present, falls back to committed sample reports, and uses the browser-safe parser in `src/report/schema_core.ts` for selected local JSON files.

## Privacy

Reports and indexes may contain local URLs, route names, console messages, network paths, screenshots, and trace paths. Review and redact artifacts before sharing outside the authorized project.
