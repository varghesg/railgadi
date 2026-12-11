import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { ConfigError, loadConfig } from './config.js';
import type { Config } from './config.js';
import { createLogger } from './logging/logger.js';
import { createMockProvider } from './providers/mockProvider.js';

const SHUTDOWN_TIMEOUT_MS = 30_000;

function readConfig(): Config {
  try {
    const config = loadConfig();
    // Serve the built client when it sits next to the server in the repository.
    if (config.clientDir === undefined) {
      const builtClient = fileURLToPath(new URL('../../client/dist', import.meta.url));
      return { ...config, clientDir: builtClient };
    }
    return config;
  } catch (error) {
    // The logger needs a valid configuration, so report only the variable name.
    const message = error instanceof ConfigError ? error.message : 'Invalid configuration';
    process.stderr.write(`${message}\n`);
    process.exit(1);
  }
}

const config = readConfig();
const logger = createLogger(config.logLevel);
const app = createApp({ config, logger, provider: createMockProvider() });

const server = app.listen(config.port, config.host, () => {
  logger.info({ host: config.host, port: config.port }, 'server started');
});

function shutdown(signal: string): void {
  logger.info({ signal }, 'shutting down');
  const force = setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS);
  force.unref();
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
