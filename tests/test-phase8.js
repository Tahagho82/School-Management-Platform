const API = 'http://localhost:4000/api';

async function runPhase8TestSuite() {
  console.log('🧪 Starting Phase 8: Advanced Filtering, Data Discovery & Pagination Test Suite...\n');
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
  console.log('--- 1. Baseline Authentication ---');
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
    assert(res.status === 200 && data.accessToken, `Login as ${r}`);
    tokens[r] = data.accessToken;
    users[r] = data.user;
  }

  // 2. Multi-Tenant Second School Setup
  console.log('\n--- 2. Multi-Tenant School 2 Setup ---');
  const school2Code = `P8_SCH2_${suffix}`;
  const sch2Res = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      name: `مدرسه فاز هشت ۲ ${suffix}`,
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

  const admin2Username = `p8_admin2_${suffix}`;
  const admin2Res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      username: admin2Username,
      password: 'Password123!',
      firstName: 'مدیر۲',
      lastName: 'مدرسه۲',
      role: 'SCHOOL_ADMIN',
      schoolId: school2Id,
    }),
  });
  const admin2Data = await admin2Res.json();
  assert(admin2Res.status === 201 && admin2Data.id, `Create School 2 Admin (${admin2Username})`);

  // Login as admin 2
  const admin2LoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: admin2Username, password: 'Password123!' }),
  });
  const admin2LoginData = await admin2LoginRes.json();
  tokens.schooladmin2 = admin2LoginData.accessToken;
  assert(admin2LoginData.accessToken, 'Login as School 2 Admin');

  // 3. Module 1: Users Filtering, Search & Pagination
  console.log('\n--- 3. Users Module: Search, Filter, Sort & Pagination ---');
  // 3.1 Backward compatibility: no page/limit returns array
  const uLegacyRes = await fetch(`${API}/users`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const uLegacy = await uLegacyRes.json();
  assert(Array.isArray(uLegacy), 'Users: GET /users without pagination returns Array (Backward Compatibility)');

  // 3.2 Pagination: page=1&limit=2
  const uPage1Res = await fetch(`${API}/users?page=1&limit=2`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const uPage1 = await uPage1Res.json();
  assert(
    uPage1.items &&
      Array.isArray(uPage1.items) &&
      uPage1.items.length <= 2 &&
      uPage1.pagination &&
      uPage1.pagination.page === 1 &&
      uPage1.pagination.limit === 2 &&
      typeof uPage1.pagination.total === 'number' &&
      typeof uPage1.pagination.totalPages === 'number',
    'Users: GET /users?page=1&limit=2 returns standardized pagination envelope',
  );

  // 3.3 Pagination: page=2&limit=2
  const uPage2Res = await fetch(`${API}/users?page=2&limit=2`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const uPage2 = await uPage2Res.json();
  assert(
    uPage2.pagination.page === 2 && (uPage1.items.length === 0 || uPage1.items[0].id !== uPage2.items[0]?.id),
    'Users: GET /users?page=2&limit=2 returns distinct page offset records',
  );

  // 3.4 Search filter
  const uSearchRes = await fetch(`${API}/users?search=admin&page=1&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const uSearch = await uSearchRes.json();
  const searchMatch = uSearch.items.every(
    (u) =>
      u.username.toLowerCase().includes('admin') ||
      u.firstName.toLowerCase().includes('admin') ||
      u.lastName.toLowerCase().includes('admin'),
  );
  assert(uSearch.items.length > 0 && searchMatch, 'Users: Search by text query filter returns matched users');

  // 3.5 Role filter
  const uRoleRes = await fetch(`${API}/users?role=STUDENT&page=1&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const uRole = await uRoleRes.json();
  const roleMatch = uRole.items.every((u) => u.role === 'STUDENT');
  assert(uRole.items.length > 0 && roleMatch, 'Users: Filter by role=STUDENT returns only students');

  // 3.6 Sorting: sortBy=username&sortOrder=asc vs desc
  const uSortAscRes = await fetch(`${API}/users?sortBy=username&sortOrder=asc&page=1&limit=5`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const uSortAsc = await uSortAscRes.json();
  const uSortDescRes = await fetch(`${API}/users?sortBy=username&sortOrder=desc&page=1&limit=5`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const uSortDesc = await uSortDescRes.json();
  assert(
    uSortAsc.items.length > 0 && uSortDesc.items.length > 0 && uSortAsc.items[0].username !== uSortDesc.items[0].username,
    'Users: Sorting by field ascending vs descending works correctly',
  );

  // 3.7 Tenant isolation on filtered users
  const uSch1Res = await fetch(`${API}/users?page=1&limit=50`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const uSch1 = await uSch1Res.json();
  const sch1Isolated = uSch1.items.every((u) => u.schoolId === users.schooladmin.schoolId);
  assert(sch1Isolated, 'Users: SchoolAdmin 1 cannot view users from School 2 in filtered/paginated list');

  // 4. Module 2: Exams Filtering, Search & Pagination
  console.log('\n--- 4. Exams Module: Search, Filter, Sort & Pagination ---');
  // 4.1 Backward compatibility
  const exLegacyRes = await fetch(`${API}/exams`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const exLegacy = await exLegacyRes.json();
  assert(Array.isArray(exLegacy), 'Exams: GET /exams without pagination returns Array (Backward Compatibility)');

  // 4.2 Fetch a course and class for exam creation
  const clRes = await fetch(`${API}/classes`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const clList = await clRes.json();
  const testClass = clList[0];

  const coRes = await fetch(`${API}/classes/courses`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const coList = await coRes.json();
  const testCourse = coList[0];

  // Create 2 distinct exams for testing
  const examTitle1 = `آزمون فاز هشت ریاضی ۱ ${suffix}`;
  const exam1Res = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      title: examTitle1,
      description: 'آزمون تستی ریاضی برای فیلتر پیشرفته',
      classId: testClass.id,
      courseId: testCourse.id,
      durationMinutes: 45,
      totalScore: 20,
      passingScore: 10,
      startAt: new Date().toISOString(),
      endAt: new Date(Date.now() + 86400000).toISOString(),
    }),
  });
  const exam1 = await exam1Res.json();
  assert(exam1Res.status === 201 && exam1.id, `Created Exam 1 (${examTitle1})`);

  const examTitle2 = `آزمون فاز هشت فیزیک ۲ ${suffix}`;
  const exam2Res = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      title: examTitle2,
      description: 'آزمون تستی فیزیک برای فیلتر پیشرفته',
      classId: testClass.id,
      courseId: testCourse.id,
      durationMinutes: 60,
      totalScore: 20,
      passingScore: 12,
      startAt: new Date().toISOString(),
      endAt: new Date(Date.now() + 86400000).toISOString(),
    }),
  });
  const exam2 = await exam2Res.json();
  assert(exam2Res.status === 201 && exam2.id, `Created Exam 2 (${examTitle2})`);

  // 4.3 Exams pagination
  const exPageRes = await fetch(`${API}/exams?page=1&limit=1`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const exPage = await exPageRes.json();
  assert(
    exPage.items && exPage.items.length === 1 && exPage.pagination.page === 1 && exPage.pagination.limit === 1,
    'Exams: GET /exams?page=1&limit=1 returns paginated response',
  );

  // 4.4 Exams search
  const exSearchRes = await fetch(`${API}/exams?search=فیزیک&page=1&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const exSearch = await exSearchRes.json();
  const exSearchFound = exSearch.items.some((e) => e.title.includes('فیزیک'));
  assert(exSearchFound, 'Exams: Search by text query filter returns matched exam');

  // 4.5 Exams status filter
  const exStatusRes = await fetch(`${API}/exams?status=DRAFT&page=1&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const exStatus = await exStatusRes.json();
  assert(exStatus.items.every((e) => e.status === 'DRAFT'), 'Exams: Filter by status=DRAFT returns only draft exams');

  // 4.6 Multi-tenant isolation for exams
  const exSch2Res = await fetch(`${API}/exams?page=1&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin2}` },
  });
  const exSch2 = await exSch2Res.json();
  assert(
    !exSch2.items.some((e) => e.id === exam1.id || e.id === exam2.id),
    'Exams: School 2 cannot see exams belonging to School 1',
  );

  // 5. Module 3: Question Bank Filtering & Pagination
  console.log('\n--- 5. Question Bank: Search, Filter & Pagination ---');
  // 5.1 Backward compatibility
  const qLegacyRes = await fetch(`${API}/exams/questions`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const qLegacy = await qLegacyRes.json();
  assert(Array.isArray(qLegacy), 'Questions: GET /exams/questions returns Array without pagination');

  // Create EASY and HARD questions
  const qEasyTitle = `سوال آسان فاز ۸ ${suffix}`;
  const qEasyRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      title: qEasyTitle,
      content: '۲ به توان ۲ چند است؟',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'EASY',
      defaultScore: 2,
      courseId: testCourse.id,
      options: [
        { text: '۴', isCorrect: true },
        { text: '۶', isCorrect: false },
      ],
    }),
  });
  const qEasy = await qEasyRes.json();
  assert(qEasyRes.status === 201 && qEasy.id, `Created EASY Question (${qEasyTitle})`);

  const qHardTitle = `سوال سخت فاز ۸ ${suffix}`;
  const qHardRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      title: qHardTitle,
      content: 'حل معادله دیفرانسیل درجه ۲',
      type: 'ESSAY',
      difficulty: 'HARD',
      defaultScore: 5,
      courseId: testCourse.id,
    }),
  });
  const qHard = await qHardRes.json();
  assert(qHardRes.status === 201 && qHard.id, `Created HARD Question (${qHardTitle})`);

  // 5.2 Filter by difficulty
  const qDiffRes = await fetch(`${API}/exams/questions?difficulty=HARD&page=1&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const qDiff = await qDiffRes.json();
  assert(
    qDiff.items.every((q) => q.difficulty === 'HARD'),
    'Questions: Filter by difficulty=HARD returns only hard questions',
  );

  // 5.3 Filter by type
  const qTypeRes = await fetch(`${API}/exams/questions?type=MULTIPLE_CHOICE&page=1&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const qType = await qTypeRes.json();
  assert(
    qType.items.every((q) => q.type === 'MULTIPLE_CHOICE'),
    'Questions: Filter by type=MULTIPLE_CHOICE returns only MCQ questions',
  );

  // 5.4 Search question
  const qSearchRes = await fetch(`${API}/exams/questions?search=دیفرانسیل&page=1&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const qSearch = await qSearchRes.json();
  assert(
    qSearch.items.some((q) => q.content.includes('دیفرانسیل')),
    'Questions: Search query returns matched question by content',
  );

  // 6. Module 4: Classes & Courses Filtering & Pagination
  console.log('\n--- 6. Classes & Courses: Filter, Search & Pagination ---');
  // 6.1 Classes pagination & search
  const clLegacy = await (await fetch(`${API}/classes`, { headers: { Authorization: `Bearer ${tokens.schooladmin}` } })).json();
  assert(Array.isArray(clLegacy), 'Classes: GET /classes returns Array without pagination');

  const clPage = await (await fetch(`${API}/classes?page=1&limit=1`, { headers: { Authorization: `Bearer ${tokens.schooladmin}` } })).json();
  assert(clPage.items && clPage.pagination && clPage.pagination.page === 1, 'Classes: GET /classes?page=1&limit=1 returns paginated envelope');

  const clSearch = await (await fetch(`${API}/classes?search=${encodeURIComponent(testClass.name)}&page=1&limit=10`, { headers: { Authorization: `Bearer ${tokens.schooladmin}` } })).json();
  assert(clSearch.items.some((c) => c.id === testClass.id), 'Classes: Search by class name returns target class');

  // 6.2 Courses pagination & search
  const coLegacy = await (await fetch(`${API}/classes/courses`, { headers: { Authorization: `Bearer ${tokens.schooladmin}` } })).json();
  assert(Array.isArray(coLegacy), 'Courses: GET /classes/courses returns Array without pagination');

  const coPage = await (await fetch(`${API}/classes/courses?page=1&limit=1`, { headers: { Authorization: `Bearer ${tokens.schooladmin}` } })).json();
  assert(coPage.items && coPage.pagination && coPage.pagination.page === 1, 'Courses: GET /classes/courses?page=1&limit=1 returns paginated envelope');

  const coSearch = await (await fetch(`${API}/classes/courses?search=${encodeURIComponent(testCourse.name)}&page=1&limit=10`, { headers: { Authorization: `Bearer ${tokens.schooladmin}` } })).json();
  assert(coSearch.items.some((c) => c.id === testCourse.id), 'Courses: Search by course name returns target course');

  // 7. Module 5: Assignments Filtering & Pagination
  console.log('\n--- 7. Assignments: Filter, Search & Pagination ---');
  const asLegacy = await (await fetch(`${API}/assignments`, { headers: { Authorization: `Bearer ${tokens.teacher}` } })).json();
  assert(Array.isArray(asLegacy), 'Assignments: GET /assignments returns Array without pagination');

  const asPage = await (await fetch(`${API}/assignments?page=1&limit=2`, { headers: { Authorization: `Bearer ${tokens.teacher}` } })).json();
  assert(asPage.items && asPage.pagination && asPage.pagination.page === 1, 'Assignments: GET /assignments?page=1&limit=2 returns paginated envelope');

  // 8. Module 6: Tasks Filtering & Pagination
  console.log('\n--- 8. Tasks: Filter, Search & Pagination ---');
  const tkLegacy = await (await fetch(`${API}/tasks`, { headers: { Authorization: `Bearer ${tokens.superadmin}` } })).json();
  assert(Array.isArray(tkLegacy), 'Tasks: GET /tasks returns Array without pagination');

  const tkPage = await (await fetch(`${API}/tasks?page=1&limit=2`, { headers: { Authorization: `Bearer ${tokens.superadmin}` } })).json();
  assert(tkPage.items && tkPage.pagination && tkPage.pagination.page === 1, 'Tasks: GET /tasks?page=1&limit=2 returns paginated envelope');

  const tkStatus = await (await fetch(`${API}/tasks?status=TODO&page=1&limit=10`, { headers: { Authorization: `Bearer ${tokens.superadmin}` } })).json();
  assert(tkStatus.items.every((t) => t.status === 'TODO'), 'Tasks: Filter by status=TODO returns matching tasks');

  // 9. Module 7: Schools Filtering & Pagination
  console.log('\n--- 9. Schools: Filter, Search & Pagination (SuperAdmin) ---');
  const scLegacy = await (await fetch(`${API}/schools`, { headers: { Authorization: `Bearer ${tokens.superadmin}` } })).json();
  assert(Array.isArray(scLegacy), 'Schools: GET /schools returns Array without pagination');

  const scPage = await (await fetch(`${API}/schools?page=1&limit=1`, { headers: { Authorization: `Bearer ${tokens.superadmin}` } })).json();
  assert(scPage.items && scPage.pagination && scPage.pagination.page === 1, 'Schools: GET /schools?page=1&limit=1 returns paginated envelope');

  const scSearch = await (await fetch(`${API}/schools?search=${encodeURIComponent(school2Code)}&page=1&limit=10`, { headers: { Authorization: `Bearer ${tokens.superadmin}` } })).json();
  assert(scSearch.items.some((s) => s.code === school2Code), 'Schools: Search by school code returns target school');

  // 10. Module 8: Study Plans & Work Reports Filtering & Pagination
  console.log('\n--- 10. Study Plans & Work Reports: Filter & Pagination ---');
  const spLegacy = await (await fetch(`${API}/study-plans`, { headers: { Authorization: `Bearer ${tokens.counselor}` } })).json();
  assert(Array.isArray(spLegacy), 'StudyPlans: GET /study-plans returns Array without pagination');

  const spPage = await (await fetch(`${API}/study-plans?page=1&limit=2`, { headers: { Authorization: `Bearer ${tokens.counselor}` } })).json();
  assert(spPage.items && spPage.pagination && spPage.pagination.page === 1, 'StudyPlans: GET /study-plans?page=1&limit=2 returns paginated envelope');

  const wrLegacy = await (await fetch(`${API}/work-reports`, { headers: { Authorization: `Bearer ${tokens.counselor}` } })).json();
  assert(Array.isArray(wrLegacy), 'WorkReports: GET /work-reports returns Array without pagination');

  const wrPage = await (await fetch(`${API}/work-reports?page=1&limit=2`, { headers: { Authorization: `Bearer ${tokens.counselor}` } })).json();
  assert(wrPage.items && wrPage.pagination && wrPage.pagination.page === 1, 'WorkReports: GET /work-reports?page=1&limit=2 returns paginated envelope');

  // 11. Edge Cases & Empty Result Sets
  console.log('\n--- 11. Edge Cases & Empty Results Handling ---');
  const emptyRes = await fetch(`${API}/users?search=NONEXISTENT_QUERY_XYZ_9999&page=1&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const emptyData = await emptyRes.json();
  assert(
    emptyData.items &&
      emptyData.items.length === 0 &&
      emptyData.pagination &&
      emptyData.pagination.total === 0 &&
      (emptyData.pagination.totalPages === 0 || emptyData.pagination.totalPages === 1),
    'Empty Search Results: returns empty items list with valid pagination metadata (total: 0, totalPages: 1)',
  );

  // Summary
  console.log('\n========================================');
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  console.log(`Total Tests: ${results.length}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log('========================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase8TestSuite().catch((err) => {
  console.error('Fatal Test Suite Error:', err);
  process.exit(1);
});
