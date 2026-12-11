import { describe, expect, it } from 'vitest';
import { TtlCache } from '../../server/src/services/cache.js';

describe('TtlCache', () => {
  it('expires entries after their lifetime', () => {
    let time = 0;
    const cache = new TtlCache<string>({ ttlMs: 1000, maxEntries: 10, now: () => time });
    cache.set('a', 'value');

    time = 999;
    expect(cache.get('a')).toBe('value');
    time = 1000;
    expect(cache.get('a')).toBeUndefined();
    expect(cache.size).toBe(0);
  });

  it('drops the oldest entry when full', () => {
    const cache = new TtlCache<number>({ ttlMs: 1000, maxEntries: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);

    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toBe(2);
    expect(cache.get('c')).toBe(3);
    expect(cache.size).toBe(2);
  });
});
