import { mkdir, readFile, rm, stat } from 'node:fs/promises';
import type { Server } from 'node:http';
import { resolve } from 'node:path';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterEach, describe, expect, test } from 'vitest';

import { startDemoSiteServer } from '../fixtures/demo-site/server.js';
import {
  BUGHUNTER_MCP_TOOL_NAMES,
  createBugHunterMcpServer,
  executeDiffTool,
  executeGetReportTool,
  executeScanTool,
  executeSmokeTool,
  listBugHunterMcpTools,
  type BugHunterMcpToolDependencies
} from '../../src/mcp/tools.js';
import { evaluateMcpTargetSafety, evaluateMcpWorkspacePath } from '../../src/mcp/safety.js';
import type { BugHunterReport } from '../../src/types/report.js';

const temporaryDirectories: string[] = [];
const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(servers.map((server) => closeServer(server)));
  servers.length = 0;
  await Promise.all(temporaryDirectories.map((directory) => rm(directory, { recursive: true, force: true })));
  temporaryDirectories.length = 0;
});

describe('MCP tool registry', () => {
  test('lists the expected Bug Hunter Replay tools through the MCP SDK server', async () => {
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const server = createBugHunterMcpServer();
    const client = new Client({ name: 'bug-hunter-test-client', version: '0.0.0' });

    await server.connect(serverTransport);
    await client.connect(clientTransport);

    try {
      const tools = await client.listTools();
      expect(tools.tools.map((tool) => tool.name).sort()).toEqual([...BUGHUNTER_MCP_TOOL_NAMES].sort());
      expect(listBugHunterMcpTools().map((tool) => tool.name).sort()).toEqual([...BUGHUNTER_MCP_TOOL_NAMES].sort());
      expect(tools.tools.every((tool) => tool.description && tool.inputSchema.type === 'object')).toBe(true);
    } finally {
      await client.close();
      await server.close();
    }
  });
});

describe('MCP safety checks', () => {
  test('allows localhost/private targets and rejects public remote targets by default', () => {
    expect(evaluateMcpTargetSafety('http://localhost:3000/')).toMatchObject({ allowed: true });
    expect(evaluateMcpTargetSafety('http://127.0.0.1:3000/')).toMatchObject({ allowed: true });
    expect(evaluateMcpTargetSafety('http://[::1]:3000/')).toMatchObject({ allowed: true });
    expect(evaluateMcpTargetSafety('http://10.1.2.3/')).toMatchObject({ allowed: true });
    expect(evaluateMcpTargetSafety('http://172.16.0.1/')).toMatchObject({ allowed: true });
    expect(evaluateMcpTargetSafety('http://172.31.255.255/')).toMatchObject({ allowed: true });
    expect(evaluateMcpTargetSafety('http://192.168.1.10/')).toMatchObject({ allowed: true });

    expect(evaluateMcpTargetSafety('https://example.com/')).toMatchObject({
      allowed: false,
      error: { code: 'SAFETY_REMOTE_TARGET_REFUSED' }
    });
    expect(evaluateMcpTargetSafety('file:///tmp/report.json')).toMatchObject({
      allowed: false,
      error: { code: 'SAFETY_UNSUPPORTED_URL' }
    });
  });

  test('requires both environment and input override for owned remote targets', () => {
    expect(
      evaluateMcpTargetSafety('https://owned.example.com/', {
        allowRemoteOwned: true,
        env: { BUGHUNTER_ALLOW_REMOTE_OWNED: '1' }
      })
    ).toMatchObject({ allowed: true, remoteOverride: true });
    expect(
      evaluateMcpTargetSafety('https://owned.example.com/', {
        allowRemoteOwned: true,
        env: {}
      })
    ).toMatchObject({ allowed: false });
  });

  test('keeps report paths inside the workspace', () => {
    expect(evaluateMcpWorkspacePath('examples/reports/sample-report.json', { purpose: 'report' })).toMatchObject({
      allowed: true,
      path: resolve('examples/reports/sample-report.json')
    });
    expect(evaluateMcpWorkspacePath('../outside-report.json', { purpose: 'report' })).toMatchObject({
      allowed: false,
      error: { code: 'SAFETY_PATH_OUTSIDE_WORKSPACE' }
    });
  });
});

