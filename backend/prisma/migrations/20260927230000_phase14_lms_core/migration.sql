-- CreateEnum
CREATE TYPE "MaterialType" AS ENUM ('TEXT', 'FILE', 'VIDEO', 'LINK');

-- AlterEnum
ALTER TYPE "AuditResource" ADD VALUE 'LMS_WORKSPACE';
ALTER TYPE "AuditResource" ADD VALUE 'LMS_MODULE';
ALTER TYPE "AuditResource" ADD VALUE 'LMS_LESSON';
ALTER TYPE "AuditResource" ADD VALUE 'LMS_MATERIAL';

-- AlterTable
ALTER TABLE "Assignment" ADD COLUMN "workspaceId" TEXT,
ADD COLUMN "lessonId" TEXT;

-- CreateTable
CREATE TABLE "LmsWorkspace" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "classTeacherId" TEXT,
    "title" TEXT,
    "description" TEXT,
    "syllabus" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LmsWorkspace_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LmsModule" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LmsModule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LmsLesson" (
    "id" TEXT NOT NULL,
    "moduleId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LmsLesson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LmsMaterial" (
    "id" TEXT NOT NULL,
    "lessonId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" "MaterialType" NOT NULL DEFAULT 'TEXT',
    "content" TEXT,
    "url" TEXT,
    "fileUrl" TEXT,
    "mediaId" TEXT,
    "orderIndex" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LmsMaterial_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LmsWorkspace_classId_courseId_teacherId_key" ON "LmsWorkspace"("classId", "courseId", "teacherId");

-- CreateIndex
CREATE INDEX "LmsWorkspace_schoolId_idx" ON "LmsWorkspace"("schoolId");

-- CreateIndex
CREATE INDEX "LmsWorkspace_classId_idx" ON "LmsWorkspace"("classId");

-- CreateIndex
CREATE INDEX "LmsWorkspace_courseId_idx" ON "LmsWorkspace"("courseId");

-- CreateIndex
CREATE INDEX "LmsWorkspace_teacherId_idx" ON "LmsWorkspace"("teacherId");

-- CreateIndex
CREATE INDEX "LmsWorkspace_isPublished_idx" ON "LmsWorkspace"("isPublished");

-- CreateIndex
CREATE INDEX "LmsModule_workspaceId_idx" ON "LmsModule"("workspaceId");

-- CreateIndex
CREATE INDEX "LmsModule_status_idx" ON "LmsModule"("status");

-- CreateIndex
CREATE INDEX "LmsModule_isPublished_idx" ON "LmsModule"("isPublished");

-- CreateIndex
CREATE INDEX "LmsLesson_moduleId_idx" ON "LmsLesson"("moduleId");

-- CreateIndex
CREATE INDEX "LmsLesson_status_idx" ON "LmsLesson"("status");

-- CreateIndex
CREATE INDEX "LmsLesson_isPublished_idx" ON "LmsLesson"("isPublished");

-- CreateIndex
CREATE INDEX "LmsMaterial_lessonId_idx" ON "LmsMaterial"("lessonId");

-- CreateIndex
CREATE INDEX "LmsMaterial_mediaId_idx" ON "LmsMaterial"("mediaId");

-- CreateIndex
CREATE INDEX "LmsMaterial_status_idx" ON "LmsMaterial"("status");

-- CreateIndex
CREATE INDEX "LmsMaterial_isPublished_idx" ON "LmsMaterial"("isPublished");

-- CreateIndex
CREATE INDEX "Assignment_workspaceId_idx" ON "Assignment"("workspaceId");

-- CreateIndex
CREATE INDEX "Assignment_lessonId_idx" ON "Assignment"("lessonId");

-- AddForeignKey
ALTER TABLE "Assignment" ADD CONSTRAINT "Assignment_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "LmsWorkspace"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Assignment" ADD CONSTRAINT "Assignment_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "LmsLesson"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LmsWorkspace" ADD CONSTRAINT "LmsWorkspace_schoolId_fkey" FOREIGN KEY ("schoolId") REFERENCES "School"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LmsWorkspace" ADD CONSTRAINT "LmsWorkspace_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LmsWorkspace" ADD CONSTRAINT "LmsWorkspace_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LmsWorkspace" ADD CONSTRAINT "LmsWorkspace_teacherId_fkey" FOREIGN KEY ("teacherId") REFERENCES "TeacherProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LmsWorkspace" ADD CONSTRAINT "LmsWorkspace_classTeacherId_fkey" FOREIGN KEY ("classTeacherId") REFERENCES "ClassTeacher"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LmsModule" ADD CONSTRAINT "LmsModule_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "LmsWorkspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LmsLesson" ADD CONSTRAINT "LmsLesson_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "LmsModule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LmsMaterial" ADD CONSTRAINT "LmsMaterial_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "LmsLesson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LmsMaterial" ADD CONSTRAINT "LmsMaterial_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "Media"("id") ON DELETE SET NULL ON UPDATE CASCADE;
