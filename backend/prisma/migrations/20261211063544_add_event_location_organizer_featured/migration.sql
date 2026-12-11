/*
  Warnings:

  - Added the required column `address` to the `events` table without a default value. This is not possible if the table is not empty.
  - Added the required column `city` to the `events` table without a default value. This is not possible if the table is not empty.
  - Added the required column `organizer` to the `events` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_events" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "organizer" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "priceInPaise" INTEGER NOT NULL,
    "totalSeats" INTEGER NOT NULL,
    "availableSeats" INTEGER NOT NULL,
    "imageUrl" TEXT,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_events" ("availableSeats", "category", "code", "createdAt", "date", "description", "id", "imageUrl", "name", "priceInPaise", "totalSeats", "updatedAt", "venue") SELECT "availableSeats", "category", "code", "createdAt", "date", "description", "id", "imageUrl", "name", "priceInPaise", "totalSeats", "updatedAt", "venue" FROM "events";
DROP TABLE "events";
ALTER TABLE "new_events" RENAME TO "events";
CREATE UNIQUE INDEX "events_code_key" ON "events"("code");
CREATE INDEX "events_date_idx" ON "events"("date");
CREATE INDEX "events_category_idx" ON "events"("category");
CREATE INDEX "events_city_idx" ON "events"("city");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
