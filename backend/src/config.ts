function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  port: parseInt(process.env.PORT || "3000", 10),
  databaseUrl: required("DATABASE_URL"),
  /** Requests per caller per minute against the routes that call a third party. */
  upstreamRateLimitPerMinute: parseInt(process.env.UPSTREAM_RATE_LIMIT_PER_MINUTE || "60", 10),
  allowedCorsUrls: required("ALLOWED_CORS_URLS")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
};
