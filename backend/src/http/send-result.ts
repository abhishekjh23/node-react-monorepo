import { Response } from "express";
import { ServiceResult } from "../types/result";

/**
 * Single place where a `ServiceResult` becomes an HTTP response, so no route
 * has to re-implement the success/error branch.
 */
export function sendResult<T>(res: Response, result: ServiceResult<T>, successStatus = 200): void {
  if (result.success) {
    res.status(successStatus).json(result.data);
  } else {
    res.status(result.status).json({ error: result.error });
  }
}
