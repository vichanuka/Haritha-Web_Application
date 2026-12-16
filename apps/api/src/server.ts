import "dotenv/config";
import { env } from "./core/env.js";
import { connectDB } from "./core/db.js";
import { logger } from "./core/logger.js";
import app from "./app.js";

// Connect to the database first, then accept requests
await connectDB();

app.listen(env.PORT, () => {
  logger.info(`Server Started on http://localhost:${env.PORT}`);
});
