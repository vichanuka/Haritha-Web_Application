import fs from "fs";
import type { RequestHandler } from "express";
import type { ZodType } from "zod";

/**
 * Validates req.body against a zod schema. On success req.body is replaced by
 * the parsed data (unknown fields removed). On failure: 400 with the first
 * problem, and any file uploaded with the request is deleted.
 */
export const validate =
  (schema: ZodType): RequestHandler =>
  (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      if (req.file?.path) fs.unlink(req.file.path, () => {});
      const errors = result.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      res
        .status(400)
        .json({ success: false, message: errors[0]?.message ?? "Invalid request", errors });
      return;
    }
    req.body = result.data;
    next();
  };
