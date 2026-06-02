import http from "http";
import dotenv from "dotenv";

import { createApp } from "./app.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { initSocket } from "./config/socket.js";
import { logger } from "./utils/logger.js";

dotenv.config();

const PORT = Number(process.env.PORT || 5000);
const NODE_ENV = process.env.NODE_ENV || "development";
process.env.NODE_ENV = NODE_ENV;

async function start() {
  await connectDB();

  const httpServer = http.createServer();
  const corsOrigin = process.env.CORS_ORIGIN || "http://localhost:3000";
  const io = initSocket(httpServer, { corsOrigin });
  const app = createApp({ io });

  httpServer.on("request", app);

  httpServer.listen(PORT, () => {
    logger.info(`ResQ AI server running on port ${PORT} (${NODE_ENV})`);
  });

  // Graceful shutdown
  const shutdown = async (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    httpServer.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    // Force exit after 10 seconds
    setTimeout(() => {
      logger.error("Forced shutdown after timeout");
      process.exit(1);
    }, 10000);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((err) => {
  logger.error(err);
  process.exit(1);
});
