import app from "./app.js";
import {
  connectRedis,
  disconnectRedis,
} from "./infrastructure/cache/redis.client.js";

const PORT = Number(process.env.PORT) || 3000;

async function startServer(): Promise<void> {
  await connectRedis();

  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    console.log("Shutting down server...");

    server.close(async () => {
      await disconnectRedis();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
