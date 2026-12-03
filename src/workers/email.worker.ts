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
import { logger } from "../infrastructure/logging/logger.js";

let worker: Worker<SendEmailJob> | undefined;
let isShuttingDown = false;

async function startWorker(): Promise<void> {
  await connectRedis();

  logger.info("Email worker Redis connection established");

  worker = new Worker<SendEmailJob>(
    EMAIL_QUEUE_NAME,
    async (job) => {
      if (!job.id) {
        throw new Error("Job ID is missing");
      }

      const lock = await acquireJobLock(job.id);

      if (lock.status === "already-processed") {
        logger.info(
          {
            jobId: job.id,
            event: "job_skipped",
            reason: "already_processed",
          },
          "Job already processed. Skipping",
        );

        return { success: true, skipped: true };
      }

      if (lock.status === "locked") {
        logger.warn(
          {
            jobId: job.id,
            event: "job_locked",
          },
          "Job is currently locked by another worker",
        );

        throw new Error(`Job ${job.id} is currently locked by another worker`);
      }

      try {
        logger.info(
          {
            jobId: job.id,
            userId: job.data.userId,
            event: "job_started",
            attempt: job.attemptsMade + 1,
          },
          "Email job processing started",
        );

        const { userId } = job.data;

        // Simulated email provider operation.
        await new Promise((resolve) => setTimeout(resolve, 2000));

        await markJobAsProcessed(job.id, lock.token);

        logger.info(
          {
            jobId: job.id,
            userId,
            event: "job_processed",
          },
          "Email job processed successfully",
        );

        return {
          success: true,
          userId,
          skipped: false,
        };
      } catch (error) {
        try {
          await releaseJobLock(job.id, lock.token);
        } catch (releaseError) {
          logger.error(
            {
              err: releaseError,
              jobId: job.id,
              event: "job_lock_release_failed",
            },
            "Failed to release job lock",
          );
        }

        throw error;
      }
    },
    {
      connection: createQueueConnection(),
      concurrency: 3,
    },
  );

  worker.on("completed", (job, result) => {
    logger.info(
      {
        jobId: job.id,
        event: "job_completed",
        result,
      },
      "Email job completed",
    );
  });

  worker.on("failed", (job, error) => {
    logger.error(
      {
        err: error,
        jobId: job?.id,
        attemptsMade: job?.attemptsMade,
        event: "job_failed",
      },
      "Email job failed",
    );
  });

  worker.on("error", (error) => {
    logger.error(
      {
        err: error,
        event: "worker_error",
      },
      "Email worker error",
    );
  });

  logger.info(
    {
      concurrency: 3,
      queue: EMAIL_QUEUE_NAME,
      event: "worker_started",
    },
    "Email worker is running",
  );
}

async function shutdown(): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info(
    {
      event: "worker_shutdown_started",
    },
    "Shutting down email worker",
  );

  try {
    if (worker) {
      await worker.close();
    }

    await disconnectRedis();

    logger.info(
      {
        event: "worker_shutdown_completed",
      },
      "Email worker stopped",
    );

    process.exitCode = 0;
  } catch (error) {
    logger.error(
      {
        err: error,
        event: "worker_shutdown_failed",
      },
      "Email worker shutdown failed",
    );

    process.exitCode = 1;
  }
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());

startWorker().catch(async (error: unknown) => {
  logger.fatal(
    {
      err: error,
      event: "worker_startup_failed",
    },
    "Failed to start email worker",
  );

  try {
    await disconnectRedis();
  } catch (disconnectError) {
    logger.error(
      {
        err: disconnectError,
        event: "redis_disconnect_failed",
      },
      "Redis disconnect failed during startup cleanup",
    );
  }

  process.exitCode = 1;
});
