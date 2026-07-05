import { join } from 'node:path';

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import * as z from 'zod/v4';

import { runDiff, type DiffIssue, type PersistentDiffIssue } from '../commands/diff.js';
import { runSmoke, type SmokeCommandOptions } from '../commands/smoke.js';
import { runBugHunter } from '../cli/commands/run.js';
import { readBugHunterReport } from '../report/schema.js';
import type { BugHunterReport, CapturedIssue, CapturedIssueType } from '../types/report.js';
import { evaluateMcpTargetSafety, evaluateMcpWorkspacePath, type McpSafetyError } from './safety.js';

export const BUGHUNTER_MCP_TOOL_NAMES = [
  'bughunter_smoke',
  'bughunter_scan',
  'bughunter_diff',
  'bughunter_get_report'
] as const;

export type BugHunterMcpToolName = (typeof BUGHUNTER_MCP_TOOL_NAMES)[number];

export interface BugHunterMcpToolInfo {
  name: BugHunterMcpToolName;
  description: string;
}

export interface BugHunterMcpToolDependencies {
  runSmoke: typeof runSmoke;
  runBugHunter: typeof runBugHunter;
  runDiff: typeof runDiff;
  readBugHunterReport: typeof readBugHunterReport;
}

const DEFAULT_LIMIT = 10;

const smokeInputShape = {
  baseUrl: z.string().min(1).describe('Authorized local or owned base URL to smoke check.'),
  routes: z.array(z.string().min(1)).min(1).default(['/']).describe('Routes or same-origin URLs to open.'),
  slowThreshold: z.number().int().min(1).default(3000).describe('Slow request threshold in milliseconds.'),
  timeout: z.number().int().min(1).default(10000).describe('Navigation timeout in milliseconds.'),
  output: z.string().min(1).optional().describe('Optional local output directory.'),
  allowRemoteOwned: z.boolean().default(false).describe('Requires BUGHUNTER_ALLOW_REMOTE_OWNED=1 for remote public targets.')
};

const scanInputShape = {
  url: z.string().min(1).describe('Authorized local or owned URL to scan.'),
  maxDepth: z.number().int().min(0).default(2).describe('Maximum crawl depth.'),
  maxActions: z.number().int().min(1).default(50).describe('Maximum safe actions to execute.'),
  sameOriginOnly: z.boolean().default(true).describe('Keep exploration same-origin by default.'),
  slowThreshold: z.number().int().min(1).default(3000).describe('Slow request threshold in milliseconds.'),
  timeout: z.number().int().min(1).default(10000).describe('Navigation/action timeout in milliseconds.'),
  output: z.string().min(1).optional().describe('Optional local output directory.'),
  allowRemoteOwned: z.boolean().default(false).describe('Requires BUGHUNTER_ALLOW_REMOTE_OWNED=1 for remote public targets.')
};

const diffInputShape = {
  baselineReportJson: z.string().min(1).describe('Baseline Bug Hunter Replay report.json path.'),
  currentReportJson: z.string().min(1).describe('Current Bug Hunter Replay report.json path.'),
  output: z.string().min(1).optional().describe('Optional local output directory for diff artifacts.')
};

const getReportInputShape = {
  reportJsonPath: z.string().min(1).describe('Bug Hunter Replay report.json path to summarize.')
};

const smokeInputSchema = z.object(smokeInputShape).strict();
const scanInputSchema = z.object(scanInputShape).strict();
const diffInputSchema = z.object(diffInputShape).strict();
const getReportInputSchema = z.object(getReportInputShape).strict();

export function createBugHunterMcpServer(
  dependencies: BugHunterMcpToolDependencies = defaultDependencies()
): McpServer {
  const server = new McpServer({
    name: 'bug-hunter-replay',
    version: '0.0.0'
  });

  registerBugHunterMcpTools(server, dependencies);
  return server;
}

