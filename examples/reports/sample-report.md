# Bug Hunter Replay Report

Run ID: 2026-07-01_153548_127-0-0-1
Mode: scan
Start URL: http://127.0.0.1:4176/
Started: 2026-07-01T15:35:48.406Z
Ended: 2026-07-01T15:36:10.643Z

## Summary

- Actions discovered: 21
- Actions executed: 16
- Issues found: 11
- Network events captured: 30
- Visited pages: 8
- Screenshots: 33

## Visited Pages

- http://127.0.0.1:4176/
- http://127.0.0.1:4176/console-error
- http://127.0.0.1:4176/page-error
- http://127.0.0.1:4176/network-error
- http://127.0.0.1:4176/server-error-page
- http://127.0.0.1:4176/slow-api-page
- http://127.0.0.1:4176/blank
- http://127.0.0.1:4176/form

## Issues

### issue-1: Console error

- Type: console_error
- Severity: warning
- URL: http://127.0.0.1:4176/
- Message: demo console error
- Timestamp: 2026-07-01T15:36:02.141Z
- Step: action-10
- Action path: Trigger console error

![Issue screenshot](screenshots/step-008-after.png)

### issue-2: Page error

- Type: page_error
- Severity: critical
- URL: http://127.0.0.1:4176/
- Message: demo page error
- Timestamp: 2026-07-01T15:36:03.062Z
- Step: action-11
- Action path: Trigger page error

![Issue screenshot](screenshots/step-009-after.png)

### issue-3: Console error

- Type: console_error
- Severity: warning
- URL: http://127.0.0.1:4176/
- Message: Failed to load resource: net::ERR_EMPTY_RESPONSE
- Timestamp: 2026-07-01T15:36:04.129Z
- Step: action-12
- Action path: Trigger network error

![Issue screenshot](screenshots/step-010-after.png)

### issue-4: Console error

- Type: console_error
- Severity: warning
- URL: http://127.0.0.1:4176/
- Message: Failed to load resource: the server responded with a status of 500 (Internal Server Error)
- Timestamp: 2026-07-01T15:36:05.063Z
- Step: action-13
- Action path: Trigger server error

![Issue screenshot](screenshots/step-011-after.png)

### issue-5: Console error

- Type: console_error
- Severity: warning
- URL: http://127.0.0.1:4176/
- Message: demo email filled
- Timestamp: 2026-07-01T15:36:06.754Z
- Step: action-15
- Action path: Email

![Issue screenshot](screenshots/step-013-after.png)

### issue-6: Console error

- Type: console_error
- Severity: warning
- URL: http://127.0.0.1:4176/
- Message: demo plan selected
- Timestamp: 2026-07-01T15:36:07.646Z
- Step: action-16
- Action path: Plan

![Issue screenshot](screenshots/step-014-after.png)

### issue-7: Slow request

- Type: slow_request
- Severity: warning
- URL: http://127.0.0.1:4176/
- Message: Slow request: 3995ms
- Timestamp: 2026-07-01T15:35:53.980Z

### issue-8: Request failed

- Type: request_failed
- Severity: error
- URL: http://127.0.0.1:4176/network-fail
- Message: net::ERR_EMPTY_RESPONSE
- Timestamp: 2026-07-01T15:36:04.129Z
- Step: action-12
- Action path: Trigger network error

![Issue screenshot](screenshots/step-010-after.png)

### issue-9: HTTP 500

- Type: http_5xx
- Severity: error
- URL: http://127.0.0.1:4176/server-error
- Message: Internal Server Error
- Timestamp: 2026-07-01T15:36:05.063Z
- Step: action-13
- Action path: Trigger server error

![Issue screenshot](screenshots/step-011-after.png)

### issue-10: Slow request

- Type: slow_request
- Severity: warning
- URL: http://127.0.0.1:4176/slow-api
- Message: Slow request: 167ms
- Timestamp: 2026-07-01T15:36:06.085Z
- Step: action-14
- Action path: Trigger slow API

![Issue screenshot](screenshots/step-012-after.png)

### issue-11: Blank page

- Type: blank_page
- Severity: error
- URL: http://127.0.0.1:4176/
- Message: Blank page detected
- Timestamp: 2026-07-01T15:36:09.939Z
- Step: action-19
- Action path: Trigger blank page

![Issue screenshot](screenshots/step-016-after.png)

## Action Timeline

| ID | Type | Label | Status | URL Before |
| --- | --- | --- | --- | --- |
| action-1 | goto | Same section | skipped | http://127.0.0.1:4176/ |
| action-2 | goto | External demo target | skipped | http://127.0.0.1:4176/ |
| action-3 | goto | Console error page | passed | http://127.0.0.1:4176/ |
| action-4 | goto | Page error page | passed | http://127.0.0.1:4176/ |
| action-5 | goto | Network error page | passed | http://127.0.0.1:4176/ |
| action-6 | goto | Server error page | passed | http://127.0.0.1:4176/ |
| action-7 | goto | Slow API page | passed | http://127.0.0.1:4176/ |
| action-8 | goto | Blank route | passed | http://127.0.0.1:4176/ |
| action-9 | goto | Form page | passed | http://127.0.0.1:4176/ |
| action-10 | click | Trigger console error | passed | http://127.0.0.1:4176/ |
| action-11 | click | Trigger page error | passed | http://127.0.0.1:4176/ |
| action-12 | click | Trigger network error | passed | http://127.0.0.1:4176/ |
| action-13 | click | Trigger server error | passed | http://127.0.0.1:4176/ |
| action-14 | click | Trigger slow API | passed | http://127.0.0.1:4176/ |
| action-15 | fill | Email | passed | http://127.0.0.1:4176/ |
| action-16 | select | Plan | passed | http://127.0.0.1:4176/ |
| action-17 | fill | Message | passed | http://127.0.0.1:4176/ |
| action-18 | click | Safe form submit | skipped | http://127.0.0.1:4176/ |
| action-19 | click | Trigger blank page | passed | http://127.0.0.1:4176/ |
| action-20 | click | Trigger console error | skipped | http://127.0.0.1:4176/console-error |
| action-21 | goto | Back home | skipped | http://127.0.0.1:4176/console-error |

## Network Problems

| URL | Method | Type | Status | Duration (ms) |
| --- | --- | --- | --- | --- |
| http://127.0.0.1:4176/ | GET | document | 200 | 3995 |
| http://127.0.0.1:4176/network-fail | GET | fetch | net::ERR_EMPTY_RESPONSE | 1 |
| http://127.0.0.1:4176/server-error | GET | fetch | 500 | 7 |
| http://127.0.0.1:4176/slow-api | GET | fetch | 200 | 167 |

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
- Repro spec: examples/reports/repro.spec.ts

## Reproduction

Editable Playwright repro spec for supported captured signals. Unstable issue types are documented with `test.step` notes instead of false passing assertions.

```bash
npx playwright test examples/reports/repro.spec.ts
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
