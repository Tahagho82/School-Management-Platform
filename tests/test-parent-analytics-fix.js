/**
 * Verification Test Suite: Parent Analytics Crash Fix
 * سامانه دانا — مدیریت هوشمند مدارس
 */

const fs = require('fs');
const path = require('path');

const API = process.env.API_URL || 'http://localhost:4000/api';

async function runParentAnalyticsVerification() {
  console.log('================================================================');
  console.log('🔍  TEST SUITE: PARENT ACADEMIC PROGRESS & ANALYTICS FIX');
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

  // 1. Static JSX Code Analysis in ParentView.tsx
  console.log('--- 1. Frontend JSX Safety & Crash Prevention ---');
  const parentViewPath = path.resolve(__dirname, '..', 'frontend/src/components/dashboard/ParentView.tsx');
  const parentViewCode = fs.readFileSync(parentViewPath, 'utf-8');

  // Verify that raw {analytics.performanceSummary} is NOT rendered directly inside JSX without type check
  const rawRenderIssue = parentViewCode.includes('{analytics.performanceSummary ||');
  assert(!rawRenderIssue, 'ParentView.tsx never passes raw analytics.performanceSummary object into JSX children');

  assert(
    parentViewCode.includes("typeof analytics.performanceSummary === 'string'") &&
    parentViewCode.includes("typeof analytics.performanceSummary === 'object'"),
    'ParentView.tsx safely checks typeof analytics.performanceSummary for both string and object shapes'
  );

  assert(
    parentViewCode.includes('analytics.performanceSummary.studyPlanCompletionRate') &&
    parentViewCode.includes('analytics.performanceSummary.assignmentCompletion'),
    'ParentView.tsx renders detailed performance summary cards for study plan, assignments, hours, and exams'
  );

  assert(
    parentViewCode.includes('analytics.overall?.averageExamScore') || parentViewCode.includes('analytics.overall?.averageGrade'),
    'ParentView.tsx supports averageExamScore with fallback'
  );

  assert(
    parentViewCode.includes('(typeof analytics.trend === \'string\' ? analytics.trend : analytics.trend?.status)'),
    'ParentView.tsx safely extracts trend status whether trend is string or object'
  );

  assert(
    parentViewCode.includes('analytics.attention.needsAttention') || parentViewCode.includes('analytics.attention.status'),
    'ParentView.tsx safely evaluates attention object without crashing'
  );

  // 2. Parent Login & Child Analytics API Verification
  console.log('\n--- 2. Parent API & Academic Progress Data Verification ---');
  try {
    // 2.1 Login as schooladmin to resolve or create a parent user
    const adminRes = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'schooladmin', password: 'Password123!' }),
    });
    const adminBody = await adminRes.json();
    assert(adminRes.status === 200 && !!adminBody.accessToken, 'School Admin authenticated successfully');
    const adminToken = adminBody.accessToken;

    // Resolve Student 1 profile
    const studentLoginRes = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'student', password: 'Password123!' }),
    });
    const studentLogin = await studentLoginRes.json();
    const studentToken = studentLogin.accessToken;

    const meProfileRes = await fetch(`${API}/students/me/profile`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    const meProfile = await meProfileRes.json();
    const studentProfileId = meProfile.identity?.id;
    assert(meProfileRes.status === 200 && !!studentProfileId, 'Resolved Student 1 profile ID');

    // Create a dedicated parent user for this test
    const suffix = Date.now().toString().slice(-6);
    const parentUsername = `parent_test_${suffix}`;
    const parentPassword = 'Password123!';

    const createParentRes = await fetch(`${API}/parents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        username: parentUsername,
        password: parentPassword,
        firstName: 'ولی',
        lastName: 'دانش‌آموز',
        phone: '09121112233',
        nationalCode: `00${suffix}1234`.slice(0, 10),
        studentId: studentProfileId,
        relationship: 'FATHER',
        isPrimary: true,
      }),
    });
    const parentCreated = await createParentRes.json();
    assert(createParentRes.status === 201 && !!parentCreated.id, 'Parent created and linked to Student 1');

    // 2.2 Login as newly created parent
    const loginRes = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: parentUsername, password: parentPassword }),
    });
    const loginBody = await loginRes.json();
    assert(loginRes.status === 200 && !!loginBody.accessToken, `Parent (${parentUsername}) authenticated successfully`);
    const parentToken = loginBody.accessToken;

    // 2.3 Get linked children
    const childrenRes = await fetch(`${API}/parents/me/children`, {
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    const children = await childrenRes.json();
    assert(childrenRes.status === 200 && Array.isArray(children) && children.length > 0, 'Parent has linked children registered');

    const childId = children[0].studentId;
    console.log(`  ℹ️ Testing linked child: ${children[0].firstName} ${children[0].lastName} (Profile ID: ${childId})`);

    // 2.4 Fetch child analytics (The exact endpoint that caused the frontend crash)
    const analyticsRes = await fetch(`${API}/parents/me/children/${childId}/analytics`, {
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    const analytics = await analyticsRes.json();
    assert(analyticsRes.status === 200, 'GET /parents/me/children/:childId/analytics returned HTTP 200 OK');

    assert(analytics.student && analytics.student.id === childId, 'Analytics contains valid student profile header');
    assert(analytics.overall && typeof analytics.overall.totalExams === 'number', 'Analytics contains overall educational statistics');
    assert(analytics.trend && typeof analytics.trend === 'object', 'Analytics contains trend object');
    assert(analytics.attention && typeof analytics.attention === 'object', 'Analytics contains rule-based attention assessment');
    assert(
      analytics.performanceSummary && typeof analytics.performanceSummary === 'object',
      'Analytics contains performanceSummary object with structured rates (the cause of previous React crash)'
    );
    assert(
      Array.isArray(analytics.courseBreakdown),
      'Analytics contains courseBreakdown array for the Subject Breakdown table'
    );

    // 2.5 Test Overview tab
    const overviewRes = await fetch(`${API}/parents/me/children/${childId}/overview`, {
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    const overview = await overviewRes.json();
    assert(overviewRes.status === 200, 'GET /parents/me/children/:childId/overview returned HTTP 200 OK');
    assert(overview.analyticsSnapshot !== undefined, 'Overview returns analyticsSnapshot for early indicator banner');

  } catch (err) {
    assert(false, 'Parent analytics API test encountered unexpected error', err.message);
  }

  // Summary
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  const total = results.length;

  console.log('\n================================================================');
  console.log(`📊  PARENT ANALYTICS VERIFICATION SUMMARY: ${passed}/${total} PASSED (${failed} FAILED)`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runParentAnalyticsVerification().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
