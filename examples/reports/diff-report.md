# Bug Hunter Replay Diff

## Summary

- Baseline run: 2026-07-01_000000_phase5-baseline
- Current run: 2026-07-01_153548_127-0-0-1
- New issues: 6
- Resolved issues: 1
- Persistent issues: 5
- Issue delta: +5
- Visited page delta: +5
- Actions executed delta: +11
- Smoke route changes: 0

## New Issues

| Type | Severity | Count | URL | Message |
| --- | --- | ---: | --- | --- |
| console_error | warning | 1 | http://127.0.0.1:4176/ | demo plan selected |
| slow_request | warning | 1 | http://127.0.0.1:4176/ | Slow request: 3995ms |
| request_failed | error | 1 | http://127.0.0.1:4176/network-fail | net::ERR_EMPTY_RESPONSE |
| http_5xx | error | 1 | http://127.0.0.1:4176/server-error | Internal Server Error |
| slow_request | warning | 1 | http://127.0.0.1:4176/slow-api | Slow request: 167ms |
| blank_page | error | 1 | http://127.0.0.1:4176/ | Blank page detected |

## Resolved Issues

| Type | Severity | Count | URL | Message |
| --- | --- | ---: | --- | --- |
| console_error | error | 1 | http://127.0.0.1:4176/legacy | Legacy widget failed before fix |

## Persistent Issues

| Type | Severity | Count delta | URL | Before | After |
| --- | --- | ---: | --- | --- | --- |
| console_error | warning -> warning | 0 | http://127.0.0.1:4176/ | demo console error | demo console error |
| page_error | critical -> critical | 0 | http://127.0.0.1:4176/ | demo page error | demo page error |
| console_error | warning -> warning | 0 | http://127.0.0.1:4176/ | Failed to load resource: net::ERR_EMPTY_RESPONSE | Failed to load resource: net::ERR_EMPTY_RESPONSE |
| console_error | warning -> warning | 0 | http://127.0.0.1:4176/ | Failed to load resource: the server responded with a status of 500 (Internal Server Error) | Failed to load resource: the server responded with a status of 500 (Internal Server Error) |
| console_error | warning -> warning | 0 | http://127.0.0.1:4176/ | demo email filled | demo email filled |

## Smoke Route Changes

No smoke route status changes found.