# Report Viewer

The Report Viewer is a local-first interface for inspecting Bug Hunter Replay artifacts. It is a Vite-served static frontend that reads local repository files and user-selected JSON files in the browser.

It is not a hosted scanner, SaaS dashboard, upload service, agent tool server, deployment, or npm release.

## Start Locally

From the repository root:

```bash
corepack pnpm viewer
```

Open:

```text
http://127.0.0.1:4174/viewer/
```

Build the viewer bundle locally:

```bash
corepack pnpm viewer:build
```

## Data Sources

The viewer tries these sources in order:

1. `reports/index.json`. The repository commits a sanitized sample index for review, and local `run`, `scan`, or `smoke` commands update the same file in day-to-day use.
2. The committed sample report at `examples/reports/sample-report.json`.
3. User-selected local `report.json` files through the browser file picker.

It also loads committed sample diff artifacts and the repro spec for the currently selected report when that spec path is fetchable from the local browser context:

- `examples/reports/diff-report.json`
- `examples/reports/diff-report.md`
- `examples/reports/repro.spec.ts` for the committed sample report

Sample artifacts are explicitly samples. The committed `reports/index.json` points to those samples and does not prove a hosted service, public crawler, or production scan history.

## Viewer Surfaces

- Runs list: `runId`, mode, URL, timestamps, issue count, and executed actions.
- Issue dashboard: issue groups by type, severity filters, evidence paths, URL, message, metadata, and screenshot preview when resolvable.
- Action timeline: action id, type, label, selector, depth, status, skip reason, before/after URLs, and screenshot paths.
- Network panel: failed, HTTP error, and slow request rows with method, URL, status, duration, failure text, and resource type.
- Diff viewer: new, resolved, persistent issue groups and summary deltas from saved diff output.
- Repro panel: local Playwright command for the selected report's `reproSpecPath`, optional trace helper command when `tracePath` exists, and repro spec text only when that spec can be fetched locally.

## Local Boundary

The viewer:

- reads local repo files through the local Vite server;
- reads user-selected JSON files only in the browser;
- does not upload reports;
- does not call external services;
- does not crawl or scan targets;
- does not weaken the existing same-origin or destructive-action safety rules;
- does not provide agent-facing tools in this milestone.

## Privacy

Reports may include local URLs, route names, console messages, network paths, screenshots, trace paths, form labels, and other project data. Review and redact artifacts before sharing them outside the authorized project.
