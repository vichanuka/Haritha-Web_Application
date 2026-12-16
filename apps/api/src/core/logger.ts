import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { pino } from "pino";
import { pinoHttp } from "pino-http";
import { env } from "./env.js";

/**
 * Application logger. JSON lines in production (for the hosting platform's log
 * viewer), readable colored output in development, silent in tests.
 */
export const logger = pino({
  level:
    env.LOG_LEVEL ?? (env.NODE_ENV === "test" ? "silent" : env.isProduction ? "info" : "debug"),
  // Never write credentials to the logs
  redact: {
    paths: ["req.headers.authorization", "req.headers.cookie", 'res.headers["set-cookie"]'],
    censor: "[redacted]",
  },
  ...(env.NODE_ENV === "development" && {
    transport: {
      target: "pino-pretty",
      options: { translateTime: "SYS:HH:MM:ss", ignore: "pid,hostname" },
    },
  }),
});

const REQUEST_ID = /^[\w-]{1,64}$/;

/**
 * Logs each request once it finishes and gives it an id: the caller's
 * X-Request-Id if it looks safe, otherwise a new one. The id is sent back in
 * the X-Request-Id response header and is on every log line as req.id.
 */
export const requestLogger = pinoHttp({
  logger,
  genReqId: (req: IncomingMessage, res: ServerResponse) => {
    const incoming = req.headers["x-request-id"];
    const id = typeof incoming === "string" && REQUEST_ID.test(incoming) ? incoming : randomUUID();
    res.setHeader("X-Request-Id", id);
    return id;
  },
  customLogLevel: (_req, res, err) =>
    err || res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info",
  // Keep request lines short: method, url and id are enough
  serializers: {
    req: (req: { id: string; method: string; url: string }) => ({
      id: req.id,
      method: req.method,
      url: req.url,
    }),
    res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
  },
});
