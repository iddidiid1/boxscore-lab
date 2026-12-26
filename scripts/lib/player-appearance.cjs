// Shared by the HTTP handlers and offline backup checks. Never transcode the original.
const sharp = require("sharp");

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const APPEARANCE_MIGRATION = "20261226071148_player_appearance";
const slots = ["portrait", "fullBody"];
const pngSignature = Buffer.from("89504e470d0a1a0a", "hex");
const pngEnd = Buffer.from("0000000049454e44ae426082", "hex");

// A decoder may successfully render all rows even if the final IEND chunk is missing.
function hasPngEnd(bytes) {
  for (let offset = pngSignature.length; offset + 12 <= bytes.length;) {
    if (bytes.subarray(offset, offset + 12).equals(pngEnd)) return true;
    offset += 12 + bytes.readUInt32BE(offset);
  }
  return false;
}

async function inspectImage(data, declaredType) {
  if (!data?.byteLength || data.byteLength > MAX_IMAGE_BYTES) {
    return { error: "Choose a non-empty image up to 10 MB." };
  }
  const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  // Only pass the three supported binary formats to the decoder.
  let mimeType;
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    mimeType = "image/jpeg";
  } else if (bytes.subarray(0, 8).equals(pngSignature)) {
    if (!hasPngEnd(bytes)) return { error: "The PNG image is incomplete." };
    mimeType = "image/png";
  } else if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") {
    if (bytes.readUInt32LE(4) + 8 > bytes.length) return { error: "The WebP image is incomplete." };
    mimeType = "image/webp";
  } else {
    return { error: "Use a PNG, JPEG or WebP image." };
  }
  if (declaredType && declaredType !== "application/octet-stream" && declaredType !== mimeType) {
    return { error: "The declared media type does not match the image." };
  }

  try {
    // Header inspection alone can accept truncated images. stats() decodes all pixels.
    const image = sharp(bytes, { animated: true, failOn: "warning" });
    const { format } = await image.metadata();
    if ("image/" + format !== mimeType) return { error: "Unexpected image format." };
    await image.stats();
    return { mimeType };
  } catch {
    return { error: "The image could not be decoded." };
  }
}

// Pre-feature backups remain restorable. A missing table after migration is corruption.
async function appearanceSchema(prisma) {
  const migrations = await prisma.$queryRaw`
    SELECT migration_name, finished_at IS NULL AS incomplete
    FROM _prisma_migrations WHERE rolled_back_at IS NULL`;
  if (!migrations.length || migrations.some(row => row.incomplete)) {
    throw new Error("Database migrations are incomplete.");
  }
  const migrated = migrations.some(row => row.migration_name === APPEARANCE_MIGRATION);
  const tables = await prisma.$queryRaw`
    SELECT name FROM sqlite_master WHERE type = 'table' AND name IN ('Player', 'PlayerAppearanceImage')`;
  if (!tables.some(row => row.name === "Player") ||
      migrated !== tables.some(row => row.name === "PlayerAppearanceImage")) {
    throw new Error("Player appearance tables do not match the migration history.");
  }
  return migrated ? "current" : "legacy";
}

module.exports = { slots, MAX_IMAGE_BYTES, inspectImage, appearanceSchema };
