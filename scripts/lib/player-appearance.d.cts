import type { PrismaClient } from "@prisma/client";

export const MAX_IMAGE_BYTES: number;
export const slots: readonly ["portrait", "fullBody"];
export function inspectImage(data: Uint8Array, declaredType?: string): Promise<
  { mimeType: "image/png" | "image/jpeg" | "image/webp" } | { error: string }
>;
export function appearanceSchema(prisma: PrismaClient): Promise<"current" | "legacy">;
