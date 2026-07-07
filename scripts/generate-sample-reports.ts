import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Server } from 'node:http';

import { runBugHunter } from '../src/cli/commands/run.js';
import { diffReports, writeDiffArtifacts } from '../src/commands/diff.js';
import { writeHtmlReport } from '../src/report/html_report.js';
import { writeJsonReport } from '../src/report/json_report.js';
import { writeMarkdownReport } from '../src/report/markdown_report.js';
import { withReportContractViews } from '../src/report/report_contract.js';
import { runIndexEntryFromReport, RUN_INDEX_SCHEMA_VERSION } from '../src/report/run_index.js';
import { writeReproSpec } from '../src/report/repro_spec.js';
import { startDemoSiteServer } from '../tests/fixtures/demo-site/server.js';
import type { BugHunterReport, CapturedIssue } from '../src/types/report.js';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const examplesRoot = join(repoRoot, 'examples', 'reports');
const generatedRoot = join(examplesRoot, '.generated');
const reportsRoot = join(repoRoot, 'reports');
const sampleDemoPort = 4176;

async function main(): Promise<void> {
  await mkdir(examplesRoot, { recursive: true });
  await rm(generatedRoot, { recursive: true, force: true });

  const server = await startDemoSiteServer(sampleDemoPort);

  try {
    const address = server.address();
    if (address === null || typeof address === 'string') {
      throw new Error('Expected demo server to listen on a port');
    }

    const startUrl = `http://127.0.0.1:${address.port}/`;
    const report = await runBugHunter(startUrl, {
      output: generatedRoot,
      timeout: 5000,
      maxDepth: 2,
      maxActions: 16,
      slowThreshold: 100,
      trace: false
    });
    const runPath = dirname(report.artifacts.reportJsonPath);
    const sampleReport = normalizeSampleReport(report);
    const baselineReport = createDiffBaselineReport(sampleReport);
    const diffReport = diffReports(baselineReport, sampleReport, {
      baselinePath: 'examples/reports/diff-baseline-report.json',
      currentPath: 'examples/reports/sample-report.json',
      generatedAt: '2026-07-01T00:00:00.000Z'
    });

    await rm(join(examplesRoot, 'screenshots'), { recursive: true, force: true });
    await cp(join(runPath, 'screenshots'), join(examplesRoot, 'screenshots'), { recursive: true });
    await writeJsonReport(sampleReport, join(examplesRoot, 'sample-report.json'));
    await writeMarkdownReport(sampleReport, join(examplesRoot, 'sample-report.md'));
    await writeHtmlReport(sampleReport, join(examplesRoot, 'sample-report.html'));
    await writeReproSpec(sampleReport, join(examplesRoot, 'repro.spec.ts'));
    await writeJsonReport(baselineReport, join(examplesRoot, 'diff-baseline-report.json'));
    await writeDiffArtifacts(diffReport, examplesRoot);
    await writeSampleRunIndex(sampleReport);

    console.log(`Sample reports generated from ${startUrl}`);
    console.log(relative(repoRoot, join(examplesRoot, 'sample-report.json')));
    console.log(relative(repoRoot, join(examplesRoot, 'sample-report.md')));
    console.log(relative(repoRoot, join(examplesRoot, 'sample-report.html')));
    console.log(relative(repoRoot, join(examplesRoot, 'repro.spec.ts')));
    console.log(relative(repoRoot, join(examplesRoot, 'diff-baseline-report.json')));
    console.log(relative(repoRoot, join(examplesRoot, 'diff-report.json')));
    console.log(relative(repoRoot, join(examplesRoot, 'diff-report.md')));
  } finally {
    await closeServer(server);
    await rm(generatedRoot, { recursive: true, force: true });
  }
}

async function writeSampleRunIndex(report: BugHunterReport): Promise<void> {
  await mkdir(reportsRoot, { recursive: true });
  await writeFile(
    join(reportsRoot, 'index.json'),
    `${JSON.stringify(
      {
        schemaVersion: RUN_INDEX_SCHEMA_VERSION,
        updatedAt: report.endedAt,
        runs: [runIndexEntryFromReport(report, 'scan')]
      },
      null,
      2
    )}\n`,
    'utf8'
  );
}

function normalizeSampleReport(report: BugHunterReport): BugHunterReport {
  return withReportContractViews({
    ...report,
    config: {
      ...report.config,
      output: 'examples/reports/.generated-source'
    },
    artifacts: {
      ...report.artifacts,
      reportJsonPath: 'examples/reports/sample-report.json',
      reportMarkdownPath: 'examples/reports/sample-report.md',
      reportHtmlPath: 'examples/reports/sample-report.html',
      reproSpecPath: 'examples/reports/repro.spec.ts'
    }
  });
}

function createDiffBaselineReport(report: BugHunterReport): BugHunterReport {
  const persistentIssues = report.issues.slice(0, 5).map((issue, index) => ({
    ...issue,
    id: `baseline-${index + 1}`,
    timestamp: report.startedAt
  }));
  const resolvedIssue: CapturedIssue = {
    id: 'baseline-resolved-1',
    dedupeKey: 'console_error:http://127.0.0.1:4176/legacy:legacy widget failed before fix',
    type: 'console_error',
    severity: 'error',
    title: 'Console error',
    message: 'Legacy widget failed before fix',
    url: 'http://127.0.0.1:4176/legacy',
    actionPath: ['Legacy route smoke'],
    timestamp: report.startedAt
  };
  const issues = [...persistentIssues, resolvedIssue];

  return withReportContractViews({
    ...report,
    runId: '2026-07-01_000000_phase5-baseline',
    endedAt: report.startedAt,
    visitedPages: report.visitedPages.slice(0, Math.max(1, Math.min(3, report.visitedPages.length))),
    actions: report.actions.slice(0, Math.max(1, Math.min(5, report.actions.length))),
    issues,
    summary: {
      ...report.summary,
      actionsDiscovered: Math.max(1, Math.min(5, report.actions.length)),
      actionsExecuted: Math.max(1, Math.min(5, report.summary.actionsExecuted)),
      issuesFound: issues.length
    },
    artifacts: {
      ...report.artifacts,
      reportJsonPath: 'examples/reports/diff-baseline-report.json',
      reportMarkdownPath: 'fixture-only:baseline-markdown-not-generated',
      reportHtmlPath: 'fixture-only:baseline-html-not-generated',
      reproSpecPath: 'fixture-only:baseline-repro-not-generated'
    }
  });
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

void main();
