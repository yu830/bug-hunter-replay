import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { analyzeIssues } from '../core/analyzer.js';
import { detectBlankPage, type BlankPageResult } from '../core/blank-page.js';
import { openBrowserSession } from '../core/browser.js';
import { attachBrowserRecorder, createNavigationErrorEvent } from '../core/recorder.js';
import { captureActionScreenshot } from '../capture/screenshot.js';
import { writeHtmlReport } from '../report/html_report.js';
import { writeJsonReport } from '../report/json_report.js';
import { writeMarkdownReport } from '../report/markdown_report.js';
import { buildReportActionTimeline, buildReportIssueGroups } from '../report/report_contract.js';
import { writeReproSpec } from '../report/repro_spec.js';
import { updateRunIndex } from '../report/run_index.js';
import { REPORT_SCHEMA_VERSION } from '../report/schema.js';
import { collectVisitedPages } from '../report/visited_pages.js';
import { createRunDirectory } from '../storage/run-directory.js';
import type { ActionStep } from '../types/action.js';
import { DEFAULT_RUN_CONFIG, type BugHunterRunConfig } from '../types/config.js';
import type { BugHunterReport, SmokeRouteResult } from '../types/report.js';

export interface SmokeCommandOptions {
  routes?: string;
  timeout?: number;
  slowThreshold?: number;
  output?: string;
  headful?: boolean;
  trace?: boolean;
  sameOriginOnly?: boolean;
}

export interface SmokeRouteTarget {
  route: string;
  url: string;
  allowed: boolean;
  skipReason?: string;
}

export async function runSmoke(
  startUrl: string,
  options: SmokeCommandOptions = {}
): Promise<BugHunterReport> {
  const startedAt = new Date();
  const config = buildSmokeConfig(options);
  const targets = buildSmokeTargets(startUrl, parseSmokeRoutes(options.routes), {
    sameOriginOnly: config.sameOriginOnly
  });
  const runDirectory = await createRunDirectory({
    outputRoot: config.output,
    now: startedAt,
    hostname: new URL(startUrl).hostname
  });
  const reportMarkdownPath = join(runDirectory.runPath, 'report.md');
  const reportHtmlPath = join(runDirectory.runPath, 'report.html');
  const reproSpecPath = join(runDirectory.runPath, 'repro.spec.ts');
  const tracePath = config.trace ? join(runDirectory.runPath, 'traces', 'trace.zip') : undefined;
  const screenshots: string[] = [];
  const actions: ActionStep[] = [];
  const blankPageResults: BlankPageResult[] = [];
  const routeResults: SmokeRouteResult[] = [];
  const events = [];
  const networkEvents = [];

  try {
    const { browser, context, page } = await openBrowserSession(config.headful);
    const recorder = attachBrowserRecorder(page);
    let tracingStarted = false;

    try {
      if (tracePath) {
        await mkdir(join(runDirectory.runPath, 'traces'), { recursive: true });
        await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
        tracingStarted = true;
      }

      for (const [index, target] of targets.entries()) {
        const action = createSmokeAction(target, index);
        actions.push(action);

        if (!target.allowed) {
          routeResults.push({
            route: target.route,
            url: target.url,
            status: 'skipped',
            skipReason: target.skipReason,
            issueCount: 0
          });
          continue;
        }

        recorder.setActionContext({
          stepId: action.id,
          actionPath: action.actionPath ?? [action.label]
        });

        const startedRouteAt = new Date();
        let routeStatus: SmokeRouteResult['status'] = 'passed';
        let httpStatus: number | undefined;
        let errorMessage: string | undefined;
        let screenshot: string | undefined;

        try {
          const response = await page.goto(target.url, {
            waitUntil: 'load',
            timeout: config.timeout
          });
          await page
            .waitForLoadState('networkidle', { timeout: Math.min(config.timeout, 1500) })
            .catch(() => undefined);
          await page.waitForTimeout(100);
          httpStatus = response?.status();
          screenshot = await captureActionScreenshot(
            page,
            runDirectory.runPath,
            index + 1,
            'after'
          );
          screenshots.push(screenshot);
          blankPageResults.push(
            await detectBlankPage(page, {
              screenshot,
              stepId: action.id,
              actionPath: action.actionPath
            })
          );

          if (httpStatus !== undefined && httpStatus >= 400) {
            routeStatus = 'failed';
            errorMessage = `HTTP ${httpStatus}`;
          }
        } catch (error) {
          routeStatus = 'failed';
          errorMessage = errorMessageFromUnknown(error);
          recorder.events.push(createNavigationErrorEvent(errorMessage, target.url));
        } finally {
          recorder.setActionContext(undefined);
        }

        const endedRouteAt = new Date();
        const updatedAction: ActionStep = {
          ...action,
          status: routeStatus === 'passed' ? 'passed' : 'failed',
          startedAt: startedRouteAt.toISOString(),
          endedAt: endedRouteAt.toISOString(),
          urlAfter: page.url(),
          screenshotAfter: screenshot,
          errorMessage,
          metadata: {
            ...action.metadata,
            httpStatus
          }
        };
        actions.splice(actions.length - 1, 1, updatedAction);
        routeResults.push({
          route: target.route,
          url: target.url,
          status: routeStatus,
          httpStatus,
          errorMessage,
          screenshot,
          issueCount: 0
        });
      }
    } finally {
      if (tracingStarted && tracePath) {
        await context.tracing.stop({ path: tracePath }).catch(() => undefined);
      }
      await browser.close();
    }

    events.push(...recorder.events);
    networkEvents.push(...recorder.networkEvents);
  } catch (error) {
    events.push(createNavigationErrorEvent(errorMessageFromUnknown(error), startUrl));
  }

  const issues = analyzeIssues({
    events,
    networkEvents,
    actions,
    slowThreshold: config.slowThreshold,
    blankPageResults
  });
  const routesWithIssueCounts = routeResults.map((route) => ({
    ...route,
    issueCount: issues.filter(
      (issue) => issue.url === route.url || routeMatchesIssueAction(route, issue.stepId, actions)
    ).length
  }));
  const routesPassed = routesWithIssueCounts.filter((route) => route.status === 'passed').length;
  const routesFailed = routesWithIssueCounts.filter((route) => route.status === 'failed').length;
  const routesSkipped = routesWithIssueCounts.filter((route) => route.status === 'skipped').length;
  const endedAt = new Date();
  const report: BugHunterReport = {
    schemaVersion: REPORT_SCHEMA_VERSION,
    mode: 'smoke',
    runId: runDirectory.runId,
    startUrl,
    startedAt: startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
    config,
    summary: {
      actionsDiscovered: 0,
      actionsExecuted: 0,
      issuesFound: issues.length,
      networkEventsCaptured: networkEvents.length
    },
    issueGroups: buildReportIssueGroups(issues),
    actionTimeline: buildReportActionTimeline(actions),
    visitedPages: collectVisitedPages(startUrl, actions),
    actions,
    issues,
    events,
    networkEvents,
    smoke: {
      routes: routesWithIssueCounts,
      routesChecked: routesWithIssueCounts.length,
      routesPassed,
      routesFailed,
      routesSkipped,
      passed: routesPassed,
      failed: routesFailed,
      skipped: routesSkipped,
      issueCount: issues.length
    },
    artifacts: {
      reportJsonPath: runDirectory.reportJsonPath,
      reportMarkdownPath,
      reportHtmlPath,
      reproSpecPath,
      ...(tracePath ? { tracePath } : {}),
      screenshots
    }
  };

  await Promise.all([
    writeJsonReport(report, runDirectory.reportJsonPath),
    writeMarkdownReport(report, reportMarkdownPath),
    writeHtmlReport(report, reportHtmlPath),
    writeReproSpec(report, reproSpecPath)
  ]);
  await updateRunIndex(report, 'smoke');

  return report;
}