export function registerBugHunterMcpTools(
  server: McpServer,
  dependencies: BugHunterMcpToolDependencies = defaultDependencies()
): void {
  server.registerTool(
    'bughunter_smoke',
    {
      title: 'Bug Hunter Smoke',
      description: 'Run local-first route smoke checks on an authorized localhost/private-network app.',
      inputSchema: smokeInputShape,
      annotations: {
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
        readOnlyHint: false
      }
    },
    async (input) => executeSmokeTool(input, dependencies)
  );

  server.registerTool(
    'bughunter_scan',
    {
      title: 'Bug Hunter Scan',
      description: 'Run bounded same-origin exploration on an authorized localhost/private-network app.',
      inputSchema: scanInputShape,
      annotations: {
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
        readOnlyHint: false
      }
    },
    async (input) => executeScanTool(input, dependencies)
  );

  server.registerTool(
    'bughunter_diff',
    {
      title: 'Bug Hunter Diff',
      description: 'Compare two existing Bug Hunter Replay report JSON files offline.',
      inputSchema: diffInputShape,
      annotations: {
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
        readOnlyHint: false
      }
    },
    async (input) => executeDiffTool(input, dependencies)
  );

  server.registerTool(
    'bughunter_get_report',
    {
      title: 'Bug Hunter Get Report',
      description: 'Return a sanitized summary of a local Bug Hunter Replay report JSON file.',
      inputSchema: getReportInputShape,
      annotations: {
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
        readOnlyHint: true
      }
    },
    async (input) => executeGetReportTool(input, dependencies)
  );
}

export function listBugHunterMcpTools(): BugHunterMcpToolInfo[] {
  return [
    {
      name: 'bughunter_smoke',
      description: 'Run local route smoke checks and return report paths plus issue summary.'
    },
    {
      name: 'bughunter_scan',
      description: 'Run bounded safe exploration and return report paths plus aggregate counts.'
    },
    {
      name: 'bughunter_diff',
      description: 'Compare two saved report JSON files without opening a browser.'
    },
    {
      name: 'bughunter_get_report',
      description: 'Read a local report JSON and return a sanitized grouped summary.'
    }
  ];
}

export async function executeSmokeTool(
  input: unknown,
  dependencies: BugHunterMcpToolDependencies = defaultDependencies()
): Promise<CallToolResult> {
  const parsed = parseInput(smokeInputSchema, input);
  if (!parsed.success) {
    return errorResult('INVALID_INPUT', parsed.message, parsed.details);
  }

  const safety = evaluateMcpTargetSafety(parsed.data.baseUrl, {
    allowRemoteOwned: parsed.data.allowRemoteOwned
  });
  if (!safety.allowed) {
    return safetyErrorResult(safety.error);
  }
  const outputPath = validateOptionalWorkspacePath(parsed.data.output, 'smoke output directory');
  if (outputPath?.allowed === false) {
    return safetyErrorResult(outputPath.error);
  }

  try {
    const options: SmokeCommandOptions = {
      routes: parsed.data.routes.join(','),
      timeout: parsed.data.timeout,
      slowThreshold: parsed.data.slowThreshold,
      output: outputPath?.path,
      sameOriginOnly: true,
      trace: false
    };
    const report = await dependencies.runSmoke(parsed.data.baseUrl, options);
    return okResult({
      reportJsonPath: report.artifacts.reportJsonPath,
      issueSummary: issueSummary(report.issues),
      skippedRoutes:
        report.smoke?.routes
          .filter((route) => route.status === 'skipped')
          .map((route) => ({
            route: route.route,
            url: route.url,
            skipReason: route.skipReason
          })) ?? [],
      artifactPaths: artifactPaths(report)
    });
  } catch (error) {
    return errorResult('TOOL_EXECUTION_FAILED', errorMessage(error), {
      tool: 'bughunter_smoke'
    });
  }
}

