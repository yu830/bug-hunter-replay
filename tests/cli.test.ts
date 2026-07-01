import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { main } from "../src/cli.js";

describe("Phase 1 CLI", () => {
  it("prints help without executing a scan", async () => {
    const result = await main(["--help"]);

    expect(result.code).toBe(0);
    expect(result.stdout).toContain("Phase 1 scope");
    expect(result.stdout).toContain("Safety boundary");
  });

  it("writes a truthful Phase 1 run note for scan preview", async () => {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), "bhr-"));

    try {
      const result = await main([
        "scan",
        "http://127.0.0.1:4173",
        "--out",
        tempDir
      ]);

      expect(result.code).toBe(0);
      expect(result.stdout).toContain("No browser crawling");

      const report = await readFile(path.join(tempDir, "phase-1-run.md"), "utf8");
      expect(report).toContain("not a full crawl");
      expect(report).toContain("http://127.0.0.1:4173/");
    } finally {
      await rm(tempDir, { recursive: true, force: true });
    }
  });
});
