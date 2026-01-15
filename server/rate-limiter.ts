interface RateLimitEntry {
  count: number;
  resetAt: number;
}

class RateLimiter {
  private requests: Map<string, RateLimitEntry> = new Map();
  private windowMs: number;
  private maxRequests: number;

  constructor(windowMs: number = 60000, maxRequests: number = 100) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;

    setInterval(() => {
      this.cleanup();
    }, windowMs);
  }

  private cleanup() {
    const now = Date.now();
    for (const [key, entry] of this.requests.entries()) {
      if (entry.resetAt < now) {
        this.requests.delete(key);
      }
    }
  }

  isAllowed(identifier: string): { allowed: boolean; remaining: number; resetAt: number } {
    const now = Date.now();
    let entry = this.requests.get(identifier);

    if (!entry || entry.resetAt < now) {
      entry = {
        count: 0,
        resetAt: now + this.windowMs,
      };
      this.requests.set(identifier, entry);
    }

    entry.count++;
    const remaining = Math.max(0, this.maxRequests - entry.count);
    
    return {
      allowed: entry.count <= this.maxRequests,
      remaining,
      resetAt: entry.resetAt,
    };
  }
}

export const apiRateLimiter = new RateLimiter(60000, 100);

export const aiRateLimiter = new RateLimiter(60000, 10);

export const weatherRateLimiter = new RateLimiter(60000, 30);

export function getClientIdentifier(req: { ip?: string; headers?: { [key: string]: string | string[] | undefined } }): string {
  const forwarded = req.headers?.['x-forwarded-for'];
  if (forwarded) {
    const ip = Array.isArray(forwarded) ? forwarded[0] : forwarded.split(',')[0];
    return ip.trim();
  }
  return req.ip || 'unknown';
}
