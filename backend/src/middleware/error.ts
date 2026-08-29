import { Request, Response, NextFunction } from "express";
import { logger } from "../logger";

export function errorMiddleware(err: Error, req: Request, res: Response, _next: NextFunction) {
  logger.error("Unhandled error", { error: err.message, stack: err.stack });

  // Echo the correlation id so a caller can quote it in a bug report.
  res.status(500).json({ error: "Internal server error", requestId: req.requestId });
}
