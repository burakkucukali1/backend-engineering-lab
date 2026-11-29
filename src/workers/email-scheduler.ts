import "dotenv/config";
import { startEmailScheduler } from "../infrastructure/queue/email.scheduler.js";

startEmailScheduler()
  .then(() => {
    console.log("Email scheduler is running");
  })
  .catch((error: unknown) => {
    console.error("Failed to start email scheduler:", error);
    process.exitCode = 1;
  });
