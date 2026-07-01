#!/usr/bin/env node

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const VERSION = "0.1.0";

type CliResult = {
  code: number;
  stdout: string;
  stderr: string;
};

type ScanPreviewOptions = {
  url: string;
  outDir: string;
};

const helpText = `Bug Hunter Replay ${VERSION}

Local-first CLI scaffold for authorized AI app validation.

Usage:
  bug-hunter-replay --help
  bug-hunter-replay scan <url> --out <dir>

Phase 1 scope:
  The scan command validates CLI startup and writes a Phase 1 readiness note.
  Bounded crawling, safe action filtering, Playwright evidence capture, smoke
  mode, diff mode, and full JSON/Markdown/HTML reports are later-phase work.

Safety boundary:
  Use only with websites, demos, and local apps you own or are explicitly
  authorized to test. This CLI does not bypass login, submit destructive forms,
  upload files, make payments, or scan external targets.
`;

export async function main(args = process.argv.slice(2)): Promise<CliResult> {
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    return ok(helpText);
  }

  if (args.includes("--version") || args.includes("-v")) {
    return ok(`${VERSION}\n`);
  }

  const [command, ...rest] = args;
  if (command !== "scan") {
    return fail(`Unknown command: ${command}\n\n${helpText}`, 1);
  }

  return runScanPreview(parseScanArgs(rest));
}

function parseScanArgs(args: string[]): ScanPreviewOptions {
  const url = args[0];
  const outIndex = args.indexOf("--out");
  const outDir = outIndex >= 0 ? args[outIndex + 1] : "reports/demo-run";

  if (!url || url.startsWith("--")) {
    throw new Error("Missing required scan URL.");
  }

  if (outIndex >= 0 && !outDir) {
    throw new Error("Missing value for --out.");
  }

  return { url, outDir };
}

async function runScanPreview(options: ScanPreviewOptions): Promise<CliResult> {
  const target = new URL(options.url);

  if (!["http:", "https:"].includes(target.protocol)) {
    throw new Error("Scan URL must use http or https.");
  }

  const outputDir = path.resolve(options.outDir);
  await mkdir(outputDir, { recursive: true });

  const reportPath = path.join(outputDir, "phase-1-run.md");
  const report = [
    "# Bug Hunter Replay Phase 1 Run",
    "",
    "This file confirms the Phase 1 CLI startup path. It is not a full crawl,",
    "evidence capture, or regression report.",
    "",
    `- Target URL: ${target.href}`,
    `- Output directory: ${outputDir}`,
    "- Scope: authorized local or owned applications only",
    "- Deferred: bounded BFS, safe action filtering, Playwright capture, full reports",
    ""
  ].join("\n");

  await writeFile(reportPath, report, "utf8");

  return ok(
    [
      "Bug Hunter Replay Phase 1 scan preview",
      `Target: ${target.href}`,
      `Wrote: ${reportPath}`,
      "No browser crawling or page actions were executed in Phase 1.",
      ""
    ].join("\n")
  );
}

function ok(stdout: string): CliResult {
  return { code: 0, stdout, stderr: "" };
}

function fail(stderr: string, code: number): CliResult {
  return { code, stdout: "", stderr };
}

function isDirectRun(): boolean {
  const entry = process.argv[1];
  return Boolean(entry && import.meta.url === pathToFileURL(entry).href);
}

if (isDirectRun()) {
  main()
    .then((result) => {
      if (result.stdout) {
        process.stdout.write(result.stdout);
      }
      if (result.stderr) {
        process.stderr.write(result.stderr);
      }
      process.exitCode = result.code;
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      process.stderr.write(`${message}\n`);
      process.exitCode = 1;
    });
}
