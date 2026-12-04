import { createServer } from "node:http";
import { Registry, collectDefaultMetrics } from "prom-client";
import { logger } from "../logging/logger.js";

export const metricsRegistry = new Registry();

metricsRegistry.setDefaultLabels({
  service: process.env.SERVICE_NAME ?? "backend-engineering-lab",
  environment: process.env.NODE_ENV ?? "development",
});

collectDefaultMetrics({
  register: metricsRegistry,
});

export function createMetricsServer() {
  return createServer(async (req, res) => {
    if (req.method !== "GET" || req.url !== "/metrics") {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }

    try {
      const metrics = await metricsRegistry.metrics();

      res.writeHead(200, {
        "Content-Type": metricsRegistry.contentType,
      });

      res.end(metrics);
    } catch (error) {
      logger.error(
        { err: error, event: "metrics_scrape_failed" },
        "Failed to collect Prometheus metrics",
      );

      res.writeHead(500);
      res.end("Failed to collect metrics");
    }
  });
}
