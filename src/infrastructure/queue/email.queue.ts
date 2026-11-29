import { Queue } from "bullmq";
import { createQueueConnection } from "./queue.connection.js";
import type { SendEmailJob } from "../../application/jobs/email/email-job.types.js";

export const EMAIL_QUEUE_NAME = "email-queue";

export const emailQueue = new Queue<SendEmailJob>(EMAIL_QUEUE_NAME, {
  connection: createQueueConnection(),
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});
