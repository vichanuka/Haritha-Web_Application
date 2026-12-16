import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./core/env.js";
import { errorHandler, notFound } from "./core/errors.js";
import { healthRouter } from "./core/health.js";
import { requestLogger } from "./core/logger.js";
import { sanitizeBody } from "./core/middleware/sanitize.js";
import { UPLOADS_DIR } from "./core/middleware/upload.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { cartRouter } from "./modules/cart/cart.routes.js";
import { plantRouter } from "./modules/catalog/plant.routes.js";
import { orderRouter } from "./modules/orders/order.routes.js";

/**
 * The Express app, without starting a server or connecting to the database.
 * server.ts runs it; tests import it directly.
 */
const app = express();

app.set("trust proxy", env.TRUST_PROXY);
app.disable("x-powered-by");

// Before the request logger: health checks run every few seconds
app.use(healthRouter);
app.use(requestLogger);

// Security headers. Images are loaded by the storefront and admin panel from
// another origin, so cross-origin resource loading is allowed.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
// Only the storefront and admin panel may call the API from a browser.
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || env.CORS_ORIGINS.includes(origin)),
    credentials: true,
  }),
);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(sanitizeBody);

app.use("/api/plant", plantRouter);
app.use("/images", express.static(UPLOADS_DIR, { fallthrough: false }));
app.use("/api/user", authRouter);
app.use("/api/cart", cartRouter);
app.use("/api/order", orderRouter);

app.get("/", (_req, res) => {
  res.send("API Working");
});

app.use(notFound);
app.use(errorHandler);

export default app;
