-- CreateIndex
CREATE INDEX "Assignment_classId_status_idx" ON "Assignment"("classId", "status");

-- CreateIndex
CREATE INDEX "Assignment_teacherId_idx" ON "Assignment"("teacherId");

-- CreateIndex
CREATE INDEX "Assignment_courseId_idx" ON "Assignment"("courseId");

-- CreateIndex
CREATE INDEX "AssignmentSubmission_studentId_status_idx" ON "AssignmentSubmission"("studentId", "status");

-- CreateIndex
CREATE INDEX "Class_schoolId_academicYear_idx" ON "Class"("schoolId", "academicYear");

-- CreateIndex
CREATE INDEX "Class_teacherId_idx" ON "Class"("teacherId");

-- CreateIndex
CREATE INDEX "ClassTeacher_teacherId_idx" ON "ClassTeacher"("teacherId");

-- CreateIndex
CREATE INDEX "CounselorProfile_schoolId_idx" ON "CounselorProfile"("schoolId");

-- CreateIndex
CREATE INDEX "Course_schoolId_status_idx" ON "Course"("schoolId", "status");

-- CreateIndex
CREATE INDEX "Enrollment_studentId_idx" ON "Enrollment"("studentId");

-- CreateIndex
CREATE INDEX "Exam_schoolId_status_startAt_idx" ON "Exam"("schoolId", "status", "startAt");

-- CreateIndex
CREATE INDEX "Exam_classId_idx" ON "Exam"("classId");

-- CreateIndex
CREATE INDEX "Exam_teacherId_idx" ON "Exam"("teacherId");

-- CreateIndex
CREATE INDEX "Exam_courseId_idx" ON "Exam"("courseId");

-- CreateIndex
CREATE INDEX "ExamAssignment_studentId_status_idx" ON "ExamAssignment"("studentId", "status");

-- CreateIndex
CREATE INDEX "ExamAttempt_examId_studentId_idx" ON "ExamAttempt"("examId", "studentId");

-- CreateIndex
CREATE INDEX "ExamAttempt_studentId_status_idx" ON "ExamAttempt"("studentId", "status");

-- CreateIndex
CREATE INDEX "Media_schoolId_isDeleted_idx" ON "Media"("schoolId", "isDeleted");

-- CreateIndex
CREATE INDEX "Media_uploadedById_idx" ON "Media"("uploadedById");

-- CreateIndex
CREATE INDEX "Question_schoolId_courseId_difficulty_idx" ON "Question"("schoolId", "courseId", "difficulty");

-- CreateIndex
CREATE INDEX "Question_creatorId_idx" ON "Question"("creatorId");

-- CreateIndex
CREATE INDEX "QuestionOption_questionId_orderIndex_idx" ON "QuestionOption"("questionId", "orderIndex");

-- CreateIndex
CREATE INDEX "StudentProfile_schoolId_idx" ON "StudentProfile"("schoolId");

-- CreateIndex
CREATE INDEX "StudentProfile_counselorId_idx" ON "StudentProfile"("counselorId");

-- CreateIndex
CREATE INDEX "StudyPlan_schoolId_studentId_idx" ON "StudyPlan"("schoolId", "studentId");

-- CreateIndex
CREATE INDEX "StudyPlan_counselorId_idx" ON "StudyPlan"("counselorId");

-- CreateIndex
CREATE INDEX "StudyPlanItem_studyPlanId_dayOfWeek_idx" ON "StudyPlanItem"("studyPlanId", "dayOfWeek");

-- CreateIndex
CREATE INDEX "Task_schoolId_status_idx" ON "Task"("schoolId", "status");

-- CreateIndex
CREATE INDEX "Task_assigneeId_status_idx" ON "Task"("assigneeId", "status");

-- CreateIndex
CREATE INDEX "Task_creatorId_idx" ON "Task"("creatorId");

-- CreateIndex
CREATE INDEX "TeacherProfile_schoolId_idx" ON "TeacherProfile"("schoolId");

-- CreateIndex
CREATE INDEX "User_schoolId_role_isActive_idx" ON "User"("schoolId", "role", "isActive");

-- CreateIndex
CREATE INDEX "User_schoolId_createdAt_idx" ON "User"("schoolId", "createdAt");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "WorkReport_schoolId_studentId_reportDate_idx" ON "WorkReport"("schoolId", "studentId", "reportDate");
