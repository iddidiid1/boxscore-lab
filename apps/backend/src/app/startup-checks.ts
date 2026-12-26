import { prisma } from "../shared/db/prisma.js";
import { appearanceSchema } from "../../../../scripts/lib/player-appearance.cjs";

// Verify the database is reachable and initialized before accepting traffic.
// On failure, print an actionable message and exit non-zero rather than
// starting a server that will fail every request.
export async function verifyDatabase(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.error("[startup] DATABASE_URL is not set. Copy .env.example to .env, then run `pnpm app:init`.");
    process.exit(1);
  }

  try {
    if (await appearanceSchema(prisma) === "legacy") {
      throw new Error("Player appearance migration is pending. Back up the database and run `pnpm app:init`.");
    }
    if (!prisma.playerAppearanceImage) {
      throw new Error("Outdated Prisma Client. Stop the app and run `pnpm db:generate`.");
    }
  } catch (error) {
    console.error(`[startup] Database is not available or not initialized (DATABASE_URL=${process.env.DATABASE_URL}).`);
    console.error("[startup] Verify the target database and migrations. Use `pnpm app:init` for initialization or pending upgrades.");
    console.error(`[startup] Details: ${(error as Error).message}`);
    process.exit(1);
  }
}