export async function executeScanTool(
  input: unknown,
  dependencies: BugHunterMcpToolDependencies = defaultDependencies()
): Promise<CallToolResult> {
  const parsed = parseInput(scanInputSchema, input);
  if (!parsed.success) {
    return errorResult('INVALID_INPUT', parsed.message, parsed.details);
  }

  const safety = evaluateMcpTargetSafety(parsed.data.url, {
    allowRemoteOwned: parsed.data.allowRemoteOwned
  });
  if (!safety.allowed) {
    return safetyErrorResult(safety.error);
  }
  if (parsed.data.sameOriginOnly === false) {
    return errorResult(
      'SAFETY_SAME_ORIGIN_REQUIRED',
      'MCP scan keeps same-origin exploration enabled and does not allow agent-triggered cross-origin exploration.',
      { sameOriginOnly: parsed.data.sameOriginOnly }
    );
  }
  const outputPath = validateOptionalWorkspacePath(parsed.data.output, 'scan output directory');
  if (outputPath?.allowed === false) {
    return safetyErrorResult(outputPath.error);
  }

  try {
    const report = await dependencies.runBugHunter(parsed.data.url, {
      maxDepth: parsed.data.maxDepth,
      maxActions: parsed.data.maxActions,
      timeout: parsed.data.timeout,
      slowThreshold: parsed.data.slowThreshold,
      output: outputPath?.path,
      sameOriginOnly: true,
      trace: false
    });
    return okResult({
      reportJsonPath: report.artifacts.reportJsonPath,
      issuesFound: report.summary.issuesFound,
      actionsExecuted: report.summary.actionsExecuted,
      artifactPaths: artifactPaths(report)
    });
  } catch (error) {
    return errorResult('TOOL_EXECUTION_FAILED', errorMessage(error), {
      tool: 'bughunter_scan'
    });
  }
}

export async function executeDiffTool(
  input: unknown,
  dependencies: BugHunterMcpToolDependencies = defaultDependencies()
): Promise<CallToolResult> {
  const parsed = parseInput(diffInputSchema, input);
  if (!parsed.success) {
    return errorResult('INVALID_INPUT', parsed.message, parsed.details);
  }
  const baselinePath = validateWorkspacePath(parsed.data.baselineReportJson, 'baseline report JSON');
  if (!baselinePath.allowed) {
    return safetyErrorResult(baselinePath.error);
  }
  const currentPath = validateWorkspacePath(parsed.data.currentReportJson, 'current report JSON');
  if (!currentPath.allowed) {
    return safetyErrorResult(currentPath.error);
  }
  const outputPath = validateOptionalWorkspacePath(parsed.data.output, 'diff output directory');
  if (outputPath?.allowed === false) {
    return safetyErrorResult(outputPath.error);
  }

  try {
    const diff = await dependencies.runDiff(baselinePath.path, currentPath.path, {
      output: outputPath?.path
    });
    return okResult({
      newIssues: summarizeDiffIssues(diff.newIssues),
      resolvedIssues: summarizeDiffIssues(diff.resolvedIssues),
      persistentIssues: summarizePersistentIssues(diff.persistentIssues),
      diffReportPath: outputPath ? join(outputPath.path, 'diff-report.json') : undefined,
      artifactPaths: outputPath
        ? {
            diffReportJsonPath: join(outputPath.path, 'diff-report.json'),
            diffReportMarkdownPath: join(outputPath.path, 'diff-report.md')
          }
        : undefined,
      summary: diff.summary
    });
  } catch (error) {
    return errorResult('TOOL_EXECUTION_FAILED', errorMessage(error), {
      tool: 'bughunter_diff'
    });
  }
}

