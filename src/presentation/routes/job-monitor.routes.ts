import { Router } from "express";
import {
  getFailedEmailJobs,
  retryFailedEmailJob,
} from "../../infrastructure/queue/email-queue-monitor.js";

const router = Router();

router.get("/email/failed", async (_req, res, next) => {
  try {
    const jobs = await getFailedEmailJobs();

    res.status(200).json({
      count: jobs.length,
      jobs,
    });
  } catch (error) {
    next(error);
  }
});

router.post("/email/:jobId/retry", async (req, res, next) => {
  try {
    await retryFailedEmailJob(req.params.jobId);

    res.status(200).json({
      message: "Failed email job queued for retry",
      jobId: req.params.jobId,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
