import { Request, Response, NextFunction, RequestHandler } from "express";
import { logger } from "../logger";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

/**
 * Turns a bearer token into a user id, or returns null to reject the request.
 * This is the seam a real project fills in — verify a JWT signature, look up a
 * session, call an identity provider.
 */
export type TokenVerifier = (token: string) => string | null | Promise<string | null>;

/**
 * ⚠️  DEVELOPMENT STUB — DOES NOT AUTHENTICATE ANYONE.
 *
 * Accepts any bearer token and trusts it as the user id, so a caller can claim
 * to be any user simply by sending their id. That is fine for local development
 * and for the example slices in this template, and unacceptable anywhere else.
 *
 * Replace it by passing a real verifier to `createAuthMiddleware`; nothing else
 * in the app has to change, because every downstream layer only ever reads
 * `req.userId`.
 *
 * Note what else depends on this being real: the response cache keys on
 * `req.userId`, so a forged id reads another user's cached responses, and the
 * rate limiter buckets on it, so a caller can rotate tokens for a fresh quota.
 */
export const TRUST_CLIENT_STUB: TokenVerifier = (token) => token;

/**
 * Rejects requests without a well-formed `Authorization: Bearer <token>` header,
 * then resolves the token to a user id through `verifyToken`.
 */
export function createAuthMiddleware(
  verifyToken: TokenVerifier = TRUST_CLIENT_STUB,
): RequestHandler {
  return async function auth(req: Request, res: Response, next: NextFunction): Promise<void> {
    const header = req.headers.authorization;

    if (!header) {
      logger.warn("Missing Authorization header");
      res.status(401).json({ error: "Missing Authorization header" });
      return;
    }

    const parts = header.split(" ");
    if (parts.length !== 2 || parts[0] !== "Bearer") {
      logger.warn("Invalid Authorization header format");
      res.status(401).json({ error: "Invalid Authorization header format" });
      return;
    }

    // A verifier that throws is forwarded to `errorMiddleware` by Express.
    const userId = await verifyToken(parts[1]);

    if (!userId) {
      logger.warn("Rejected bearer token");
      res.status(401).json({ error: "Invalid or expired token" });
      return;
    }

    req.userId = userId;
    next();
  };
}
