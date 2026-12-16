import type { ErrorRequestHandler, RequestHandler } from "express";
import multer from "multer";

/** An error with an HTTP status: the error handler sends its message with that status. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Unknown routes get a JSON 404 instead of Express's HTML page. */
export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
};

interface MaybeHttpError {
  status?: number;
  type?: string;
  name?: string;
}

/**
 * Turns every error into { success: false, message } with a proper status code.
 * Internal details are logged, never sent to the client.
 */
export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, _next) => {
  let status = 500;
  let message = "Something went wrong. Please try again.";
  const e = (err ?? {}) as MaybeHttpError;

  if (err instanceof HttpError) {
    status = err.status;
    message = err.message;
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message =
      err.code === "LIMIT_FILE_SIZE" ? "Image must be 2 MB or smaller" : "Invalid file upload";
  } else if (e.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid JSON in request body";
  } else if (e.type === "entity.too.large") {
    status = 413;
    message = "Request body is too large";
  } else if (e.name === "CastError") {
    status = 400;
    message = "Invalid id";
  } else if (typeof e.status === "number" && e.status >= 400 && e.status < 500) {
    // e.g. a missing file under /images (404)
    status = e.status;
    message = e.status === 404 ? "Not found" : "Bad request";
  }

  if (status >= 500) req.log.error({ err }, "Unhandled error");
  res.status(status).json({ success: false, message });
};
