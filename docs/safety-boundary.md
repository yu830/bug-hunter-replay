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

The CLI prints a safety notice before a scan, run, or smoke check starts.
Operators are expected to stop if they do not own or have explicit authorization
for the target. Diff mode reads existing local report files only and does not
open a browser, crawl, execute actions, or make network requests.

## MCP Tool Boundary

MCP mode is a local stdio tool server for coding agents. It is not a hosted
scanner and does not start an HTTP service.

MCP-triggered browser tools reject unsafe targets before browser launch.

Allowed by default:

- `localhost`
- `127.0.0.1`
- `::1`
- private IPv4 ranges: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`

Rejected by default:

- public remote hosts such as `https://example.com`
- unknown DNS names outside localhost/private-network
- non-HTTP(S) URLs

Owned remote targets require both an environment variable and an explicit tool
input:

```bash
BUGHUNTER_ALLOW_REMOTE_OWNED=1
```

```json
{
  "allowRemoteOwned": true
}
```

MCP scan mode does not permit agent-triggered `sameOriginOnly: false`. It keeps
same-origin exploration enabled, keeps destructive-action filters active, does
not submit unknown forms, and does not interact with password or file inputs.

MCP report/diff file paths are constrained to the current workspace so the MCP
server cannot be used as a broad local file reader.

## Repro And Smoke Boundaries

- `repro.spec.ts` is generated from an authorized local run and should only be
  executed against the same authorized target state.
- Generated repro specs are editable Playwright Test files for supported
  captured signals, not exploit scripts.
- Smoke mode opens explicit same-origin routes and captures passive browser,
  page, network, HTTP, slow-request, and screenshot evidence.
- Smoke mode does not click discovered page actions, submit forms, upload files,
  bypass login, or execute cross-origin routes by default.
- The integrated explorer never executes cross-origin navigation. Cross-origin
  links and routes are recorded as skipped evidence rather than followed.
- Cross-origin smoke routes are skipped and recorded in the smoke summary.

## Evidence Privacy

Reports, screenshots, and Playwright traces may contain URLs, request paths,
console messages, page text, form labels, screenshots, and page snapshots from
the tested app. Redact sensitive details before sharing artifacts outside the
authorized project.

Diff reports may repeat issue messages, URLs, route names, and summary metadata
from the compared JSON reports. Treat diff artifacts with the same privacy rules
as run and smoke reports.

## Later-Phase Boundaries

This document covers the current safety defaults. Evidence capture, report
generation, repro specs, and smoke mode must not weaken these defaults. Diff
mode is limited to offline report comparison. Automated baselining, CI gating,
hosted portfolio pages, and deployment polish are outside this safety boundary
unless explicitly scoped in a reviewed phase.
