/**
 * Seed script — cria o Super Admin inicial.
 * Uso: npx tsx src/database/seed.ts
 *
 * Executa apenas uma vez. Se o utilizador já existir, não faz nada.
 */

import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import { env } from "../config/env";
import User from "../models/User.model";
import { USER_ROLES } from "../constants";
import logger from "../utils/logger";

async function seed() {
  await mongoose.connect(env.MONGO_URI, { dbName: env.MONGO_DB_NAME });
  logger.info("Connected to MongoDB.");

  const existing = await User.findOne({ email: "mpanobryan7@gmail.com" });

  if (existing) {
    logger.info("Super Admin already exists — nothing to do.");
    await mongoose.disconnect();
    return;
  }

  await User.create({
    firstName: "Izere",
    lastName: "Admin",
    email: "mpanobryan7@gmail.com",
    password: "Admin@1234!",   // ← change this after first login
    role: USER_ROLES.SUPER_ADMIN,
    isActive: true,
  });

  logger.info("✅ Super Admin created:");
  logger.info("   Email   : mpanobryan7@gmail.com");
  logger.info("   Password: Admin@1234!");
  logger.info("   ⚠️  Change the password after first login!");

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
