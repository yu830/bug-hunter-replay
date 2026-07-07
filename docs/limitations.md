# Limitations

Bug Hunter Replay is a local-first validation toolkit for authorized frontend debugging. It is not a hosted scanner, public crawler, vulnerability scanner, exploit tool, production monitoring platform, or SaaS dashboard.

## Implemented Locally

- CLI `run` / `scan` for bounded same-origin exploration.
- CLI `smoke` for explicit local route checks without discovered action clicks.
- CLI `diff` for offline comparison of saved JSON reports.
- JSON, Markdown, HTML, screenshot, optional trace, repro spec, diff, and run index artifacts.
- Local Vite Report Viewer for committed samples, local run indexes, selected report JSON files, selected diff JSON files, and repo-local repro spec display.

## Not Implemented

- Hosted online scanner or cloud crawling service.
- Public URL crawling by default.
- Login bypass, credential handling, payment testing, file upload testing, account mutation testing, or destructive workflow execution.
- Production uptime monitoring or alerting.
- Security vulnerability verification or exploit generation.
- Multi-tenant storage, team dashboards, user accounts, or cloud synchronization.
- npm package publication.
- MCP tool mode in this Report Viewer milestone. Agent-facing tools are planned for a later phase.

## Safety Boundary

Use the tool only on apps you own or have explicit permission to test. Same-origin exploration and destructive-action refusal are part of the product boundary. The local Report Viewer reads local artifacts and selected browser files; it does not run scans, upload reports, call external APIs, or weaken CLI safety filters.

## Artifact Privacy

Reports may include URLs, route names, console messages, network paths, screenshots, optional traces, form labels, and other project-specific details. Review artifacts before sharing them outside the authorized project.
