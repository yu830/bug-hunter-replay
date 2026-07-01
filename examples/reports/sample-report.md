# Bug Hunter Replay Report

Run ID: 2026-07-01_085656_127-0-0-1
Start URL: http://127.0.0.1:54504/
Started: 2026-07-01T08:56:56.083Z
Ended: 2026-07-01T08:57:11.475Z

## Summary

- Actions discovered: 21
- Actions executed: 16
- Issues found: 10
- Network events captured: 30
- Visited pages: 8
- Screenshots: 33

## Visited Pages

- http://127.0.0.1:54504/
- http://127.0.0.1:54504/console-error
- http://127.0.0.1:54504/page-error
- http://127.0.0.1:54504/network-error
- http://127.0.0.1:54504/server-error-page
- http://127.0.0.1:54504/slow-api-page
- http://127.0.0.1:54504/blank
- http://127.0.0.1:54504/form

## Issues

### issue-1: Console error

- Type: console_error
- Severity: warning
- URL: http://127.0.0.1:54504/
- Message: demo console error
- Timestamp: 2026-07-01T08:57:03.525Z
- Step: action-10
- Action path: Trigger console error

![Issue screenshot](screenshots/step-008-after.png)

### issue-2: Page error

- Type: page_error
- Severity: critical
- URL: http://127.0.0.1:54504/
- Message: demo page error
- Timestamp: 2026-07-01T08:57:04.405Z
- Step: action-11
- Action path: Trigger page error

![Issue screenshot](screenshots/step-009-after.png)

### issue-3: Console error

- Type: console_error
- Severity: warning
- URL: http://127.0.0.1:54504/
- Message: Failed to load resource: net::ERR_EMPTY_RESPONSE
- Timestamp: 2026-07-01T08:57:05.320Z
- Step: action-12
- Action path: Trigger network error

![Issue screenshot](screenshots/step-010-after.png)

### issue-4: Console error

- Type: console_error
- Severity: warning
- URL: http://127.0.0.1:54504/
- Message: Failed to load resource: the server responded with a status of 500 (Internal Server Error)
- Timestamp: 2026-07-01T08:57:06.185Z
- Step: action-13
- Action path: Trigger server error

![Issue screenshot](screenshots/step-011-after.png)

### issue-5: Console error

- Type: console_error
- Severity: warning
- URL: http://127.0.0.1:54504/
- Message: demo email filled
- Timestamp: 2026-07-01T08:57:07.864Z
- Step: action-15
- Action path: Email

![Issue screenshot](screenshots/step-013-after.png)

### issue-6: Console error

- Type: console_error
- Severity: warning
- URL: http://127.0.0.1:54504/
- Message: demo plan selected
- Timestamp: 2026-07-01T08:57:08.694Z
- Step: action-16
- Action path: Plan

![Issue screenshot](screenshots/step-014-after.png)

### issue-7: Request failed

- Type: request_failed
- Severity: error
- URL: http://127.0.0.1:54504/network-fail
- Message: net::ERR_EMPTY_RESPONSE
- Timestamp: 2026-07-01T08:57:05.320Z
- Step: action-12
- Action path: Trigger network error

![Issue screenshot](screenshots/step-010-after.png)

### issue-8: HTTP 500

- Type: http_5xx
- Severity: error
- URL: http://127.0.0.1:54504/server-error
- Message: Internal Server Error
- Timestamp: 2026-07-01T08:57:06.185Z
- Step: action-13
- Action path: Trigger server error

![Issue screenshot](screenshots/step-011-after.png)

### issue-9: Slow request

- Type: slow_request
- Severity: warning
- URL: http://127.0.0.1:54504/slow-api
- Message: Slow request: 166ms
- Timestamp: 2026-07-01T08:57:07.206Z
- Step: action-14
- Action path: Trigger slow API

![Issue screenshot](screenshots/step-012-after.png)

### issue-10: Blank page

- Type: blank_page
- Severity: error
- URL: http://127.0.0.1:54504/
- Message: Blank page detected
- Timestamp: 2026-07-01T08:57:10.922Z
- Step: action-19
- Action path: Trigger blank page

![Issue screenshot](screenshots/step-016-after.png)

