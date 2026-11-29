import { emailQueue } from "../../../infrastructure/queue/email.queue.js";
import type { SendEmailJob } from "./email-job.types.js";

export async function sendEmailJob(
  data: SendEmailJob,
  delay = 0,
): Promise<string | undefined> {
  const job = await emailQueue.add("send-email", data, {
    delay,
  });

  return job.id;
}
