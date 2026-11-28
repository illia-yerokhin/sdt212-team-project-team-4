export const DEFAULT_MAX_REQUESTS_PER_MINUTE = 15;
export const DEFAULT_WINDOW_MS = 60_000;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
  error?: string;
}

export class SlidingWindowRateLimiter {
  private timestamps: number[] = [];

  constructor(
    private readonly maxRequests = DEFAULT_MAX_REQUESTS_PER_MINUTE,
    private readonly windowMs = DEFAULT_WINDOW_MS
  ) {}

  checkAndRecord(now = Date.now()): RateLimitResult {
    const windowStart = now - this.windowMs;
    this.timestamps = this.timestamps.filter((t) => t > windowStart);

    if (this.timestamps.length >= this.maxRequests) {
      const oldest = this.timestamps[0];
      const retryAfterMs = Math.max(1000, oldest + this.windowMs - now);
      const seconds = Math.ceil(retryAfterMs / 1000);
      return {
        allowed: false,
        remaining: 0,
        retryAfterMs,
        error: `Rate limit reached (${this.maxRequests} requests per minute). Please wait ${seconds}s before sending another message.`,
      };
    }

    this.timestamps.push(now);
    return {
      allowed: true,
      remaining: this.maxRequests - this.timestamps.length,
      retryAfterMs: 0,
    };
  }

  reset(): void {
    this.timestamps = [];
  }
}

export const defaultClientRateLimiter = new SlidingWindowRateLimiter();

/**
 * Raised when the app's own client limiter refuses a request. It is not a provider
 * error, so its message (with the wait time) is shown to the user unchanged.
 */
export class ClientRateLimitError extends Error {
  readonly retryAfterMs: number;
  constructor(message: string, retryAfterMs: number) {
    super(message);
    this.name = "ClientRateLimitError";
    this.retryAfterMs = retryAfterMs;
  }
}
