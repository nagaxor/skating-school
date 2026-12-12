-- CreateEnum
CREATE TYPE "ChildRequestStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateTable
CREATE TABLE "child_requests" (
    "id" TEXT NOT NULL,
    "guardian_id" TEXT NOT NULL,
    "status" "ChildRequestStatus" NOT NULL DEFAULT 'pending',
    "name" TEXT NOT NULL,
    "birth_reg" TEXT NOT NULL,
    "club_id" TEXT,
    "relation" TEXT NOT NULL DEFAULT 'Guardian',
    "data" JSONB NOT NULL,
    "note" TEXT,
    "student_id" TEXT,
    "decided_by_id" TEXT,
    "decided_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "child_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "child_requests_student_id_key" ON "child_requests"("student_id");

-- CreateIndex
CREATE INDEX "child_requests_status_created_at_idx" ON "child_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "child_requests_guardian_id_created_at_idx" ON "child_requests"("guardian_id", "created_at");

-- AddForeignKey
ALTER TABLE "child_requests" ADD CONSTRAINT "child_requests_guardian_id_fkey" FOREIGN KEY ("guardian_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_requests" ADD CONSTRAINT "child_requests_decided_by_id_fkey" FOREIGN KEY ("decided_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_requests" ADD CONSTRAINT "child_requests_club_id_fkey" FOREIGN KEY ("club_id") REFERENCES "clubs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "child_requests" ADD CONSTRAINT "child_requests_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id") ON DELETE SET NULL ON UPDATE CASCADE;

