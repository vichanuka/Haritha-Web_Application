import type { Request } from "express";
import { objectId } from "@haritha/shared/schemas";
import { HttpError } from "./errors.js";

/** req.params.id, checked to be a valid ObjectId (400 otherwise) */
export const idParam = (req: Request): string => {
  const parsed = objectId.safeParse(req.params.id);
  if (!parsed.success) throw new HttpError(400, "Invalid id");
  return parsed.data;
};