export function parseSmokeRoutes(routes: string | undefined): string[] {
  const rawRoutes = (routes ?? '/')
    .split(',')
    .map((route) => route.trim())
    .filter((route) => route.length > 0);
  const seen = new Set<string>();
  const parsed: string[] = [];

  for (const route of rawRoutes.length > 0 ? rawRoutes : ['/']) {
    if (seen.has(route)) {
      continue;
    }

    seen.add(route);
    parsed.push(route);
  }

  return parsed;
}

export function buildSmokeTargets(
  startUrl: string,
  routes: string[],
  options: { sameOriginOnly: boolean }
): SmokeRouteTarget[] {
  const start = new URL(startUrl);
  const seenUrls = new Set<string>();
  const targets: SmokeRouteTarget[] = [];

  for (const route of routes) {
    const resolved = resolveSmokeRoute(start, route);

    if (seenUrls.has(resolved.href)) {
      continue;
    }

    seenUrls.add(resolved.href);

    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      targets.push({
        route,
        url: resolved.href,
        allowed: false,
        skipReason: 'Non-HTTP(S) route skipped'
      });
      continue;
    }

    if (options.sameOriginOnly && resolved.origin !== start.origin) {
      targets.push({
        route,
        url: resolved.href,
        allowed: false,
        skipReason: 'Cross-origin route skipped'
      });
      continue;
    }

    targets.push({ route, url: resolved.href, allowed: true });
  }

  return targets.length > 0 ? targets : [{ route: '/', url: start.href, allowed: true }];
}

function createSmokeAction(target: SmokeRouteTarget, index: number): ActionStep {
  return {
    id: `smoke-route-${index + 1}`,
    index,
    type: 'goto',
    label: `Smoke route ${target.route}`,
    selector: target.url,
    urlBefore: target.url,
    urlAfter: target.allowed ? target.url : undefined,
    depth: 0,
    status: target.allowed ? 'pending' : 'skipped',
    skipReason: target.skipReason,
    actionPath: [`Smoke route ${target.route}`],
    metadata: {
      smokeRoute: true,
      route: target.route,
      routeUrl: target.url
    }
  };
}

function resolveSmokeRoute(start: URL, route: string): URL {
  return new URL(route, start);
}

function buildSmokeConfig(options: SmokeCommandOptions): BugHunterRunConfig {
  return {
    maxDepth: 0,
    maxActions: 0,
    timeout: options.timeout ?? DEFAULT_RUN_CONFIG.timeout,
    slowThreshold: options.slowThreshold ?? DEFAULT_RUN_CONFIG.slowThreshold,
    output: options.output ?? DEFAULT_RUN_CONFIG.output,
    headful: options.headful ?? DEFAULT_RUN_CONFIG.headful,
    sameOriginOnly: options.sameOriginOnly ?? DEFAULT_RUN_CONFIG.sameOriginOnly,
    trace: options.trace ?? false
  };
}

function routeMatchesIssueAction(
  route: SmokeRouteResult,
  stepId: string | undefined,
  actions: ActionStep[]
): boolean {
  if (!stepId) {
    return false;
  }

  return actions.find((action) => action.id === stepId)?.metadata?.routeUrl === route.url;
}

function errorMessageFromUnknown(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
