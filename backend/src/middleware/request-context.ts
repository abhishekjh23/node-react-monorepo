import { NextFunction, Request, RequestHandler, Response } from "express";
import { randomUUID } from "node:crypto";
import { runWithContext } from "../logger";

export const REQUEST_ID_HEADER = "x-request-id";

/** Accept an inbound id only if it is safe to echo into a header and a log line. */
const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{1,128}$/;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

function inboundRequestId(req: Request): string | null {
  const header = req.headers[REQUEST_ID_HEADER];
  const value = Array.isArray(header) ? header[0] : header;

  return value && SAFE_REQUEST_ID.test(value) ? value : null;
}

/**
 * Assigns every request an id, echoes it back so a caller can quote it, and
 * makes it (plus the caller) ambient for all logging downstream.
 *
 * Mounted before auth so that rejected requests are still traceable; `userId`
 * is filled in later, once auth has resolved it.
 */
export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const requestId = inboundRequestId(req) ?? randomUUID();

  req.requestId = requestId;
  res.setHeader(REQUEST_ID_HEADER, requestId);

  runWithContext({ requestId }, () => next());
}

/**
 * Adds the authenticated user to the ambient context. Separate from
 * `requestContext` because `req.userId` only exists after `authMiddleware`.
 */
export const attachUserToContext: RequestHandler = (req, _res, next) => {
  const context = req.requestId ? { requestId: req.requestId, userId: req.userId } : undefined;

  if (context) {
    runWithContext(context, () => next());
  } else {
    next();
  }
};
