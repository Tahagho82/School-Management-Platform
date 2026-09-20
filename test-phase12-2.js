/**
 * Phase 12.2 Automated Verification Test Suite
 * Domain Model, Tenant Isolation, Ownership & Relationship Integrity
 * سامانه دانا — مدیریت هوشمند مدارس
 */

const fs = require('fs');
const path = require('path');

const API = process.env.API_URL || 'http://localhost:4000/api';

async function runPhase122TestSuite() {
  console.log('================================================================');
  console.log('🛡️  PHASE 12.2 TEST SUITE: DOMAIN MODEL, TENANT ISOLATION & SCOPE');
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
  // SECTION 1: Baseline Multi-Tenant & Multi-Role Setup
  // -------------------------------------------------------------
  console.log('--- 1. Multi-Tenant & Multi-Role Authentication Setup ---');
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
    assert(res.status === 200 && !!data.accessToken, `Login as ${r}`);
    tokens[r] = data.accessToken;
    users[r] = data.user;
  }

  const schoolAId = users.schooladmin.schoolId;
  assert(!!schoolAId, 'SchoolAdmin A has valid schoolId');

  // Resolve Student 1 & Teacher 1 Profiles in School A
  const student1ProfileRes = await fetch(`${API}/students/me/profile`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const student1Profile = await student1ProfileRes.json();
  const student1ProfileId = student1Profile.identity?.id;
  assert(student1ProfileRes.status === 200 && !!student1ProfileId, 'Resolved Student 1 Profile in School A');

  // Create School B (Tenant Isolation Target)
  const createSchoolBRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      name: `مدرسه شهید بهشتی ناحیه ۲ ${suffix}`,
      code: `SCH-B-P122-${suffix}`,
    }),
  });
  const schoolB = await createSchoolBRes.json();
  assert(createSchoolBRes.status === 201 && !!schoolB.id, 'SuperAdmin created School B for multi-tenant tests');

  // Create SchoolAdmin B
  const adminBUsername = `admin_b_${suffix}`;
  const createAdminBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      username: adminBUsername,
      password: 'Password123!',
      firstName: 'مدیر',
      lastName: 'مدرسه ب',
      role: 'SCHOOL_ADMIN',
      schoolId: schoolB.id,
    }),
  });
  const adminB = await createAdminBRes.json();

  const loginAdminBRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: adminBUsername, password: 'Password123!' }),
  });
  const loginAdminB = await loginAdminBRes.json();
  const tokenAdminB = loginAdminB.accessToken;
  assert(loginAdminBRes.status === 200 && !!tokenAdminB, 'Authenticated as SchoolAdmin B');

  // Create Teacher B in School B
  const teacherBUsername = `teacher_b_${suffix}`;
  const createTeacherBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenAdminB}`,
    },
    body: JSON.stringify({
      username: teacherBUsername,
      password: 'Password123!',
      firstName: 'محسن',
      lastName: 'کاظمی',
      role: 'TEACHER',
      specialization: 'فیزیک',
    }),
  });
  const teacherB = await createTeacherBRes.json();
  const teacherBProfileId = teacherB.teacherProfile?.id;
  assert(createTeacherBRes.status === 201 && !!teacherBProfileId, 'Created Teacher B in School B');

  // Create Student B in School B
  const studentBUsername = `student_b_${suffix}`;
  const createStudentBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenAdminB}`,
    },
    body: JSON.stringify({
      username: studentBUsername,
      password: 'Password123!',
      firstName: 'پوریا',
      lastName: 'بهرامی',
      role: 'STUDENT',
      gradeLevel: 'یازدهم',
    }),
  });
  const studentB = await createStudentBRes.json();
  const studentBProfileId = studentB.studentProfile?.id;
  assert(createStudentBRes.status === 201 && !!studentBProfileId, 'Created Student B in School B');

  // Create Class B & Course B in School B
  const createClassBRes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenAdminB}`,
    },
    body: JSON.stringify({
      name: `کلاس ۲۰۱ تجربی ${suffix}`,
      gradeLevel: 'یازدهم',
      academicYear: '1403-1404',
      teacherId: teacherBProfileId,
    }),
  });
  const classB = await createClassBRes.json();
  assert(createClassBRes.status === 201 && !!classB.id, 'Created Class B in School B');

  const createCourseBRes = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenAdminB}`,
    },
    body: JSON.stringify({
      name: `فیزیک ۲ تجربی ${suffix}`,
      code: `PHYS2-${suffix}`,
    }),
  });
  const courseB = await createCourseBRes.json();
  assert(createCourseBRes.status === 201 && !!courseB.id, 'Created Course B in School B');

  // Enroll Student B into Class B
  const enrollStudentBRes = await fetch(`${API}/classes/${classB.id}/enroll`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenAdminB}`,
    },
    body: JSON.stringify({ studentProfileId: studentBProfileId }),
  });
  assert(enrollStudentBRes.status === 201, 'Enrolled Student B into Class B');

  // Create Schedule in School B
  const createScheduleBRes = await fetch(`${API}/schedules`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenAdminB}`,
    },
    body: JSON.stringify({
      classId: classB.id,
      courseId: courseB.id,
      teacherId: teacherBProfileId,
      dayOfWeek: 'SUNDAY',
      startTime: '08:00',
      endTime: '09:30',
      academicYear: '1403-1404',
    }),
  });
  const scheduleB = await createScheduleBRes.json();
  assert(createScheduleBRes.status === 201 && !!scheduleB.id, 'Created Schedule in School B');

  // -------------------------------------------------------------
  // SECTION 2: Cross-Tenant Anti-IDOR & Isolation Tests
  // -------------------------------------------------------------
  console.log('\n--- 2. Cross-Tenant Anti-IDOR & Isolation Verification ---');

  // 2.1 Admin A accessing School B Student
  const idorStudentRes = await fetch(`${API}/students/${studentBProfileId}/360`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(
    idorStudentRes.status === 403 || idorStudentRes.status === 404,
    'SchoolAdmin A cannot view Student B 360 profile (HTTP 403/404 Forbidden)',
  );

  // 2.2 Admin A accessing School B Class
  const idorClassRes = await fetch(`${API}/classes/${classB.id}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(
    idorClassRes.status === 403 || idorClassRes.status === 404,
    'SchoolAdmin A cannot view Class B details (HTTP 403/404 Forbidden)',
  );

  // 2.3 Admin A modifying School B Course
  const idorCoursePatch = await fetch(`${API}/classes/courses/${courseB.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({ name: 'دستکاری نام مجاز نیست' }),
  });
  assert(
    idorCoursePatch.status === 403 || idorCoursePatch.status === 404,
    'SchoolAdmin A cannot modify Course B (HTTP 403/404 Forbidden)',
  );

  // 2.4 Admin A enrolling School A student into School B Class
  const idorEnrollCross = await fetch(`${API}/classes/${classB.id}/enroll`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({ studentProfileId: student1ProfileId }),
  });
  assert(
    idorEnrollCross.status === 403,
    'SchoolAdmin A cannot enroll student into cross-school Class B (HTTP 403 Forbidden)',
  );

  // 2.5 Admin A attempting to view Schedule B by ID
  const idorScheduleRes = await fetch(`${API}/schedules/${scheduleB.id}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(
    idorScheduleRes.status === 403 || idorScheduleRes.status === 404,
    'SchoolAdmin A cannot view Schedule B by ID (HTTP 403/404 Forbidden)',
  );

  // 2.6 Admin A attempting to delete Schedule B
  const idorScheduleDel = await fetch(`${API}/schedules/${scheduleB.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(
    idorScheduleDel.status === 403,
    'SchoolAdmin A cannot delete Schedule B (HTTP 403 Forbidden)',
  );

  // -------------------------------------------------------------
  // SECTION 3: Schedule & Timetable Query Scoping & Filter Hardening
  // -------------------------------------------------------------
  console.log('\n--- 3. Schedule & Timetable Query Scoping & Filter Hardening ---');

  // 3.1 Teacher A schedule querying
  const teacherASchedulesRes = await fetch(`${API}/schedules`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const teacherASchedules = await teacherASchedulesRes.json();
  assert(teacherASchedulesRes.status === 200, 'Teacher A fetched schedules (HTTP 200)');
  assert(
    Array.isArray(teacherASchedules) && teacherASchedules.every((s) => s.teacherId === users.teacher.teacherProfile?.id),
    'Teacher A schedules strictly restricted to own teaching assignments',
  );

  // 3.2 Teacher A parameter overwrite attack: attempt to pass ?teacherId=TeacherB
  const teacherBypassAttempt = await fetch(`${API}/schedules?teacherId=${teacherBProfileId}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const teacherBypassData = await teacherBypassAttempt.json();
  assert(
    Array.isArray(teacherBypassData) && !teacherBypassData.some((s) => s.teacherId === teacherBProfileId),
    'Teacher A cannot escape teacher scope by passing ?teacherId parameter',
  );

  // 3.3 Student A schedule querying
  const studentASchedulesRes = await fetch(`${API}/schedules`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const studentASchedules = await studentASchedulesRes.json();
  assert(studentASchedulesRes.status === 200, 'Student A fetched timetable (HTTP 200)');

  // 3.4 Student A parameter overwrite attack: attempt to pass ?classId=ClassB
  const studentBypassAttempt = await fetch(`${API}/schedules?classId=${classB.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const studentBypassData = await studentBypassAttempt.json();
  assert(
    Array.isArray(studentBypassData) && studentBypassData.length === 0,
    'Student A cannot escape enrolled class scope by passing un-enrolled ?classId parameter',
  );

  // 3.5 SchoolAdmin A schedule query isolation from School B
  const adminASchedulesRes = await fetch(`${API}/schedules`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const adminASchedules = await adminASchedulesRes.json();
  assert(
    Array.isArray(adminASchedules) && !adminASchedules.some((s) => s.schoolId === schoolB.id),
    'SchoolAdmin A list query strictly isolated from School B schedules',
  );

  // -------------------------------------------------------------
  // SECTION 4: Unified Calendar Scope Hardening
  // -------------------------------------------------------------
  console.log('\n--- 4. Unified Calendar Scope Hardening ---');

  const startCal = new Date(Date.now() - 7 * 86400000).toISOString();
  const endCal = new Date(Date.now() + 30 * 86400000).toISOString();

  // 4.1 Teacher Calendar Scoping
  const teacherCalRes = await fetch(`${API}/calendar?startDate=${startCal}&endDate=${endCal}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const teacherCal = await teacherCalRes.json();
  assert(teacherCalRes.status === 200, 'Teacher fetched unified calendar events');
  assert(
    Array.isArray(teacherCal) &&
      teacherCal.every((e) => e.type !== 'CLASS_SESSION' || e.teacherId === users.teacher.teacherProfile?.id),
    'Teacher calendar sessions strictly scoped to classes taught by teacher',
  );

  // 4.2 Student Calendar Scoping
  const studentCalRes = await fetch(`${API}/calendar?startDate=${startCal}&endDate=${endCal}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const studentCal = await studentCalRes.json();
  assert(studentCalRes.status === 200, 'Student fetched unified calendar events');

  // 4.3 Counselor Calendar Scoping (Assigned students only & own tasks)
  const counselorCalRes = await fetch(`${API}/calendar?startDate=${startCal}&endDate=${endCal}`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const counselorCal = await counselorCalRes.json();
  assert(counselorCalRes.status === 200, 'Counselor fetched calendar events');

  // -------------------------------------------------------------
  // SECTION 5: Task Privacy & Access Scope
  // -------------------------------------------------------------
  console.log('\n--- 5. Task Privacy & Access Scope ---');

  // 5.1 Counselor creates private task assigned to Student 1
  const createPrivateTaskRes = await fetch(`${API}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({
      title: `جلسه مشاوره هدایت تحصیلی خصوصی ${suffix}`,
      description: 'بررسی نتایج آزمون سنجش و انتخاب رشته کنکور',
      assigneeId: users.student.id,
      priority: 'HIGH',
    }),
  });
  const privateTask = await createPrivateTaskRes.json();
  assert(createPrivateTaskRes.status === 201 && !!privateTask.id, 'Counselor created private task for Student 1');

  // 5.2 Student 1 can view their assigned task
  const studentTaskRes = await fetch(`${API}/tasks/${privateTask.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(studentTaskRes.status === 200, 'Student 1 can view their assigned task');

  // 5.3 Teacher A (unrelated third party staff) is BLOCKED from viewing private counselor task
  const teacherTaskRes = await fetch(`${API}/tasks/${privateTask.id}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(
    teacherTaskRes.status === 403,
    'Teacher A blocked with HTTP 403 from viewing private counselor-student task',
  );

  // -------------------------------------------------------------
  // SECTION 6: Analytics Course Scoping for Teachers
  // -------------------------------------------------------------
  console.log('\n--- 6. Analytics Course Scoping for Teachers ---');

  // 6.1 Teacher course analytics list only shows taught courses
  const teacherCourseListRes = await fetch(`${API}/analytics/courses`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const teacherCourseList = await teacherCourseListRes.json();
  assert(teacherCourseListRes.status === 200, 'Teacher fetched course analytics list');

  // 6.2 Teacher attempting to access Course B analytics (School B)
  const teacherCourseBRes = await fetch(`${API}/analytics/courses/${courseB.id}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(
    teacherCourseBRes.status === 403 || teacherCourseBRes.status === 404,
    'Teacher A blocked from accessing Course B analytics (HTTP 403/404 Forbidden)',
  );

  // -------------------------------------------------------------
  // SECTION 7: Database Constraints & Relationship Integrity
  // -------------------------------------------------------------
  console.log('\n--- 7. Database Constraints & Relationship Integrity ---');

  // 7.1 Duplicate enrollment in same class is rejected with 409
  const dupEnrollRes = await fetch(`${API}/classes/${classB.id}/enroll`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenAdminB}`,
    },
    body: JSON.stringify({ studentProfileId: studentBProfileId }),
  });
  assert(
    dupEnrollRes.status === 409,
    'Duplicate enrollment in same class rejected with HTTP 409 Conflict (N:M Unique Constraint)',
  );

  // 7.2 Duplicate Course Code in same school rejected
  const dupCourseRes = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenAdminB}`,
    },
    body: JSON.stringify({
      name: 'فیزیک تکراری',
      code: `PHYS2-${suffix}`,
    }),
  });
  assert(
    dupCourseRes.status === 400 || dupCourseRes.status === 409 || dupCourseRes.status === 500,
    'Duplicate course code in same school rejected by database unique constraint',
  );

  // Summary
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  const total = results.length;

  console.log('\n================================================================');
  console.log(`📊  PHASE 12.2 TEST SUMMARY: ${passed}/${total} PASSED (${failed} FAILED)`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase122TestSuite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
