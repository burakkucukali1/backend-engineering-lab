import app from "./app.js";
import {
  connectRedis,
  disconnectRedis,
} from "./infrastructure/cache/redis.client.js";
import { logger } from "./infrastructure/logging/logger.js";

const PORT = Number(process.env.PORT) || 3000;

async function startServer(): Promise<void> {
  await connectRedis();

  logger.info("Redis connection established");

  const server = app.listen(PORT, () => {
    logger.info(
      {
        port: PORT,
      },
      "Server started successfully",
    );
  });

  let isShuttingDown = false;

  const shutdown = (signal: string) => {
    if (isShuttingDown) {
      return;
    }

    isShuttingDown = true;

    logger.info(
      {
        signal,
      },
      "Graceful shutdown started",
    );

    server.close(async (error) => {
      if (error) {
        logger.error(
          {
            err: error,
          },
          "HTTP server shutdown failed",
        );

        process.exit(1);
      }

      try {
        await disconnectRedis();

        logger.info("Redis connection closed");
        logger.info("Graceful shutdown completed");

        process.exit(0);
      } catch (shutdownError) {
        logger.error(
          {
            err: shutdownError,
          },
          "Graceful shutdown failed",
        );

        process.exit(1);
      }
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error: unknown) => {
  logger.fatal(
    {
      err: error,
    },
    "Application startup failed",
  );

  process.exit(1);
});