export async function executeGetReportTool(
  input: unknown,
  dependencies: BugHunterMcpToolDependencies = defaultDependencies()
): Promise<CallToolResult> {
  const parsed = parseInput(getReportInputSchema, input);
  if (!parsed.success) {
    return errorResult('INVALID_INPUT', parsed.message, parsed.details);
  }
  const reportPath = validateWorkspacePath(parsed.data.reportJsonPath, 'report JSON');
  if (!reportPath.allowed) {
    return safetyErrorResult(reportPath.error);
  }

  try {
    const report = await dependencies.readBugHunterReport(reportPath.path);
    return okResult(summarizeReport(report, reportPath.path));
  } catch (error) {
    return errorResult('TOOL_EXECUTION_FAILED', errorMessage(error), {
      tool: 'bughunter_get_report',
      reportJsonPath: reportPath.path
    });
  }
}

export function summarizeReport(report: BugHunterReport, reportJsonPath?: string): Record<string, unknown> {
  return {
    reportJsonPath: reportJsonPath ?? report.artifacts.reportJsonPath,
    run: {
      runId: report.runId,
      mode: report.mode ?? 'scan',
      startUrl: report.startUrl,
      startedAt: report.startedAt,
      endedAt: report.endedAt
    },
    summary: {
      visitedPages: report.visitedPages.length,
      actionsDiscovered: report.summary.actionsDiscovered,
      actionsExecuted: report.summary.actionsExecuted,
      issuesFound: report.summary.issuesFound,
      networkEventsCaptured: report.summary.networkEventsCaptured
    },
    issueSummary: issueSummary(report.issues),
    issueGroups: issueGroups(report.issues),
    visitedPages: {
      count: report.visitedPages.length,
      examples: report.visitedPages.slice(0, DEFAULT_LIMIT)
    },
    artifactPaths: artifactPaths(report),
    smokeSummary: report.smoke
      ? {
          routesChecked: report.smoke.routesChecked,
          routesPassed: report.smoke.routesPassed,
          routesFailed: report.smoke.routesFailed,
          routesSkipped: report.smoke.routesSkipped,
          issueCount: report.smoke.issueCount,
          routes: report.smoke.routes.slice(0, DEFAULT_LIMIT).map((route) => ({
            route: route.route,
            url: route.url,
            status: route.status,
            httpStatus: route.httpStatus,
            skipReason: route.skipReason,
            issueCount: route.issueCount,
            screenshot: route.screenshot
          }))
        }
      : undefined
  };
}

function defaultDependencies(): BugHunterMcpToolDependencies {
  return {
    runSmoke,
    runBugHunter,
    runDiff,
    readBugHunterReport
  };
}

function validateWorkspacePath(rawPath: string, purpose: string): ReturnType<typeof evaluateMcpWorkspacePath> {
  return evaluateMcpWorkspacePath(rawPath, { purpose });
}

function validateOptionalWorkspacePath(
  rawPath: string | undefined,
  purpose: string
): ReturnType<typeof evaluateMcpWorkspacePath> | undefined {
  if (!rawPath) {
    return undefined;
  }

  return validateWorkspacePath(rawPath, purpose);
}

function parseInput<T extends z.ZodType>(
  schema: T,
  input: unknown
): { success: true; data: z.infer<T> } | { success: false; message: string; details: Record<string, unknown> } {
  const parsed = schema.safeParse(input);
  if (parsed.success) {
    return parsed;
  }

  return {
    success: false,
    message: 'Tool input did not match the expected schema.',
    details: {
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }))
    }
  };
}

function okResult(payload: Record<string, unknown>): CallToolResult {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(payload, null, 2)
      }
    ],
    structuredContent: {
      ok: true,
      ...payload
    }
  };
}

function errorResult(
  code: string,
  message: string,
  details: Record<string, unknown> = {}
): CallToolResult {
  const payload = {
    ok: false,
    error: {
      code,
      message,
      details
    }
  };

  return {
    isError: true,
    content: [
      {
        type: 'text',
        text: JSON.stringify(payload, null, 2)
      }
    ],
    structuredContent: payload
  };
}

function safetyErrorResult(error: McpSafetyError): CallToolResult {
  return errorResult(error.code, error.message, error.details);
}

