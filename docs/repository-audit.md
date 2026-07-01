# Repository Audit

> Final acceptance note: this document was originally produced on the early
> `origin/codex/bug-hunter-phase-1` audit branch, where the local checkout had no
> GitHub remote and only `.git/` existed. Phase 2 through the final acceptance
> remediation were later based on the real GitHub repository lineage from
> `origin/main`. This file is carried into the final delivery branch so the
> Phase 1 audit remains part of the reviewable artifact set without pretending
> Phase 1 is a linear ancestor of Phase 2.

Audit date: 2026-07-01  
Phase report target: `docs/progress/2026-06-30-phase-1.md`  
Branch: `codex/bug-hunter-phase-1`

## Verified Repository State

- The repository initially contained only `.git/`.
- No committed files were present before Phase 1 work.
- `git status --short` returned no file changes before edits.
- `git branch --show-current` returned `master` before the Phase 1 branch was
  created.
- `git remote -v` returned no configured remote.
- After branch setup, the working branch is `codex/bug-hunter-phase-1`.

## Existing Directory Structure Before Phase 1

```text
Bug Hunter Replay/
└── .git/
```

No README, package manifest, source files, tests, docs, examples, screenshots,
or report samples existed in the checkout.

## Package Manager And Scripts

Verified before Phase 1:

- No package manager files existed.
- No `package.json`, npm scripts, lockfile, or TypeScript config existed.
- Node.js and npm were available locally.

Added in Phase 1:

- Package manager: npm.
- Manifest: `package.json`.
- Lockfile: `package-lock.json`.
- Test config: `vitest.config.ts`.
- Scripts:
  - `npm run cli -- --help`
  - `npm run cli -- scan http://127.0.0.1:4173 --out reports/demo-run`
  - `npm run demo -- --port 4173`
  - `npm run build`
  - `npm test`
  - `npm run check`

## Existing Functionality

Verified before Phase 1:

- No CLI implementation existed.
- No crawler, Playwright integration, capture layer, report generator, or diff
  command existed.
- No demo site existed.
- No tests existed.

Added in Phase 1:

- Minimal TypeScript CLI startup path in `src/cli.ts`.
- `scan` preview command that validates a URL and writes a Phase 1 readiness
  note.
- Local static demo site in `examples/demo-site/`.
- Minimal Vitest coverage for CLI help and scan preview behavior.
- `npm audit` reports `found 0 vulnerabilities` after upgrading Vitest within
  the Phase 1 test scaffold.

## Current Gaps

The following are not implemented in Phase 1 and must not be described as
completed functionality:

- Playwright browser automation.
- Bounded BFS crawling.
- Same-origin URL filtering and allow/deny filtering.
- Safe action discovery and dangerous-action filtering.
- Console, page, network, HTTP, and slow-request capture.
- Screenshot evidence capture.
- Full JSON, Markdown, and HTML report generation.
- `repro.spec.ts` generation.
- Smoke mode.
- Run diff mode.
- GitHub push or pull request creation.

## Risks

- The local repository has no GitHub remote, so Phase 1 push is blocked until a
  repository URL is provided or a new repository is explicitly approved.
- Because the checkout was empty, Phase 1 establishes the initial project
  scaffold rather than preserving existing source code.
- The current CLI writes only a Phase 1 readiness note; later phases must replace
  that preview with real Playwright-backed evidence generation.

## GitHub Remote Status

`git remote -v` produced no output. No GitHub remote is configured.

Phase 1 can be committed locally. Push must remain blocked with the status:

```text
blocked: no GitHub remote configured
```

## Fact Versus Plan

Verified facts:

- The repository was empty except for `.git/`.
- No remote was configured.
- npm, Node.js, TypeScript, and Vitest are now used for the Phase 1 scaffold.
- The demo site is local-only and static.

Later-phase plan:

- Add Playwright crawling and safety controls in Phase 2.
- Add evidence capture and full reports in Phase 3.
- Add repro spec and smoke mode in Phase 4.
- Add diff mode and portfolio polish in Phase 5.
