#!/usr/bin/env node
import { pathToFileURL } from 'node:url';

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';

import { createBugHunterMcpServer } from './tools.js';

export async function startBugHunterMcpServer(): Promise<void> {
  const server = createBugHunterMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

const entrypoint = process.argv[1] ? pathToFileURL(process.argv[1]).href : undefined;

if (entrypoint === import.meta.url) {
  startBugHunterMcpServer().catch((error) => {
    console.error(
      JSON.stringify({
        ok: false,
        error: {
          code: 'MCP_SERVER_START_FAILED',
          message: error instanceof Error ? error.message : String(error)
        }
      })
    );
    process.exit(1);
  });
}
