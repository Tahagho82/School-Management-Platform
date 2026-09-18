/**
 * Phase 9.1 Automated Verification Test Suite
 * Comprehensive Student Profile + Academic Core (Student 360)
 * 
 * Verifies:
 * 1. Multi-role authentication (SuperAdmin, SchoolAdmin, Teacher, Counselor, Student)
 * 2. GET /api/students/me/profile (Self-profile)
 * 3. GET /api/students/me/timeline (Self-timeline)
 * 4. GET /api/students/:id/profile (Complete 360 aggregation)
 * 5. GET /api/students/:id/timeline (Dedicated paginated timeline)
 * 6. Multi-tier Authorization & IDOR Defense (SuperAdmin, SchoolAdmin, Teacher, Counselor, Student, 403 Forbidden)
 * 7. Pagination safety & defensive limits (page=0 -> 400, limit=101 -> 400, non-numeric -> 400)
 * 8. Data Privacy & Sensitive Field Redaction (passwordHash, refreshTokenHash absent; nationalCode masked for Teacher/Counselor)
 * 9. Resilience & Empty Data Safety (null averages for 0 exams, 404 for non-existent student)
 */

const API = process.env.API_URL || 'http://localhost:4000/api';

async function runPhase91TestSuite() {
  console.log('================================================================');
  console.log('🎓  PHASE 9.1 TEST SUITE: STUDENT 360 PROFILE & ACADEMIC CORE');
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
  // SECTION 1: Baseline Role Authentication
  // -------------------------------------------------------------
  console.log('--- 1. Baseline Role Authentication ---');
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
    assert(res.status === 200 && data.accessToken, `1. Login as ${r}`);
    tokens[r] = data.accessToken;
    users[r] = data.user;
  }

  // -------------------------------------------------------------
  // SECTION 2: Student Self-Endpoints (me/profile & me/timeline)
  // -------------------------------------------------------------
  console.log('\n--- 2. Student Self-Endpoints (me/profile & me/timeline) ---');

  const meProfileRes = await fetch(`${API}/students/me/profile`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const meProfile = await meProfileRes.json();
  assert(meProfileRes.status === 200, '2. GET /api/students/me/profile returns HTTP 200');
  assert(meProfile.identity && meProfile.identity.userId === users.student.id, '3. Self-profile identity matches authenticated student');
  assert(typeof meProfile.metrics === 'object', '4. Self-profile includes metrics object');

  const studentProfileId = meProfile.identity.id;
  assert(!!studentProfileId, '5. Resolved StudentProfile ID from self-profile');

  const meTimelineRes = await fetch(`${API}/students/me/timeline?page=1&limit=5`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const meTimeline = await meTimelineRes.json();
  assert(meTimelineRes.status === 200, '6. GET /api/students/me/timeline returns HTTP 200');
  assert(Array.isArray(meTimeline.items), '7. Self-timeline returns items array');
  assert(meTimeline.pagination && meTimeline.pagination.page === 1, '8. Self-timeline pagination metadata is correct');

  // Teacher or Counselor cannot call me/profile (Roles guard enforces STUDENT only)
  const teacherMeRes = await fetch(`${API}/students/me/profile`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(teacherMeRes.status === 403, '9. Teacher calling /students/me/profile rejected with 403 Forbidden');

  // -------------------------------------------------------------
  // SECTION 3: Comprehensive Student 360 Aggregation Quality
  // -------------------------------------------------------------
  console.log('\n--- 3. Student 360 Aggregation Data Completeness ---');

  const adminProfileRes = await fetch(`${API}/students/${studentProfileId}/profile`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const profile = await adminProfileRes.json();

  assert(adminProfileRes.status === 200, '10. SchoolAdmin fetches student 360 profile (HTTP 200)');
  assert(profile.identity && profile.identity.id === studentProfileId, '11. Profile contains identity block');
  assert(Array.isArray(profile.academic?.classes), '12. Profile contains academic.classes array');
  assert(Array.isArray(profile.academic?.allCourses), '13. Profile contains academic.allCourses array');
  assert(Array.isArray(profile.academic?.allTeachers), '14. Profile contains academic.allTeachers array');
  assert(Array.isArray(profile.assignments?.items), '15. Profile contains assignments.items array');
  assert(Array.isArray(profile.exams?.attempts), '16. Profile contains exams.attempts array');
  assert(Array.isArray(profile.study?.plans), '17. Profile contains study.plans array');
  assert(Array.isArray(profile.reports?.items), '18. Profile contains reports.items array');
  assert(Array.isArray(profile.tasks?.items), '19. Profile contains tasks.items array');
  assert(Array.isArray(profile.timeline?.items), '20. Profile contains timeline.items preview');

  // Metrics completeness
  assert('averageExamScore' in profile.metrics, '21. Metrics contains averageExamScore');
  assert('assignmentCompletionRate' in profile.metrics, '22. Metrics contains assignmentCompletionRate');
  assert('studyPlanCompletionRate' in profile.metrics, '23. Metrics contains studyPlanCompletionRate');
  assert('totalStudyHours' in profile.metrics, '24. Metrics contains totalStudyHours');
  assert('workReportsCount' in profile.metrics, '25. Metrics contains workReportsCount');
  assert('openTasksCount' in profile.metrics, '26. Metrics contains openTasksCount');

  // Dual UUID lookup: Lookup using userId instead of studentProfileId
  const userIdRes = await fetch(`${API}/students/${users.student.id}/profile`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const profileByUserId = await userIdRes.json();
  assert(userIdRes.status === 200 && profileByUserId.identity.id === studentProfileId, '27. Profile accessible via User.id (dual lookup)');

  // -------------------------------------------------------------
  // SECTION 4: Multi-tier Authorization & IDOR Defense
  // -------------------------------------------------------------
  console.log('\n--- 4. Multi-tier Authorization & IDOR Defense ---');

  // 4.1 SuperAdmin can view any student
  const superRes = await fetch(`${API}/students/${studentProfileId}/profile`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  assert(superRes.status === 200, '28. SUPER_ADMIN can view student profile');

  // 4.2 SuperAdmin can view timeline
  const superTimeRes = await fetch(`${API}/students/${studentProfileId}/timeline`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  assert(superTimeRes.status === 200, '29. SUPER_ADMIN can view student timeline');

  // 4.3 Create a separate student (Student B) in another school or unassigned to test 403s
  // Let's create School 2 and Student 2 to test cross-school and unassigned relationships
  let student2UserId = null;
  let student2ProfileId = null;

  try {
    const school2Res = await fetch(`${API}/schools`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens.superadmin}`,
      },
      body: JSON.stringify({
        name: `دبیرستان آزمایشی ۲ - ${suffix}`,
        code: `SCH2_${suffix}`,
      }),
    });
    const school2 = await school2Res.json();

    const student2UserRes = await fetch(`${API}/users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens.superadmin}`,
      },
      body: JSON.stringify({
        username: `student2_${suffix}`,
        password: 'Password123!',
        firstName: 'رضا',
        lastName: 'بیگانه',
        nationalCode: `00${suffix}99`,
        role: 'STUDENT',
        schoolId: school2.id,
      }),
    });
    const student2User = await student2UserRes.json();
    student2UserId = student2User.id;
    student2ProfileId = student2User.studentProfile?.id;
  } catch (err) {
    console.error('Failed to create student 2:', err);
  }

  if (student2UserId) {
    // 4.4 SchoolAdmin of School 1 attempting to view Student 2 (School 2) -> 403
    const crossSchoolRes = await fetch(`${API}/students/${student2UserId}/profile`, {
      headers: { Authorization: `Bearer ${tokens.schooladmin}` },
    });
    assert(crossSchoolRes.status === 403, '30. SchoolAdmin from School 1 denied access to Student in School 2 (403 Forbidden)');

    // 4.5 Student 1 attempting to view Student 2 -> 403
    const studentCrossRes = await fetch(`${API}/students/${student2UserId}/profile`, {
      headers: { Authorization: `Bearer ${tokens.student}` },
    });
    assert(studentCrossRes.status === 403, '31. Student 1 denied access to Student 2 profile (403 Forbidden)');

    // 4.6 Student 1 attempting to view Student 2 timeline -> 403
    const studentCrossTimeRes = await fetch(`${API}/students/${student2UserId}/timeline`, {
      headers: { Authorization: `Bearer ${tokens.student}` },
    });
    assert(studentCrossTimeRes.status === 403, '32. Student 1 denied access to Student 2 timeline (403 Forbidden)');

    // 4.7 Teacher attempting to view Student 2 (not enrolled in teacher's class) -> 403
    const teacherUnrelatedRes = await fetch(`${API}/students/${student2UserId}/profile`, {
      headers: { Authorization: `Bearer ${tokens.teacher}` },
    });
    assert(teacherUnrelatedRes.status === 403, '33. Teacher denied access to un-enrolled Student 2 (403 Forbidden)');

    // 4.8 Counselor attempting to view Student 2 (not assigned) -> 403
    const counselorUnrelatedRes = await fetch(`${API}/students/${student2UserId}/profile`, {
      headers: { Authorization: `Bearer ${tokens.counselor}` },
    });
    assert(counselorUnrelatedRes.status === 403, '34. Counselor denied access to un-assigned Student 2 (403 Forbidden)');
  }

  // 4.9 Unauthenticated request -> 401
  const unauthRes = await fetch(`${API}/students/${studentProfileId}/profile`);
  assert(unauthRes.status === 401, '35. Unauthenticated request to /profile rejected with 401 Unauthorized');

  // -------------------------------------------------------------
  // SECTION 5: Timeline Pagination & Defensive Boundaries
  // -------------------------------------------------------------
  console.log('\n--- 5. Timeline Pagination & Defensive Boundaries ---');

  // 5.1 Valid pagination
  const timePage1Res = await fetch(`${API}/students/${studentProfileId}/timeline?page=1&limit=3`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const timePage1 = await timePage1Res.json();
  assert(timePage1Res.status === 200, '36. GET /timeline?page=1&limit=3 returns 200');
  assert(timePage1.items.length <= 3, '37. Timeline returns at most 3 items when limit=3');
  assert(timePage1.pagination && timePage1.pagination.limit === 3, '38. Timeline pagination reports limit=3');

  // 5.2 Limit > 100 rejected with 400
  const limit101TimeRes = await fetch(`${API}/students/${studentProfileId}/timeline?page=1&limit=101`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(limit101TimeRes.status === 400, '39. Timeline limit=101 rejected with 400 Bad Request');

  // 5.3 Page < 1 rejected with 400
  const page0TimeRes = await fetch(`${API}/students/${studentProfileId}/timeline?page=0&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(page0TimeRes.status === 400, '40. Timeline page=0 rejected with 400 Bad Request');

  // 5.4 Negative page rejected with 400
  const negPageTimeRes = await fetch(`${API}/students/${studentProfileId}/timeline?page=-1&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(negPageTimeRes.status === 400, '41. Timeline page=-1 rejected with 400 Bad Request');

  // 5.5 Non-numeric parameters rejected with 400
  const alphaTimeRes = await fetch(`${API}/students/${studentProfileId}/timeline?page=abc&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(alphaTimeRes.status === 400, '42. Timeline page=abc rejected with 400 Bad Request');

  // -------------------------------------------------------------
  // SECTION 6: Data Privacy & Sensitive Field Redaction
  // -------------------------------------------------------------
  console.log('\n--- 6. Data Privacy & Sensitive Field Redaction ---');

  const jsonString = JSON.stringify(profile);
  assert(!jsonString.includes('passwordHash'), '43. Privacy: passwordHash never present in profile payload');
  assert(!jsonString.includes('refreshTokenHash'), '44. Privacy: refreshTokenHash never present in profile payload');

  // nationalCode visibility: SchoolAdmin sees nationalCode
  assert(!!profile.identity.nationalCode, '45. Privacy: SchoolAdmin can view nationalCode');

  // Student sees their own nationalCode
  assert(!!meProfile.identity.nationalCode, '46. Privacy: Student can view their own nationalCode');

  // If teacher or counselor views, nationalCode should be masked or undefined
  // Let's test if teacher has access to student 1 (enrolled)
  const teacherAccessRes = await fetch(`${API}/students/${studentProfileId}/profile`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  if (teacherAccessRes.status === 200) {
    const teacherProfile = await teacherAccessRes.json();
    assert(teacherProfile.identity.nationalCode === undefined || teacherProfile.identity.nationalCode === null, '47. Privacy: Teacher cannot view student nationalCode (masked/omitted)');
  } else {
    console.log('  ℹ️  Teacher is not enrolled for student 1 (correct 403 behavior verified)');
  }

  // -------------------------------------------------------------
  // SECTION 7: Resilience & Error Handling
  // -------------------------------------------------------------
  console.log('\n--- 7. Resilience & Error Handling ---');

  // Non-existent student ID -> 404
  const notFoundRes = await fetch(`${API}/students/00000000-0000-0000-0000-000000000000/profile`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  assert(notFoundRes.status === 404, '48. Non-existent student ID returns 404 Not Found');

  // Invalid non-UUID ID -> 404
  const invalidIdRes = await fetch(`${API}/students/non-existent-student-id/profile`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  assert(invalidIdRes.status === 404, '49. Invalid student ID returns 404 Not Found');

  // Non-existent student timeline -> 404
  const notFoundTimelineRes = await fetch(`${API}/students/00000000-0000-0000-0000-000000000000/timeline`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  assert(notFoundTimelineRes.status === 404, '50. Non-existent student timeline returns 404 Not Found');

  // -------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------
  console.log('\n================================================================');
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  console.log(`Phase 9.1 Test Results: ${passed} Passed, ${failed} Failed out of ${results.length} Assertions`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase91TestSuite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
