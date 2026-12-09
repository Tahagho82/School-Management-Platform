const API = 'http://localhost:4000/api';

async function runPhase7TestSuite() {
  console.log('🧪 Starting Phase 7: CRUD Completeness, Edit/Delete & Resource Lifecycle Test Suite...\n');
  const results = [];

  const assert = (condition, title) => {
    if (condition) {
      console.log(`  ✅ PASS: ${title}`);
      results.push({ pass: true, title });
    } else {
      console.error(`  ❌ FAIL: ${title}`);
      results.push({ pass: false, title });
    }
  };

  const suffix = Date.now().toString().slice(-5);

  // 1. Authenticate Baseline Roles
  console.log('--- 1. Authentication for Roles ---');
  const roles = ['superadmin', 'schooladmin', 'teacher', 'counselor', 'student'];
  const tokens = {};
  const users = {};

  for (const r of roles) {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: r, password: 'Password123!' }),
    });
    const data = await res.json();
    assert(res.status === 200 && data.accessToken, `Login as ${r} (Role: ${data.user?.role})`);
    tokens[r] = data.accessToken;
    users[r] = data.user;
  }

  // 2. Cross-School Actor Setup
  console.log('\n--- 2. Create Second School & Admin for Multi-Tenant Isolation ---');
  const school2Code = `SCH2_${suffix}`;
  const sch2Res = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      name: `مدرسه آزمایشی دوم ${suffix}`,
      code: school2Code,
      maxStudents: 100,
      maxTeachers: 20,
      maxCounselors: 5,
      maxVicePrincipals: 2,
      maxUsers: 150,
    }),
  });
  const sch2Data = await sch2Res.json();
  assert(sch2Res.status === 201 && sch2Data.id, `Create School 2 (${school2Code})`);
  const school2Id = sch2Data.id;

  const admin2Username = `admin2_${suffix}`;
  const admin2Res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      username: admin2Username,
      password: 'Password123!',
      firstName: 'مدیر',
      lastName: `دوم ${suffix}`,
      role: 'SCHOOL_ADMIN',
      schoolId: school2Id,
    }),
  });
  const admin2Data = await admin2Res.json();
  assert(admin2Res.status === 201 && admin2Data.id, `Create SchoolAdmin 2 (${admin2Username})`);

  const admin2Login = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: admin2Username, password: 'Password123!' }),
  });
  const admin2LoginData = await admin2Login.json();
  const tokenAdmin2 = admin2LoginData.accessToken;

  // 3. Section 1: User Management & Profiles
  console.log('\n--- 3. User CRUD, Profiles, Activation & Capacity ---');
  const testStudentUser = `st_p7_${suffix}`;
  const createStRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      username: testStudentUser,
      password: 'Password123!',
      firstName: 'دانش‌آموز',
      lastName: `تست فاز هفت ${suffix}`,
      role: 'STUDENT',
      gradeLevel: 'دهم',
      major: 'تجربی',
    }),
  });
  const createStData = await createStRes.json();
  assert(createStRes.status === 201 && createStData.id, `SchoolAdmin creates student (${testStudentUser})`);
  const studentId = createStData.id;

  // User Update with Profile fields
  const updateStRes = await fetch(`${API}/users/${studentId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      firstName: 'نام ویرایش‌شده',
      lastName: 'فامیلی ویرایش‌شده',
      phone: '09123456789',
      gradeLevel: 'یازدهم',
      major: 'ریاضی',
    }),
  });
  const updateStData = await updateStRes.json();
  assert(
    updateStRes.status === 200 &&
    updateStData.firstName === 'نام ویرایش‌شده' &&
    updateStData.studentProfile?.gradeLevel === 'یازدهم',
    'User & studentProfile fields updated in single transaction'
  );

  // Self-Deactivation guard
  const selfDeactRes = await fetch(`${API}/users/${users.schooladmin.id}/deactivate`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(selfDeactRes.status === 400, 'Self-deactivation blocked with 400 Bad Request');

  // Deactivate and Activate User
  const deactRes = await fetch(`${API}/users/${studentId}/deactivate`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const deactData = await deactRes.json();
  assert(deactRes.status === 200 && deactData.isActive === false, 'User deactivated via PATCH :id/deactivate');

  const actRes = await fetch(`${API}/users/${studentId}/activate`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const actData = await actRes.json();
  assert(actRes.status === 200 && actData.isActive === true, 'User reactivated via PATCH :id/activate');

  // 4. Section 2: School CRUD, Capacity Floor & Status
  console.log('\n--- 4. School CRUD, Capacity Floor & Status Toggle ---');
  // Update school
  const updateSchRes = await fetch(`${API}/schools/${school2Id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      name: `مدرسه دوم با نام ویرایش‌شده ${suffix}`,
      maxStudents: 80,
    }),
  });
  const updateSchData = await updateSchRes.json();
  assert(updateSchRes.status === 200 && updateSchData.maxStudents === 80, 'SUPER_ADMIN updates School settings & capacity');

  // Capacity floor enforcement: lower below active counts
  const floorRes = await fetch(`${API}/schools/${school2Id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      maxUsers: 0, // currently has 1 active admin!
    }),
  });
  assert(floorRes.status === 400, 'Lowering capacity below active user count rejected (Capacity Floor)');

  // Toggle school status
  const toggleSchRes = await fetch(`${API}/schools/${school2Id}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const toggleSchData = await toggleSchRes.json();
  assert(toggleSchRes.status === 200 && toggleSchData.isActive === false, 'School status toggled to inactive');

  // Restore school status
  await fetch(`${API}/schools/${school2Id}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });

  // 5. Section 3: Class, Course, Enrollment & Teacher Assignment
  console.log('\n--- 5. Classes, Courses, Enrollments & Teacher Assignments ---');
  // Create Class
  const classRes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      name: `کلاس تست ${suffix}`,
      gradeLevel: 'دهم',
      academicYear: '1403-1404',
    }),
  });
  const classData = await classRes.json();
  assert(classRes.status === 201 && classData.id, 'SchoolAdmin creates class');
  const classId = classData.id;

  // Edit Class
  const updateClassRes = await fetch(`${API}/classes/${classId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      name: `کلاس تست ویرایش‌شده ${suffix}`,
      gradeLevel: 'یازدهم',
    }),
  });
  const updateClassData = await updateClassRes.json();
  assert(updateClassRes.status === 200 && updateClassData.name.includes('ویرایش‌شده'), 'Class name and grade level updated');

  // Create Course
  const courseRes = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      name: `درس فاز هفت ${suffix}`,
      code: `CRS7_${suffix}`,
    }),
  });
  const courseData = await courseRes.json();
  assert(courseRes.status === 201 && courseData.id, 'SchoolAdmin creates course');
  const courseId = courseData.id;

  // Edit Course
  const updateCourseRes = await fetch(`${API}/classes/courses/${courseId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      name: `درس فاز هفت ویرایش‌شده ${suffix}`,
    }),
  });
  const updateCourseData = await updateCourseRes.json();
  assert(updateCourseRes.status === 200 && updateCourseData.name.includes('ویرایش‌شده'), 'Course name updated');

  // Enroll Student in Class
  const studentProfileId = createStData.studentProfile?.id || createStData.id;
  const enrollRes = await fetch(`${API}/classes/${classId}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({ studentProfileId }),
  });
  assert(enrollRes.status === 201, 'Student enrolled in class');

  // Assign Teacher to Class & Course
  const teacherProfileId = users.teacher.teacherProfile?.id;
  const assignTRes = await fetch(`${API}/classes/${classId}/assign-teacher`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      teacherProfileId,
      courseId,
    }),
  });
  const assignTData = await assignTRes.json();
  assert(assignTRes.status === 201 && assignTData.id, 'Teacher assigned to class & course');
  const classTeacherId = assignTData.id;

  // Remove Teacher Assignment
  const unassignTRes = await fetch(`${API}/classes/${classId}/teachers/${classTeacherId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(unassignTRes.status === 200, 'Teacher assignment removed via DELETE :id/teachers/:classTeacherId');

  // Unenroll Student from Class (Soft removal: student user persists)
  const unenrollRes = await fetch(`${API}/classes/${classId}/enroll/${studentProfileId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(unenrollRes.status === 200, 'Student unenrolled from class via DELETE :id/enroll/:studentProfileId');

  // Verify student still exists
  const checkStRes = await fetch(`${API}/users/${studentId}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(checkStRes.status === 200, 'Student user account preserved after unenrollment (Data Integrity)');

  // Delete empty class (hard delete)
  const delClassRes = await fetch(`${API}/classes/${classId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(delClassRes.status === 200, 'Empty class successfully deleted via DELETE /classes/:id');

  // Delete empty course (hard delete)
  const delCourseRes = await fetch(`${API}/classes/courses/${courseId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(delCourseRes.status === 200, 'Unreferenced course successfully deleted via DELETE /classes/courses/:id');

  // 6. Section 4: Assignment CRUD, Structural Lock & Soft Archive
  console.log('\n--- 6. Assignment CRUD, Structural Lock & Delete/Archive ---');
  // Need a class for teacher
  const tClassRes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      name: `کلاس تکالیف ${suffix}`,
      gradeLevel: 'دهم',
      academicYear: '1403-1404',
      teacherId: teacherProfileId,
    }),
  });
  const tClassData = await tClassRes.json();
  const assignClassId = tClassData.id;

  // Create Assignment
  const createAssignRes = await fetch(`${API}/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      classId: assignClassId,
      title: `تکلیف فاز هفت ${suffix}`,
      description: 'حل تمرین‌های ریاضی',
      dueDate: new Date(Date.now() + 86400000).toISOString(),
    }),
  });
  const assignData = await createAssignRes.json();
  assert(createAssignRes.status === 201 && assignData.id, 'Teacher creates assignment');
  const assignmentId = assignData.id;

  // Update Assignment
  const updateAssignRes = await fetch(`${API}/assignments/${assignmentId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: `تکلیف ویرایش‌شده ${suffix}`,
      description: 'شرح به‌روزرسانی‌شده تمرین‌ها',
    }),
  });
  const updateAssignData = await updateAssignRes.json();
  assert(updateAssignRes.status === 200 && updateAssignData.title.includes('ویرایش‌شده'), 'Assignment details updated via PATCH :id');

  // Delete empty assignment (hard delete)
  const delAssignRes = await fetch(`${API}/assignments/${assignmentId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(delAssignRes.status === 200, 'Unsubmitted assignment successfully deleted via DELETE :id');

  // 7. Section 5: Exams & Question Bank Lifecycle
  console.log('\n--- 7. Question Bank & Exam State Machine Lifecycle ---');
  // Create Course for exam
  const exCourseRes = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      name: `درس آزمون ${suffix}`,
      code: `EXC_${suffix}`,
    }),
  });
  const exCourseData = await exCourseRes.json();
  const examCourseId = exCourseData.id;

  // Create Question in Bank
  const qRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: `سوال تستی ${suffix}`,
      content: 'مقدار $\\lim_{x \\to 0} \\frac{\\sin x}{x}$ کدام است؟',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'MEDIUM',
      defaultScore: 2,
      courseId: examCourseId,
      options: [
        { text: '۱', isCorrect: true, orderIndex: 0 },
        { text: '۰', isCorrect: false, orderIndex: 1 },
      ],
    }),
  });
  const qData = await qRes.json();
  assert(qRes.status === 201 && qData.id, 'Teacher creates question in question bank');
  const questionId = qData.id;

  // Update Question
  const updateQRes = await fetch(`${API}/exams/questions/${questionId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: `سوال تستی ویرایش‌شده ${suffix}`,
      defaultScore: 3,
    }),
  });
  const updateQData = await updateQRes.json();
  assert(updateQRes.status === 200 && updateQData.defaultScore === 3, 'Question updated via PATCH /exams/questions/:id');

  // Create Exam in DRAFT
  const exRes = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      classId: assignClassId,
      courseId: examCourseId,
      title: `آزمون فاز هفت ${suffix}`,
      description: 'آزمون آزمایشی حسابان',
      durationMinutes: 45,
      totalScore: 20,
      passingScore: 10,
      startAt: new Date(Date.now() + 3600000).toISOString(),
      endAt: new Date(Date.now() + 7200000).toISOString(),
    }),
  });
  const exData = await exRes.json();
  assert(exRes.status === 201 && exData.status === 'DRAFT', 'Exam created in DRAFT status');
  const examId = exData.id;

  // Add Question to Exam
  const addQRes = await fetch(`${API}/exams/${examId}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      questions: [{ questionId, score: 3 }],
    }),
  });
  const addQData = await addQRes.json();
  assert(addQRes.status === 201, 'Question attached to exam');
  const examQuestionId = addQData[0]?.id;

  // Edit Exam in DRAFT
  const updateExDraftRes = await fetch(`${API}/exams/${examId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: `آزمون فاز هفت ویرایش‌شده ${suffix}`,
      durationMinutes: 50,
    }),
  });
  const updateExDraftData = await updateExDraftRes.json();
  assert(updateExDraftRes.status === 200 && updateExDraftData.durationMinutes === 50, 'Draft exam updated via PATCH /exams/:id');

  // Remove Question from Exam in DRAFT
  if (examQuestionId) {
    const rmQRes = await fetch(`${API}/exams/${examId}/questions/${examQuestionId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokens.teacher}` },
    });
    assert(rmQRes.status === 200, 'Question removed from draft exam via DELETE /exams/:id/questions/:examQuestionId');
  }

  // Cancel Exam
  const cancelExRes = await fetch(`${API}/exams/${examId}/cancel`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const cancelExData = await cancelExRes.json();
  assert(cancelExRes.status === 200 && cancelExData.status === 'CANCELLED', 'Exam cancelled via PATCH /exams/:id/cancel');

  // Cancelled exam blocks edits
  const editCancelledRes = await fetch(`${API}/exams/${examId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({ title: 'تغییر غیرمجاز' }),
  });
  assert(editCancelledRes.status === 400, 'Editing cancelled exam blocked with 400 Bad Request');

  // Delete unattempted cancelled exam
  const delExamRes = await fetch(`${API}/exams/${examId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(delExamRes.status === 200, 'Unattempted exam deleted via DELETE /exams/:id');

  // Delete Question when unreferenced
  const delQRes = await fetch(`${API}/exams/questions/${questionId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(delQRes.status === 200, 'Unreferenced question deleted via DELETE /exams/questions/:id');

  // 8. Section 6: Study Plans, Work Reports, Tasks
  console.log('\n--- 8. Study Plans, Items, Work Reports & Tasks ---');
  // Create Study Plan
  const planRes = await fetch(`${API}/study-plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.counselor}` },
    body: JSON.stringify({
      studentProfileId,
      title: `برنامه مطالعاتی ${suffix}`,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 604800000).toISOString(),
      items: [
        {
          title: 'مطالعه ریاضی',
          subject: 'حسابان',
          activityType: 'مطالعه',
          dayOfWeek: 0,
          scheduledTime: '16:00',
          durationMinutes: 60,
          priority: 'HIGH',
        },
      ],
    }),
  });
  const planData = await planRes.json();
  assert(planRes.status === 201 && planData.id, 'Counselor creates study plan with items');
  const planId = planData.id;
  const itemId = planData.items?.[0]?.id;

  // Update Study Plan
  const updatePlanRes = await fetch(`${API}/study-plans/${planId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.counselor}` },
    body: JSON.stringify({
      title: `برنامه مطالعاتی ویرایش‌شده ${suffix}`,
      notes: 'تمرکز بر حل تست‌های تکمیلی',
    }),
  });
  const updatePlanData = await updatePlanRes.json();
  assert(updatePlanRes.status === 200 && updatePlanData.notes === 'تمرکز بر حل تست‌های تکمیلی', 'Study plan updated via PATCH /study-plans/:id');

  // Update Study Plan Item
  if (itemId) {
    const updateItemRes = await fetch(`${API}/study-plans/items/${itemId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.counselor}` },
      body: JSON.stringify({
        durationMinutes: 90,
        isCompleted: true,
      }),
    });
    const updateItemData = await updateItemRes.json();
    assert(updateItemRes.status === 200 && updateItemData.durationMinutes === 90, 'Plan item updated via PATCH /study-plans/items/:itemId');

    // Delete Study Plan Item
    const delItemRes = await fetch(`${API}/study-plans/items/${itemId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokens.counselor}` },
    });
    assert(delItemRes.status === 200, 'Plan item deleted via DELETE /study-plans/items/:itemId');
  }

  // Delete Study Plan
  const delPlanRes = await fetch(`${API}/study-plans/${planId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  assert(delPlanRes.status === 200, 'Study plan deleted via DELETE /study-plans/:id');

  // Work Report CRUD
  const wrRes = await fetch(`${API}/work-reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({
      activity: 'مطالعه شیمی',
      startTime: '18:00',
      endTime: '19:30',
      durationMinutes: 90,
      reportDate: new Date().toISOString(),
      notes: 'حل تمرین‌های انتهای فصل',
    }),
  });
  const wrData = await wrRes.json();
  assert(wrRes.status === 201 && wrData.id, 'Student creates work report');
  const reportId = wrData.id;

  // Update Work Report
  const updateWrRes = await fetch(`${API}/work-reports/${reportId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({
      durationMinutes: 100,
      notes: 'یادداشت ویرایش‌شده',
    }),
  });
  const updateWrData = await updateWrRes.json();
  assert(updateWrRes.status === 200 && updateWrData.durationMinutes === 100, 'Work report updated via PATCH /work-reports/:id');

  // Delete Work Report
  const delWrRes = await fetch(`${API}/work-reports/${reportId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(delWrRes.status === 200, 'Work report deleted via DELETE /work-reports/:id');

  // Task CRUD
  const taskRes = await fetch(`${API}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      title: `تسک پیگیری ${suffix}`,
      description: 'بررسی وضعیت تحصیلی',
      assigneeId: users.teacher.id,
      priority: 'HIGH',
      dueDate: new Date(Date.now() + 86400000).toISOString(),
    }),
  });
  const taskData = await taskRes.json();
  assert(taskRes.status === 201 && taskData.id, 'Admin creates task for teacher');
  const taskId = taskData.id;

  // FindOne Task
  const getTaskRes = await fetch(`${API}/tasks/${taskId}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(getTaskRes.status === 200, 'Task retrieved via GET /tasks/:id');

  // Update Task
  const updateTaskRes = await fetch(`${API}/tasks/${taskId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      title: `تسک ویرایش‌شده ${suffix}`,
      priority: 'URGENT',
    }),
  });
  const updateTaskData = await updateTaskRes.json();
  assert(updateTaskRes.status === 200 && updateTaskData.priority === 'URGENT', 'Task updated via PATCH /tasks/:id');

  // Delete Task
  const delTaskRes = await fetch(`${API}/tasks/${taskId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(delTaskRes.status === 200, 'Task deleted via DELETE /tasks/:id');

  // 9. Section 7: Security, RBAC & Multi-Tenant IDOR Tests
  console.log('\n--- 9. Security, RBAC & Multi-Tenant Isolation Tests ---');
  // SchoolAdmin 2 trying to update School 1 student
  const crossUserRes = await fetch(`${API}/users/${studentId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin2}` },
    body: JSON.stringify({ firstName: 'هک غیرمجاز' }),
  });
  assert([403, 404].includes(crossUserRes.status), 'Cross-tenant user update blocked (403/404)');

  // SchoolAdmin 2 trying to delete School 1 user
  const crossDeactRes = await fetch(`${API}/users/${studentId}/deactivate`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokenAdmin2}` },
  });
  assert([403, 404].includes(crossDeactRes.status), 'Cross-tenant user deactivation blocked (403/404)');

  // Student trying to edit school
  const studentEditSchRes = await fetch(`${API}/schools/${school2Id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({ name: 'مدرسه دستکاری‌شده' }),
  });
  assert(studentEditSchRes.status === 403, 'Student editing school forbidden (403)');

  // Student trying to delete class
  const studentDelClassRes = await fetch(`${API}/classes/${assignClassId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(studentDelClassRes.status === 403, 'Student deleting class forbidden (403)');

  // 10. Prompt Section 35: 15 Mandatory Special Scenarios
  console.log('\n--- 10. Mandatory Specific Scenarios (Prompt Section 35) ---');

  // Scenario 1: حذف Student از Class، خود Student را حذف نمیکند.
  const sc1CheckStRes = await fetch(`${API}/users/${studentId}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const sc1CheckStData = await sc1CheckStRes.json();
  assert(sc1CheckStRes.status === 200 && sc1CheckStData.id === studentId, 'Scenario 1: Student user preserved after class unenrollment');

  // Scenario 2: حذف Teacher Assignment، خود Teacher را حذف نمیکند.
  const sc2CheckTRes = await fetch(`${API}/users/${users.teacher.id}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const sc2CheckTData = await sc2CheckTRes.json();
  assert(sc2CheckTRes.status === 200 && sc2CheckTData.id === users.teacher.id, 'Scenario 2: Teacher user preserved after class assignment removal');

  // Scenario 3: تغییر Counselor نمیتواند به Counselor مدرسه دیگر انجام شود.
  const c2Username = `coun2_${suffix}`;
  const c2Res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      username: c2Username,
      password: 'Password123!',
      firstName: 'مشاور',
      lastName: `دوم ${suffix}`,
      role: 'COUNSELOR',
      schoolId: school2Id,
    }),
  });
  const c2Data = await c2Res.json();
  const c2ProfileId = c2Data.counselorProfile?.id;
  const crossCounselorRes = await fetch(`${API}/users/${studentId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({ counselorId: c2ProfileId }),
  });
  assert([400, 403].includes(crossCounselorRes.status), 'Scenario 3: Cross-school counselor assignment blocked (400/403)');

  // Scenario 4: Teacher A نمیتواند Exam مربوط به Teacher B را Edit کند.
  const tbUsername = `tb_${suffix}`;
  const tbRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      username: tbUsername,
      password: 'Password123!',
      firstName: 'معلم',
      lastName: `ب ${suffix}`,
      role: 'TEACHER',
    }),
  });
  const tbData = await tbRes.json();
  const tbLogin = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: tbUsername, password: 'Password123!' }),
  });
  const tokenTb = (await tbLogin.json()).accessToken;

  const examByTeacherARes = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      classId: assignClassId,
      courseId: examCourseId,
      title: `آزمون دبیر اول ${suffix}`,
      durationMinutes: 30,
      totalScore: 20,
      passingScore: 10,
      startAt: new Date(Date.now() - 3600000).toISOString(),
      endAt: new Date(Date.now() + 7200000).toISOString(),
    }),
  });
  const examByTeacherA = await examByTeacherARes.json();

  // Attach a question so exam can be taken
  await fetch(`${API}/exams/${examByTeacherA.id}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({ questions: [{ questionId, score: 2 }] }),
  });

  const tbEditExamRes = await fetch(`${API}/exams/${examByTeacherA.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenTb}` },
    body: JSON.stringify({ title: 'آزمون هک‌شده' }),
  });
  assert(tbEditExamRes.status === 403, 'Scenario 4: Teacher B blocked from editing Teacher A exam (403)');

  // Scenario 5: Teacher A نمیتواند Assignment مربوط به Teacher B را Delete کند.
  const asgnARes = await fetch(`${API}/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: `تکلیف دبیر اول ${suffix}`,
      description: 'حل تمرینات',
      classId: assignClassId,
      courseId: examCourseId,
      dueDate: new Date(Date.now() + 86400000).toISOString(),
      maxScore: 20,
    }),
  });
  const asgnA = await asgnARes.json();

  const tbDelAsgnRes = await fetch(`${API}/assignments/${asgnA.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenTb}` },
  });
  assert(tbDelAsgnRes.status === 403, 'Scenario 5: Teacher B blocked from deleting Teacher A assignment (403)');

  // Scenario 6: Student نمیتواند Assignment را Edit کند.
  const stEditAsgnRes = await fetch(`${API}/assignments/${asgnA.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({ title: 'تکلیف دستکاری‌شده دانش‌آموز' }),
  });
  assert(stEditAsgnRes.status === 403, 'Scenario 6: Student blocked from editing Assignment (403)');

  // Scenario 7: Student نمیتواند Submission دانش‌آموز دیگر را Edit کند.
  // First enroll student in class to submit
  await fetch(`${API}/classes/${assignClassId}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({ studentProfileId: users.student.studentProfile?.id }),
  });
  const submitRes = await fetch(`${API}/assignments/${asgnA.id}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({ content: 'پاسخ تکلیف من' }),
  });
  const submitData = await submitRes.json();
  const st2Login = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: testStudentUser, password: 'Password123!' }),
  });
  const tokenSt2 = (await st2Login.json()).accessToken;
  const st2GradeRes = await fetch(`${API}/assignments/submissions/${submitData.id}/grade`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenSt2}` },
    body: JSON.stringify({ score: 20 }),
  });
  assert(st2GradeRes.status === 403, 'Scenario 7: Student blocked from editing another student submission (403)');

  // Scenario 8: Student نمیتواند Submission پس از Submit را تغییر دهد.
  // Publish exam, start attempt, submit attempt, then try to save answer
  await fetch(`${API}/exams/${examByTeacherA.id}/publish`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const startAttRes = await fetch(`${API}/exams/${examByTeacherA.id}/start`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const startAttData = await startAttRes.json();
  const attemptId = startAttData.attempt?.id;
  // Submit attempt to lock it
  await fetch(`${API}/exams/attempts/${attemptId}/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  // Try to modify answer on submitted attempt
  const postSubmitAnswerRes = await fetch(`${API}/exams/attempts/${attemptId}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({ examQuestionId: 'some-q', textAnswer: 'تغییر غیرمجاز بعد از ثبت' }),
  });
  assert(postSubmitAnswerRes.status === 400, 'Scenario 8: Student blocked from editing answers after exam submit (400)');

  // Scenario 9: Exam دارای Attempt را نمیتوان Hard Delete کرد.
  const delExamWithAttemptRes = await fetch(`${API}/exams/${examByTeacherA.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(delExamWithAttemptRes.status === 400, 'Scenario 9: Exam with attempt blocked from Hard Delete (400)');

  // Scenario 10: Exam دارای Attempt را نمیتوان به صورت مخرب Edit کرد.
  const editExamWithAttemptRes = await fetch(`${API}/exams/${examByTeacherA.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({ totalScore: 100 }),
  });
  assert(editExamWithAttemptRes.status === 400, 'Scenario 10: Exam with attempt blocked from destructive edit (400)');

  // Scenario 11: Question استفاده شده در Published Exam نباید بدون Lifecycle مناسب Delete شود.
  const qPubRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: `سوال آزمون منتشرشده ${suffix}`,
      content: 'سوال تستی',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'EASY',
      defaultScore: 2,
      courseId: examCourseId,
      options: [{ text: 'پاسخ ۱', isCorrect: true, orderIndex: 0 }],
    }),
  });
  const qPubData = await qPubRes.json();
  const exDraft2Res = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      classId: assignClassId,
      courseId: examCourseId,
      title: `آزمون انتشار ${suffix}`,
      durationMinutes: 20,
      totalScore: 2,
      passingScore: 1,
      startAt: new Date(Date.now() + 3600000).toISOString(),
      endAt: new Date(Date.now() + 7200000).toISOString(),
    }),
  });
  const exDraft2 = await exDraft2Res.json();
  await fetch(`${API}/exams/${exDraft2.id}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({ questions: [{ questionId: qPubData.id, score: 2 }] }),
  });
  const delRefQRes = await fetch(`${API}/exams/questions/${qPubData.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const delRefQData = await delRefQRes.json();
  assert(delRefQRes.status === 200 && delRefQData.deactivated === true, 'Scenario 11: Question referenced in exam soft-deactivated instead of hard deleted');

  // Scenario 12: Class دارای وابستگی‌های مهم نباید باعث Orphan Data شود.
  const delClassWithDepRes = await fetch(`${API}/classes/${assignClassId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const delClassWithDepData = await delClassWithDepRes.json();
  assert(delClassWithDepRes.status === 200 && delClassWithDepData.archived === true, 'Scenario 12: Class with dependencies soft-archived instead of causing orphan data');

  // Scenario 13: AuditLog برای Mutationهای جدید ایجاد می‌شود.
  const auditRes = await fetch(`${API}/audit-logs`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const auditData = await auditRes.json();
  const hasLogs = (Array.isArray(auditData) && auditData.length > 0) || (auditData.items && auditData.items.length > 0) || (auditData.logs && auditData.logs.length > 0);
  assert(auditRes.status === 200 && hasLogs, 'Scenario 13: AuditLog created for recent mutations');

  // Scenario 14: Cross-school mutation مسدود است.
  const crossClassRes = await fetch(`${API}/classes/${assignClassId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin2}` },
    body: JSON.stringify({ name: 'کلاس دستکاری‌شده کراس‌اسکول' }),
  });
  assert([403, 404].includes(crossClassRes.status), 'Scenario 14: Cross-school mutation blocked (403/404)');

  // Scenario 15: Deactivated User نباید بتواند عملیات مجاز قبلی خود را انجام دهد.
  await fetch(`${API}/users/${tbData.id}/deactivate`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const deactUserOpRes = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenTb}` },
    body: JSON.stringify({ title: 'تست کاربر غیرفعال' }),
  });
  assert(deactUserOpRes.status === 401, 'Scenario 15: Deactivated user blocked with 401 Unauthorized');

  // Summary
  console.log('\n=========================================');
  const passed = results.filter((r) => r.pass).length;
  const total = results.length;
  console.log(`Phase 7 Test Suite: ${passed}/${total} assertions PASSED.`);
  if (passed === total) {
    console.log('🎉 ALL PHASE 7 TESTS PASSED SUCCESSFULLY!');
  } else {
    console.error(`⚠️ ${total - passed} ASSERTIONS FAILED.`);
  }
  console.log('=========================================\n');
}

runPhase7TestSuite().catch((err) => {
  console.error('Fatal error running Phase 7 test suite:', err);
  process.exit(1);
});
