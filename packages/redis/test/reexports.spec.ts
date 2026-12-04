import { describe, expect, it } from 'vitest';
import { Lock, RateLimiter } from '@ddd-ts-kit/kernel/application';
import { InMemoryLock, InMemoryRateLimiter } from '@ddd-ts-kit/kernel/infrastructure';
import * as contracts from '@ddd-ts-kit/testing/contracts';
import * as redis from '../src';
import * as redisTesting from '../src/testing';

describe('the names this package had before the ports moved to the kernel', () => {
  it('still gives the in-memory lock and rate limiter, which are those of the kernel', () => {
    expect(redis.InMemoryLock).toBe(InMemoryLock);
    expect(redis.InMemoryRateLimiter).toBe(InMemoryRateLimiter);
  });

  it('gives the lock and rate limiter ports as the classes of the kernel, which are their injection tokens', () => {
    expect(redis.Lock).toBe(Lock);
    expect(redis.RateLimiter).toBe(RateLimiter);
  });

  it('still gives the three contract suites, which are those of the testing package', () => {
    expect(redisTesting.cacheContract).toBe(contracts.cacheContract);
    expect(redisTesting.lockContract).toBe(contracts.lockContract);
    expect(redisTesting.rateLimiterContract).toBe(contracts.rateLimiterContract);
  });
});
