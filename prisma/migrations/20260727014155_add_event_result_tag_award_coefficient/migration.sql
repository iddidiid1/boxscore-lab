-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_EventResultTag" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "eventId" INTEGER NOT NULL,
    "slug" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "isWinnerTag" BOOLEAN NOT NULL DEFAULT false,
    "rankingPoints" INTEGER NOT NULL DEFAULT 0,
    "awardCoefficient" REAL NOT NULL DEFAULT 1.0,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "EventResultTag_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_EventResultTag" ("eventId", "id", "isWinnerTag", "label", "rankingPoints", "slug", "sortOrder") SELECT "eventId", "id", "isWinnerTag", "label", "rankingPoints", "slug", "sortOrder" FROM "EventResultTag";
DROP TABLE "EventResultTag";
ALTER TABLE "new_EventResultTag" RENAME TO "EventResultTag";
CREATE INDEX "EventResultTag_eventId_idx" ON "EventResultTag"("eventId");
CREATE INDEX "EventResultTag_sortOrder_idx" ON "EventResultTag"("sortOrder");
CREATE UNIQUE INDEX "EventResultTag_eventId_slug_key" ON "EventResultTag"("eventId", "slug");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
