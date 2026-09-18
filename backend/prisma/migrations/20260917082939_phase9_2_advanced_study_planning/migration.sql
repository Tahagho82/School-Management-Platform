-- CreateEnum
CREATE TYPE "StudyPlanStatus" AS ENUM ('DRAFT', 'ACTIVE', 'COMPLETED', 'ARCHIVED');

-- DropIndex
DROP INDEX "StudyPlan_counselorId_idx";

-- AlterTable
ALTER TABLE "StudyPlan" ADD COLUMN     "status" "StudyPlanStatus" NOT NULL DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "StudyPlanItem" ADD COLUMN     "courseId" TEXT;

-- AlterTable
ALTER TABLE "WorkReport" ADD COLUMN     "studyPlanItemId" TEXT;

-- CreateIndex
CREATE INDEX "StudyPlan_counselorId_status_idx" ON "StudyPlan"("counselorId", "status");

-- CreateIndex
CREATE INDEX "StudyPlanItem_studyPlanId_scheduledDate_idx" ON "StudyPlanItem"("studyPlanId", "scheduledDate");

-- CreateIndex
CREATE INDEX "WorkReport_studentId_studyPlanItemId_idx" ON "WorkReport"("studentId", "studyPlanItemId");

-- AddForeignKey
ALTER TABLE "StudyPlanItem" ADD CONSTRAINT "StudyPlanItem_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkReport" ADD CONSTRAINT "WorkReport_studyPlanItemId_fkey" FOREIGN KEY ("studyPlanItemId") REFERENCES "StudyPlanItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
