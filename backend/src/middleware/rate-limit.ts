import rateLimit from "express-rate-limit";
import { RequestHandler } from "express";
import { logger } from "../logger";

const WINDOW_MS = 60_000;
const UPSTREAM_LIMIT = 60; // requests per user per minute

/**
 * Guards the routes that call a third-party API, where traffic costs quota or
 * money. Mounted after the auth middleware, so `req.userId` is always set —
 * unauthenticated traffic is rejected before it can cost anything.
 *
 * Two limits worth stating plainly:
 *  - the store is in-process, so with N replicas the effective limit is N×,
 *    the same ceiling as the response cache. A real deployment wants the Redis
 *    store.
 *  - the key is whatever the auth middleware resolved. Under the default auth
 *    stub that is the client-chosen token, so a caller can rotate it for a
 *    fresh bucket. This is a quota guard against accidental hammering, not a
 *    security control; that needs real authentication.
 */
export function createUpstreamRateLimiter(limit = UPSTREAM_LIMIT): RequestHandler {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: (req) => req.userId!,
    handler: (req, res) => {
      logger.warn("Rate limit exceeded", { userId: req.userId, path: req.originalUrl });
      res.status(429).json({ error: "Too many requests — please slow down" });
    },
  });
}
