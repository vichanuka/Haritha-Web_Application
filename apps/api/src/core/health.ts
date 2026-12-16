import { Router } from "express";
import mongoose from "mongoose";

let shuttingDown = false;

/** Called on SIGTERM: /readyz starts failing so the load balancer stops sending traffic. */
export const markShuttingDown = (): void => {
  shuttingDown = true;
};

/**
 * Health checks for the hosting platform:
 *   /healthz  the process is up (liveness)
 *   /readyz   it can serve requests: database connected and not shutting down (readiness)
 */
export const healthRouter = Router();

healthRouter.get("/healthz", (_req, res) => {
  res.json({ status: "ok" });
});

healthRouter.get("/readyz", (_req, res) => {
  const database = mongoose.connection.readyState === mongoose.ConnectionStates.connected;
  const ready = database && !shuttingDown;
  res.status(ready ? 200 : 503).json({
    status: ready ? "ok" : "unavailable",
    checks: { database: database ? "ok" : "down", shuttingDown },
  });
});
