import { createClient } from "redis";
import { logger } from "../logging/logger.js";

const redisUrl = process.env.REDIS_URL;

if (!redisUrl) {
  throw new Error("REDIS_URL environment variable is missing");
}

export const redisClient = createClient({
  url: redisUrl,
});

redisClient.on("error", (error) => {
  logger.error(
    {
      err: error,
      service: "redis",
      event: "redis_client_error",
    },
    "Redis client error",
  );
});

redisClient.on("connect", () => {
  logger.info(
    {
      service: "redis",
      event: "redis_connecting",
    },
    "Redis connection established at transport level",
  );
});

redisClient.on("ready", () => {
  logger.info(
    {
      service: "redis",
      event: "redis_ready",
    },
    "Redis client is ready",
  );
});

redisClient.on("reconnecting", () => {
  logger.warn(
    {
      service: "redis",
      event: "redis_reconnecting",
    },
    "Redis client is reconnecting",
  );
});

redisClient.on("end", () => {
  logger.info(
    {
      service: "redis",
      event: "redis_connection_closed",
    },
    "Redis connection closed",
  );
});

export async function connectRedis(): Promise<void> {
  if (!redisClient.isOpen) {
    logger.info("Connecting to Redis");

    await redisClient.connect();

    logger.info("Redis connection successful");
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient.isOpen) {
    logger.info("Disconnecting from Redis");

    await redisClient.quit();

    logger.info("Redis disconnected successfully");
  }
}
