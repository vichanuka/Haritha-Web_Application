import crypto from "crypto";
import fs from "fs";
import type { RequestHandler } from "express";
import multer from "multer";
import { IMAGE_MAX_BYTES, IMAGE_MIME_TYPES } from "@haritha/shared/constants";
import { HttpError } from "../errors.js";

// Image uploads: JPEG, PNG or WebP only, at most 2 MB, saved under a random
// name (the uploader's file name is never used).
type ImageMime = (typeof IMAGE_MIME_TYPES)[number];
const EXTENSIONS: Record<ImageMime, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
const isImageMime = (mime: string): mime is ImageMime => mime in EXTENSIONS;

export const UPLOADS_DIR = "uploads";

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (_req, file, cb) =>
    cb(
      null,
      `${crypto.randomUUID()}${isImageMime(file.mimetype) ? EXTENSIONS[file.mimetype] : ""}`,
    ),
});

export const uploadImage = multer({
  storage,
  limits: { fileSize: IMAGE_MAX_BYTES, files: 1, fields: 10 },
  fileFilter: (_req, file, cb) => {
    if (isImageMime(file.mimetype)) return cb(null, true);
    cb(new HttpError(400, "Only JPEG, PNG or WebP images are allowed"));
  },
}).single("image");

// The browser-reported type can be faked, so also check the file's first bytes.
const looksLikeImage = (b: Buffer): boolean =>
  (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || // JPEG
  (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) || // PNG
  (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP"); // WebP

export const verifyImage: RequestHandler = async (req, res, next) => {
  if (!req.file) return next();
  const handle = await fs.promises.open(req.file.path, "r");
  const { buffer } = await handle.read(Buffer.alloc(12), 0, 12, 0);
  await handle.close();
  if (!looksLikeImage(buffer)) {
    await fs.promises.unlink(req.file.path).catch(() => {});
    res.status(400).json({ success: false, message: "The file is not a valid image" });
    return;
  }
  next();
};
