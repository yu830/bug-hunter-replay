export const RUN_INDEX_SCHEMA_VERSION = 1;

export type RunIndexMode = 'run' | 'scan' | 'smoke';

export interface RunIndexEntry {
  runId: string;
  mode: RunIndexMode;
  target: string;
  startUrl: string;
  startedAt: string;
  endedAt: string;
  issuesFound: number;
  actionsDiscovered: number;
  actionsExecuted: number;
  networkEventsCaptured: number;
  artifactPaths: RunIndexArtifactPaths;
  reportJsonPath: string;
  reportMarkdownPath: string;
  reportHtmlPath: string;
  reproSpecPath: string;
  tracePath?: string;
}

export interface RunIndexArtifactPaths {
  reportJsonPath: string;
  reportMarkdownPath: string;
  reportHtmlPath: string;
  reproSpecPath: string;
  tracePath?: string;
}

export interface RunIndex {
  schemaVersion: number;
  updatedAt: string;
  runs: RunIndexEntry[];
}

export function parseRunIndexJson(raw: string, label = 'run index JSON'): RunIndex {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Invalid JSON in ${label}: ${errorMessage(error)}`);
  }

  return validateRunIndex(parsed, label);
}

export function validateRunIndex(value: unknown, label: string): RunIndex {
  if (!isRecord(value)) {
    throw new Error(`${label} must be a JSON object`);
  }

  const schemaVersion = requireNumber(value, 'schemaVersion', label);
  if (schemaVersion !== RUN_INDEX_SCHEMA_VERSION) {
    throw new Error(`${label}.schemaVersion ${schemaVersion} is not supported`);
  }

  const updatedAt = requireString(value, 'updatedAt', label);
  const runs = requireArray(value, 'runs', label).map((run, index) =>
    validateRunIndexEntry(run, `${label}.runs[${index}]`)
  );

  return {
    schemaVersion,
    updatedAt,
    runs
  };
}

function validateRunIndexEntry(value: unknown, label: string): RunIndexEntry {
  if (!isRecord(value)) {
    throw new Error(`${label} must be an object`);
  }

  const runId = requireString(value, 'runId', label);
  const mode = requireString(value, 'mode', label);
  if (mode !== 'run' && mode !== 'scan' && mode !== 'smoke') {
    throw new Error(`${label}.mode has unsupported mode '${mode}'`);
  }

  const startUrl = requireString(value, 'startUrl', label);
  const target = 'target' in value ? requireString(value, 'target', label) : startUrl;
  const startedAt = requireString(value, 'startedAt', label);
  const endedAt = requireString(value, 'endedAt', label);
  const issuesFound = requireNumber(value, 'issuesFound', label);
  const actionsDiscovered = requireNumber(value, 'actionsDiscovered', label);
  const actionsExecuted = requireNumber(value, 'actionsExecuted', label);
  const networkEventsCaptured = requireNumber(value, 'networkEventsCaptured', label);
  const reportJsonPath = requireString(value, 'reportJsonPath', label);
  const reportMarkdownPath = requireString(value, 'reportMarkdownPath', label);
  const reportHtmlPath = requireString(value, 'reportHtmlPath', label);
  const reproSpecPath = requireString(value, 'reproSpecPath', label);
  const artifactPaths =
    'artifactPaths' in value
      ? validateArtifactPaths(requireRecord(value, 'artifactPaths', label), `${label}.artifactPaths`)
      : { reportJsonPath, reportMarkdownPath, reportHtmlPath, reproSpecPath };

  if ('tracePath' in value) {
    const tracePath = requireString(value, 'tracePath', label);
    return {
      runId,
      mode,
      target,
      startUrl,
      startedAt,
      endedAt,
      issuesFound,
      actionsDiscovered,
      actionsExecuted,
      networkEventsCaptured,
      artifactPaths: { ...artifactPaths, tracePath: artifactPaths.tracePath ?? tracePath },
      reportJsonPath,
      reportMarkdownPath,
      reportHtmlPath,
      reproSpecPath,
      tracePath
    };
  }

  return {
    runId,
    mode,
    target,
    startUrl,
    startedAt,
    endedAt,
    issuesFound,
    actionsDiscovered,
    actionsExecuted,
    networkEventsCaptured,
    artifactPaths,
    reportJsonPath,
    reportMarkdownPath,
    reportHtmlPath,
    reproSpecPath
  };
}

function validateArtifactPaths(value: Record<string, unknown>, label: string): RunIndexArtifactPaths {
  const reportJsonPath = requireString(value, 'reportJsonPath', label);
  const reportMarkdownPath = requireString(value, 'reportMarkdownPath', label);
  const reportHtmlPath = requireString(value, 'reportHtmlPath', label);
  const reproSpecPath = requireString(value, 'reproSpecPath', label);
  if ('tracePath' in value) {
    return {
      reportJsonPath,
      reportMarkdownPath,
      reportHtmlPath,
      reproSpecPath,
      tracePath: requireString(value, 'tracePath', label)
    };
  }

  return {
    reportJsonPath,
    reportMarkdownPath,
    reportHtmlPath,
    reproSpecPath
  };
}

function requireRecord(source: Record<string, unknown>, key: string, label: string): Record<string, unknown> {
  const value = source[key];
  if (!isRecord(value)) {
    throw new Error(`${label}.${key} must be an object`);
  }

  return value;
}

function requireArray(source: Record<string, unknown>, key: string, label: string): unknown[] {
  const value = source[key];
  if (!Array.isArray(value)) {
    throw new Error(`${label}.${key} must be an array`);
  }

  return value;
}

function requireString(source: Record<string, unknown>, key: string, label: string): string {
  const value = source[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${label}.${key} must be a non-empty string`);
  }

  return value;
}

function requireNumber(source: Record<string, unknown>, key: string, label: string): number {
  const value = source[key];
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`${label}.${key} must be a finite number`);
  }

  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
