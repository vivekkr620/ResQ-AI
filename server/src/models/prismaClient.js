import { PrismaClient } from "@prisma/client";
import { logger } from "../utils/logger.js";

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__resqPrisma ||
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "info", "warn", "error"]
        : ["warn", "error"],
    datasources: {
      db: {
        url: process.env.DATABASE_URL + "&connection_timeout=10",
      },
    },
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__resqPrisma = prisma;
}

export async function connectPrisma() {
  try {
    await prisma.$connect();
    logger.info("Prisma connected");
  } catch (error) {
    logger.error("Prisma connection error:", error);
    throw error;
  }
}

export async function disconnectPrisma() {
  await prisma.$disconnect();
  logger.info("Prisma disconnected");
}
