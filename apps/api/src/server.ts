import "dotenv/config";
import mongoose from "mongoose";
import { env } from "./core/env.js";
import { connectDB } from "./core/db.js";
import { markShuttingDown } from "./core/health.js";
import { logger } from "./core/logger.js";
import app from "./app.js";

/** How long in-flight requests get to finish on shutdown before the process exits anyway. */
const SHUTDOWN_TIMEOUT_MS = 10_000;

// Connect to the database first, then accept requests
await connectDB();

const server = app.listen(env.PORT, () => {
  logger.info(`Server Started on http://localhost:${env.PORT}`);
});

let stopping = false;

/**
 * Stops taking new connections, lets in-flight requests finish, then closes
 * the database connection. Hosting platforms send SIGTERM before replacing
 * the process on a deploy; SIGINT is Ctrl+C.
 */
const shutdown = (signal: string): void => {
  if (stopping) return;
  stopping = true;
  logger.info({ signal }, "Shutting down");
  markShuttingDown();

  const timer = setTimeout(() => {
    logger.error("Shutdown timed out, exiting");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  timer.unref();

  server.close(async (error) => {
    if (error) logger.error({ err: error }, "Error while closing the server");
    await mongoose.disconnect();
    logger.info("Shutdown complete");
    process.exit(error ? 1 : 0);
  });
  // Idle keep-alive connections would otherwise hold close() open
  server.closeIdleConnections();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled promise rejection");
});
process.on("uncaughtException", (error) => {
  // The process may be in a broken state: log it and exit so the platform restarts it
  logger.fatal({ err: error }, "Uncaught exception");
  process.exit(1);
});
