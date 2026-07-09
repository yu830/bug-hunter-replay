# Bug Hunter Replay Usage Walkthrough

Scenario: I want to validate a local frontend demo and preserve evidence for review.

Target: the committed deterministic demo site started locally.

## 1. Install and build

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm exec playwright install chromium --only-shell
corepack pnpm build
```

## 2. Run tests and static checks

```bash
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm viewer:build
```

## 3. Generate committed-style sample reports

```bash
corepack pnpm sample-report
```

This refreshes deterministic sample report artifacts. Review diffs before committing any generated sample changes.

## 4. Start the demo site

```bash
corepack pnpm demo-site -- --port 4173
```

Keep this process running. Use a second terminal for the next commands. Stop it manually when finished.

## 5. Run bounded exploration

```bash
corepack pnpm dev -- run http://127.0.0.1:4173/ --max-depth 2 --max-actions 16 --slow-threshold 100 --no-trace
```

Expected behavior:

- the CLI prints a safety notice;
- the run stays same-origin;
- destructive-looking actions are skipped;
- the CLI prints the generated `report.json` path;
- `reports/index.json` is updated locally.

## 6. Run the `scan` alias

```bash
corepack pnpm dev -- scan http://127.0.0.1:4173/ --max-depth 1 --max-actions 2 --slow-threshold 100 --no-trace
```

`scan` uses the same implementation path as `run`. Keep limits small for a quick local check.

## 7. Run smoke checks

```bash
corepack pnpm dev -- smoke http://127.0.0.1:4173/ --routes /,/console-error,/page-error --slow-threshold 100 --no-trace
```

Smoke mode opens explicit routes and captures passive evidence. It does not click discovered actions.

## 8. Inspect report artifacts

Look under the generated `reports/<run-id>/` directory:

```text
report.json
report.md
report.html
repro.spec.ts
screenshots/
```

If trace collection was enabled, a `traces/trace.zip` file can also appear.

Review:

- `report.json` for machine-readable evidence;
- `report.md` for handoff notes;
- `report.html` for local visual review;
- screenshots for before/after evidence;
- `repro.spec.ts` for an editable Playwright reproduction.

## 9. Compare saved reports

```bash
corepack pnpm dev -- diff examples/reports/diff-baseline-report.json examples/reports/sample-report.json --output reports/diff-check
```

Expected output:

- console summary of new, resolved, and persistent issues;
- `reports/diff-check/diff-report.json`;
- `reports/diff-check/diff-report.md`.

Diff mode reads local JSON files only and does not open a browser.

## 10. Open the local Report Viewer

```bash
corepack pnpm viewer
```

Open:

```text
http://127.0.0.1:4174/viewer/
```

Use the viewer to inspect:

- runs list;
- issue groups;
- severity summary;
- action timeline;
- network summary;
- screenshot links when resolvable;
- repro spec command and fetchable repro text;
- diff summary.

The viewer is local-only. It reads saved artifacts and selected local files; it does not run scans or upload reports.

## 11. Interpret limitations

This walkthrough demonstrates:

- local Playwright validation;
- bounded same-origin exploration;
- destructive-action filtering;
- route smoke checks;
- saved report artifacts;
- offline report diffing;
- local Report Viewer usage.

It does not demonstrate:

- hosted scanning;
- public crawling;
- production security scanning;
- exploit testing;
- login bypass;
- cloud/team dashboard;
- online availability;
- Phase 1 MCP mode.

Use the tool only on authorized local or owned targets, and review artifacts before sharing them.
