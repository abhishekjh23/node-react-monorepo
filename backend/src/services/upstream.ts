import { UpstreamError, UpstreamErrorKind } from "../http/upstream-error";
import { ServiceResult, serviceError } from "../types/result";
import { logger } from "../logger";

/** Transport failure kinds → client-facing responses. */
const RESPONSE_BY_KIND: Record<UpstreamErrorKind, { status: number; error: string }> = {
  bad_request: { status: 400, error: "Invalid request to upstream service" },
  not_found: { status: 404, error: "Resource not found" },
  rate_limited: { status: 502, error: "Upstream service unavailable" },
  // Deliberately indistinguishable from an outage to the client: our own
  // misconfiguration is not something a caller can act on, or should hear about.
  misconfigured: { status: 502, error: "Upstream service unavailable" },
  unavailable: { status: 502, error: "Upstream service unavailable" },
  unknown: { status: 500, error: "Internal server error" },
};

/**
 * Shared catch for every service that calls an upstream API: logs the failure
 * with its context and converts it into a `ServiceResult`.
 */
export function upstreamFailure(
  operation: string,
  err: unknown,
  context: Record<string, unknown> = {},
): ServiceResult<never> {
  const kind: UpstreamErrorKind = err instanceof UpstreamError ? err.kind : "unknown";
  const { status, error } = RESPONSE_BY_KIND[kind];
  const meta = {
    ...context,
    kind,
    error: err instanceof Error ? err.message : String(err),
  };

  if (kind === "misconfigured") {
    // Operator-actionable: the deployment's credentials or project setup are wrong.
    logger.error(
      `Upstream ${operation} rejected our credentials — check the API key and that the API is enabled`,
      meta,
    );
  } else if (status >= 500) {
    logger.error(`Upstream ${operation} failed`, meta);
  } else {
    logger.warn(`Upstream ${operation} rejected the request`, meta);
  }

  return serviceError(status, error);
}
