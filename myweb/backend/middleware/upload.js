import crypto from "crypto";
import fs from "fs";
import multer from "multer";
import { HttpError } from "../utils/httpError.js";

// Image uploads: JPEG, PNG or WebP only, at most 2 MB, saved under a random
// name (the uploader's file name is never used).
const EXTENSIONS = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const storage = multer.diskStorage({
  destination: "uploads",
  filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${EXTENSIONS[file.mimetype]}`),
});

export const uploadImage = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 10 },
  fileFilter: (req, file, cb) => {
    if (EXTENSIONS[file.mimetype]) return cb(null, true);
    cb(new HttpError(400, "Only JPEG, PNG or WebP images are allowed"));
  },
}).single("image");

// The browser-reported type can be faked, so also check the file's first bytes.
const looksLikeImage = (b) =>
  (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || // JPEG
  (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) || // PNG
  (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP"); // WebP

export const verifyImage = async (req, res, next) => {
  if (!req.file) return next();
  const handle = await fs.promises.open(req.file.path, "r");
  const { buffer } = await handle.read(Buffer.alloc(12), 0, 12, 0);
  await handle.close();
  if (!looksLikeImage(buffer)) {
    await fs.promises.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ success: false, message: "The file is not a valid image" });
  }
  next();
};
