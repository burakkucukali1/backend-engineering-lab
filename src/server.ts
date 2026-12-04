import app from "./app.js";
import {
  connectRedis,
  disconnectRedis,
} from "./infrastructure/cache/redis.client.js";
import { logger } from "./infrastructure/logging/logger.js";
import { createMetricsServer } from "./infrastructure/monitoring/metrics.server.js";

const PORT = Number(process.env.PORT) || 3000;
const METRICS_PORT = Number(process.env.METRICS_PORT) || 9464;

async function startServer(): Promise<void> {
  await connectRedis();
  logger.info("Redis connection established");

  const metricsServer = createMetricsServer();

  await new Promise<void>((resolve, reject) => {
    metricsServer.once("error", reject);
    metricsServer.listen(METRICS_PORT, "0.0.0.0", () => {
      metricsServer.off("error", reject);
      logger.info({ port: METRICS_PORT }, "Prometheus metrics server started");
      resolve();
    });
  });

  const server = app.listen(PORT, () => {
    logger.info({ port: PORT }, "Server started successfully");
  });

  let isShuttingDown = false;

  const shutdown = (signal: string) => {
    if (isShuttingDown) return;

    isShuttingDown = true;

    logger.info({ signal }, "Graceful shutdown started");

    server.close(async (error) => {
      if (error) {
        logger.error({ err: error }, "HTTP server shutdown failed");
        process.exit(1);
      }

      try {
        await new Promise<void>((resolve, reject) => {
          metricsServer.close((closeError) => {
            if (closeError) reject(closeError);
            else resolve();
          });
        });

        await disconnectRedis();

        logger.info("Metrics server closed");
        logger.info("Redis connection closed");
        logger.info("Graceful shutdown completed");

        process.exit(0);
      } catch (shutdownError) {
        logger.error({ err: shutdownError }, "Graceful shutdown failed");

        process.exit(1);
      }
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error: unknown) => {
  logger.fatal({ err: error }, "Application startup failed");

  process.exit(1);
});
