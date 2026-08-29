/**
 * Transport-level failure kinds for outbound calls. The client that made the
 * call translates its provider's wire errors into these, so no service depends
 * on a particular provider's status semantics.
 *
 * Mirrors `RepositoryError` on the persistence side — both outbound seams
 * report failures the same way.
 */
export type UpstreamErrorKind =
  | "bad_request"
  | "not_found"
  | "rate_limited"
  /** Our credentials or project setup are wrong — never the caller's fault. */
  | "misconfigured"
  | "unavailable"
  | "unknown";

export class UpstreamError extends Error {
  constructor(
    public readonly kind: UpstreamErrorKind,
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "UpstreamError";
  }
}
