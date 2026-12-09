/**
 * Phase 9.3 Automated Verification Test Suite
 * Assessment & Educational Analytics Engine (موتور ارزیابی و تحلیل آموزشی)
 * 
 * Verifies:
 * 1. Multi-role authentication & baseline setup
 * 2. Student Overall Analytics (GET /api/analytics/students/:id)
 * 3. Student Course Performance Breakdown (GET /api/analytics/students/:id/courses)
 * 4. Student Performance Trend Timeline (GET /api/analytics/students/:id/trends)
 * 5. Exam-Level Analytics & Question Breakdown (GET /api/analytics/exams/:id)
 * 6. Assignment-Level Analytics (GET /api/analytics/assignments/:id)
 * 7. Class-Level Analytics (GET /api/analytics/classes & /classes/:id)
 * 8. Course-Level Analytics (GET /api/analytics/courses & /courses/:id)
 * 9. Counselor Educational Analytics Dashboard (GET /api/analytics/counselor/overview & /students)
 * 10. School Overview Educational Dashboard (GET /api/analytics/school/overview)
 * 11. Super Admin System Aggregated Analytics (GET /api/analytics/system/overview)
 * 12. Strict IDOR Defense & Multi-Tenant Authorization Sweeps
 * 13. Defensive Pagination Validation (limit > 100, page <= 0)
 */

const API = process.env.API_URL || 'http://localhost:4000/api';

