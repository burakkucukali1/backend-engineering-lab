import "dotenv/config";
import { Worker } from "bullmq";
import type { SendEmailJob } from "../application/jobs/email/email-job.types.js";
import { EMAIL_QUEUE_NAME } from "../infrastructure/queue/email.queue.js";
import { createQueueConnection } from "../infrastructure/queue/queue.connection.js";
import {
  acquireJobLock,
  markJobAsProcessed,
  releaseJobLock,
} from "../infrastructure/queue/job-idempotency.service.js";
import {
  connectRedis,
  disconnectRedis,
} from "../infrastructure/cache/redis.client.js";

let worker: Worker<SendEmailJob> | undefined;
let isShuttingDown = false;

async function startWorker(): Promise<void> {
  // Worker sürecinin kendi node-redis bağlantısını aç.
  await connectRedis();

  worker = new Worker<SendEmailJob>(
    EMAIL_QUEUE_NAME,
    async (job) => {
      if (!job.id) {
        throw new Error("Job ID is missing");
      }

      const lock = await acquireJobLock(job.id);

      if (lock.status === "already-processed") {
        console.log(`Job ${job.id} already processed. Skipping.`);
        return { success: true, skipped: true };
      }

      if (lock.status === "locked") {
        throw new Error(`Job ${job.id} is currently locked by another worker`);
      }

      try {
        console.log(`Processing job ${job.id}`);

        const { userId, email, subject, body } = job.data;

        console.log("Email details:", {
          userId,
          email,
          subject,
          body,
        });

        await new Promise((resolve) => setTimeout(resolve, 2000));

        // Gerçek uygulamada burada e-posta sağlayıcısı çağrılır.
        await markJobAsProcessed(job.id, lock.token);

        console.log(`Job ${job.id} processed successfully`);

        return {
          success: true,
          userId,
          skipped: false,
        };
      } catch (error) {
        await releaseJobLock(job.id, lock.token);
        throw error;
      }
    },
    {
      connection: createQueueConnection(),
      concurrency: 3,
    },
  );

  worker.on("completed", (job) => {
    console.log(`Job ${job.id} completed`);
  });

  worker.on("failed", (job, error) => {
    console.error(`Job ${job?.id} failed:`, error.message);
  });

  worker.on("error", (error) => {
    console.error("Worker error:", error);
  });

  console.log("Email worker is running with concurrency: 3");
}

async function shutdown(): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log("Shutting down email worker...");

  try {
    if (worker) {
      await worker.close();
    }

    await disconnectRedis();

    console.log("Email worker stopped");
    process.exitCode = 0;
  } catch (error) {
    console.error("Worker shutdown error:", error);
    process.exitCode = 1;
  }
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

startWorker().catch(async (error: unknown) => {
  console.error("Failed to start email worker:", error);

  try {
    await disconnectRedis();
  } catch (disconnectError) {
    console.error("Redis disconnect error:", disconnectError);
  }

  process.exitCode = 1;
});
