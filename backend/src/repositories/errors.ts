/**
 * Persistence-level failure kinds. The repository translates driver-specific
 * errors (Prisma codes) into these, so no layer above it depends on Prisma —
 * and no layer below it needs to know about HTTP.
 */
export type RepositoryErrorKind =
  "conflict" | "not_found" | "invalid_reference" | "invalid_input" | "unavailable" | "unknown";

export class RepositoryError extends Error {
  constructor(
    public readonly kind: RepositoryErrorKind,
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "RepositoryError";
  }
}
