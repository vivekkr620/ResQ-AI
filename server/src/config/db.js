import { connectPrisma, disconnectPrisma } from "../models/prismaClient.js";
import { logger } from "../utils/logger.js";

export async function connectDB() {
  try {
    await connectPrisma();
  } catch (error) {
    logger.error("Database connection failed:", error);
    throw error;
  }
}

export async function disconnectDB() {
  try {
    await disconnectPrisma();
  } catch (error) {
    logger.error("Database disconnect error:", error);
  }
}

// Health check for database connection
export async function checkDBHealth() {
  try {
    const { prisma } = await import("../models/prismaClient.js");
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (error) {
    logger.error("Database health check failed:", error);
    return false;
  }
}
