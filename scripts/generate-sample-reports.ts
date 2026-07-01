import { cp, mkdir, rm } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Server } from 'node:http';

import { runBugHunter } from '../src/cli/commands/run.js';
import { writeHtmlReport } from '../src/report/html_report.js';
import { writeJsonReport } from '../src/report/json_report.js';
import { writeMarkdownReport } from '../src/report/markdown_report.js';
import { writeReproSpec } from '../src/report/repro_spec.js';
import { startDemoSiteServer } from '../tests/fixtures/demo-site/server.js';
import type { BugHunterReport } from '../src/types/report.js';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const examplesRoot = join(repoRoot, 'examples', 'reports');
const generatedRoot = join(examplesRoot, '.generated');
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

    await rm(join(examplesRoot, 'screenshots'), { recursive: true, force: true });
    await cp(join(runPath, 'screenshots'), join(examplesRoot, 'screenshots'), { recursive: true });
    await writeJsonReport(sampleReport, join(examplesRoot, 'sample-report.json'));
    await writeMarkdownReport(sampleReport, join(examplesRoot, 'sample-report.md'));
    await writeHtmlReport(sampleReport, join(examplesRoot, 'sample-report.html'));
    await writeReproSpec(sampleReport, join(examplesRoot, 'repro.spec.ts'));

    console.log(`Sample reports generated from ${startUrl}`);
    console.log(relative(repoRoot, join(examplesRoot, 'sample-report.json')));
    console.log(relative(repoRoot, join(examplesRoot, 'sample-report.md')));
    console.log(relative(repoRoot, join(examplesRoot, 'sample-report.html')));
    console.log(relative(repoRoot, join(examplesRoot, 'repro.spec.ts')));
  } finally {
    await closeServer(server);
    await rm(generatedRoot, { recursive: true, force: true });
  }
}

function normalizeSampleReport(report: BugHunterReport): BugHunterReport {
  return {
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
  };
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
