# Bug Hunter Replay

Bug Hunter Replay is a local-first CLI scaffold for validating authorized AI
apps, generated websites, and portfolio demos through repeatable regression
checks.

This repository is currently in Phase 1: repository audit, README, demo site,
and CLI startup confirmation. Bounded Playwright crawling, safe action
filtering, evidence capture, full reports, smoke mode, and diff mode are later
phase work.

## Safety Boundary

This tool is intended for authorized local or owned web applications only.

Use it only with websites, demos, and local applications that you own or are
explicitly authorized to test. Do not use it for unauthorized scanning, login or
permission bypass, destructive form submission, file upload, payment actions,
logout actions, or external-target crawling.

## Requirements

- Node.js 22 or newer
- npm 10 or newer

The current Phase 1 package manager is npm.

## Install

```bash
npm install
```

## Start The Demo Site

Run the local demo target:

```bash
npm run demo -- --port 4173
```

Open `http://127.0.0.1:4173` in a browser. The demo is a lightweight static site
with safe, non-destructive interactions for later Playwright validation work.

## CLI Quick Start

Print the CLI help:

```bash
npm run cli -- --help
```

Run the Phase 1 scan preview against the local demo site:

```bash
npm run cli -- scan http://127.0.0.1:4173 --out reports/demo-run
```

This command validates the CLI startup path and writes:

```text
reports/demo-run/phase-1-run.md
```

The generated file is a Phase 1 readiness note, not a full crawl or evidence
report.

## Build And Test

```bash
npm run build
npm test
```

Or run both:

```bash
npm run check
```

## Current Project Structure

```text
src/cli.ts                  Phase 1 CLI startup and scan preview
examples/demo-site/         Local static demo target
tests/cli.test.ts           Minimal Phase 1 CLI tests
docs/repository-audit.md    Repository audit and gap analysis
docs/progress/              Phase progress reports
```

## Roadmap

- Phase 2: bounded BFS crawl, same-origin URL filtering, and safe action filter.
- Phase 3: console/page/network/HTTP/slow-request capture, screenshots, and
  JSON/Markdown/HTML reports.
- Phase 4: `repro.spec.ts` generation and smoke test mode.
- Phase 5: run diff mode, architecture docs, report format docs, and portfolio
  evidence polish.

Roadmap items are not implemented in Phase 1.
