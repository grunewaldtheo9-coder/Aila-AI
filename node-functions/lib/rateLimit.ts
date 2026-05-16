// Simple in-memory per-IP rate limiter
// Tracks request counts per IP within a rolling time window

const requestCounts = new Map<string, { count: number; resetTime: number }>();

/**
 * Check whether the given IP is within the allowed rate limit.
 * Returns true if the request is allowed, false if it should be rejected.
 */
export function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute window
  const maxRequests = 20;

  const current = requestCounts.get(ip);

  if (!current || now > current.resetTime) {
    // First request in this window or window has expired — reset
    requestCounts.set(ip, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (current.count >= maxRequests) {
    return false;
  }

  current.count++;
  return true;
}

// Periodically clean up stale entries to prevent memory leaks
// Runs every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of requestCounts.entries()) {
    if (now > data.resetTime) {
      requestCounts.delete(ip);
    }
  }
}, 5 * 60 * 1000);
