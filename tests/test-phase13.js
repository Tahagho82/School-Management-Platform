/**
 * Phase 13 Automated Verification Test Suite
 * Academic Operations Core 2.0
 * AcademicYear, Term, Grade, Major, Class, TeacherAssignment, Enrollment
 * سامانه دانا — مدیریت هوشمند مدارس
 */

const fs = require('fs');
const path = require('path');

const API = process.env.API_URL || 'http://localhost:4000/api';

async function runPhase13TestSuite() {
  console.log('================================================================');
  console.log('🎓  PHASE 13 TEST SUITE: ACADEMIC OPERATIONS CORE 2.0');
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
  // SECTION 1: Multi-Tenant & Multi-Role Authentication Setup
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

  // Create School B for tenant isolation testing
  const createSchoolBRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      name: `دبیرستان البرز ناحیه ۳ ${suffix}`,
      code: `SCH-B-P13-${suffix}`,
    }),
  });
  const schoolB = await createSchoolBRes.json();
  assert(createSchoolBRes.status === 201 && !!schoolB.id, 'SuperAdmin created School B for multi-tenant tests');

  // Create SchoolAdmin B
  const adminBUsername = `admin_b_p13_${suffix}`;
  const createAdminBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      username: adminBUsername,
      password: 'Password123!',
      firstName: 'مدیر ب',
      lastName: 'البرز',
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
  const adminBAuth = await loginAdminBRes.json();
  tokens.adminB = adminBAuth.accessToken;
  assert(loginAdminBRes.status === 200 && !!tokens.adminB, 'Logged in as SchoolAdmin B');

  // Create a Student & Teacher in School B for cross-tenant enrollment/assignment tests
  const studentBUsername = `student_b_p13_${suffix}`;
  const createStudentBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      username: studentBUsername,
      password: 'Password123!',
      firstName: 'دانش‌آموز ب',
      lastName: 'البرز',
      role: 'STUDENT',
      schoolId: schoolB.id,
      nationalCode: `00${suffix}99`,
    }),
  });
  const studentBUser = await createStudentBRes.json();

  const teacherBUsername = `teacher_b_p13_${suffix}`;
  const createTeacherBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      username: teacherBUsername,
      password: 'Password123!',
      firstName: 'معلم ب',
      lastName: 'البرز',
      role: 'TEACHER',
      schoolId: schoolB.id,
    }),
  });
  const teacherBUser = await createTeacherBRes.json();

  // -------------------------------------------------------------
  // SECTION 2: Academic Year Management & Single Active Year Rule
  // -------------------------------------------------------------
  console.log('\n--- 2. Academic Year Management & Single Active Year Rule ---');

  // Create First Academic Year in School A as ACTIVE
  const year1Title = `سال تحصیلی ۱۴۰۳-۱۴۰۴ ${suffix}`;
  const createYear1Res = await fetch(`${API}/academic-years`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      title: year1Title,
      code: `AY-1403-${suffix}`,
      startDate: '2024-09-22T00:00:00.000Z',
      endDate: '2025-06-21T00:00:00.000Z',
      isCurrent: true,
      status: 'ACTIVE',
    }),
  });
  const year1 = await createYear1Res.json();
  assert(createYear1Res.status === 201 && year1.isCurrent === true && year1.status === 'ACTIVE', 'Created Year 1 as ACTIVE and isCurrent=true');

  // Create Second Academic Year in School A as ACTIVE (must automatically deactivate Year 1)
  const year2Title = `سال تحصیلی ۱۴۰۴-۱۴۰۵ ${suffix}`;
  const createYear2Res = await fetch(`${API}/academic-years`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      title: year2Title,
      code: `AY-1404-${suffix}`,
      startDate: '2025-09-23T00:00:00.000Z',
      endDate: '2026-06-21T00:00:00.000Z',
      isCurrent: true,
      status: 'ACTIVE',
    }),
  });
  const year2 = await createYear2Res.json();
  assert(createYear2Res.status === 201 && year2.isCurrent === true, 'Created Year 2 as ACTIVE');

  // Verify Year 1 was deactivated
  const getYear1Res = await fetch(`${API}/academic-years/${year1.id}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const year1Updated = await getYear1Res.json();
  assert(year1Updated.isCurrent === false && year1Updated.status === 'CLOSED', 'Year 1 was automatically set to CLOSED and isCurrent=false (Single Active Year Rule)');

  // Verify Current Year endpoint
  const getCurrentYearRes = await fetch(`${API}/academic-years/current`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const currentYear = await getCurrentYearRes.json();
  assert(getCurrentYearRes.status === 200 && currentYear.id === year2.id, 'GET /academic-years/current returns Year 2');

  // Anti-IDOR: Admin B cannot modify or read School A's Academic Year directly
  const adminBGetYear2Res = await fetch(`${API}/academic-years/${year2.id}`, {
    headers: { Authorization: `Bearer ${tokens.adminB}` },
  });
  assert(adminBGetYear2Res.status === 404 || adminBGetYear2Res.status === 403, 'Cross-Tenant Protection: Admin B cannot access School A Academic Year');

  // -------------------------------------------------------------
  // SECTION 3: Terms Management
  // -------------------------------------------------------------
  console.log('\n--- 3. Terms Management ---');

  // Create Term 1 in Year 2
  const createTerm1Res = await fetch(`${API}/academic-years/${year2.id}/terms`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      title: 'نیم‌سال اول',
      code: `TERM-1-${suffix}`,
      startDate: '2025-09-23T00:00:00.000Z',
      endDate: '2026-01-20T00:00:00.000Z',
      isCurrent: true,
      status: 'ACTIVE',
    }),
  });
  const term1 = await createTerm1Res.json();
  assert(createTerm1Res.status === 201 && term1.academicYearId === year2.id, 'Created Term 1 under Year 2');

  // Create Term 2 in Year 2
  const createTerm2Res = await fetch(`${API}/academic-years/${year2.id}/terms`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      title: 'نیم‌سال دوم',
      code: `TERM-2-${suffix}`,
      startDate: '2026-01-21T00:00:00.000Z',
      endDate: '2026-06-21T00:00:00.000Z',
      isCurrent: false,
      status: 'PLANNED',
    }),
  });
  const term2 = await createTerm2Res.json();
  assert(createTerm2Res.status === 201 && term2.academicYearId === year2.id, 'Created Term 2 under Year 2');

  // Prevent Cross-Tenant Term Creation (Admin B trying to create term in School A's year)
  const crossTermRes = await fetch(`${API}/academic-years/${year2.id}/terms`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.adminB}`,
    },
    body: JSON.stringify({
      title: 'نیم‌سال متخلف',
      code: `TERM-HACK-${suffix}`,
      startDate: '2025-09-23T00:00:00.000Z',
      endDate: '2026-01-20T00:00:00.000Z',
    }),
  });
  assert(crossTermRes.status === 404 || crossTermRes.status === 403, 'Cross-Tenant Protection: Admin B cannot create term in School A Year');

  // -------------------------------------------------------------
  // SECTION 4: Grades & Majors Management
  // -------------------------------------------------------------
  console.log('\n--- 4. Grades & Majors Management ---');

  // Create Grade in School A
  const createGradeRes = await fetch(`${API}/grades`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      name: 'پایه دهم',
      code: `G10-${suffix}`,
      orderIndex: 10,
    }),
  });
  const grade = await createGradeRes.json();
  assert(createGradeRes.status === 201 && grade.code === `G10-${suffix}`, 'Created Grade (پایه دهم) in School A');

  // Create Major in School A
  const createMajorRes = await fetch(`${API}/majors`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      name: 'ریاضی و فیزیک',
      code: `MATH-${suffix}`,
      description: 'رشته ریاضی و فیزیک متوسطه دوم',
    }),
  });
  const major = await createMajorRes.json();
  assert(createMajorRes.status === 201 && major.code === `MATH-${suffix}`, 'Created Major (ریاضی و فیزیک) in School A');

  // Create Grade in School B
  const createGradeBRes = await fetch(`${API}/grades`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.adminB}`,
    },
    body: JSON.stringify({
      name: 'پایه یازدهم',
      code: `G11-B-${suffix}`,
      orderIndex: 11,
    }),
  });
  const gradeB = await createGradeBRes.json();
  assert(createGradeBRes.status === 201 && gradeB.schoolId === schoolB.id, 'Created Grade in School B');

  // -------------------------------------------------------------
  // SECTION 5: Relational Class Creation & Validation
  // -------------------------------------------------------------
  console.log('\n--- 5. Relational Class Creation & Validation ---');

  // Create Class in School A linking AcademicYear, Grade, Major, Term
  const createClassRes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      name: `کلاس ۱۰۱ ریاضی ${suffix}`,
      academicYearId: year2.id,
      gradeId: grade.id,
      majorId: major.id,
      termId: term1.id,
      capacity: 32,
      roomNumber: '۱۰۱',
    }),
  });
  const createdClass = await createClassRes.json();
  assert(
    createClassRes.status === 201 &&
    createdClass.academicYearId === year2.id &&
    createdClass.gradeId === grade.id &&
    createdClass.majorId === major.id &&
    createdClass.gradeLevel === grade.name && // Backward-compatible string fallback
    (createdClass.academicYear === year2.title || createdClass.academicYear === year2.code), // Backward-compatible string fallback
    'Created Class with full relational IDs and backward-compatible string synchronization'
  );

  // Cross-School Validation: Attempt to create class in School A with School B's Grade
  const crossGradeClassRes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      name: `کلاس غیرمجاز ${suffix}`,
      academicYearId: year2.id,
      gradeId: gradeB.id, // Grade from School B
      capacity: 30,
    }),
  });
  assert(crossGradeClassRes.status === 400 || crossGradeClassRes.status === 403 || crossGradeClassRes.status === 404, 'Integrity Check: Rejected class creation with cross-tenant Grade');

  // -------------------------------------------------------------
  // SECTION 6: Teacher Assignment & Student Enrollment Integrity
  // -------------------------------------------------------------
  console.log('\n--- 6. Teacher Assignment & Student Enrollment Integrity ---');

  // Get Teacher 1 from School A
  const getTeachersRes = await fetch(`${API}/users?role=TEACHER`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const teachers = await getTeachersRes.json();
  const teacherA = Array.isArray(teachers) ? teachers[0] : (teachers.data ? teachers.data[0] : null);
  assert(!!teacherA, 'Found Teacher A in School A');

  // Assign Teacher A to Class
  const assignTeacherRes = await fetch(`${API}/classes/${createdClass.id}/assign-teacher`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      teacherProfileId: teacherA.id,
    }),
  });
  const teacherAssignment = await assignTeacherRes.json();
  assert(assignTeacherRes.status === 201 && !!teacherAssignment.id, 'Assigned Teacher A to Class in School A');

  // Cross-School Teacher Assignment: Attempt to assign Teacher B to School A's Class
  const crossTeacherRes = await fetch(`${API}/classes/${createdClass.id}/assign-teacher`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      teacherProfileId: teacherBUser.id, // Teacher from School B
    }),
  });
  assert(crossTeacherRes.status === 400 || crossTeacherRes.status === 403 || crossTeacherRes.status === 404, 'Integrity Check: Rejected cross-school teacher assignment');

  // Enroll Student 1 (School A) to Class
  const getStudentsRes = await fetch(`${API}/users?role=STUDENT`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const students = await getStudentsRes.json();
  const studentA = Array.isArray(students) ? students[0] : (students.data ? students.data[0] : null);
  assert(!!studentA, 'Found Student A in School A');

  const enrollRes = await fetch(`${API}/classes/${createdClass.id}/enroll`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      studentProfileId: studentA.id,
    }),
  });
  const enrollment = await enrollRes.json();
  assert(enrollRes.status === 201 && !!enrollment.id, 'Enrolled Student A to Class in School A');

  // Cross-School Student Enrollment: Attempt to enroll Student B (School B) to School A's Class
  const crossStudentEnrollRes = await fetch(`${API}/classes/${createdClass.id}/enroll`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      studentProfileId: studentBUser.id, // Student from School B
    }),
  });
  assert(crossStudentEnrollRes.status === 400 || crossStudentEnrollRes.status === 403 || crossStudentEnrollRes.status === 404, 'Integrity Check: Rejected cross-school student enrollment');

  // -------------------------------------------------------------
  // SECTION 7: Historical Data & Academic Year Closure Integrity
  // -------------------------------------------------------------
  console.log('\n--- 7. Historical Data & Academic Year Closure Integrity ---');

  // Close Year 2
  const closeYear2Res = await fetch(`${API}/academic-years/${year2.id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      status: 'CLOSED',
      isCurrent: false,
    }),
  });
  const closedYear2 = await closeYear2Res.json();
  assert(closeYear2Res.status === 200 && closedYear2.status === 'CLOSED' && closedYear2.isCurrent === false, 'Successfully closed Year 2');

  // Verify that classes and enrollments created in Year 2 remain intact
  const getClassCheckRes = await fetch(`${API}/classes/${createdClass.id}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const classCheck = await getClassCheckRes.json();
  assert(getClassCheckRes.status === 200 && classCheck.academicYearId === year2.id && classCheck.enrollments?.length >= 1, 'Historical Integrity: Class and its enrollments remain preserved after AcademicYear closure');

  // -------------------------------------------------------------
  // FINAL SUMMARY
  // -------------------------------------------------------------
  console.log('\n================================================================');
  const passCount = results.filter(r => r.pass).length;
  const failCount = results.filter(r => !r.pass).length;
  console.log(`📊  PHASE 13 TEST SUITE SUMMARY: ${passCount} PASSED, ${failCount} FAILED out of ${results.length} total assertions.`);
  console.log('================================================================\n');

  if (failCount > 0) {
    process.exit(1);
  }
}

runPhase13TestSuite().catch(err => {
  console.error('Fatal Error running Phase 13 test suite:', err);
  process.exit(1);
});
