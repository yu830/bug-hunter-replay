# Bug Hunter Replay Interview Notes

## 30-second explanation

Bug Hunter Replay is a local-first Playwright toolkit for validating authorized frontend demos. It runs bounded same-origin scans, route smoke checks, and offline report diffs, then writes JSON, Markdown, HTML, screenshot, optional trace, and repro-spec artifacts. Phase 1 also adds a saved-run index and local Report Viewer for inspecting saved reports.

## 2-minute explanation

The project is designed for fast frontend demos, including AI-generated apps that can break in browser-specific ways. It uses Playwright locally to capture evidence such as console errors, page errors, failed requests, HTTP 4xx/5xx responses, slow requests, blank pages, screenshots, traces, and generated repro specs.

The CLI has three main modes: `run`/`scan` for bounded same-origin exploration, `smoke` for explicit route checks without clicking discovered actions, and `diff` for offline comparison of saved JSON reports. Reports are local artifacts. The Report Viewer is a local Vite app that reads `reports/index.json`, committed samples, and selected local JSON files.

The important boundary is that this is not a hosted scanner, public crawler, production security scanner, exploit tester, login bypass tool, cloud dashboard, or MCP mode in Phase 1.

## Architecture explanation

Main pieces:

- CLI: parses `run`, `scan`, `smoke`, and `diff`.
- Playwright browser layer: opens local/authorized targets.
- Bounded crawler: applies `maxDepth`, `maxActions`, and same-origin limits.
- Safety filter: skips destructive-looking actions, password inputs, file inputs, submit buttons, external origins, and risky URL schemes.
- Capture layer: records console/page/network evidence and screenshots.
- Analyzer: normalizes issues such as console errors, page errors, failed requests, HTTP errors, slow requests, and blank pages.
- Report writers: write `report.json`, `report.md`, `report.html`, and `repro.spec.ts`.
- Run index: updates `reports/index.json` for browser-backed `run`, `scan`, and `smoke`.
- Diff mode: compares existing local report JSON files offline.
- Report Viewer: local static frontend for saved artifacts.

## Command explanation

### `run` / `scan`

Use for bounded same-origin exploration of an authorized target.

What it proves:

- Playwright can explore local pages within explicit limits;
- safety filters skip risky actions;
- evidence and reports are generated locally.

What it does not prove:

- public crawling;
- security scanning;
- exploit testing;
- login bypass.

### `smoke`

Use for quick explicit-route checks.

What it proves:

- selected routes open locally;
- passive browser/page/network evidence is captured;
- route status is summarized.

What it does not prove:

- action flow coverage;
- authenticated workflow coverage;
- destructive form testing.

### `diff`

Use to compare two saved `report.json` files.

What it proves:

- report schema reading works;
- issues can be grouped into new, resolved, and persistent sets.

What it does not prove:

- a new browser run happened;
- screenshots or traces were re-opened;
- the target is currently available.

## Report Viewer explanation

The Report Viewer is a local Vite-served static frontend. It can show:

- runs list;
- issue dashboard;
- action timeline;
- network summary;
- artifact references;
- repro spec command and fetchable repro text;
- diff summary and issue lists.

It reads local files. It does not upload reports, run scans, crawl targets, call external APIs, or provide a cloud/team dashboard.

## Safety explanation

Bug Hunter Replay is for authorized local or owned targets only.

Safety defaults:

- same-origin exploration by default;
- cross-origin navigation skipped by integrated explorer;
- non-HTTP(S) URLs skipped;
- hash-only links skipped;
- destructive keywords skipped;
- password/file/submit inputs skipped;
- unknown form submissions skipped;
- bounded `maxDepth` and `maxActions`.

It is not a production security scanner. It captures frontend runtime evidence and local reports for developer review.

## Artifact explanation

Generated run artifacts can include:

- `report.json`: machine-readable report;
- `report.md`: Markdown summary;
- `report.html`: local HTML report;
- `repro.spec.ts`: editable Playwright spec;
- `screenshots/`: local screenshots;
- `traces/trace.zip`: optional Playwright trace;
- `reports/index.json`: local run registry.

Reports may contain project-specific URLs, route names, console messages, request paths, page text, and screenshots. Review before sharing.

## Limitations

- No hosted scanner.
- No public crawler.
- No production security scanner.
- No exploit testing.
- No login bypass.
- No cloud/team dashboard.
- No online availability claim.
- No Phase 1 MCP mode.
- Not a substitute for human review.

## Likely interviewer questions and honest answers

### Is this a security scanner?

No. It is a local frontend validation and evidence toolkit. It captures browser/runtime/network issues but does not claim vulnerability verification or exploit testing.

### Can it crawl public websites?

It should be used only on authorized local or owned targets. Same-origin and destructive-action guardrails are part of the design.

### What does the Report Viewer do?

It reads saved local artifacts and sample reports so a developer can inspect runs, issues, actions, network rows, repro commands, and diffs. It does not run scans.

### What does `diff` prove?

It proves offline comparison of saved report JSON files. It does not prove a fresh browser run or current target availability.

### Why generate `repro.spec.ts`?

The repro spec gives developers an editable Playwright starting point for captured signals. It is not an exploit script and should only be run against authorized targets.

### Can it test login flows?

Not as a Phase 1 safe claim. It does not bypass login or handle credentials. Authenticated workflows would need a carefully scoped future phase.

### What would you build next?

Future work could add stronger CI recipes, more report schema compatibility tests, safer authenticated-session support if explicitly scoped, richer viewer filtering, and a separate MCP phase only after external stdio behavior is validated.
