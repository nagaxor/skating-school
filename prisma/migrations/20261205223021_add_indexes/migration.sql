-- DropIndex
DROP INDEX "notices_date_idx";

-- CreateIndex
CREATE INDEX "instructors_club_id_idx" ON "instructors"("club_id");

-- CreateIndex
CREATE INDEX "notices_audience_date_idx" ON "notices"("audience", "date");