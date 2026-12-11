import { describe, expect, it } from 'vitest';
import { ConfigError, loadConfig } from '../../server/src/config.js';

describe('loadConfig', () => {
  it('uses safe defaults for local development', () => {
    const config = loadConfig({});
    expect(config).toMatchObject({
      nodeEnv: 'development',
      host: '127.0.0.1',
      port: 8080,
      trustProxy: 0,
      provider: 'mock',
      cacheTtlSeconds: 86_400,
      cacheMaxEntries: 500,
      rateLimitPerMinute: 30,
    });
  });

  it.each(['0.0.0.0', '::', '[::]', '*'])('rejects the wildcard address %s', (host) => {
    expect(() => loadConfig({ HOST: host })).toThrow(ConfigError);
  });

  it('requires an explicit HOST in production', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(ConfigError);
    expect(loadConfig({ NODE_ENV: 'production', HOST: '10.1.2.3' }).host).toBe('10.1.2.3');
  });

  it('names the variable but not its value in the error', () => {
    expect.assertions(2);
    try {
      loadConfig({ PORT: 'secret-value' });
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError);
      expect((error as Error).message).toBe('Invalid configuration: PORT');
    }
  });

  it('rejects values out of range or of the wrong kind', () => {
    expect(() => loadConfig({ PORT: '70000' })).toThrow(ConfigError);
    expect(() => loadConfig({ CACHE_TTL_SECONDS: '0' })).toThrow(ConfigError);
    expect(() => loadConfig({ PROVIDER: 'other' })).toThrow(ConfigError);
    expect(() => loadConfig({ LOG_LEVEL: 'verbose' })).toThrow(ConfigError);
  });
});