function artifactPaths(report: BugHunterReport): Record<string, unknown> {
  return {
    reportJsonPath: report.artifacts.reportJsonPath,
    reportMarkdownPath: report.artifacts.reportMarkdownPath,
    reportHtmlPath: report.artifacts.reportHtmlPath,
    reproSpecPath: report.artifacts.reproSpecPath,
    tracePath: report.artifacts.tracePath,
    screenshotsCount: report.artifacts.screenshots.length,
    screenshotExamples: report.artifacts.screenshots.slice(0, 5)
  };
}

function issueSummary(issues: CapturedIssue[]): Record<string, unknown> {
  return {
    total: issues.length,
    byType: countBy(issues, (issue) => issue.type),
    bySeverity: countBy(issues, (issue) => issue.severity)
  };
}

function issueGroups(issues: CapturedIssue[]): Array<Record<string, unknown>> {
  const byType = new Map<CapturedIssueType, CapturedIssue[]>();

  for (const issue of issues) {
    byType.set(issue.type, [...(byType.get(issue.type) ?? []), issue]);
  }

  return [...byType.entries()].map(([type, group]) => ({
    type,
    count: group.length,
    bySeverity: countBy(group, (issue) => issue.severity),
    examples: group.slice(0, DEFAULT_LIMIT).map((issue) => summarizeIssue(issue))
  }));
}

function summarizeDiffIssues(issues: DiffIssue[]): Record<string, unknown> {
  return {
    count: issues.reduce((sum, issue) => sum + issue.count, 0),
    groups: issues.slice(0, DEFAULT_LIMIT).map((issue) => ({
      key: issue.key,
      type: issue.type,
      severity: issue.severity,
      title: issue.title,
      message: issue.message,
      url: issue.url,
      count: issue.count,
      examples: issue.examples.slice(0, 3).map((example) => summarizeIssue(example))
    }))
  };
}

function summarizePersistentIssues(issues: PersistentDiffIssue[]): Record<string, unknown> {
  return {
    count: issues.reduce((sum, issue) => sum + Math.min(issue.baselineCount, issue.currentCount), 0),
    groups: issues.slice(0, DEFAULT_LIMIT).map((issue) => ({
      key: issue.key,
      type: issue.type,
      severityBefore: issue.severityBefore,
      severityAfter: issue.severityAfter,
      title: issue.title,
      messageBefore: issue.messageBefore,
      messageAfter: issue.messageAfter,
      url: issue.url,
      baselineCount: issue.baselineCount,
      currentCount: issue.currentCount,
      countDelta: issue.countDelta,
      baselineExamples: issue.baselineExamples.slice(0, 2).map((example) => summarizeIssue(example)),
      currentExamples: issue.currentExamples.slice(0, 2).map((example) => summarizeIssue(example))
    }))
  };
}

function summarizeIssue(issue: CapturedIssue): Record<string, unknown> {
  return {
    id: issue.id,
    type: issue.type,
    severity: issue.severity,
    title: issue.title,
    message: issue.message,
    url: issue.url,
    stepId: issue.stepId,
    actionPath: issue.actionPath,
    screenshot: issue.screenshot,
    timestamp: issue.timestamp,
    metadata: compactMetadata(issue.metadata)
  };
}

function compactMetadata(metadata: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
  if (!metadata) {
    return undefined;
  }

  return Object.fromEntries(
    Object.entries(metadata)
      .slice(0, DEFAULT_LIMIT)
      .map(([key, value]) => [key, compactValue(value)])
  );
}

function compactValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.slice(0, 5).map((item) => compactValue(item));
  }

  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .slice(0, 5)
        .map(([key, entry]) => [key, compactValue(entry)])
    );
  }

  if (typeof value === 'string' && value.length > 500) {
    return `${value.slice(0, 500)}...`;
  }

  return value;
}

function countBy<T, K extends string>(items: T[], keyFor: (item: T) => K): Record<K, number> {
  const counts = {} as Record<K, number>;
  for (const item of items) {
    const key = keyFor(item);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
