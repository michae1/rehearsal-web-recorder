import { prisma } from "./prisma";

let hasValidatedConnection = false;

export async function ensureDatabaseConnection(): Promise<void> {
  if (hasValidatedConnection) {
    return;
  }

  try {
    await prisma.$connect();
    hasValidatedConnection = true;
  } catch (error) {
    console.error("Database connection validation failed", error);
    throw new Error(
      "Unable to connect to the database. Check DATABASE_URL in .env.local.",
    );
  }
}
