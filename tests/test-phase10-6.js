/**
 * Phase 10.6 Automated Verification Test Suite
 * CUSTOMER EXPERIENCE, PRODUCT POLISH & DEMO READINESS
 * سامانه دانا — مدیریت هوشمند مدارس
 */

const API = process.env.API_URL || 'http://localhost:4000/api';
const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:3001';

async function runPhase10_6TestSuite() {
  console.log('================================================================');
  console.log('🎯  PHASE 10.6 TEST SUITE: CUSTOMER EXPERIENCE & DEMO READINESS');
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
  // SECTION 1: Public Web Routes & Frontend Availability
  // -------------------------------------------------------------
  console.log('\n--- 1. Public Web Routes & Landing Experience ---');

  const publicRoutes = ['/', '/features', '/about', '/login'];
  for (const route of publicRoutes) {
    try {
      const res = await fetch(`${FRONTEND}${route}`, { method: 'GET' });
      assert(res.status === 200, `Public route ${route} is accessible (HTTP 200)`);
    } catch (err) {
      assert(false, `Public route ${route} is accessible`, err.message);
    }
  }

  // -------------------------------------------------------------
  // SECTION 2: Multi-Role Authentication & Security Safety (Demo Mode)
  // -------------------------------------------------------------
  console.log('\n--- 2. Multi-Role Authentication & Security (All 7 Roles) ---');
  const baseRoles = ['superadmin', 'schooladmin', 'viceprincipal', 'teacher', 'counselor', 'student'];
  const tokens = {};
  const userProfiles = {};

  for (const r of baseRoles) {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: r, password: 'Password123!' }),
    });
    const body = await res.json();
    assert(res.status === 200 && !!body.accessToken, `Authentication successful for ${r}`);
    assert(!body.user.password && !body.user.passwordHash, `No password or hash leaked in login response for ${r}`);
    tokens[r] = body.accessToken;
    userProfiles[r] = body.user;
  }

  const schoolId = userProfiles.schooladmin.schoolId;
  assert(!!schoolId, `Target School ID resolved: ${schoolId}`);

  // Resolve Student Profile ID
  let studentProfileId = userProfiles.student?.studentProfile?.id;
  if (!studentProfileId) {
    const profRes = await fetch(`${API}/users/profile`, {
      headers: { Authorization: `Bearer ${tokens.student}` },
    });
    const prof = await profRes.json();
    studentProfileId = prof.studentProfile?.id;
  }
  assert(!!studentProfileId, `Resolved Student Profile ID: ${studentProfileId}`);

  // Setup Parent User for 7th role verification
  const parentUsername = `parent_demo_${suffix}`;
  const createParentRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      username: parentUsername,
      password: 'Password123!',
      firstName: 'والد',
      lastName: `دمو ${suffix}`,
      role: 'PARENT',
      schoolId: schoolId,
    }),
  });
  assert(createParentRes.status === 201, `Parent user created (${parentUsername})`);

  const parentLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: parentUsername, password: 'Password123!' }),
  });
  const parentBody = await parentLoginRes.json();
  assert(parentLoginRes.status === 200 && !!parentBody.accessToken, `Authentication successful for PARENT role`);
  tokens.parent = parentBody.accessToken;
  userProfiles.parent = parentBody.user;

  // Verify Invalid Credentials UX / Security
  const badLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'invalid_user_test', password: 'wrongpassword' }),
  });
  const badLoginBody = await badLoginRes.json();
  assert(badLoginRes.status === 401, `Invalid credentials correctly rejected with 401`);
  assert(!badLoginBody.stack, `Error response contains no stack trace leak`);

  // -------------------------------------------------------------
  // SECTION 3: School Admin Executive Overview & Data Scope
  // -------------------------------------------------------------
  console.log('\n--- 3. School Admin Executive Overview & Data Scoping ---');

  // Stats
  const statsRes = await fetch(`${API}/dashboard/stats`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(statsRes.status === 200, `School Admin can fetch executive dashboard stats`);
  const statsBody = await statsRes.json();
  assert(typeof statsBody.totalStudents === 'number', `Stats include totalStudents count (${statsBody.totalStudents})`);
  assert(typeof statsBody.totalTeachers === 'number', `Stats include totalTeachers count (${statsBody.totalTeachers})`);
  assert(typeof statsBody.totalClasses === 'number', `Stats include totalClasses count (${statsBody.totalClasses})`);
  assert(!!statsBody.maxCapacity, `Stats include school capacity limits`);

  // Classes list
  const classesRes = await fetch(`${API}/classes`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(classesRes.status === 200, `School Admin can fetch classes list`);
  const classesList = await classesRes.json();
  assert(Array.isArray(classesList) && classesList.length > 0, `Classes list returned (${classesList.length} classes)`);

  const allBelong = classesList.every((c) => c.schoolId === schoolId);
  assert(allBelong, `All classes strictly scoped to schoolId: ${schoolId}`);

  // Tasks list
  const tasksRes = await fetch(`${API}/tasks`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(tasksRes.status === 200, `School Admin can fetch staff tasks`);
  const tasksList = await tasksRes.json();
  assert(Array.isArray(tasksList), `Staff tasks list returned`);

  // -------------------------------------------------------------
  // SECTION 4: Student 360 Comprehensive Flow & Evaluation
  // -------------------------------------------------------------
  console.log('\n--- 4. Student 360 Comprehensive Profile & Analytics ---');

  // Student 360 Profile
  const profileRes = await fetch(`${API}/students/${studentProfileId}/profile`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(profileRes.status === 200, `School Admin can access Student 360 profile`);
  const profile = await profileRes.json();

  assert(!!profile.identity && profile.identity.id === studentProfileId, `Profile contains identity block for student`);
  assert(!!profile.academic, `Profile contains academic block`);
  assert(!!profile.exams, `Profile contains exams block`);
  assert(!!profile.assignments, `Profile contains assignments block`);
  assert(!!profile.studyPlans, `Profile contains studyPlans block`);
  assert(!!profile.workReports, `Profile contains workReports block`);
  assert(!!profile.attendance, `Profile contains attendance block`);

  // Student 360 Timeline
  const timelineRes = await fetch(`${API}/students/${studentProfileId}/timeline?page=1&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(timelineRes.status === 200, `Student 360 timeline is accessible with pagination`);
  const timelineData = await timelineRes.json();
  assert(Array.isArray(timelineData.items), `Timeline contains items array`);
  assert(!!timelineData.pagination, `Timeline contains pagination metadata`);

  // Student Educational Analytics
  const analyticsRes = await fetch(`${API}/analytics/students/${studentProfileId}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(analyticsRes.status === 200, `Student educational analytics endpoint returns 200`);
  const analytics = await analyticsRes.json();
  assert(!!analytics.attention, `Analytics contains non-diagnostic attention indicator`);
  assert(
    ['NORMAL', 'NEEDS_ATTENTION'].includes(analytics.attention.status),
    `Attention status has valid domain value (${analytics.attention.status})`
  );

  // Per-Course Analytics
  const coursesAnalyticsRes = await fetch(`${API}/analytics/students/${studentProfileId}/courses`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(coursesAnalyticsRes.status === 200, `Per-course analytics endpoint returns 200`);

  // Counselor access to Student 360
  const counselor360Res = await fetch(`${API}/students/${studentProfileId}/profile`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  assert(counselor360Res.status === 200, `Counselor can access Student 360 profile for guidance`);

  // -------------------------------------------------------------
  // SECTION 5: Timetable, Calendar & Attendance Verification
  // -------------------------------------------------------------
  console.log('\n--- 5. Timetable, Calendar & Attendance Flow ---');

  const testClassId = classesList[0].id;

  const schedulesRes = await fetch(`${API}/schedules?classId=${testClassId}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(schedulesRes.status === 200, `School Admin can query timetable schedules for class`);
  const schedules = await schedulesRes.json();
  assert(Array.isArray(schedules), `Timetable returns schedule array`);

  const calendarRes = await fetch(`${API}/calendar?startDate=2026-09-01&endDate=2026-10-30`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(calendarRes.status === 200, `Unified calendar events accessible`);
  const calendarEvents = await calendarRes.json();
  assert(Array.isArray(calendarEvents), `Calendar returns events array`);

  const sessionsRes = await fetch(`${API}/sessions?classId=${testClassId}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(sessionsRes.status === 200, `Class sessions query returns 200`);
  const sessions = await sessionsRes.json();
  assert(Array.isArray(sessions), `Class sessions returned as array`);

  const attStatsRes = await fetch(`${API}/attendance/stats`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(attStatsRes.status === 200, `Attendance statistics endpoint returns 200`);

  // -------------------------------------------------------------
  // SECTION 6: Multi-Tenant School Isolation & Anti-IDOR Security
  // -------------------------------------------------------------
  console.log('\n--- 6. Multi-Tenant School Isolation & Anti-IDOR Security ---');

  const schoolBCode = `SCH_B_${suffix}`;
  const createSchoolBRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      name: `دبیرستان نمونه هوشمند B ${suffix}`,
      code: schoolBCode,
    }),
  });
  assert(createSchoolBRes.status === 201, `Super Admin created School B (${schoolBCode})`);
  const schoolB = await createSchoolBRes.json();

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
      lastName: `مدرسه B ${suffix}`,
      role: 'SCHOOL_ADMIN',
      schoolId: schoolB.id,
    }),
  });
  assert(createAdminBRes.status === 201, `Created School Admin B (${adminBUsername})`);

  const loginBRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: adminBUsername, password: 'Password123!' }),
  });
  const loginB = await loginBRes.json();
  const tokenB = loginB.accessToken;
  assert(!!tokenB, `Authenticated as School Admin B`);

  const crossClassesRes = await fetch(`${API}/classes`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  const crossClasses = await crossClassesRes.json();
  const leakedSchoolAClasses = crossClasses.filter((c) => c.schoolId === schoolId);
  assert(leakedSchoolAClasses.length === 0, `Admin B cannot see any classes of School A (Zero Cross-Tenant Leak)`);

  const crossStudent360Res = await fetch(`${API}/students/${studentProfileId}/profile`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert(
    crossStudent360Res.status === 403 || crossStudent360Res.status === 404,
    `Admin B is blocked from accessing School A student 360 profile (HTTP ${crossStudent360Res.status})`
  );

  const parentCrossRes = await fetch(`${API}/students/${studentProfileId}/profile`, {
    headers: { Authorization: `Bearer ${tokens.parent}` },
  });
  assert(
    parentCrossRes.status === 403,
    `Unrelated Parent is strictly blocked from accessing student profile with 403 Forbidden`
  );

  const unauthRes = await fetch(`${API}/students/${studentProfileId}/profile`);
  assert(unauthRes.status === 401, `Unauthenticated request to Student 360 strictly rejected with 401`);

  // -------------------------------------------------------------
  // SUMMARY REPORT
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('📊  PHASE 10.6 TEST SUITE SUMMARY');
  console.log('================================================================');
  const total = results.length;
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;

  console.log(`Total Scenarios: ${total}`);
  console.log(`Passed:          ${passed} ✅`);
  console.log(`Failed:          ${failed} ${failed > 0 ? '❌' : '🎉'}`);
  console.log('================================================================\n');

  if (failed > 0) {
    console.error(`💥 ${failed} test scenarios failed!`);
    process.exit(1);
  } else {
    console.log('🌟 ALL PHASE 10.6 TEST SCENARIOS PASSED PERFECTLY!');
    process.exit(0);
  }
}

runPhase10_6TestSuite().catch((err) => {
  console.error('Unhandled test suite error:', err);
  process.exit(1);
});
