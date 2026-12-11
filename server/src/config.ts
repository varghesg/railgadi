export type NodeEnvironment = 'development' | 'production' | 'test';
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface Config {
  nodeEnv: NodeEnvironment;
  host: string;
  port: number;
  /** Number of proxy hops in front of the server; 0 means none. */
  trustProxy: number;
  provider: 'mock';
  cacheTtlSeconds: number;
  cacheMaxEntries: number;
  rateLimitPerMinute: number;
  providerTimeoutMs: number;
  logLevel: LogLevel;
  /** Folder with the built client, or undefined when the server should not serve it. */
  clientDir: string | undefined;
}

/** Thrown for an invalid configuration. Names the variable only, never its value. */
export class ConfigError extends Error {
  constructor(variable: string) {
    super(`Invalid configuration: ${variable}`);
    this.name = 'ConfigError';
  }
}

type Env = Readonly<Record<string, string | undefined>>;

// The server must bind to an explicit address, never to every interface.
const WILDCARD_HOSTS = new Set(['0.0.0.0', '::', '::0', '[::]', '0:0:0:0:0:0:0:0', '0', '*']);

function integer(env: Env, name: string, fallback: number, min: number, max: number): number {
  const raw = env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  if (!/^\d+$/.test(raw)) {
    throw new ConfigError(name);
  }
  const value = Number(raw);
  if (value < min || value > max) {
    throw new ConfigError(name);
  }
  return value;
}

function oneOf<T extends string>(env: Env, name: string, allowed: readonly T[], fallback: T): T {
  const raw = env[name];
  if (raw === undefined || raw === '') {
    return fallback;
  }
  const match = allowed.find((value) => value === raw);
  if (match === undefined) {
    throw new ConfigError(name);
  }
  return match;
}

/** Reads and validates configuration from environment variables. */
export function loadConfig(env: Env = process.env): Config {
  const nodeEnv = oneOf<NodeEnvironment>(
    env,
    'NODE_ENV',
    ['development', 'production', 'test'],
    'development',
  );

  const rawHost = env['HOST'];
  if (nodeEnv === 'production' && (rawHost === undefined || rawHost === '')) {
    throw new ConfigError('HOST');
  }
  const host = rawHost === undefined || rawHost === '' ? '127.0.0.1' : rawHost.trim();
  if (WILDCARD_HOSTS.has(host.toLowerCase())) {
    throw new ConfigError('HOST');
  }

  const clientDir = env['CLIENT_DIST_DIR'];

  return {
    nodeEnv,
    host,
    port: integer(env, 'PORT', 8080, 1, 65535),
    trustProxy: integer(env, 'TRUST_PROXY', 0, 0, 10),
    provider: oneOf(env, 'PROVIDER', ['mock'], 'mock'),
    cacheTtlSeconds: integer(env, 'CACHE_TTL_SECONDS', 86_400, 1, 604_800),
    cacheMaxEntries: integer(env, 'CACHE_MAX_ENTRIES', 500, 1, 100_000),
    rateLimitPerMinute: integer(env, 'RATE_LIMIT_PER_MINUTE', 30, 1, 100_000),
    providerTimeoutMs: integer(env, 'PROVIDER_TIMEOUT_MS', 8000, 100, 60_000),
    logLevel: oneOf<LogLevel>(env, 'LOG_LEVEL', ['debug', 'info', 'warn', 'error'], 'info'),
    clientDir: clientDir === undefined || clientDir === '' ? undefined : clientDir,
  };
}
