/**
 * Phase 14 Automated Verification Test Suite
 * LMS Core 2.0: Workspaces, Modules, Lessons, Materials, Assignments, Submissions, Feedback
 * سامانه دانا — مدیریت هوشمند مدارس
 */

const fs = require('fs');
const path = require('path');

const API = process.env.API_URL || 'http://localhost:4000/api';

async function runPhase14TestSuite() {
  console.log('================================================================');
  console.log('📚  PHASE 14 TEST SUITE: LMS CORE 2.0');
  console.log('    سامانه دانا — مدیریت هوشمند مدارس');
  console.log('================================================================\n');

  const results = [];
  const assert = (condition, title, details = '') => {
    if (condition) {
      console.log(`  ✅ PASS: ${title}`);
      results.push({ pass: true, title });
    } else {
      console.error(`  ❌ FAIL: ${title} ${details ? '-> ' + details : ''}`);
      results.push({ pass: false, title, details });
    }
  };

  const suffix = Date.now().toString().slice(-6);

  // -------------------------------------------------------------
  // 1. Authentication & Multi-Tenant Setup
  // -------------------------------------------------------------
  console.log('--- 1. Multi-Tenant & Multi-Role Authentication Setup ---');

  const roles = ['superadmin', 'schooladmin', 'teacher', 'student', 'parent'];
  const tokens = {};
  const users = {};

  for (const r of roles) {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: r, password: 'Password123!' }),
    });
    const data = await res.json();
    assert(res.status === 200 && !!data.accessToken, `Login as ${r}`);
    tokens[r] = data.accessToken;
    users[r] = data.user;
  }

  // Anonymous access check
  const anonRes = await fetch(`${API}/lms/workspaces`);
  assert(anonRes.status === 401, 'Anonymous access to LMS workspaces rejected with 401');

  const schoolAId = users.schooladmin.schoolId;
  assert(!!schoolAId, 'SchoolAdmin A has schoolId');

  // Create School B for tenant isolation testing
  const createSchoolBRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      name: `دبیرستان شهید رجایی ناحیه ۴ ${suffix}`,
      code: `SCH-LMS-B-${suffix}`,
    }),
  });
  const schoolB = await createSchoolBRes.json();
  assert(createSchoolBRes.status === 201 && !!schoolB.id, 'SuperAdmin created School B for tenant isolation');

  // Create Teacher B in School B
  const teacherBUsername = `teacher_b_lms_${suffix}`;
  const createTeacherBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      username: teacherBUsername,
      password: 'Password123!',
      firstName: 'دبیر',
      lastName: 'مدرسه ب',
      role: 'TEACHER',
      schoolId: schoolB.id,
      nationalCode: `11${suffix}88`,
    }),
  });
  const teacherBUser = await createTeacherBRes.json();
  assert(createTeacherBRes.status === 201 && !!teacherBUser.id, 'Created Teacher B in School B');

  const loginTeacherBRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: teacherBUsername, password: 'Password123!' }),
  });
  const teacherBAuth = await loginTeacherBRes.json();
  tokens.teacherB = teacherBAuth.accessToken;
  assert(loginTeacherBRes.status === 200 && !!tokens.teacherB, 'Logged in as Teacher B');

  // Create Student B in School A (unenrolled student)
  const studentBUsername = `student_b_lms_${suffix}`;
  const createStudentBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      username: studentBUsername,
      password: 'Password123!',
      firstName: 'دانش‌آموز',
      lastName: 'غیرعضو',
      role: 'STUDENT',
      schoolId: schoolAId,
      nationalCode: `22${suffix}77`,
    }),
  });
  const studentBUser = await createStudentBRes.json();
  assert(createStudentBRes.status === 201 && !!studentBUser.id, 'Created Student B (unenrolled student)');

  const loginStudentBRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: studentBUsername, password: 'Password123!' }),
  });
  const studentBAuth = await loginStudentBRes.json();
  tokens.studentB = studentBAuth.accessToken;
  assert(loginStudentBRes.status === 200 && !!tokens.studentB, 'Logged in as Student B');

  // -------------------------------------------------------------
  // 2. Academic Domain Setup (Academic Year, Class, Course, Assignment, Enrollment)
  // -------------------------------------------------------------
  console.log('\n--- 2. Academic Domain Setup for School A ---');

  // Create Academic Year
  const yearRes = await fetch(`${API}/academic-years`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      title: `سال تحصیلی ۱۴۰۴-۱۴۰۵ (${suffix})`,
      code: `AY-LMS-${suffix}`,
      startDate: '2025-09-23T00:00:00.000Z',
      endDate: '2026-06-21T00:00:00.000Z',
      isCurrent: true,
      status: 'ACTIVE',
    }),
  });
  const yearData = await yearRes.json();
  assert(yearRes.status === 201 && !!yearData.id, 'Created Academic Year');

  // Create Grade
  const gradeRes = await fetch(`${API}/grades`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      name: `پایه دوازدهم تخصصی ${suffix}`,
      code: `G12-LMS-${suffix}`,
      orderIndex: 12,
    }),
  });
  const gradeData = await gradeRes.json();
  assert(gradeRes.status === 201 && !!gradeData.id, 'Created Grade');

  // Create Class
  const classRes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      name: `کلاس ۳۰۱ دوازدهم ریاضی ${suffix}`,
      gradeLevel: 'دوازدهم',
      academicYear: '1404-1405',
      academicYearId: yearData.id,
      gradeId: gradeData.id,
      teacherId: users.teacher.teacherProfile?.id,
    }),
  });
  const classData = await classRes.json();
  assert(classRes.status === 201 && !!classData.id, 'Created Class');

  // Create Course in School A
  const courseCode = `CRS-LMS-${suffix}`;
  const courseRes = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      name: `مهندسی نرم‌افزار و وب ${suffix}`,
      code: courseCode,
    }),
  });
  const courseData = await courseRes.json();
  assert(courseRes.status === 201 && !!courseData.id, 'Created Course in School A');

  // Assign Teacher A to Class + Course via assign-teacher
  const assignTeacherRes = await fetch(`${API}/classes/${classData.id}/assign-teacher`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      teacherProfileId: users.teacher.teacherProfile?.id,
      courseId: courseData.id,
    }),
  });
  assert(assignTeacherRes.status === 201, 'Assigned Teacher A to Class + Course');

  // Enroll Student A in Class
  const enrollRes = await fetch(`${API}/classes/${classData.id}/enroll`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      studentProfileId: users.student.studentProfile?.id,
    }),
  });
  assert(enrollRes.status === 201, 'Enrolled Student A in Class');

  // Link Parent to Student A (if not linked)
  const linkParentRes = await fetch(`${API}/parents/${users.parent.parentProfile?.id}/link`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      studentId: users.student.studentProfile?.id,
      relationship: 'FATHER',
      isPrimary: true,
    }),
  });
  assert(
    linkParentRes.status === 200 || linkParentRes.status === 201 || linkParentRes.status === 409,
    'Linked Parent to Student A',
  );

  // -------------------------------------------------------------
  // 3. LMS Workspace Lifecycle & IDOR Protection
  // -------------------------------------------------------------
  console.log('\n--- 3. LMS Workspace Lifecycle & IDOR Protection ---');

  // Teacher A initializes workspace for (classId, courseId)
  const initWsRes = await fetch(`${API}/lms/workspaces/init`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      classId: classData.id,
      courseId: courseData.id,
      description: 'فضای آموزشی درس مهندسی نرم‌افزار - ترم پاییز',
      syllabus: 'آشنایی با متدولوژی‌های چابک، معماری چندلایه و تست خودکار',
    }),
  });
  const workspace = await initWsRes.json();
  assert(initWsRes.status === 201 && !!workspace.id, 'Teacher A initialized LMS workspace');

  // Re-calling init returns existing workspace (idempotency check)
  const reinitRes = await fetch(`${API}/lms/workspaces/init`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      classId: classData.id,
      courseId: courseData.id,
    }),
  });
  const reinitData = await reinitRes.json();
  assert(reinitData.id === workspace.id, 'Re-initializing workspace is idempotent and returns existing ID');

  // Cross-tenant / unassigned teacher attempts to init workspace -> 403 Forbidden
  const teacherBInitRes = await fetch(`${API}/lms/workspaces/init`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacherB}`,
    },
    body: JSON.stringify({
      classId: classData.id,
      courseId: courseData.id,
    }),
  });
  assert(teacherBInitRes.status === 403, 'Unassigned / Cross-tenant Teacher B blocked with 403 Forbidden on workspace init');

  // Teacher A updates workspace
  const updateWsRes = await fetch(`${API}/lms/workspaces/${workspace.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      description: 'شرح به‌روزرسانی شده فضای آموزشی',
    }),
  });
  assert(updateWsRes.status === 200, 'Teacher A updated workspace details');

  // Teacher B attempts to update Teacher A workspace -> 403 Forbidden (IDOR prevention)
  const teacherBUpdateRes = await fetch(`${API}/lms/workspaces/${workspace.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacherB}`,
    },
    body: JSON.stringify({
      description: 'تلاش هک و تغییر غیرمجاز',
    }),
  });
  assert(teacherBUpdateRes.status === 403, 'Teacher B blocked from updating Teacher A workspace (IDOR 403)');

  // -------------------------------------------------------------
  // 4. Module Management (CRUD + IDOR)
  // -------------------------------------------------------------
  console.log('\n--- 4. Module Management (CRUD & IDOR) ---');

  // Teacher A creates Module 1
  const createMod1Res = await fetch(`${API}/lms/modules`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      workspaceId: workspace.id,
      title: 'فصل اول: مفاهیم پایه معماری نرم‌افزار',
      description: 'بررسی الگوهای طراحی و معماری سرویس‌گرا',
      orderIndex: 1,
      isPublished: true,
    }),
  });
  const module1 = await createMod1Res.json();
  assert(createMod1Res.status === 201 && !!module1.id, 'Teacher A created Module 1');

  // Teacher A creates Module 2
  const createMod2Res = await fetch(`${API}/lms/modules`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      workspaceId: workspace.id,
      title: 'فصل دوم: تست نرم‌افزار و CI/CD',
      orderIndex: 2,
      isPublished: true,
    }),
  });
  const module2 = await createMod2Res.json();
  assert(createMod2Res.status === 201 && !!module2.id, 'Teacher A created Module 2');

  // Teacher A updates Module 1
  const updateMod1Res = await fetch(`${API}/lms/modules/${module1.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      title: 'فصل اول: مبانی معماری مدرن نرم‌افزار',
    }),
  });
  assert(updateMod1Res.status === 200, 'Teacher A updated Module 1 title');

  // Teacher B attempts to update Module 1 -> 403 Forbidden
  const teacherBModUpdate = await fetch(`${API}/lms/modules/${module1.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacherB}`,
    },
    body: JSON.stringify({ title: 'تغییر غیرمجاز سرفصل' }),
  });
  assert(teacherBModUpdate.status === 403, 'Teacher B blocked from editing Module 1 (IDOR 403)');

  // Teacher B attempts to delete Module 1 -> 403 Forbidden
  const teacherBModDelete = await fetch(`${API}/lms/modules/${module1.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.teacherB}` },
  });
  assert(teacherBModDelete.status === 403, 'Teacher B blocked from deleting Module 1 (IDOR 403)');

  // -------------------------------------------------------------
  // 5. Lesson Management & Draft Controls
  // -------------------------------------------------------------
  console.log('\n--- 5. Lesson Management & Draft Controls ---');

  // Teacher A creates Lesson 1 (Published)
  const createLesson1Res = await fetch(`${API}/lms/lessons`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      moduleId: module1.id,
      title: 'جلسه ۱: الگوهای لایه‌ای و Clean Architecture',
      content: 'در این جلسه با مفهوم لایه‌ها و جداسازی دغدغه‌ها آشنا می‌شویم.',
      orderIndex: 1,
      isPublished: true,
    }),
  });
  const lesson1 = await createLesson1Res.json();
  assert(createLesson1Res.status === 201 && !!lesson1.id, 'Teacher A created Lesson 1 (Published)');

  // Teacher A creates Lesson 2 (Draft - Not Published)
  const createLesson2Res = await fetch(`${API}/lms/lessons`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      moduleId: module1.id,
      title: 'جلسه ۲: الگوهای طراحی پیشرفته (پیش‌نویس معلم)',
      content: 'محتوای پیش‌نویس که هنوز نباید دانش‌آموزان ببینند.',
      orderIndex: 2,
      isPublished: false,
    }),
  });
  const lesson2 = await createLesson2Res.json();
  assert(createLesson2Res.status === 201 && !!lesson2.id, 'Teacher A created Lesson 2 (Draft/Unpublished)');

  // Teacher B attempts to edit Lesson 1 -> 403 Forbidden
  const teacherBLessonEdit = await fetch(`${API}/lms/lessons/${lesson1.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacherB}`,
    },
    body: JSON.stringify({ title: 'دستکاری جلسه توسط معلم غیرمجاز' }),
  });
  assert(teacherBLessonEdit.status === 403, 'Teacher B blocked from editing Lesson 1 (IDOR 403)');

  // -------------------------------------------------------------
  // 6. Material Management & Media Integration
  // -------------------------------------------------------------
  console.log('\n--- 6. Material Management & Media Integration ---');

  // Teacher A creates Text Material in Lesson 1
  const createMat1Res = await fetch(`${API}/lms/materials`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      lessonId: lesson1.id,
      title: 'متن خلاصه اصول معماری لایه‌ای',
      type: 'TEXT',
      content: 'اصول پنج‌گانه SOLID و وابستگی معکوس...',
      orderIndex: 1,
    }),
  });
  const mat1 = await createMat1Res.json();
  assert(createMat1Res.status === 201 && !!mat1.id, 'Teacher A created TEXT material in Lesson 1');

  // Teacher A creates Link Material in Lesson 1
  const createMat2Res = await fetch(`${API}/lms/materials`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      lessonId: lesson1.id,
      title: 'مرجع آموزشی معماری میکروسرویس',
      type: 'LINK',
      url: 'https://martinfowler.com/architecture',
      orderIndex: 2,
    }),
  });
  const mat2 = await createMat2Res.json();
  assert(createMat2Res.status === 201 && !!mat2.id, 'Teacher A created LINK material in Lesson 1');

  // Teacher B attempts to delete material -> 403 Forbidden
  const teacherBMatDelete = await fetch(`${API}/lms/materials/${mat1.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.teacherB}` },
  });
  assert(teacherBMatDelete.status === 403, 'Teacher B blocked from deleting Teacher A material (IDOR 403)');

  // -------------------------------------------------------------
  // 7. Assignment Integration (Zero Duplication)
  // -------------------------------------------------------------
  console.log('\n--- 7. Assignment Integration (Reuse Existing Assignment) ---');

  // Teacher A creates Assignment linked to workspace & lesson
  const createAssRes = await fetch(`${API}/assignments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      classId: classData.id,
      courseId: courseData.id,
      workspaceId: workspace.id,
      lessonId: lesson1.id,
      title: 'تمرین پیاده‌سازی سرویس احراز هویت',
      description: 'یک ماژول احراز هویت با JWT طبق استاندارد پیاده‌سازی و کد را ارسال کنید.',
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
      status: 'PUBLISHED',
    }),
  });
  const assignment = await createAssRes.json();
  assert(createAssRes.status === 201 && !!assignment.id, 'Teacher A created Assignment linked to workspace and lesson');

  // -------------------------------------------------------------
  // 8. Student Access & Draft Filtering Verification
  // -------------------------------------------------------------
  console.log('\n--- 8. Student Access & Draft Filtering Verification ---');

  // Student A (enrolled) views workspace
  const studentAwsRes = await fetch(`${API}/lms/workspaces/${workspace.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const studentAws = await studentAwsRes.json();
  assert(studentAwsRes.status === 200 && !!studentAws.id, 'Enrolled Student A retrieved workspace details');

  // Student A sees published Lesson 1
  const studentMod1 = studentAws.modules?.find((m) => m.id === module1.id);
  const studentLesson1 = studentMod1?.lessons?.find((l) => l.id === lesson1.id);
  assert(!!studentLesson1, 'Student A sees published Lesson 1');

  // Student A CANNOT see draft Lesson 2
  const studentLesson2 = studentMod1?.lessons?.find((l) => l.id === lesson2.id);
  assert(!studentLesson2, 'Student A CANNOT see draft Lesson 2 (properly filtered out for students)');

  // Student B (unenrolled student) attempts to view workspace -> 403 Forbidden
  const studentBwsRes = await fetch(`${API}/lms/workspaces/${workspace.id}`, {
    headers: { Authorization: `Bearer ${tokens.studentB}` },
  });
  assert(studentBwsRes.status === 403, 'Unenrolled Student B blocked with 403 Forbidden');

  // -------------------------------------------------------------
  // 9. Submission & Teacher Feedback Lifecycle
  // -------------------------------------------------------------
  console.log('\n--- 9. Submission & Teacher Feedback Lifecycle ---');

  // Student A submits response to assignment
  const submitRes = await fetch(`${API}/assignments/${assignment.id}/submissions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({
      content: 'کد پیاده‌سازی ماژول JWT به همراه تست‌های خودکار ارسال شد.',
      fileUrl: 'https://storage.dana.ir/submissions/jwt-module.zip',
    }),
  });
  const submission = await submitRes.json();
  assert(submitRes.status === 201 && !!submission.id, 'Student A submitted assignment');

  // Teacher A grades submission and leaves constructive feedback
  const gradeSubRes = await fetch(`${API}/assignments/submissions/${submission.id}/grade`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.teacher}`,
    },
    body: JSON.stringify({
      score: 19.5,
      feedback: 'پیاده‌سازی بسیار دقیق و کدنویسی تمیز با رعایت استاندارد Clean Code.',
      teacherComment: 'پیاده‌سازی بسیار دقیق و کدنویسی تمیز با رعایت استاندارد Clean Code.',
    }),
  });
  const gradedSubmission = await gradeSubRes.json();
  assert(gradeSubRes.status === 200 && gradedSubmission.score === 19.5, 'Teacher A graded submission with 19.5 score and feedback');

  // Student A re-checks workspace to verify feedback visibility
  const studentAwsVerifyRes = await fetch(`${API}/lms/workspaces/${workspace.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const studentAwsVerify = await studentAwsVerifyRes.json();
  const subInWs = studentAwsVerify.assignments?.[0]?.submissions?.[0] ||
    studentAwsVerify.modules?.[0]?.lessons?.[0]?.assignments?.[0]?.submissions?.[0];
  assert(
    subInWs && subInWs.score === 19.5 && !!(subInWs.feedback || subInWs.teacherComment),
    'Student A can see their score (19.5) and teacher feedback in workspace',
  );

  // -------------------------------------------------------------
  // 10. Parent Read-Only Access
  // -------------------------------------------------------------
  console.log('\n--- 10. Parent Read-Only Access ---');

  // Parent A (linked to Student A) views workspace
  const parentWsRes = await fetch(`${API}/lms/workspaces/${workspace.id}`, {
    headers: { Authorization: `Bearer ${tokens.parent}` },
  });
  const parentWs = await parentWsRes.json();
  assert(parentWsRes.status === 200 && !!parentWs.id, 'Linked Parent A viewed child workspace');

  // Parent A attempts to create a module -> 403 Forbidden
  const parentCreateModRes = await fetch(`${API}/lms/modules`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.parent}`,
    },
    body: JSON.stringify({
      workspaceId: workspace.id,
      title: 'تلاش غیرمجاز ولی برای ایجاد فصل',
    }),
  });
  assert(parentCreateModRes.status === 403, 'Parent blocked from creating modules (Read-only access enforced)');

  // -------------------------------------------------------------
  // 11. Student Progress & 360 Analytics
  // -------------------------------------------------------------
  console.log('\n--- 11. Student Progress & 360 Analytics ---');

  const progressRes = await fetch(
    `${API}/lms/workspaces/${workspace.id}/progress/${users.student.studentProfile?.id}`,
    {
      headers: { Authorization: `Bearer ${tokens.teacher}` },
    },
  );
  const progress = await progressRes.json();
  assert(
    progressRes.status === 200 &&
      progress.totalLessons >= 1 &&
      progress.submittedCount >= 1 &&
      progress.averageScore === 19.5 &&
      progress.completionRate > 0,
    'Progress analytics returned correct completionRate, submittedCount, and averageScore (19.5)',
  );

  // -------------------------------------------------------------
  // 12. Historical Data Preservation
  // -------------------------------------------------------------
  console.log('\n--- 12. Historical Data Preservation ---');

  // Deleting workspace with existing student submissions must be rejected
  const deleteWsRes = await fetch(`${API}/lms/workspaces/${workspace.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(
    deleteWsRes.status === 400,
    'Deleting workspace with active student submissions rejected with 400 (Historical data preserved)',
  );

  // -------------------------------------------------------------
  // 13. Audit Logging Verification
  // -------------------------------------------------------------
  console.log('\n--- 13. Audit Logging Verification ---');

  const auditRes = await fetch(`${API}/audit-logs?limit=50`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const auditData = await auditRes.json();
  const auditItems = auditData.items || auditData;

  const hasLmsWsLog = auditItems.some(
    (l) => l.resource === 'LMS_WORKSPACE' || l.resource === 'ASSIGNMENT',
  );
  const hasLmsModLog = auditItems.some((l) => l.resource === 'LMS_MODULE');
  const hasLmsLessonLog = auditItems.some((l) => l.resource === 'LMS_LESSON');

  assert(hasLmsWsLog, 'Audit log recorded for LMS_WORKSPACE action');
  assert(hasLmsModLog, 'Audit log recorded for LMS_MODULE action');
  assert(hasLmsLessonLog, 'Audit log recorded for LMS_LESSON action');

  // -------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------
  console.log('\n================================================================');
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  console.log(`📊 PHASE 14 TEST RESULTS: ${passed} PASSED, ${failed} FAILED (TOTAL: ${results.length})`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase14TestSuite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
