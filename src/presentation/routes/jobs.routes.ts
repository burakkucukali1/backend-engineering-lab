import { Router } from "express";
import { sendEmailJob } from "../../application/jobs/email/send-email.job.js";

const router = Router();

router.post("/email", async (_req, res, next) => {
  try {
    const jobId = await sendEmailJob({
      userId: "test-user-1",
      email: "test@example.com",
      subject: "BullMQ Test",
      body: "This email was processed by a BullMQ worker.",
    });

    res.status(202).json({
      message: "Email job added to queue",
      jobId,
    });
  } catch (error) {
    next(error);
  }
});

router.post("/email/delayed", async (_req, res, next) => {
  try {
    const delay = 30_000;

    const jobId = await sendEmailJob(
      {
        userId: "test-user-1",
        email: "test@example.com",
        subject: "Delayed Email Test",
        body: "This email was scheduled 30 seconds ago.",
      },
      delay,
    );

    res.status(202).json({
      message: "Delayed email job scheduled",
      jobId,
      delay,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
