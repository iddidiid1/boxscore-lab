import { Prisma } from "@prisma/client";
import { inspectImage, slots } from "../../../../../scripts/lib/player-appearance.cjs";
import { prisma } from "../../shared/db/prisma.js";
import { ApiError, type ErrorDetail } from "../../shared/errors/api-error.js";

export type Slot = typeof slots[number];
export type AppearanceChanges = Partial<Record<Slot, "remove" | { mimeType: string; data: Uint8Array<ArrayBuffer> }>>;

function playerNotFound() {
  return new ApiError(404, "PLAYER_NOT_FOUND", "Player not found.");
}

async function metadata(tx: Prisma.TransactionClient, slug: string) {
  const row = await tx.player.findUnique({
    where: { slug },
    select: {
      id: true, slug: true, name: true, number: true, position: true, isActive: true,
      team: { select: { id: true, slug: true, name: true, primaryColor: true, archivedAt: true } },
      appearanceImages: { select: { id: true, slot: true, mimeType: true, createdAt: true } }
    }
  });
  if (!row) throw playerNotFound();
  const { appearanceImages, ...player } = row;
  const readOnlyReasons: string[] = [];
  if (!player.isActive) readOnlyReasons.push("PLAYER_INACTIVE");
  if (player.team.archivedAt) readOnlyReasons.push("TEAM_ARCHIVED");

  function image(slot: Slot) {
    const entry = appearanceImages.find(item => item.slot === slot);
    return entry ? { id: entry.id, mimeType: entry.mimeType, createdAt: entry.createdAt } : null;
  }
  const portrait = image("portrait");
  const fullBody = image("fullBody");
  return {
    player, canEdit: readOnlyReasons.length === 0, readOnlyReasons,
    version: `${portrait?.id ?? 0}:${fullBody?.id ?? 0}`,
    images: { portrait, fullBody }
  };
}

export function getAppearance(slug: string) {
  return prisma.$transaction(tx => metadata(tx, slug));
}

export async function getAppearanceImage(slug: string, slot: Slot, id: number) {
  const row = await prisma.$transaction(tx => tx.player.findUnique({
    where: { slug },
    select: { appearanceImages: { where: { slot, id }, select: { data: true, mimeType: true } } }
  }));
  if (!row) throw playerNotFound();
  const image = row.appearanceImages[0];
  if (!image) {
    throw new ApiError(404, "APPEARANCE_IMAGE_NOT_FOUND", "Image not found.",
      [{ field: slot, message: "Refresh the player appearance." }]);
  }
  const checked = await inspectImage(image.data, image.mimeType);
  if ("error" in checked || checked.mimeType !== image.mimeType) {
    throw new ApiError(500, "APPEARANCE_IMAGE_UNREADABLE", "Unable to read image.",
      [{ field: slot, message: "The stored image could not be decoded." }]);
  }
  return image;
}

export async function saveAppearance(slug: string, baseVersion: string, changes: AppearanceChanges) {
  try {
    return await prisma.$transaction(async tx => {
      const current = await metadata(tx, slug);
      if (!current.canEdit) {
        const details: ErrorDetail[] = [];
        if (!current.player.isActive) details.push({ field: "player.isActive", message: "Inactive player." });
        if (current.player.team.archivedAt) details.push({ field: "player.team.archivedAt", message: "Team archived." });
        throw new ApiError(422, "APPEARANCE_READ_ONLY", "Appearance is read-only.", details);
      }
      if (current.version !== baseVersion) {
        throw new ApiError(409, "APPEARANCE_VERSION_CONFLICT", "Images changed elsewhere. Reload saved images.");
      }
      const playerId = current.player.id;
      for (const slot of slots) {
        const change = changes[slot];
        if (!change) continue;
        // New row IDs make old image URLs and stale edits distinguishable after replacement.
        await tx.playerAppearanceImage.deleteMany({ where: { playerId, slot } });
        if (change !== "remove") {
          await tx.playerAppearanceImage.create({ data: { playerId, slot, ...change }, select: { id: true } });
        }
      }
      return metadata(tx, slug);
    }, { timeout: 15000 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError &&
        ["P1008", "P2024", "P2034"].includes(error.code)) {
      throw new ApiError(503, "APPEARANCE_WRITE_BUSY", "Database is busy. Check saved images and retry.");
    }
    throw error;
  }
}
