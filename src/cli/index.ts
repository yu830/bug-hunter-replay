#!/usr/bin/env node
import { pathToFileURL } from 'node:url';

import { Command, InvalidArgumentError } from 'commander';

import { renderDiffConsoleSummary, runDiff } from '../commands/diff.js';
import { runSmoke } from '../commands/smoke.js';
import { runBugHunter } from './commands/run.js';

const VERSION = '0.0.0';
const SAFETY_NOTICE =
  'Safety notice: use only on websites, demos, and local apps you own or are explicitly authorized to test. Same-origin and destructive-action guardrails are enabled by default.';

export function normalizeCliArgv(argv: string[]): string[] {
  if (argv[2] === '--') {
    return [argv[0] ?? '', argv[1] ?? '', ...argv.slice(3)];
  }

  return argv;
}

export function parsePositiveInteger(value: string): number {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new InvalidArgumentError(`'${value}' is invalid`);
  }

  return parsed;
}

export function createCliProgram(): Command {
  const program = new Command();

  program
    .name('bug-hunter')
    .description('Playwright-based Web bug auto-exploration CLI')
    .version(VERSION);

  const runCommand = program
    .command('run')
    .alias('scan')
    .argument('<url>', 'target URL to explore')
    .description('explore a URL and generate bug reports')
    .option('--max-depth <number>', 'maximum exploration depth', parsePositiveInteger, 2)
    .option('--max-actions <number>', 'maximum actions to execute', parsePositiveInteger, 50)
    .option(
      '--timeout <number>',
      'navigation and action timeout in milliseconds',
      parsePositiveInteger,
      10000
    )
    .option(
      '--slow-threshold <number>',
      'slow request threshold in milliseconds',
      parsePositiveInteger,
      3000
    )
    .option('--output <path>', 'reports output directory', './reports')
    .option('--headful', 'run browser in headful mode', false)
    .option(
      '--same-origin-only',
      'keep cross-origin targets skipped; the integrated explorer never executes cross-origin navigation',
      true
    )
    .option('--trace', 'collect Playwright trace when available', true)
    .option('--no-trace', 'disable Playwright trace collection')
    .action(async (url: string, options: Record<string, string | boolean | undefined>) => {
      console.warn(SAFETY_NOTICE);
      const report = await runBugHunter(url, options);
      console.log(`Report written to ${report.artifacts.reportJsonPath}`);
    });

  runCommand.addHelpText(
    'after',
    `

Safety:
  Only scan websites, demos, and local apps you own or are explicitly authorized to test.
  The default run is same-origin and skips destructive-looking actions.
  Cross-origin navigation is never executed by the integrated explorer; cross-origin targets are recorded as skipped.`
  );

  program
    .command('diff')
    .argument('<baseline-report-json>', 'baseline report.json file')
    .argument('<current-report-json>', 'current report.json file')
    .description('compare two existing Bug Hunter Replay JSON reports')
    .option('--output <path>', 'directory for diff-report.json and diff-report.md')
    .addHelpText(
      'after',
      `

Notes:
  Diff mode reads existing local report.json files only. It does not scan, crawl, open browsers, or make network requests.`
    )
    .action(
      async (
        baselineReportJson: string,
        currentReportJson: string,
        options: { output?: string }
      ) => {
        const diff = await runDiff(baselineReportJson, currentReportJson, options);
        console.log(renderDiffConsoleSummary(diff));
        if (options.output) {
          console.log(`Diff artifacts written to ${options.output}`);
        }
      }
    );

  program
    .command('smoke')
    .argument('<url>', 'base URL to check')
    .description('quickly check authorized same-origin routes and generate a report')
    .option('--routes <routes>', 'comma-separated routes or URLs to check', '/')
    .option('--timeout <number>', 'navigation timeout in milliseconds', parsePositiveInteger, 10000)
    .option(
      '--slow-threshold <number>',
      'slow request threshold in milliseconds',
      parsePositiveInteger,
      3000
    )
    .option('--output <path>', 'reports output directory', './reports')
    .option('--headful', 'run browser in headful mode', false)
    .option('--same-origin-only', 'keep cross-origin routes skipped by default', true)
    .option('--trace', 'collect Playwright trace when available', false)
    .option('--no-trace', 'disable Playwright trace collection')
    .addHelpText(
      'after',
      `

Safety:
  Smoke mode only opens authorized routes. It does not click page actions, submit forms, bypass login, or cross origin by default.`
    )
    .action(async (url: string, options: Record<string, string | boolean | undefined>) => {
      console.warn(SAFETY_NOTICE);
      const report = await runSmoke(url, options);
      console.log(`Smoke report written to ${report.artifacts.reportJsonPath}`);
    });

  return program;
}

const entrypoint = process.argv[1] ? pathToFileURL(process.argv[1]).href : undefined;

if (entrypoint === import.meta.url) {
  createCliProgram().parse(normalizeCliArgv(process.argv));
}
