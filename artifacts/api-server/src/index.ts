import "dotenv/config";
import app from "./app";
import { logger } from "./lib/logger";
import { connectDB } from "./lib/db";
import { configureCloudinary } from "./lib/cloudinary";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error("PORT environment variable is required but was not provided.");
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

configureCloudinary();

connectDB().then(() => {
  const server = app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }
    logger.info({ port }, "Server listening on port " + port);
  });
  server.setTimeout(120_000);
  server.keepAliveTimeout = 121_000;
  server.headersTimeout   = 122_000;
});
