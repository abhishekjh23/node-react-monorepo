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
      const message = formatIssues(parsed.error);
      logger.warn("Request validation failed", { path: req.originalUrl, source, error: message });
      res.status(400).json({ error: message });
      return;
    }

    await handler(parsed.data, req, res);
  });
}
