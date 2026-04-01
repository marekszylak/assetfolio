import { RateLimiter } from './rate-limiter';

describe('RateLimiter', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should allow requests under the concurrency limit', async () => {
    const limiter = new RateLimiter(100, 60_000, 3);
    const order: number[] = [];

    const task = (id: number) =>
      limiter.schedule(() => {
        order.push(id);
        return Promise.resolve(id);
      });

    await Promise.all([task(1), task(2), task(3)]);
    expect(order).toEqual([1, 2, 3]);
  });

  it('should enforce concurrency limit', async () => {
    const limiter = new RateLimiter(100, 60_000, 2);
    const running: number[] = [];
    let maxRunning = 0;

    const task = () =>
      limiter.schedule(async () => {
        running.push(1);
        maxRunning = Math.max(maxRunning, running.length);
        await new Promise((r) => setTimeout(r, 10));
        running.pop();
      });

    jest.useRealTimers();
    await Promise.all([task(), task(), task(), task()]);
    expect(maxRunning).toBeLessThanOrEqual(2);
  });

  it('should enforce window rate limit', async () => {
    const limiter = new RateLimiter(3, 1000, 10);
    const results: number[] = [];

    jest.useRealTimers();
    for (let i = 0; i < 3; i++) {
      await limiter.schedule(() => {
        results.push(Date.now());
        return Promise.resolve();
      });
    }

    expect(results).toHaveLength(3);
  });

  it('schedule should return the function result', async () => {
    const limiter = new RateLimiter(10, 60_000, 5);
    jest.useRealTimers();

    const result = await limiter.schedule(() => Promise.resolve(42));
    expect(result).toBe(42);
  });

  it('schedule should propagate errors', async () => {
    const limiter = new RateLimiter(10, 60_000, 5);
    jest.useRealTimers();

    await expect(
      limiter.schedule(() => Promise.reject(new Error('boom'))),
    ).rejects.toThrow('boom');
  });

  it('should release slot even when function throws', async () => {
    const limiter = new RateLimiter(10, 60_000, 1);
    jest.useRealTimers();

    await limiter
      .schedule(() => Promise.reject(new Error('fail')))
      .catch(() => {});

    const result = await limiter.schedule(() => Promise.resolve('ok'));
    expect(result).toBe('ok');
  });

  describe('acquire / release', () => {
    it('should acquire and release slots manually', async () => {
      const limiter = new RateLimiter(10, 60_000, 2);
      jest.useRealTimers();

      const slot1 = await limiter.acquire();
      const slot2 = await limiter.acquire();

      slot1.release();
      slot2.release();

      const slot3 = await limiter.acquire();
      slot3.release();
    });
  });
});
