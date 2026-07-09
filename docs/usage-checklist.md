# Bug Hunter Replay Usage Checklist

## Setup checklist

- Confirm Node.js 20 or newer.
- Run `corepack pnpm install --frozen-lockfile`.
- Install Playwright Chromium shell if needed: `corepack pnpm exec playwright install chromium --only-shell`.
- Run `corepack pnpm build`.
- Run `corepack pnpm test`.
- Run `corepack pnpm lint`.
- Run `corepack pnpm typecheck`.
- Run `corepack pnpm viewer:build`.
- Run `corepack pnpm sample-report`.

## First-use checklist

- Start the local demo site with `corepack pnpm demo-site -- --port 4173`.
- Run a bounded `run` or `scan` against `http://127.0.0.1:4173/`.
- Keep `--max-depth` and `--max-actions` bounded.
- Use `--no-trace` for lightweight public-review artifacts.
- Run `smoke` for explicit routes.
- Inspect the generated `report.json`, `report.md`, `report.html`, screenshots, and `repro.spec.ts`.
- Run `diff` against two saved JSON reports.
- Open the Report Viewer with `corepack pnpm viewer`.
- Stop local server processes when finished.

## Safety checklist

- Use only authorized local or owned targets.
- Do not run against public third-party targets.
- Do not attempt login bypass, exploit testing, payment flows, file uploads, or destructive workflows.
- Review reports, screenshots, traces, and repro specs before sharing.
- Do not commit private runtime reports.
- Do not include local personal paths, secrets, emails, phone numbers, private test targets, or machine-specific details in public docs or samples.
- Do not claim hosted scanning, online availability, cloud dashboard, production security scanning, or Phase 1 MCP mode.

## Report Viewer checklist

- Build with `corepack pnpm viewer:build`.
- Start with `corepack pnpm viewer`.
- Open `http://127.0.0.1:4174/viewer/`.
- Confirm `reports/index.json` or committed samples load.
- Inspect issue groups, action timeline, network rows, screenshot links, repro panel, and diff panel.
- Remember that the viewer reads saved artifacts only and does not run scans.

## Review checklist before PR

- Run `corepack pnpm install --frozen-lockfile`.
- Run `corepack pnpm build`.
- Run `corepack pnpm test`.
- Run `corepack pnpm lint`.
- Run `corepack pnpm typecheck`.
- Run `corepack pnpm viewer:build`.
- Run `corepack pnpm sample-report`.
- Run `git diff --check`.
- Run a leak scan on changed docs, sample reports, run index, viewer output, and generated artifacts.
- Update claim audit and evidence matrix if claims change.
