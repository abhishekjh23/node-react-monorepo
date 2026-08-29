import "dotenv/config";
import { config } from "./config";
import { createApp } from "./app";
import { createDependencies } from "./container";
import { logger } from "./logger";

const deps = createDependencies();
const app = createApp(deps, { upstreamRateLimit: config.upstreamRateLimitPerMinute });

const server = app.listen(config.port, () => {
  logger.info("Server started", { port: config.port });
});

// Graceful shutdown: stop accepting connections, then release the DB pool.
for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    logger.info("Shutting down", { signal });
    server.close(() => {
      void deps.prisma.$disconnect().finally(() => process.exit(0));
    });
  });
}
