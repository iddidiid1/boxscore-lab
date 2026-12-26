-- CreateTable
CREATE TABLE "PlayerAppearanceImage" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "playerId" INTEGER NOT NULL,
    "slot" TEXT NOT NULL CHECK ("slot" IN ('portrait', 'fullBody')),
    "mimeType" TEXT NOT NULL CHECK ("mimeType" IN ('image/png', 'image/jpeg', 'image/webp')),
    "data" BLOB NOT NULL CHECK (typeof("data") = 'blob' AND length("data") BETWEEN 1 AND 10485760),
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PlayerAppearanceImage_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "PlayerAppearanceImage_playerId_slot_key" ON "PlayerAppearanceImage"("playerId", "slot");
