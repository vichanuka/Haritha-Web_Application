import type { RequestHandler } from "express";

// Removes object keys that start with "$" or contain "." from the request body,
// so values like { "email": { "$ne": null } } cannot become MongoDB operators.
const clean = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".")) continue;
      out[key] = clean(v);
    }
    return out;
  }
  return value;
};

export const sanitizeBody: RequestHandler = (req, _res, next) => {
  if (req.body && typeof req.body === "object") req.body = clean(req.body);
  next();
};
