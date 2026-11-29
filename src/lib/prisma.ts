import { PrismaClient } from "@prisma/client";

const prismaGlobal = globalThis as typeof globalThis & {
  broodshiftPrisma?: PrismaClient;
};

export function getPrismaClient() {
  if (!process.env.DATABASE_URL) return null;
  prismaGlobal.broodshiftPrisma ??= new PrismaClient();
  return prismaGlobal.broodshiftPrisma;
}