## Action Timeline

| ID | Type | Label | Status | URL Before |
| --- | --- | --- | --- | --- |
| action-1 | goto | Same section | skipped | http://127.0.0.1:54504/ |
| action-2 | goto | External demo target | skipped | http://127.0.0.1:54504/ |
| action-3 | goto | Console error page | passed | http://127.0.0.1:54504/ |
| action-4 | goto | Page error page | passed | http://127.0.0.1:54504/ |
| action-5 | goto | Network error page | passed | http://127.0.0.1:54504/ |
| action-6 | goto | Server error page | passed | http://127.0.0.1:54504/ |
| action-7 | goto | Slow API page | passed | http://127.0.0.1:54504/ |
| action-8 | goto | Blank route | passed | http://127.0.0.1:54504/ |
| action-9 | goto | Form page | passed | http://127.0.0.1:54504/ |
| action-10 | click | Trigger console error | passed | http://127.0.0.1:54504/ |
| action-11 | click | Trigger page error | passed | http://127.0.0.1:54504/ |
| action-12 | click | Trigger network error | passed | http://127.0.0.1:54504/ |
| action-13 | click | Trigger server error | passed | http://127.0.0.1:54504/ |
| action-14 | click | Trigger slow API | passed | http://127.0.0.1:54504/ |
| action-15 | fill | Email | passed | http://127.0.0.1:54504/ |
| action-16 | select | Plan | passed | http://127.0.0.1:54504/ |
| action-17 | fill | Message | passed | http://127.0.0.1:54504/ |
| action-18 | click | Safe form submit | skipped | http://127.0.0.1:54504/ |
| action-19 | click | Trigger blank page | passed | http://127.0.0.1:54504/ |
| action-20 | click | Trigger console error | skipped | http://127.0.0.1:54504/console-error |
| action-21 | goto | Back home | skipped | http://127.0.0.1:54504/console-error |

## Network Problems

| URL | Method | Type | Status | Duration (ms) |
| --- | --- | --- | --- | --- |
| http://127.0.0.1:54504/network-fail | GET | fetch | net::ERR_EMPTY_RESPONSE | 8 |
| http://127.0.0.1:54504/server-error | GET | fetch | 500 | 11 |
| http://127.0.0.1:54504/slow-api | GET | fetch | 200 | 166 |

## Screenshots

- screenshots/initial.png
- screenshots/step-001-before.png
- screenshots/step-001-after.png
- screenshots/step-002-before.png
- screenshots/step-002-after.png
- screenshots/step-003-before.png
- screenshots/step-003-after.png
- screenshots/step-004-before.png
- screenshots/step-004-after.png
- screenshots/step-005-before.png
- screenshots/step-005-after.png
- screenshots/step-006-before.png
- screenshots/step-006-after.png
- screenshots/step-007-before.png
- screenshots/step-007-after.png
- screenshots/step-008-before.png
- screenshots/step-008-after.png
- screenshots/step-009-before.png
- screenshots/step-009-after.png
- screenshots/step-010-before.png
- screenshots/step-010-after.png
- screenshots/step-011-before.png
- screenshots/step-011-after.png
- screenshots/step-012-before.png
- screenshots/step-012-after.png
- screenshots/step-013-before.png
- screenshots/step-013-after.png
- screenshots/step-014-before.png
- screenshots/step-014-after.png
- screenshots/step-015-before.png
- screenshots/step-015-after.png
- screenshots/step-016-before.png
- screenshots/step-016-after.png

## Report Artifacts

- JSON: examples/reports/sample-report.json
- Markdown: examples/reports/sample-report.md
- HTML: examples/reports/sample-report.html
- Repro spec: reports/2026-07-01_085656_127-0-0-1/repro.spec.ts

## Reproduction

Best-effort Playwright repro artifact from the existing generator. Phase 3 does not expand repro or smoke behavior.

```bash
npx playwright test reports/2026-07-01_085656_127-0-0-1/repro.spec.ts
```

## Config

- maxDepth: 2
- maxActions: 16
- timeout: 5000
- slowThreshold: 100
- output: examples/reports/.generated-source
- headful: false
- sameOriginOnly: true
- trace: false
