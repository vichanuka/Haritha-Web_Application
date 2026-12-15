import multer from "multer";
import { HttpError } from "../utils/httpError.js";

// Unknown routes get a JSON 404 instead of Express's HTML page.
export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: "Not found" });
};

// Turns every error into { success: false, message } with a proper status code.
// Internal details are logged, never sent to the client.
export const errorHandler = (err, req, res, _next) => {
  let status = 500;
  let message = "Something went wrong. Please try again.";

  if (err instanceof HttpError) {
    status = err.status;
    message = err.message;
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "Image must be 2 MB or smaller" : "Invalid file upload";
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Invalid JSON in request body";
  } else if (err.type === "entity.too.large") {
    status = 413;
    message = "Request body is too large";
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid id";
  } else if (err.status >= 400 && err.status < 500) {
    // e.g. a missing file under /images (404)
    status = err.status;
    message = err.status === 404 ? "Not found" : "Bad request";
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ success: false, message });
};
