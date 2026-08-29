import { Request, RequestHandler, Response } from "express";
import { ZodType } from "zod";
import { asyncHandler } from "../http/async-handler";
import { logger } from "../logger";

type Source = "query" | "body" | "params";

type ValidatedHandler<T> = (input: T, req: Request, res: Response) => Promise<void> | void;

function formatIssues(error: { issues: Array<{ path: PropertyKey[]; message: string }> }): string {
  return error.issues
    .map((issue) => {
      const field = issue.path.map(String).join(".");
      return field ? `${field}: ${issue.message}` : issue.message;
    })
    .join(", ");
}

function reject(req: Request, res: Response, source: string, message: string): void {
  logger.warn("Request validation failed", { path: req.originalUrl, source, error: message });
  res.status(400).json({ error: message });
}

/**
 * Validates one part of the request against a Zod schema and hands the parsed,
 * typed value to the handler. Rejected input never reaches a service, and
 * unknown keys are stripped rather than forwarded to the database.
 *
 * Wraps the handler in `asyncHandler`, so rejections reach `errorMiddleware`.
 */
export function withValidation<T>(
  source: Source,
  schema: ZodType<T>,
  handler: ValidatedHandler<T>,
): RequestHandler {
  return asyncHandler(async (req, res) => {
    const parsed = schema.safeParse(req[source]);

    if (!parsed.success) {
      reject(req, res, source, formatIssues(parsed.error));
      return;
    }

    await handler(parsed.data, req, res);
  });
}

/** One schema per request part; each key present is validated. */
type Schemas = Partial<{ [S in Source]: ZodType }>;

type Validated<S extends Schemas> = {
  [K in keyof S]: S[K] extends ZodType<infer T> ? T : never;
};

/**
 * The same contract as `withValidation` for routes that need more than one part
 * of the request — the common case being an id in the path plus a body.
 *
 * Parts are validated in a fixed order (params, query, body) and the first
 * failure wins, so an unparseable id is reported before the body is examined.
 */
export function withValidatedRequest<S extends Schemas>(
  schemas: S,
  handler: ValidatedHandler<Validated<S>>,
): RequestHandler {
  const sources = (["params", "query", "body"] as const).filter((s) => schemas[s]);

  return asyncHandler(async (req, res) => {
    const validated = {} as Validated<S>;

    for (const source of sources) {
      const parsed = schemas[source]!.safeParse(req[source]);

      if (!parsed.success) {
        reject(req, res, source, formatIssues(parsed.error));
        return;
      }

      validated[source as keyof S] = parsed.data as Validated<S>[keyof S];
    }

    await handler(validated, req, res);
  });
}
