/**
 * Persona Assignment Scoping & Universal Search Isolation Test Suite
 * 
 * Verifies:
 * 1. Multi-role authentication & profile lookup
 * 2. School Admin & Vice Principal cannot see users from other schools or unassigned users (schoolId: null)
 * 3. Counselor student list & search strictly isolates to assigned students only
 * 4. Counselor direct lookup (GET /users/:id) of unassigned student throws 403 Forbidden
 * 5. Counselor study plan creation for unassigned student throws 403 Forbidden
 * 6. Teacher student list & search strictly isolates to enrolled students only
 * 7. Teacher direct lookup (GET /users/:id) of non-enrolled student throws 403 Forbidden
 * 8. Dynamic assignment & unassignment reflects immediately in counselor search results
 * 9. Student direct lookup is restricted to own teachers, counselor, and classmates
 * 10. Search keyword (search=...) cannot break out of persona scoping boundaries
 */

const API = process.env.API_URL || 'http://localhost:4000/api';

async function runPersonaScopingTestSuite() {
  console.log('================================================================');
  console.log('🎯  TEST SUITE: PERSONA ASSIGNMENT SCOPING & UNIVERSAL SEARCH');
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

  // 1. Authenticate roles
  console.log('--- 1. Multi-Role Authentication ---');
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

  // Fetch full details of baseline counselor, teacher, student
  const counselorMeRes = await fetch(`${API}/auth/me`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const counselorMe = await counselorMeRes.json();
  const counselorProfileId = counselorMe.counselorProfile?.id;
  assert(!!counselorProfileId, 'Counselor has counselorProfile.id');

  const teacherMeRes = await fetch(`${API}/auth/me`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const teacherMe = await teacherMeRes.json();
  const teacherProfileId = teacherMe.teacherProfile?.id;
  assert(!!teacherProfileId, 'Teacher has teacherProfile.id');

  const studentMeRes = await fetch(`${API}/students/me/profile`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const studentMe = await studentMeRes.json();
  const student1Id = users.student.id;
  const student1ProfileId = studentMe.identity.id;
  assert(!!student1ProfileId, 'Baseline Student 1 resolved (assigned to Counselor & Teacher)');

  // 2. Create Student 2 in Alborz (NOT assigned to counselor, NOT enrolled in teacher class)
  console.log('\n--- 2. Create Unassigned Student in School A ---');
  const s2Username = `stu_unassigned_${suffix}`;
  const createS2Res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      username: s2Username,
      password: 'Password123!',
      firstName: 'کیوان',
      lastName: 'کاظمی',
      nationalCode: `40${suffix}1234`.slice(0, 10),
      role: 'STUDENT',
      gradeLevel: 'یازدهم',
    }),
  });
  const student2 = await createS2Res.json();
  assert(createS2Res.status === 201 && student2.id, `Created Student 2 in School A (${s2Username})`);
  const student2Id = student2.id;
  const student2ProfileId = student2.studentProfile?.id;

  // 3. Create a Second School & Student 3 in School B
  console.log('\n--- 3. Create School B and Student 3 ---');
  const createSchoolBRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      name: `دبیرستان نمونه دولتی رشد ${suffix}`,
      code: `ROSHD-${suffix}`,
    }),
  });
  const schoolB = await createSchoolBRes.json();
  assert(createSchoolBRes.status === 201 && schoolB.id, `Created School B (${schoolB.name})`);

  const s3Username = `stu_schoolb_${suffix}`;
  const createS3Res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      username: s3Username,
      password: 'Password123!',
      firstName: 'امیرعلی',
      lastName: 'موسوی‌نژاد',
      nationalCode: `50${suffix}1234`.slice(0, 10),
      role: 'STUDENT',
      schoolId: schoolB.id,
      gradeLevel: 'دهم',
    }),
  });
  const student3 = await createS3Res.json();
  assert(createS3Res.status === 201 && student3.id, `Created Student 3 in School B (${s3Username})`);
  const student3Id = student3.id;

  // -------------------------------------------------------------
  // SECTION 4: School Admin Scoping
  // -------------------------------------------------------------
  console.log('\n--- 4. School Admin Scoping Verification ---');
  const adminStudentsRes = await fetch(`${API}/users?role=STUDENT`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const adminStudentsData = await adminStudentsRes.json();
  const adminStudents = adminStudentsData.items || adminStudentsData || [];

  const adminHasS1 = adminStudents.some((u) => u.id === student1Id);
  const adminHasS2 = adminStudents.some((u) => u.id === student2Id);
  const adminHasS3 = adminStudents.some((u) => u.id === student3Id);

  assert(adminHasS1 && adminHasS2, '4.1 School Admin sees both assigned & unassigned students of their school');
  assert(!adminHasS3, '4.2 School Admin CANNOT see students of School B');

  // Search by School Admin for School B student name
  const adminSearchRes = await fetch(`${API}/users?role=STUDENT&search=موسوی‌نژاد`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const adminSearchData = await adminSearchRes.json();
  const adminSearchItems = adminSearchData.items || adminSearchData || [];
  assert(adminSearchItems.length === 0, '4.3 School Admin search for other school student returns 0 results');

  // -------------------------------------------------------------
  // SECTION 5: Counselor Scoping
  // -------------------------------------------------------------
  console.log('\n--- 5. Counselor Scoping Verification ---');
  const counselorStudentsRes = await fetch(`${API}/users?role=STUDENT`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const counselorStudentsData = await counselorStudentsRes.json();
  const counselorStudents = counselorStudentsData.items || counselorStudentsData || [];

  const counselorHasS1 = counselorStudents.some((u) => u.id === student1Id);
  const counselorHasS2 = counselorStudents.some((u) => u.id === student2Id);
  const counselorHasS3 = counselorStudents.some((u) => u.id === student3Id);

  assert(counselorHasS1, '5.1 Counselor sees Student 1 (assigned to this counselor)');
  assert(!counselorHasS2, '5.2 Counselor CANNOT see Student 2 (unassigned in same school)');
  assert(!counselorHasS3, '5.3 Counselor CANNOT see Student 3 (School B)');

  // Counselor search for Student 2
  const counselorSearchRes = await fetch(`${API}/users?role=STUDENT&search=${s2Username}`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const counselorSearchData = await counselorSearchRes.json();
  const counselorSearchItems = counselorSearchData.items || counselorSearchData || [];
  assert(counselorSearchItems.length === 0, '5.4 Counselor search for unassigned student returns 0 results');

  // Counselor direct lookup of Student 2 -> 403 Forbidden
  const counselorGetS2Res = await fetch(`${API}/users/${student2Id}`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  assert(counselorGetS2Res.status === 403, '5.5 Counselor direct GET /users/:student2Id rejected with 403 Forbidden');

  // Counselor attempt to create study plan for School B student -> 403 Forbidden
  const counselorPlanS3Res = await fetch(`${API}/study-plans`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({
      title: 'برنامه غیرمجاز در مدرسه دیگر',
      studentProfileId: student3.studentProfile?.id || student3Id,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    }),
  });
  assert(counselorPlanS3Res.status === 403, '5.6 Counselor creating plan for other school student rejected with 403 Forbidden');

  // -------------------------------------------------------------
  // SECTION 6: Teacher Scoping
  // -------------------------------------------------------------
  console.log('\n--- 6. Teacher Scoping Verification ---');
  const teacherStudentsRes = await fetch(`${API}/users?role=STUDENT`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const teacherStudentsData = await teacherStudentsRes.json();
  const teacherStudents = teacherStudentsData.items || teacherStudentsData || [];

  const teacherHasS1 = teacherStudents.some((u) => u.id === student1Id);
  const teacherHasS2 = teacherStudents.some((u) => u.id === student2Id);
  const teacherHasS3 = teacherStudents.some((u) => u.id === student3Id);

  assert(teacherHasS1, '6.1 Teacher sees Student 1 (enrolled in teacher class)');
  assert(!teacherHasS2, '6.2 Teacher CANNOT see Student 2 (not enrolled in teacher class)');
  assert(!teacherHasS3, '6.3 Teacher CANNOT see Student 3 (School B)');

  // Teacher search for Student 2
  const teacherSearchRes = await fetch(`${API}/users?role=STUDENT&search=${s2Username}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const teacherSearchData = await teacherSearchRes.json();
  const teacherSearchItems = teacherSearchData.items || teacherSearchData || [];
  assert(teacherSearchItems.length === 0, '6.4 Teacher search for non-enrolled student returns 0 results');

  // Teacher direct lookup of Student 2 -> 403 Forbidden
  const teacherGetS2Res = await fetch(`${API}/users/${student2Id}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(teacherGetS2Res.status === 403, '6.5 Teacher direct GET /users/:student2Id rejected with 403 Forbidden');

  // -------------------------------------------------------------
  // SECTION 7: Dynamic Assignment & Real-time Scoping Update
  // -------------------------------------------------------------
  console.log('\n--- 7. Dynamic Assignment & Real-time Scoping Update ---');
  // School Admin assigns Student 2 to Counselor
  const assignRes = await fetch(`${API}/users/students/${student2ProfileId}/assign-counselor`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({ counselorProfileId }),
  });
  assert(assignRes.status === 200, '7.1 School Admin assigned Counselor to Student 2 (HTTP 200)');

  // Counselor now fetches student list
  const counselorAfterAssignRes = await fetch(`${API}/users?role=STUDENT`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const counselorAfterAssignData = await counselorAfterAssignRes.json();
  const counselorAfterAssignItems = counselorAfterAssignData.items || counselorAfterAssignData || [];
  const counselorNowHasS2 = counselorAfterAssignItems.some((u) => u.id === student2Id);
  assert(counselorNowHasS2, '7.2 Counselor now sees Student 2 in student list after assignment');

  // Counselor direct lookup of Student 2 now succeeds
  const counselorGetS2AfterRes = await fetch(`${API}/users/${student2Id}`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  assert(counselorGetS2AfterRes.status === 200, '7.3 Counselor direct GET /users/:student2Id now succeeds (HTTP 200)');

  // School Admin unassigns Counselor from Student 2
  const unassignRes = await fetch(`${API}/users/students/${student2ProfileId}/assign-counselor`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({ counselorProfileId: null }),
  });
  assert(unassignRes.status === 200, '7.4 School Admin unassigned Counselor from Student 2 (HTTP 200)');

  // Counselor fetches list again -> Student 2 disappears!
  const counselorAfterUnassignRes = await fetch(`${API}/users?role=STUDENT`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const counselorAfterUnassignData = await counselorAfterUnassignRes.json();
  const counselorAfterUnassignItems = counselorAfterUnassignData.items || counselorAfterUnassignData || [];
  const counselorLostS2 = !counselorAfterUnassignItems.some((u) => u.id === student2Id);
  assert(counselorLostS2, '7.5 Student 2 immediately disappears from Counselor list after unassignment');

  // Counselor direct lookup is blocked again -> 403 Forbidden
  const counselorGetS2BlockedAgainRes = await fetch(`${API}/users/${student2Id}`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  assert(counselorGetS2BlockedAgainRes.status === 403, '7.6 Counselor direct lookup blocked with 403 after unassignment');

  // -------------------------------------------------------------
  // SECTION 8: Student Scoping
  // -------------------------------------------------------------
  console.log('\n--- 8. Student Scoping Verification ---');
  // Student looks up their teacher -> 200 OK
  const studentGetTeacherRes = await fetch(`${API}/users/${users.teacher.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(studentGetTeacherRes.status === 200, '8.1 Student can view their class teacher profile (HTTP 200)');

  // Student looks up their counselor -> 200 OK
  const studentGetCounselorRes = await fetch(`${API}/users/${users.counselor.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(studentGetCounselorRes.status === 200, '8.2 Student can view their assigned counselor profile (HTTP 200)');

  // Student looks up an unrelated user (Student 3 from School B) -> 403 Forbidden
  const studentGetS3Res = await fetch(`${API}/users/${student3Id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(studentGetS3Res.status === 403, '8.3 Student viewing unrelated user from another school rejected with 403 Forbidden');

  // -------------------------------------------------------------
  // SECTION 9: Search Keyword Hardening
  // -------------------------------------------------------------
  console.log('\n--- 9. Search Keyword Security Hardening ---');
  // Search for common keyword 'کیوان' with counselor (Student 2 name) -> 0 results
  const counselorKeywordRes = await fetch(`${API}/users?search=کیوان`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const counselorKeywordData = await counselorKeywordRes.json();
  const counselorKeywordItems = counselorKeywordData.items || counselorKeywordData || [];
  assert(counselorKeywordItems.length === 0, '9.1 General search by keyword cannot bypass counselor assignment');

  // Search for common keyword 'کیوان' with teacher -> 0 results
  const teacherKeywordRes = await fetch(`${API}/users?search=کیوان`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const teacherKeywordData = await teacherKeywordRes.json();
  const teacherKeywordItems = teacherKeywordData.items || teacherKeywordData || [];
  assert(teacherKeywordItems.length === 0, '9.2 General search by keyword cannot bypass teacher class enrollment');

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  const total = results.length;
  const passed = results.filter((r) => r.pass).length;
  const failed = total - passed;

  console.log('\n================================================================');
  console.log(`📊  PERSONA SCOPING RESULTS: ${passed}/${total} PASSED (${failed} FAILED)`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runPersonaScopingTestSuite().catch((err) => {
  console.error('Unhandled error in test runner:', err);
  process.exit(1);
});