describe('MCP tool executors', () => {
  test('returns structured refusal for unsafe remote smoke target before browser launch', async () => {
    let smokeCalled = false;
    const result = await executeSmokeTool(
      { baseUrl: 'https://example.com', routes: ['/'] },
      {
        ...stubDependencies(),
        runSmoke: async () => {
          smokeCalled = true;
          return reportFixture();
        }
      }
    );

    expect(smokeCalled).toBe(false);
    expect(result).toMatchObject({
      isError: true,
      structuredContent: {
        ok: false,
        error: { code: 'SAFETY_REMOTE_TARGET_REFUSED' }
      }
    });
  });

  test('validates malformed inputs and MCP same-origin policy', async () => {
    await expectStructuredError(
      executeScanTool({ url: 'http://127.0.0.1:3000/', maxActions: 0 }),
      'INVALID_INPUT'
    );
    await expectStructuredError(executeGetReportTool({}), 'INVALID_INPUT');
    await expectStructuredError(
      executeScanTool({ url: 'http://127.0.0.1:3000/', sameOriginOnly: false }),
      'SAFETY_SAME_ORIGIN_REQUIRED'
    );
    await expectStructuredError(
      executeGetReportTool({ reportJsonPath: '../outside-report.json' }),
      'SAFETY_PATH_OUTSIDE_WORKSPACE'
    );
  });

  test('runs diff against committed sample reports and writes local diff artifacts', async () => {
    const outputDirectory = await testOutputDirectory('mcp-diff-');
    const result = await executeDiffTool({
      baselineReportJson: 'examples/reports/diff-baseline-report.json',
      currentReportJson: 'examples/reports/sample-report.json',
      output: outputDirectory
    });
    const structured = structuredContent(result);

    expect(result.isError).toBeUndefined();
    expect(structured.summary).toMatchObject({
      baselineIssues: 6,
      currentIssues: 10,
      issueDelta: 4,
      newIssues: 5,
      resolvedIssues: 1,
      persistentIssues: 5,
      smokeRouteChanges: 0
    });
    expect(structured.newIssues).toMatchObject({ count: 5 });
    await expect(stat(resolve(outputDirectory, 'diff-report.json'))).resolves.toMatchObject({
      size: expect.any(Number)
    });
    await expect(stat(resolve(outputDirectory, 'diff-report.md'))).resolves.toMatchObject({
      size: expect.any(Number)
    });
  });

  test('returns sanitized grouped report summary without raw event dumps', async () => {
    const sampleReport = JSON.parse(await readFile('examples/reports/sample-report.json', 'utf8')) as BugHunterReport;
    const result = await executeGetReportTool({
      reportJsonPath: 'examples/reports/sample-report.json'
    });
    const structured = structuredContent(result);

    expect(structured.run).toMatchObject({
      mode: 'scan',
      runId: sampleReport.runId
    });
    expect(structured.summary).toMatchObject({
      visitedPages: 8,
      actionsDiscovered: 21,
      actionsExecuted: 16,
      issuesFound: 10,
      networkEventsCaptured: 30
    });
    expect(structured.issueSummary).toMatchObject({
      total: 10,
      byType: expect.objectContaining({ console_error: 5, slow_request: 1 })
    });
    expect(structured).not.toHaveProperty('events');
    expect(structured).not.toHaveProperty('networkEvents');
    expect(structured).not.toHaveProperty('actions');
    expect(structured.artifactPaths).toMatchObject({
      screenshotsCount: expect.any(Number),
      screenshotExamples: expect.any(Array)
    });
  });

  test('runs smoke through the existing demo site and preserves skipped cross-origin routes', async () => {
    const server = await startDemoSiteServer();
    servers.push(server);
    const address = server.address();
    if (address === null || typeof address === 'string') {
      throw new Error('Expected local HTTP server to listen on a port');
    }

    const outputDirectory = await testOutputDirectory('mcp-smoke-');
    const baseUrl = `http://127.0.0.1:${address.port}/`;
    const result = await executeSmokeTool({
      baseUrl,
      routes: ['/', '/server-error', 'https://example.org/offsite'],
      timeout: 5000,
      slowThreshold: 100,
      output: outputDirectory
    });
    const structured = structuredContent(result);

    expect(result.isError).toBeUndefined();
    expect(structured.reportJsonPath).toEqual(expect.stringContaining('report.json'));
    expect(structured.skippedRoutes).toEqual([
      {
        route: 'https://example.org/offsite',
        url: 'https://example.org/offsite',
        skipReason: 'Cross-origin route skipped'
      }
    ]);
    expect(structured.issueSummary).toMatchObject({
      byType: expect.objectContaining({ http_5xx: 1 })
    });
    const report = JSON.parse(await readFile(String(structured.reportJsonPath), 'utf8')) as BugHunterReport;
    expect(report.summary.actionsExecuted).toBe(0);
    expect(report.smoke).toMatchObject({
      routesChecked: 3,
      routesSkipped: 1
    });
  });

  test('scan executor passes bounded safe defaults to the existing runner boundary', async () => {
    let receivedUrl = '';
    let receivedOptions: unknown;
    const result = await executeScanTool(
      {
        url: 'http://127.0.0.1:3000/',
        maxDepth: 1,
        maxActions: 2,
        timeout: 2500,
        slowThreshold: 100,
        output: 'reports/mcp-scan-mock'
      },
      {
        ...stubDependencies(),
        runBugHunter: async (url, options) => {
          receivedUrl = url;
          receivedOptions = options;
          return reportFixture({
            startUrl: url,
            summary: {
              actionsDiscovered: 2,
              actionsExecuted: 2,
              issuesFound: 0,
              networkEventsCaptured: 0
            },
            artifacts: {
              ...reportFixture().artifacts,
              reportJsonPath: 'reports/mcp-scan-mock/run/report.json'
            }
          });
        }
      }
    );
    const structured = structuredContent(result);

    expect(receivedUrl).toBe('http://127.0.0.1:3000/');
    expect(receivedOptions).toMatchObject({
      maxDepth: 1,
      maxActions: 2,
      sameOriginOnly: true,
      trace: false
    });
    expect(structured).toMatchObject({
      issuesFound: 0,
      actionsExecuted: 2,
      reportJsonPath: 'reports/mcp-scan-mock/run/report.json'
    });
  });
});

