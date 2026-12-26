import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as typeof globalThis & {
  unimatePrisma?: PrismaClient;
};

export function getPrismaClient() {
  if (globalForPrisma.unimatePrisma) return globalForPrisma.unimatePrisma;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for database access.");
  }

  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  globalForPrisma.unimatePrisma = client;
  return client;
}