async function runPhase93TestSuite() {
  console.log('================================================================');
  console.log('🎯  PHASE 9.3 TEST SUITE: ASSESSMENT & EDUCATIONAL ANALYTICS');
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
  // SECTION 1: Multi-Role Authentication & Baseline Profiles
  // -------------------------------------------------------------
  console.log('--- 1. Multi-Role Authentication & Baseline Setup ---');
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

  // Fetch student profile ID
  const meProfileRes = await fetch(`${API}/students/me/profile`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const meProfile = await meProfileRes.json();
  const studentProfileId = meProfile.identity?.id;
  assert(meProfileRes.status === 200 && studentProfileId, '2. Resolved authenticated student profile');

  // Create Student 2 in School A for IDOR testing
  const createS2Res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      username: `stu_p93_${suffix}`,
      password: 'Password123!',
      firstName: 'سعید',
      lastName: 'قاسمی',
      nationalCode: `60${suffix}1234`.slice(0, 10),
      role: 'STUDENT',
      gradeLevel: 'یازدهم',
    }),
  });
  const student2 = await createS2Res.json();
  assert(createS2Res.status === 201 && student2.id, '3. Created Student 2 for scope/IDOR tests');
  const student2ProfileId = student2.studentProfile?.id || student2.id;

  // Create School B & School B Admin for cross-school tests
  const createSchoolBRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      name: `مدرسه نمونه پایش ${suffix}`,
      code: `PAYESH-${suffix}`,
    }),
  });
  const schoolB = await createSchoolBRes.json();
  assert(createSchoolBRes.status === 201 && schoolB.id, '4. Created School B for cross-tenant isolation');

  const createAdminBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      username: `admin_b_${suffix}`,
      password: 'Password123!',
      firstName: 'حمید',
      lastName: 'نیک‌نژاد',
      nationalCode: `70${suffix}1234`.slice(0, 10),
      role: 'SCHOOL_ADMIN',
      schoolId: schoolB.id,
    }),
  });
  const adminB = await createAdminBRes.json();
  assert(createAdminBRes.status === 201 && adminB.id, '5. Created School B Admin');

  const loginAdminBRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: `admin_b_${suffix}`, password: 'Password123!' }),
  });
  const loginAdminBData = await loginAdminBRes.json();
  const tokenAdminB = loginAdminBData.accessToken;
  assert(!!tokenAdminB, '6. Authenticated School B Admin');

  // -------------------------------------------------------------
  // SECTION 2: Student Overall Analytics (GET /api/analytics/students/:id)
  // -------------------------------------------------------------
  console.log('\n--- 2. Student Overall Analytics ---');
  const studentAnalyticsRes = await fetch(`${API}/analytics/students/${studentProfileId}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const studentAnalyticsData = await studentAnalyticsRes.json();
  assert(studentAnalyticsRes.status === 200, '7. Student can access own analytics (HTTP 200)');
  assert(typeof studentAnalyticsData.student === 'object', '8. Payload contains student identity object');
  assert(typeof studentAnalyticsData.overall === 'object', '9. Payload contains overall metrics object');

  const overall = studentAnalyticsData.overall;
  assert(typeof overall.totalExams === 'number', '10. Overall contains totalExams (number)');
  assert(typeof overall.completedExams === 'number', '11. Overall contains completedExams (number)');
  assert(typeof overall.totalAssignments === 'number', '12. Overall contains totalAssignments (number)');
  assert(typeof overall.submittedAssignments === 'number', '13. Overall contains submittedAssignments (number)');
  assert(typeof overall.assignmentCompletionRate === 'number', '14. Overall contains assignmentCompletionRate (number)');
  assert(typeof overall.totalStudyMinutes === 'number', '15. Overall contains totalStudyMinutes (number)');
  assert(typeof overall.totalStudyHours === 'number', '16. Overall contains totalStudyHours (number)');
  assert(typeof overall.studyPlanCompletionRate === 'number', '17. Overall contains studyPlanCompletionRate (number)');
  assert(typeof overall.workReportCount === 'number', '18. Overall contains workReportCount (number)');

  // Verify Trend Object
  assert(typeof studentAnalyticsData.trend === 'object', '19. Payload contains trend object');
  assert(
    ['IMPROVING', 'STABLE', 'DECLINING', 'NO_DATA'].includes(studentAnalyticsData.trend.status),
    '20. Trend status is one of valid enum values (IMPROVING/STABLE/DECLINING/NO_DATA)',
  );

  // Verify Attention Indicator
  assert(typeof studentAnalyticsData.attention === 'object', '21. Payload contains attention object');
  assert(
    ['NEEDS_ATTENTION', 'NORMAL', 'NO_DATA'].includes(studentAnalyticsData.attention.status),
    '22. Attention status is one of valid enum values (NEEDS_ATTENTION/NORMAL/NO_DATA)',
  );
  assert(Array.isArray(studentAnalyticsData.attention.reasons), '23. Attention reasons is an array');

  // Verify Educational Performance Summary Correlation (Section 11)
  assert(typeof studentAnalyticsData.performanceSummary === 'object', '24. Payload contains performanceSummary object');
  assert(typeof studentAnalyticsData.performanceSummary.studyPlanCompletionRate === 'number', '25. Summary has studyPlanCompletionRate');
  assert(typeof studentAnalyticsData.performanceSummary.studyMinutes === 'number', '26. Summary has studyMinutes');
  assert(typeof studentAnalyticsData.performanceSummary.assignmentCompletion === 'number', '27. Summary has assignmentCompletion');

  // IDOR: Student cannot access Student 2 analytics
  const studentIdorRes = await fetch(`${API}/analytics/students/${student2ProfileId}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(studentIdorRes.status === 403, '28. Student access to another student analytics rejected with 403 Forbidden');

  // Dual lookup by userId
  const studentUserIdRes = await fetch(`${API}/analytics/students/${users.student.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(studentUserIdRes.status === 200, '29. Student analytics accessible by userId (dual lookup)');

  // -------------------------------------------------------------
  // SECTION 3: Course Breakdown & Trend Timeline
  // -------------------------------------------------------------
  console.log('\n--- 3. Course Breakdown & Trend Timeline ---');
  const courseAnalyticsRes = await fetch(`${API}/analytics/students/${studentProfileId}/courses`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const coursesData = await courseAnalyticsRes.json();
  assert(courseAnalyticsRes.status === 200, '30. GET /analytics/students/:id/courses returns HTTP 200');
  assert(Array.isArray(coursesData), '31. Course breakdown returns array');

  if (coursesData.length > 0) {
    const c0 = coursesData[0];
    assert(!!c0.courseId, '32. Course record contains courseId');
    assert(!!c0.courseTitle, '33. Course record contains courseTitle');
    assert(typeof c0.examCount === 'number', '34. Course record contains examCount');
    assert(typeof c0.assignmentCount === 'number', '35. Course record contains assignmentCount');
    assert(typeof c0.studyMinutes === 'number', '36. Course record contains studyMinutes');
  }

  // Trend Timeline
  const trendsRes = await fetch(`${API}/analytics/students/${studentProfileId}/trends?days=30`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const trendsData = await trendsRes.json();
  assert(trendsRes.status === 200, '37. GET /analytics/students/:id/trends returns HTTP 200');
  assert(Array.isArray(trendsData.timeline), '38. Trend returns timeline checkpoints array');
  assert(trendsData.timeline.length === 4, '39. Trend returns 4 periodic timeline checkpoints');

  // -------------------------------------------------------------
  // SECTION 4: Exam & Assignment Analytics
  // -------------------------------------------------------------
  console.log('\n--- 4. Exam & Assignment Analytics ---');
  // Get an existing exam from list
  const examsListRes = await fetch(`${API}/exams`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const examsListData = await examsListRes.json();
  const existingExams = examsListData.items || examsListData || [];
  const targetExam = existingExams[0];

  if (targetExam) {
    const examAnalyticsRes = await fetch(`${API}/analytics/exams/${targetExam.id}`, {
      headers: { Authorization: `Bearer ${tokens.teacher}` },
    });
    const examAnalyticsData = await examAnalyticsRes.json();
    assert(examAnalyticsRes.status === 200, '40. Teacher views exam analytics (HTTP 200)');
    assert(typeof examAnalyticsData.totalAssigned === 'number', '41. Exam analytics contains totalAssigned');
    assert(typeof examAnalyticsData.started === 'number', '42. Exam analytics contains started');
    assert(typeof examAnalyticsData.submitted === 'number', '43. Exam analytics contains submitted');
    assert(Array.isArray(examAnalyticsData.questionsAnalytics), '44. Exam analytics contains questionsAnalytics array');

    // Student cannot access exam aggregate analytics
    const studentExamAnalyticsRes = await fetch(`${API}/analytics/exams/${targetExam.id}`, {
      headers: { Authorization: `Bearer ${tokens.student}` },
    });
    assert(studentExamAnalyticsRes.status === 403, '45. Student accessing exam analytics blocked with 403 Forbidden');

    // School B Admin cannot access School A exam analytics
    const crossSchoolExamRes = await fetch(`${API}/analytics/exams/${targetExam.id}`, {
      headers: { Authorization: `Bearer ${tokenAdminB}` },
    });
    assert(crossSchoolExamRes.status === 403, '46. Cross-school access to exam analytics blocked with 403 Forbidden');
  } else {
    console.log('  ⚠️ Note: No existing exams to test exam analytics');
  }

  // Get an existing assignment
  const assignmentsListRes = await fetch(`${API}/assignments`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const assignmentsListData = await assignmentsListRes.json();
  const existingAssignments = assignmentsListData.items || assignmentsListData || [];
  const targetAssignment = existingAssignments[0];

  if (targetAssignment) {
    const assignAnalyticsRes = await fetch(`${API}/analytics/assignments/${targetAssignment.id}`, {
      headers: { Authorization: `Bearer ${tokens.teacher}` },
    });
    const assignAnalyticsData = await assignAnalyticsRes.json();
    assert(assignAnalyticsRes.status === 200, '47. Teacher views assignment analytics (HTTP 200)');
    assert(typeof assignAnalyticsData.assignedCount === 'number', '48. Assignment analytics has assignedCount');
    assert(typeof assignAnalyticsData.submittedCount === 'number', '49. Assignment analytics has submittedCount');
    assert(typeof assignAnalyticsData.completionRate === 'number', '50. Assignment analytics has completionRate');

    // Student blocked from assignment aggregate analytics
    const studentAssignAnalyticsRes = await fetch(`${API}/analytics/assignments/${targetAssignment.id}`, {
      headers: { Authorization: `Bearer ${tokens.student}` },
    });
    assert(studentAssignAnalyticsRes.status === 403, '51. Student accessing assignment analytics blocked with 403 Forbidden');
  }

  // -------------------------------------------------------------
  // SECTION 5: Classes & Courses Analytics
  // -------------------------------------------------------------
  console.log('\n--- 5. Classes & Courses Analytics ---');
  const classesAnalyticsRes = await fetch(`${API}/analytics/classes`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const classesAnalyticsData = await classesAnalyticsRes.json();
  assert(classesAnalyticsRes.status === 200, '52. School Admin GET /analytics/classes returns HTTP 200');
  const classesItems = classesAnalyticsData.items || classesAnalyticsData || [];
  assert(Array.isArray(classesItems), '53. Classes analytics returns items array');

  if (classesItems.length > 0) {
    const cl = classesItems[0];
    assert(!!cl.classId, '54. Class analytics record has classId');
    assert(typeof cl.studentCount === 'number', '55. Class analytics record has studentCount');
    assert(typeof cl.submissionRate === 'number', '56. Class analytics record has submissionRate');
    assert(typeof cl.studyPlanCompletionRate === 'number', '57. Class analytics record has studyPlanCompletionRate');
  }

  const coursesAnalyticsRes = await fetch(`${API}/analytics/courses`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const coursesAnalyticsData = await coursesAnalyticsRes.json();
  assert(coursesAnalyticsRes.status === 200, '58. School Admin GET /analytics/courses returns HTTP 200');
  const coursesItems = coursesAnalyticsData.items || coursesAnalyticsData || [];
  assert(Array.isArray(coursesItems), '59. Courses analytics returns items array');

  // -------------------------------------------------------------
  // SECTION 6: Counselor Analytics Dashboard
  // -------------------------------------------------------------
  console.log('\n--- 6. Counselor Analytics Dashboard ---');
  const counselorOverviewRes = await fetch(`${API}/analytics/counselor/overview`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const counselorOverviewData = await counselorOverviewRes.json();
  assert(counselorOverviewRes.status === 200, '60. GET /analytics/counselor/overview returns HTTP 200');
  assert(typeof counselorOverviewData.overview === 'object', '61. Counselor overview contains overview metrics');
  assert(typeof counselorOverviewData.overview.myStudentsCount === 'number', '62. Overview has myStudentsCount');
  assert(typeof counselorOverviewData.overview.needsAttentionCount === 'number', '63. Overview has needsAttentionCount');
  assert(typeof counselorOverviewData.overview.studyPlanCompletion === 'number', '64. Overview has studyPlanCompletion');
  assert(typeof counselorOverviewData.overview.averageStudyMinutes === 'number', '65. Overview has averageStudyMinutes');

  // Counselor students list with analytics
  const counselorStudentsRes = await fetch(`${API}/analytics/counselor/students`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const counselorStudentsData = await counselorStudentsRes.json();
  assert(counselorStudentsRes.status === 200, '66. GET /analytics/counselor/students returns HTTP 200');
  const counselorStudentItems = counselorStudentsData.items || counselorStudentsData || [];
  assert(Array.isArray(counselorStudentItems), '67. Counselor students list returns items array');

  // Teacher blocked from counselor overview
  const teacherCounselorRes = await fetch(`${API}/analytics/counselor/overview`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(teacherCounselorRes.status === 403, '68. Teacher accessing /analytics/counselor/overview rejected with 403 Forbidden');

  // -------------------------------------------------------------
  // SECTION 7: School & Super Admin Overviews
  // -------------------------------------------------------------
  console.log('\n--- 7. School & Super Admin Overviews ---');
  const schoolOverviewRes = await fetch(`${API}/analytics/school/overview`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const schoolOverviewData = await schoolOverviewRes.json();
  assert(schoolOverviewRes.status === 200, '69. GET /analytics/school/overview returns HTTP 200');
  assert(typeof schoolOverviewData.totalStudents === 'number', '70. School overview has totalStudents');
  assert(typeof schoolOverviewData.totalTeachers === 'number', '71. School overview has totalTeachers');
  assert(typeof schoolOverviewData.totalClasses === 'number', '72. School overview has totalClasses');

  // Super Admin System Overview
  const superOverviewRes = await fetch(`${API}/analytics/system/overview`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const superOverviewData = await superOverviewRes.json();
  assert(superOverviewRes.status === 200, '73. Super Admin GET /analytics/system/overview returns HTTP 200');
  assert(typeof superOverviewData.totalSchools === 'number', '74. System overview has totalSchools');
  assert(typeof superOverviewData.activeSchools === 'number', '75. System overview has activeSchools');

  // School Admin blocked from system overview
  const adminSystemRes = await fetch(`${API}/analytics/system/overview`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(adminSystemRes.status === 403, '76. School Admin accessing system overview rejected with 403 Forbidden');

  // -------------------------------------------------------------
  // SECTION 8: Defensive Pagination & Boundary Guards
  // -------------------------------------------------------------
  console.log('\n--- 8. Defensive Pagination & Boundary Validation ---');
  const limit101Res = await fetch(`${API}/analytics/classes?limit=101`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(limit101Res.status === 400, '77. Defensive Pagination: limit=101 rejected with 400 Bad Request');

  const page0Res = await fetch(`${API}/analytics/classes?page=0`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(page0Res.status === 400, '78. Defensive Pagination: page=0 rejected with 400 Bad Request');

  const pageNegRes = await fetch(`${API}/analytics/classes?page=-1`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(pageNegRes.status === 400, '79. Defensive Pagination: page=-1 rejected with 400 Bad Request');

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  const total = results.length;
  const passed = results.filter((r) => r.pass).length;
  const failed = total - passed;

  console.log('\n================================================================');
  console.log(`📊  PHASE 9.3 RESULTS: ${passed}/${total} PASSED (${failed} FAILED)`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase93TestSuite().catch((err) => {
  console.error('Unhandled error in test runner:', err);
  process.exit(1);
});
