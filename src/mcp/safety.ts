import { isAbsolute, relative, resolve } from 'node:path';

export type McpSafetyErrorCode =
  | 'SAFETY_UNSUPPORTED_URL'
  | 'SAFETY_REMOTE_TARGET_REFUSED'
  | 'SAFETY_SAME_ORIGIN_REQUIRED'
  | 'SAFETY_PATH_OUTSIDE_WORKSPACE';

export interface McpSafetyError {
  code: McpSafetyErrorCode;
  message: string;
  details: Record<string, unknown>;
}

export interface McpTargetSafetyOptions {
  allowRemoteOwned?: boolean;
  env?: NodeJS.ProcessEnv;
}

export type McpTargetSafetyDecision =
  | {
      allowed: true;
      url: URL;
      remoteOverride: boolean;
    }
  | {
      allowed: false;
      error: McpSafetyError;
    };

export type McpPathSafetyDecision =
  | {
      allowed: true;
      path: string;
    }
  | {
      allowed: false;
      error: McpSafetyError;
    };

export function evaluateMcpTargetSafety(
  rawUrl: string,
  options: McpTargetSafetyOptions = {}
): McpTargetSafetyDecision {
  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    return safetyError('SAFETY_UNSUPPORTED_URL', 'Target must be a valid HTTP(S) URL.', {
      url: rawUrl
    });
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return safetyError('SAFETY_UNSUPPORTED_URL', 'MCP browser tools only accept HTTP(S) URLs.', {
      url: rawUrl,
      protocol: url.protocol
    });
  }

  const host = normalizeHostname(url.hostname);
  const remoteOverride =
    options.allowRemoteOwned === true &&
    (options.env ?? process.env).BUGHUNTER_ALLOW_REMOTE_OWNED === '1';

  if (isAllowedLocalOrPrivateHost(host)) {
    return { allowed: true, url, remoteOverride: false };
  }

  if (remoteOverride) {
    return { allowed: true, url, remoteOverride: true };
  }

  return safetyError(
    'SAFETY_REMOTE_TARGET_REFUSED',
    'Remote public targets are refused by default. Use localhost/private-network targets, or set BUGHUNTER_ALLOW_REMOTE_OWNED=1 and pass allowRemoteOwned: true for an owned remote target.',
    {
      url: rawUrl,
      host,
      allowRemoteOwned: options.allowRemoteOwned === true,
      envOverrideEnabled: (options.env ?? process.env).BUGHUNTER_ALLOW_REMOTE_OWNED === '1'
    }
  );
}

export function evaluateMcpWorkspacePath(
  rawPath: string,
  options: { workspaceRoot?: string; purpose: string }
): McpPathSafetyDecision {
  const workspaceRoot = resolve(options.workspaceRoot ?? process.cwd());
  const resolvedPath = isAbsolute(rawPath) ? resolve(rawPath) : resolve(workspaceRoot, rawPath);
  const pathFromWorkspace = relative(workspaceRoot, resolvedPath);

  if (pathFromWorkspace === '' || (!pathFromWorkspace.startsWith('..') && !isAbsolute(pathFromWorkspace))) {
    return {
      allowed: true,
      path: resolvedPath
    };
  }

  return {
    allowed: false,
    error: {
      code: 'SAFETY_PATH_OUTSIDE_WORKSPACE',
      message: 'MCP report paths must stay inside the current Bug Hunter Replay workspace.',
      details: {
        path: rawPath,
        resolvedPath,
        workspaceRoot,
        purpose: options.purpose
      }
    }
  };
}

export function isAllowedLocalOrPrivateHost(hostname: string): boolean {
  const host = normalizeHostname(hostname);

  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
    return true;
  }

  const octets = parseIpv4(host);
  if (!octets) {
    return false;
  }

  const [first, second] = octets;
  return (
    first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  );
}

function normalizeHostname(hostname: string): string {
  return hostname.trim().replace(/^\[(.*)\]$/, '$1').toLowerCase();
}

function parseIpv4(hostname: string): [number, number, number, number] | undefined {
  const parts = hostname.split('.');
  if (parts.length !== 4) {
    return undefined;
  }

  const octets = parts.map((part) => {
    if (!/^\d{1,3}$/.test(part)) {
      return Number.NaN;
    }
    return Number(part);
  });

  if (octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) {
    return undefined;
  }

  return octets as [number, number, number, number];
}

function safetyError(
  code: McpSafetyErrorCode,
  message: string,
  details: Record<string, unknown>
): McpTargetSafetyDecision {
  return {
    allowed: false,
    error: {
      code,
      message,
      details
    }
  };
}
