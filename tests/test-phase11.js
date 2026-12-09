/**
 * Phase 11 Automated Verification Test Suite
 * COMMERCIAL PRODUCT EXPERIENCE & CUSTOMER PRESENTATION
 * سامانه دانا — مدیریت هوشمند مدارس
 */

const API = process.env.API_URL || 'http://localhost:4000/api';
const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:3001';

async function runPhase11TestSuite() {
  console.log('================================================================');
  console.log('🎯  PHASE 11 TEST SUITE: COMMERCIAL PRODUCT & CUSTOMER PRESENTATION');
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
  // SECTION 1: Public Web Routes & Customer Journey
  // -------------------------------------------------------------
  console.log('\n--- 1. Public Web Routes & Customer Journey ---');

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
  // SECTION 2: Landing Page & Public UX Content Verification
  // -------------------------------------------------------------
  console.log('\n--- 2. Landing Page & Public UX Content Verification ---');

  try {
    const landingRes = await fetch(`${FRONTEND}/`);
    const landingHtml = await landingRes.text();

    assert(landingHtml.includes('سامانه دانا'), 'Landing page contains brand name "سامانه دانا"');
    assert(landingHtml.includes('مدیریت هوشمند مدارس'), 'Landing page contains subtitle "مدیریت هوشمند مدارس"');
    assert(
      landingHtml.includes('مدیریت یکپارچه مدرسه') || landingHtml.includes('از کلاس تا پرونده دانش‌آموز'),
      'Landing page Hero headline matches 5-second customer clarity',
    );
    assert(landingHtml.includes('چرا سامانه دانا؟'), 'Landing page contains "چرا سامانه دانا؟" section');
    assert(landingHtml.includes('یکپارچگی') && landingHtml.includes('کارتابل اختصاصی'), 'Landing page contains key value pillars');
    assert(landingHtml.includes('پرونده ۳۶۰ درجه دانش‌آموز'), 'Landing page spotlights Student 360');
    assert(landingHtml.includes('شروع کار با سامانه دانا ساده است'), 'Landing page contains 4-step onboarding flow');
    assert(landingHtml.includes('اطلاعات هر مدرسه، در محدوده خودش'), 'Landing page contains customer-centric security section');
    assert(landingHtml.includes('مشاهده نسخه نمایشی'), 'Landing page contains demo CTA');

    // Verify absence of internal technical jargon on public landing page
    const hasInternalDevJargon =
      landingHtml.includes('Phase 9.1') ||
      landingHtml.includes('Phase 9.3') ||
      landingHtml.includes('Phase 10.6') ||
      landingHtml.includes('IDOR') ||
      landingHtml.includes('P2002');
    assert(!hasInternalDevJargon, 'Landing page is free of internal developer jargon (IDOR, Phase numbers)');
  } catch (err) {
    assert(false, 'Landing page content verification failed', err.message);
  }

  // -------------------------------------------------------------
  // SECTION 3: Features & About Public Experience
  // -------------------------------------------------------------
  console.log('\n--- 3. Features & About Public Experience ---');

  try {
    const featRes = await fetch(`${FRONTEND}/features`);
    const featHtml = await featRes.text();
    assert(featHtml.includes('امکانات سامانه دانا'), 'Features page Hero contains "امکانات سامانه دانا"');
    assert(
      featHtml.includes('مدیریت مدرسه') &&
        featHtml.includes('آموزش و تکالیف') &&
        featHtml.includes('آزمون و ارزیابی') &&
        featHtml.includes('مشاوره') &&
        featHtml.includes('برنامه‌ریزی') &&
        featHtml.includes('ارتباط با والدین'),
      'Features page covers required educational domains',
    );
    assert(
      featHtml.includes('چه کاری انجام می‌دهد؟') &&
        featHtml.includes('چه کسی استفاده می‌کند؟') &&
        featHtml.includes('چه مشکلی را حل می‌کند؟'),
      'Features page breaks down capabilities with 3 core questions',
    );

    const aboutRes = await fetch(`${FRONTEND}/about`);
    const aboutHtml = await aboutRes.text();
    assert(aboutHtml.includes('سامانه دانا چیست؟'), 'About page answers "سامانه دانا چیست؟"');
    assert(aboutHtml.includes('چه مسئله‌ای را حل می‌کند؟'), 'About page answers "چه مسئله‌ای را حل می‌کند؟"');
    assert(aboutHtml.includes('برای چه مجموعه‌هایی طراحی شده؟'), 'About page identifies target educational institutions');
  } catch (err) {
    assert(false, 'Features and About verification failed', err.message);
  }

  // -------------------------------------------------------------
  // SECTION 4: Login UX & Safe Demo Mode
  // -------------------------------------------------------------
  console.log('\n--- 4. Login UX & Safe Demo Experience ---');

  try {
    const loginRes = await fetch(`${FRONTEND}/login`);
    const loginHtml = await loginRes.text();
    assert(loginHtml.includes('ورود به «سامانه دانا»') || loginHtml.includes('ورود به سامانه دانا'), 'Login page contains clean header');
    assert(loginHtml.includes('بازگشت به صفحه اصلی'), 'Login page contains "بازگشت به صفحه اصلی" link');
    assert(loginHtml.includes('مشاهده سامانه با نقش‌های مختلف'), 'Login page features role selector for demo mode');
    // Ensure raw test password is not displayed in the visible HTML UI
    assert(!loginHtml.includes('Password123!'), 'No raw test passwords leaked in visible HTML');
  } catch (err) {
    assert(false, 'Login UX verification failed', err.message);
  }

  // -------------------------------------------------------------
  // SECTION 5: Multi-Role Authentication (All 7 Roles)
  // -------------------------------------------------------------
  console.log('\n--- 5. Multi-Role Authentication (All 7 Roles) ---');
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

  // Setup/Authenticate Parent User
  const targetSchoolId = userProfiles['schooladmin'].schoolId;
  let targetStudentProfileId = userProfiles['student'].studentProfile?.id;
  if (!targetStudentProfileId) {
    const profRes = await fetch(`${API}/users/profile`, {
      headers: { Authorization: `Bearer ${tokens['student']}` },
    });
    const prof = await profRes.json();
    targetStudentProfileId = prof.studentProfile?.id;
  }
  const parentUsername = `parent_p11_${suffix}`;

  let parentToken = null;
  const createParentRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({
      username: parentUsername,
      password: 'Password123!',
      firstName: 'محسن',
      lastName: `کریمی_${suffix}`,
      nationalId: `007${suffix.padStart(7, '0')}`,
      role: 'PARENT',
      schoolId: targetSchoolId,
      studentId: targetStudentProfileId,
      relationship: 'FATHER',
    }),
  });

  if (createParentRes.status === 201) {
    const parentLogin = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: parentUsername, password: 'Password123!' }),
    });
    const pBody = await parentLogin.json();
    parentToken = pBody.accessToken;
    tokens['parent'] = parentToken;
    assert(parentLogin.status === 200 && !!parentToken, 'Authentication successful for PARENT role');
    assert(!pBody.user.password && !pBody.user.passwordHash, 'No password leaked in PARENT login response');
  } else {
    const parentFallback = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'parent', password: 'Password123!' }),
    });
    const pBody = await parentFallback.json();
    parentToken = pBody.accessToken;
    tokens['parent'] = parentToken;
    assert(parentFallback.status === 200 && !!parentToken, 'Authentication successful for PARENT role (demo account)');
  }

  // -------------------------------------------------------------
  // SECTION 6: Dashboard Security & Protected Routes
  // -------------------------------------------------------------
  console.log('\n--- 6. Dashboard Protection & Error UX ---');

  // Invalid login
  const badLogin = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'unknown_user', password: 'WrongPassword!' }),
  });
  assert(badLogin.status === 401, 'Invalid credentials correctly rejected with 401');
  const badLoginBody = await badLogin.json();
  assert(!badLoginBody.stack, 'Error response contains no stack trace leak');

  // Protected route without auth
  const unauthRes = await fetch(`${API}/dashboard/stats`, { method: 'GET' });
  assert(unauthRes.status === 401, 'Unauthenticated request to dashboard stats rejected with 401');

  // -------------------------------------------------------------
  // SECTION 7: Multi-Tenant School Isolation & Anti-IDOR Security
  // -------------------------------------------------------------
  console.log('\n--- 7. Multi-Tenant School Isolation & Anti-IDOR Security ---');

  // Create School B via Super Admin
  const schoolBRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['superadmin']}`,
    },
    body: JSON.stringify({
      name: `دبیرستان فارابی ${suffix}`,
      code: `SCH_B_${suffix}`,
      address: 'تهران، خیابان آزادی',
      phone: '02166554433',
    }),
  });
  const schoolB = await schoolBRes.json();
  assert(schoolBRes.status === 201, `Super Admin created School B (${schoolB.code})`);

  // Create Admin B
  const adminBUsername = `admin_b_${suffix}`;
  const adminBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['superadmin']}`,
    },
    body: JSON.stringify({
      username: adminBUsername,
      password: 'Password123!',
      firstName: 'مدیر',
      lastName: `مدرسه ب ${suffix}`,
      nationalId: `009${suffix.padStart(7, '0')}`,
      role: 'SCHOOL_ADMIN',
      schoolId: schoolB.id,
    }),
  });
  assert(adminBRes.status === 201, `Created School Admin B (${adminBUsername})`);

  // Authenticate as Admin B
  const loginAdminB = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: adminBUsername, password: 'Password123!' }),
  });
  const adminBToken = (await loginAdminB.json()).accessToken;

  // Cross-tenant class leak test
  const adminBClassesRes = await fetch(`${API}/classes`, {
    headers: { Authorization: `Bearer ${adminBToken}` },
  });
  const adminBClasses = await adminBClassesRes.json();
  const leakedSchoolAClasses = (Array.isArray(adminBClasses) ? adminBClasses : []).filter(
    (c) => c.schoolId === targetSchoolId,
  );
  assert(leakedSchoolAClasses.length === 0, 'Admin B cannot see any classes of School A (Zero Cross-Tenant Leak)');

  // Cross-tenant Student 360 test (Admin B accessing School A student)
  const crossTenantStudent360 = await fetch(`${API}/students/${targetStudentProfileId}/profile`, {
    headers: { Authorization: `Bearer ${adminBToken}` },
  });
  assert(
    crossTenantStudent360.status === 403 || crossTenantStudent360.status === 404,
    'Admin B is strictly blocked from School A student 360 (HTTP 403 Forbidden)',
  );

  // Parent isolation test (Unrelated parent accessing another student)
  const unrelatedParentUsername = `unrelated_parent_${suffix}`;
  let unrelatedParentToken = null;
  const createUnrelatedParent = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({
      username: unrelatedParentUsername,
      password: 'Password123!',
      firstName: 'ولی',
      lastName: `نامرتبط_${suffix}`,
      nationalId: `008${suffix.padStart(7, '0')}`,
      role: 'PARENT',
      schoolId: targetSchoolId,
    }),
  });

  if (createUnrelatedParent.status === 201) {
    const unLogin = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: unrelatedParentUsername, password: 'Password123!' }),
    });
    unrelatedParentToken = (await unLogin.json()).accessToken;

    const unrelatedParentStudent360 = await fetch(`${API}/students/${targetStudentProfileId}/profile`, {
      headers: { Authorization: `Bearer ${unrelatedParentToken}` },
    });
    assert(
      unrelatedParentStudent360.status === 403,
      'Unrelated Parent is strictly blocked from accessing other student profile (HTTP 403 Forbidden)',
    );
  }

  // -------------------------------------------------------------
  // SECTION 8: Student 360 & Educational Modules
  // -------------------------------------------------------------
  console.log('\n--- 8. Student 360 & Educational Modules Integrity ---');

  const s360Res = await fetch(`${API}/students/${targetStudentProfileId}/profile`, {
    headers: { Authorization: `Bearer ${tokens['schooladmin']}` },
  });
  assert(s360Res.status === 200, 'School Admin can access Student 360 profile');
  const s360Data = await s360Res.json();

  assert(!!s360Data.identity, 'Student 360 contains identity block');
  assert(!!s360Data.academic, 'Student 360 contains academic block');
  assert(!!s360Data.exams, 'Student 360 contains exams block');
  assert(!!s360Data.assignments, 'Student 360 contains assignments block');
  assert(!!s360Data.studyPlans, 'Student 360 contains studyPlans block');
  assert(!!s360Data.workReports, 'Student 360 contains workReports block');
  assert(!!s360Data.attendance, 'Student 360 contains attendance block');

  // Counselor access
  const counselorS360 = await fetch(`${API}/students/${targetStudentProfileId}/profile`, {
    headers: { Authorization: `Bearer ${tokens['counselor']}` },
  });
  assert(counselorS360.status === 200, 'Counselor can access Student 360 profile for academic guidance');

  // Educational Analytics
  const analyticsRes = await fetch(`${API}/analytics/students/${targetStudentProfileId}`, {
    headers: { Authorization: `Bearer ${tokens['schooladmin']}` },
  });
  assert(analyticsRes.status === 200, 'Student educational analytics endpoint returns 200');
  const analyticsData = await analyticsRes.json();
  assert(!!analyticsData.attention, 'Analytics contains non-diagnostic attention indicator');

  // Timetable, Calendar & Attendance
  const timetableRes = await fetch(`${API}/schedules?classId=${s360Data.identity?.classId || ''}`, {
    headers: { Authorization: `Bearer ${tokens['schooladmin']}` },
  });
  assert(timetableRes.status === 200, 'Timetable endpoint responds with 200');

  const calendarRes = await fetch(`${API}/calendar?startDate=2026-01-01T00:00:00.000Z&endDate=2026-12-31T23:59:59.000Z`, {
    headers: { Authorization: `Bearer ${tokens['schooladmin']}` },
  });
  assert(calendarRes.status === 200, 'Unified calendar endpoint returns 200');
  const calendarData = await calendarRes.json();
  assert(Array.isArray(calendarData.events || calendarData), 'Calendar returns events array');

  const attendanceStatsRes = await fetch(`${API}/attendance/stats`, {
    headers: { Authorization: `Bearer ${tokens['schooladmin']}` },
  });
  assert(attendanceStatsRes.status === 200, 'Attendance statistics endpoint returns 200');

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  console.log('\n================================================================');
  console.log('📊  PHASE 11 TEST SUITE SUMMARY');
  console.log('================================================================');
  const passedCount = results.filter((r) => r.pass).length;
  const failedCount = results.filter((r) => !r.pass).length;
  console.log(`Total Scenarios: ${results.length}`);
  console.log(`Passed:          ${passedCount} ✅`);
  console.log(`Failed:          ${failedCount} ${failedCount === 0 ? '🎉' : '❌'}`);
  console.log('================================================================\n');

  if (failedCount === 0) {
    console.log('🌟 ALL PHASE 11 TEST SCENARIOS PASSED PERFECTLY!\n');
  } else {
    console.error('⚠️ SOME PHASE 11 SCENARIOS FAILED. Please review the output above.\n');
    process.exit(1);
  }
}

runPhase11TestSuite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
