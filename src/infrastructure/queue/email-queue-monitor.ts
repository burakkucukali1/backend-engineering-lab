import { emailQueue } from "./email.queue.js";

export async function getFailedEmailJobs() {
  const failedJobs = await emailQueue.getFailed(0, 49);

  return failedJobs.map((job) => ({
    id: job.id,
    name: job.name,
    data: job.data,
    failedReason: job.failedReason,
    attemptsMade: job.attemptsMade,
    timestamp: job.timestamp,
  }));
}

export async function retryFailedEmailJob(jobId: string): Promise<void> {
  const job = await emailQueue.getJob(jobId);

  if (!job) {
    throw new Error(`Email job not found: ${jobId}`);
  }

  if ((await job.getState()) !== "failed") {
    throw new Error(`Job ${jobId} is not in failed state`);
  }

  await job.retry();
}
