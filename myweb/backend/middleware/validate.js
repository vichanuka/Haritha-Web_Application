import fs from "fs";

// Validates req.body against a zod schema. On success req.body is replaced by
// the parsed data (unknown fields removed). On failure: 400 with the first problem,
// and any file uploaded with the request is deleted.
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) {
    if (req.file?.path) fs.unlink(req.file.path, () => {});
    const issues = result.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
    return res.status(400).json({ success: false, message: issues[0].message, errors: issues });
  }
  req.body = result.data;
  next();
};
