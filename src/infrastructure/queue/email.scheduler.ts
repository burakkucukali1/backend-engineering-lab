import { emailQueue } from "./email.queue.js";

export async function startEmailScheduler(): Promise<void> {
  await emailQueue.upsertJobScheduler(
    "email-scheduler-every-minute",
    {
      every: 60_000,
    },
    {
      name: "send-scheduled-email",
      data: {
        userId: "system",
        email: "scheduled@example.com",
        subject: "Scheduled Email",
        body: "This email was created by BullMQ Job Scheduler.",
      },
    },
  );

  console.log("Email scheduler registered");
}
