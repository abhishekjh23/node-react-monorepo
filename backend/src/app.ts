import express from "express";
import helmet from "helmet";
import { AppDependencies } from "./container";
import { corsMiddleware } from "./middleware/cors";
import { createAuthMiddleware, TokenVerifier } from "./middleware/auth";
import { createCachingMiddleware } from "./middleware/caching";
import { errorMiddleware } from "./middleware/error";
import { requestContext, attachUserToContext } from "./middleware/request-context";
import { createUpstreamRateLimiter } from "./middleware/rate-limit";
import { createNotesRouter } from "./routes/notes";
import { createWeatherRouter } from "./routes/weather";

export interface AppOptions {
  /** Requests per user per minute against routes that call a third party. */
  upstreamRateLimit?: number;
  /** Replace the development auth stub with real token verification. */
  verifyToken?: TokenVerifier;
}

export function createApp(deps: AppDependencies, options: AppOptions = {}) {
  const app = express();

  // Correlation first, so even rejected requests are traceable.
  app.use(requestContext);

  // Defaults, deliberately: this is a JSON API that serves no HTML, so nothing
  // here needs inline scripts or styles and the default CSP can stand as-is.
  app.use(helmet());

  app.use(express.json({ limit: "100kb" }));
  app.use(corsMiddleware);

  // Health check — no auth required
  app.get("/api/v1/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Protected routes
  app.use(
    "/api/v1",
    createAuthMiddleware(options.verifyToken),
    attachUserToContext,
    createCachingMiddleware(deps.cache),
  );

  // Only the route that calls a third party is rate limited; notes hit our own database.
  const upstreamLimiter = createUpstreamRateLimiter(options.upstreamRateLimit);

  app.use("/api/v1/notes", createNotesRouter(deps.notesService));
  app.use("/api/v1/weather", upstreamLimiter, createWeatherRouter(deps.weatherService));

  // Error middleware — catches anything an `asyncHandler` forwards
  app.use(errorMiddleware);

  return app;
}
