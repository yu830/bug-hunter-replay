# MCP Server

Bug Hunter Replay provides a local stdio MCP server so AI coding agents can call the existing validation pipeline on authorized local or owned apps.

It is not a hosted scanner, public crawler, security scanner, cloud service, deployment, or npm release. The MCP server runs as a local process and writes local report artifacts.

## Start Locally

From the repository root:

```bash
corepack pnpm mcp:server
```

The server communicates over stdio. It does not start an HTTP service.

An example client configuration is committed at:

```text
examples/mcp-config.json
```

Replace `<absolute-path-to-this-repo>` with the local checkout path. The example includes no secrets.

## Tools

### `bughunter_smoke`

Runs route smoke checks through the existing `runSmoke` path.

Input: `baseUrl`, `routes`, `slowThreshold`, `timeout`, optional `output`, and optional `allowRemoteOwned`.

Output: `reportJsonPath`, `issueSummary`, `skippedRoutes`, and `artifactPaths`.

### `bughunter_scan`

Runs bounded same-origin exploration through the existing `runBugHunter` path.

Input: `url`, `maxDepth`, `maxActions`, `sameOriginOnly`, `slowThreshold`, `timeout`, optional `output`, and optional `allowRemoteOwned`.

`sameOriginOnly: false` is refused in MCP mode.

Output: `reportJsonPath`, `issuesFound`, `actionsExecuted`, and `artifactPaths`.

### `bughunter_diff`

Compares two existing Bug Hunter Replay JSON reports offline. It does not launch a browser, crawl pages, make network requests, or update `reports/index.json`.

Input: `baselineReportJson`, `currentReportJson`, and optional `output`.

Output: `newIssues`, `resolvedIssues`, `persistentIssues`, `diffReportPath` when written, and optional `artifactPaths`.

### `bughunter_get_report`

Reads a local report JSON and returns a compact summary suitable for an agent.

Input: `reportJsonPath`.

Output: run metadata, aggregate summary, issue groups, limited visited page examples, artifact paths, and smoke summary when present.

The tool does not return screenshot bytes, trace contents, full raw events, full network arrays, or full action arrays.

## Safety

MCP-triggered browser tools refuse unsafe targets before browser launch.

Allowed by default:

- `localhost`
- `127.0.0.1`
- `::1`
- private IPv4 ranges: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`

Rejected by default:

- public remote hosts such as `https://example.com`
- unknown DNS names outside localhost/private-network
- non-HTTP(S) URLs

Remote owned targets require both:

```bash
BUGHUNTER_ALLOW_REMOTE_OWNED=1
```

and a tool input:

```json
{
  "allowRemoteOwned": true
}
```

Without both signals, public remote targets return a structured safety error.

MCP mode does not bypass existing safety logic:

- same-origin exploration stays enabled;
- destructive-action filters remain active;
- unknown forms are not submitted;
- password and file inputs are not interacted with;
- no arbitrary selectors, fill values, or action steps are exposed as MCP inputs.

Report and diff paths are constrained to the current workspace so MCP mode cannot be used as a broad local file reader.

## Local Validation

Useful checks:

```bash
corepack pnpm build
corepack pnpm test
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm dev -- diff examples/reports/diff-baseline-report.json examples/reports/sample-report.json --output reports/diff-check
```

The test suite includes MCP registry, safety refusal, diff, report summary, smoke, and scan-boundary coverage.
