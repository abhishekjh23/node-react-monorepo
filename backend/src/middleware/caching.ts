import { Request, Response, NextFunction, RequestHandler } from "express";
import NodeCache from "node-cache";
import { logger } from "../logger";

const DEFAULT_TTL_SECONDS = 900; // 15 minutes

/**
 * In-process response cache. Injected rather than module-global so each app
 * instance (including each test) gets its own isolated store.
 */
export class ResponseCache {
  private readonly cache: NodeCache;

  constructor(ttlSeconds = DEFAULT_TTL_SECONDS) {
    this.cache = new NodeCache({ stdTTL: ttlSeconds, checkperiod: 120 });
  }

  public get(key: string): unknown {
    return this.cache.get(key);
  }

  public set(key: string, value: unknown): void {
    this.cache.set(key, value);
  }

  /** Clears cached responses for a given user and path, regardless of query string. */
  public invalidate(userId: string, path: string): void {
    const prefix = `${userId}:${path}:`;
    const keys = this.cache.keys().filter((key) => key.startsWith(prefix));

    if (keys.length > 0) {
      this.cache.del(keys);
      logger.debug("Cache invalidated", { userId, path, count: keys.length });
    }
  }
}

/**
 * The collection a request addresses: `/notes/abc-123` → `/notes`.
 * Cache keys are built from `req.path`, so a write to any member of a
 * collection can invalidate every cached view of it.
 */
function collectionOf(path: string): string {
  return `/${path.split("/")[1] ?? ""}`;
}

/**
 * Caches GET responses and invalidates them on successful writes.
 *
 * Invalidation lives here rather than in the route handlers: routes should not
 * have to know a cache exists, nor keep a hardcoded path in sync with wherever
 * their router happens to be mounted.
 */
export function createCachingMiddleware(cache: ResponseCache): RequestHandler {
  return function caching(req: Request, res: Response, next: NextFunction): void {
    const originalJson = res.json.bind(res);

    if (req.method === "GET") {
      const cacheKey = `${req.userId}:${req.path}:${JSON.stringify(req.query)}`;
      const cached = cache.get(cacheKey);

      if (cached !== undefined) {
        logger.debug("Cache hit", { cacheKey });
        res.json(cached);
        return;
      }

      // Override res.json to cache successful responses before sending
      res.json = (body: unknown) => {
        if (isSuccess(res)) {
          cache.set(cacheKey, body);
        }
        return originalJson(body);
      };
    } else {
      // Resolved now, not inside the callback: by the time the response is
      // sent, Express has stripped the router's mount path from `req.path`.
      const collection = collectionOf(req.path);
      const userId = req.userId!;

      // A successful write drops every cached view of the collection it touched.
      res.json = (body: unknown) => {
        if (isSuccess(res)) {
          cache.invalidate(userId, collection);
        }
        return originalJson(body);
      };
    }

    next();
  };
}

function isSuccess(res: Response): boolean {
  return res.statusCode >= 200 && res.statusCode < 300;
}