async function testOutputDirectory(prefix: string): Promise<string> {
  await mkdir('reports', { recursive: true });
  const directory = resolve('reports', `${prefix}${Date.now()}-${Math.random().toString(16).slice(2)}`);
  await mkdir(directory, { recursive: true });
  temporaryDirectories.push(directory);
  return directory;
}

function structuredContent(result: Awaited<ReturnType<typeof executeGetReportTool>>): Record<string, unknown> {
  return result.structuredContent as Record<string, unknown>;
}

async function expectStructuredError(
  resultPromise: Promise<Awaited<ReturnType<typeof executeScanTool>>>,
  code: string
): Promise<void> {
  const result = await resultPromise;
  expect(result).toMatchObject({
    isError: true,
    structuredContent: {
      ok: false,
      error: { code }
    }
  });
}

function stubDependencies(): BugHunterMcpToolDependencies {
  return {
    runSmoke: async () => reportFixture({ mode: 'smoke' }),
    runBugHunter: async () => reportFixture(),
    runDiff: async () => {
      throw new Error('Unexpected diff call');
    },
    readBugHunterReport: async () => reportFixture()
  };
}

function reportFixture(overrides: Partial<BugHunterReport> = {}): BugHunterReport {
  return {
    schemaVersion: 1,
    mode: 'scan',
    runId: 'mcp-test-run',
    startUrl: 'http://127.0.0.1:3000/',
    startedAt: '2026-07-05T00:00:00.000Z',
    endedAt: '2026-07-05T00:00:01.000Z',
    config: {
      maxDepth: 1,
      maxActions: 2,
      timeout: 10000,
      slowThreshold: 3000,
      output: 'reports',
      headful: false,
      sameOriginOnly: true,
      trace: false
    },
    summary: {
      actionsDiscovered: 0,
      actionsExecuted: 0,
      issuesFound: 0,
      networkEventsCaptured: 0
    },
    visitedPages: ['http://127.0.0.1:3000/'],
    actions: [],
    issues: [],
    events: [],
    networkEvents: [],
    artifacts: {
      reportJsonPath: 'reports/mcp-test-run/report.json',
      reportMarkdownPath: 'reports/mcp-test-run/report.md',
      reportHtmlPath: 'reports/mcp-test-run/report.html',
      reproSpecPath: 'reports/mcp-test-run/repro.spec.ts',
      screenshots: []
    },
    ...overrides
  };
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolveClose, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolveClose();
    });
  });
}
