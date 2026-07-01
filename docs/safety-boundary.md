# Safety Boundary

Bug Hunter Replay is a local-first Playwright CLI for authorized application
validation. It is designed for websites, demos, and local apps that the operator
owns or is explicitly authorized to test.

It is not a security scanner, exploit framework, login bypass tool, destructive
form submitter, file uploader, payment tester, or cross-domain crawler.

## Allowed Use

- Local demo sites.
- Owned static demo pages and AI app demos.
- Internal or staging apps where explicit testing permission exists.
- Bounded regression checks for UI/runtime/network signals.

## Disallowed Use

- Unauthorized scanning.
- Login or permission bypass.
- Destructive form submission.
- File upload.
- Payment, checkout, billing, refund, transfer, or subscription actions.
- Logout or account reset actions.
- External-origin crawling by default.
- External-origin action execution.

## Default URL Guardrails

- Same-origin exploration is enabled by default.
- External origins are skipped by default and are not executed by the integrated explorer.
- Only HTTP(S) URLs are eligible for exploration.
- `mailto:`, `tel:`, `javascript:`, `data:`, `blob:`, and other non-HTTP(S)
  URLs are skipped.
- Hash-only links are skipped to avoid same-document crawl loops.
- Invalid or empty URLs are skipped.

The URL guardrails are implemented in:

- `src/crawler/same_origin.ts`
- `src/crawler/url_filter.ts`

## Default Action Guardrails

The action filter skips risky actions before execution:

- `input[type=password]`
- `input[type=file]`
- `input[type=submit]`
- `button[type=submit]`
- default submit buttons inside forms
- unknown form submissions
- actions whose label, selector, `href`, form action, `aria-label`, `name`, or
  `id` contain destructive or financial keywords
- logout/sign out actions
- upload actions

The action guardrails are implemented in:

- `src/actions/safe_action_filter.ts`
- `src/core/safety.ts`

## Bounded Exploration

The crawler must enforce both limits:

- `--max-depth` limits BFS depth.
- `--max-actions` limits executed actions.

The bounded crawl helpers are implemented in:

- `src/crawler/bounded_bfs.ts`
- `src/core/explorer.ts`

## CLI Warning

The CLI prints a safety notice before a scan/run starts. Operators are expected
to stop if they do not own or have explicit authorization for the target.

## Evidence Privacy

Reports, screenshots, and Playwright traces may contain URLs, request paths,
console messages, page text, form labels, screenshots, and page snapshots from
the tested app. Redact sensitive details before sharing artifacts outside the
authorized project.

## Later-Phase Boundaries

This document covers the current safety defaults. Evidence capture and report
generation must not weaken these defaults. The existing best-effort
`repro.spec.ts` artifact is not expanded in the current safety/report phases;
smoke mode and diff mode remain later-phase work unless explicitly scoped in a
reviewed phase.
