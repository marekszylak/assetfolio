/**
 * Sliding-window rate limiter with concurrency control.
 *
 * - `maxPerWindow`: max requests allowed within `windowMs`
 * - `maxConcurrent`: max in-flight requests at any time
 *
 * When the limit is reached, callers are queued and
 * automatically retried once a slot opens up.
 */
export class RateLimiter {
  private readonly timestamps: number[] = [];
  private running = 0;
  private readonly queue: Array<{
    resolve: (value: void) => void;
  }> = [];

  constructor(
    private readonly maxPerWindow: number,
    private readonly windowMs: number,
    private readonly maxConcurrent: number,
  ) {}

  private cleanup(): void {
    const cutoff = Date.now() - this.windowMs;
    while (this.timestamps.length > 0 && this.timestamps[0]! < cutoff) {
      this.timestamps.shift();
    }
  }

  private tryDequeue(): void {
    this.cleanup();
    while (
      this.queue.length > 0 &&
      this.running < this.maxConcurrent &&
      this.timestamps.length < this.maxPerWindow
    ) {
      const next = this.queue.shift();
      if (next) {
        this.running++;
        this.timestamps.push(Date.now());
        next.resolve();
      }
    }
  }

  /**
   * Acquire a slot. Resolves when it's safe to make a request.
   * Call `release()` on the returned object when the request completes.
   */
  async acquire(): Promise<{ release: () => void }> {
    this.cleanup();

    if (
      this.running < this.maxConcurrent &&
      this.timestamps.length < this.maxPerWindow
    ) {
      this.running++;
      this.timestamps.push(Date.now());
    } else {
      await new Promise<void>((resolve) => {
        this.queue.push({ resolve });
        const delay =
          this.timestamps.length >= this.maxPerWindow
            ? this.windowMs - (Date.now() - this.timestamps[0]!) + 50
            : 100;
        setTimeout(() => this.tryDequeue(), delay);
      });
    }

    return {
      release: () => {
        this.running--;
        this.tryDequeue();
      },
    };
  }

  /**
   * Execute a function within the rate limit.
   */
  async schedule<T>(fn: () => Promise<T>): Promise<T> {
    const slot = await this.acquire();
    try {
      return await fn();
    } finally {
      slot.release();
    }
  }
}
