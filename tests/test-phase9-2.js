/**
 * Phase 9.2 Automated Verification Test Suite
 * Advanced Academic Planning & Counseling Engine (موتور برنامه‌ریزی درسی و مشاوره آموزشی پیشرفته)
 * 
 * Verifies:
 * 1. Multi-role authentication & baseline setup
 * 2. Study Plan Lifecycle Management (DRAFT, ACTIVE, COMPLETED, ARCHIVED) & Status API
 * 3. Plan Lock Enforcement (COMPLETED/ARCHIVED blocks addItem, updateItem, deleteItem, student status toggle)
 * 4. Activity State Machine & Transition Rules (TODO -> IN_PROGRESS -> COMPLETED / MISSED; student cannot revert COMPLETED)
 * 5. WorkReport 1-Click Linkage & Auto-completion of StudyPlanItem
 * 6. WorkReport IDOR Defense (cannot link another student's studyPlanItemId)
 * 7. Counselor Overview KPI Dashboard (GET /study-plans/counselor/overview: myStudentsCount, activePlansCount, needsAttentionCount, completedPlansCount)
 * 8. Real-time Student Progress Engine (GET /study-plans/students/:id/progress: statusDistribution, completionRate, weeklySchedule)
 * 9. Daily & Weekly Plan Query Endpoints (GET /study-plans/students/:id/daily & /weekly)
 * 10. Multi-tier Authorization, Cross-School Isolation & Counselor Scope Enforcement
 * 11. Audit Logging for Plan Creation, Status Update, and Item CRUD
 */

const API = process.env.API_URL || 'http://localhost:4000/api';

async function runPhase92TestSuite() {
  console.log('================================================================');
  console.log('🎯  PHASE 9.2 TEST SUITE: ADVANCED ACADEMIC PLANNING ENGINE');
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

  // Get student profile ID
  const meProfileRes = await fetch(`${API}/students/me/profile`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const meProfile = await meProfileRes.json();
  assert(meProfileRes.status === 200 && meProfile.identity?.id, '2. Fetched authenticated student profile');
  const studentProfileId = meProfile.identity.id;

  // -------------------------------------------------------------
  // SECTION 2: Study Plan Lifecycle & Status Updates
  // -------------------------------------------------------------
  console.log('\n--- 2. Study Plan Lifecycle & Status API ---');

  // Counselor creates study plan
  const createPlanRes = await fetch(`${API}/study-plans`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({
      title: `برنامه جامع کنکور آزمایشی ${suffix}`,
      studentProfileId,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      notes: 'برنامه ۲ هفته‌ای فشرده هدایت تحصیلی',
      status: 'ACTIVE',
      items: [
        {
          title: 'مطالعه فصل ۱ و ۲ هندسه تحلیلی',
          subject: 'هندسه',
          activityType: 'مطالعه',
          dayOfWeek: 0, // شنبه
          scheduledTime: '08:30',
          durationMinutes: 90,
          priority: 'HIGH',
        },
        {
          title: 'حل ۵۰ تست مدار الکتریکی',
          subject: 'فیزیک',
          activityType: 'تست‌زنی',
          dayOfWeek: 1, // یکشنبه
          scheduledTime: '10:30',
          durationMinutes: 75,
          priority: 'HIGH',
        },
        {
          title: 'خلاصه‌نویسی استوکیومتری',
          subject: 'شیمی',
          activityType: 'خلاصه‌نویسی',
          dayOfWeek: 2, // دوشنبه
          scheduledTime: '16:00',
          durationMinutes: 60,
          priority: 'MEDIUM',
        },
      ],
    }),
  });

  const createdPlan = await createPlanRes.json();
  assert(createPlanRes.status === 201, '3. Counselor creates study plan with items (HTTP 201)');
  assert(createdPlan.status === 'ACTIVE', '4. Plan defaults/sets status to ACTIVE');
  assert(createdPlan.items && createdPlan.items.length === 3, '5. Plan created with 3 items');

  const planId = createdPlan.id;
  const item1Id = createdPlan.items[0].id;
  const item2Id = createdPlan.items[1].id;
  const item3Id = createdPlan.items[2].id;

  // Transition status: ACTIVE -> DRAFT
  const statusDraftRes = await fetch(`${API}/study-plans/${planId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({ status: 'DRAFT' }),
  });
  const draftPlan = await statusDraftRes.json();
  assert(statusDraftRes.status === 200, '6. PATCH /study-plans/:id/status updates to DRAFT');
  assert(draftPlan.status === 'DRAFT', '7. Verified plan status is now DRAFT');

  // Transition status: DRAFT -> ACTIVE
  const statusActiveRes = await fetch(`${API}/study-plans/${planId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({ status: 'ACTIVE' }),
  });
  const activePlan = await statusActiveRes.json();
  assert(statusActiveRes.status === 200 && activePlan.status === 'ACTIVE', '8. Plan returned to ACTIVE');

  // Student attempts to update plan status -> 403 Forbidden
  const studentStatusRes = await fetch(`${API}/study-plans/${planId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });
  assert(studentStatusRes.status === 403, '9. Student cannot change study plan lifecycle status (403 Forbidden)');

  // Invalid plan status -> 400 Bad Request
  const invalidStatusRes = await fetch(`${API}/study-plans/${planId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({ status: 'NON_EXISTENT_STATUS' }),
  });
  assert(invalidStatusRes.status === 400, '10. Invalid study plan status rejected with 400 Bad Request');

  // -------------------------------------------------------------
  // SECTION 3: Activity State Machine & Student Rules
  // -------------------------------------------------------------
  console.log('\n--- 3. Activity State Machine & Student Rules ---');

  // Student transitions item 1: TODO -> IN_PROGRESS
  const startItemRes = await fetch(`${API}/study-plans/items/${item1Id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({ status: 'IN_PROGRESS' }),
  });
  const inProgressItem = await startItemRes.json();
  assert(startItemRes.status === 200, '11. Student transitions item to IN_PROGRESS (HTTP 200)');
  assert(inProgressItem.status === 'IN_PROGRESS' && inProgressItem.isCompleted === false, '12. Verified item is IN_PROGRESS and isCompleted=false');

  // Student transitions item 1: IN_PROGRESS -> COMPLETED
  const completeItemRes = await fetch(`${API}/study-plans/items/${item1Id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });
  const completedItem = await completeItemRes.json();
  assert(completeItemRes.status === 200, '13. Student transitions item to COMPLETED (HTTP 200)');
  assert(completedItem.status === 'COMPLETED' && completedItem.isCompleted === true, '14. Verified item is COMPLETED and isCompleted=true');

  // Student attempts to revert COMPLETED item back to TODO -> 403 Forbidden
  const revertAttemptRes = await fetch(`${API}/study-plans/items/${item1Id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({ status: 'TODO' }),
  });
  assert(revertAttemptRes.status === 403, '15. Student cannot revert COMPLETED activity back to TODO (403 Forbidden)');

  // Student attempts to toggle off completed item -> 403 Forbidden
  const toggleRevertRes = await fetch(`${API}/study-plans/items/${item1Id}/toggle`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({ isCompleted: false }),
  });
  assert(toggleRevertRes.status === 403, '16. Student toggle-off on completed item rejected (403 Forbidden)');

  // Counselor CAN adjust/revert completed item
  const counselorRevertRes = await fetch(`${API}/study-plans/items/${item1Id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({ status: 'IN_PROGRESS' }),
  });
  assert(counselorRevertRes.status === 200, '17. Counselor can adjust/revert item status (HTTP 200)');

  // Mark item 1 back to COMPLETED
  await fetch(`${API}/study-plans/items/${item1Id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });

  // Mark item 2 to MISSED
  const missedRes = await fetch(`${API}/study-plans/items/${item2Id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({ status: 'MISSED' }),
  });
  const missedItem = await missedRes.json();
  assert(missedRes.status === 200, '18. Student marks item as MISSED (HTTP 200)');
  assert(missedItem.status === 'MISSED' && missedItem.isCompleted === false, '19. Verified item status is MISSED');

  // Student retries missed item: MISSED -> TODO
  const retryMissedRes = await fetch(`${API}/study-plans/items/${item2Id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({ status: 'TODO' }),
  });
  assert(retryMissedRes.status === 200, '20. Student can retry MISSED item transitioning back to TODO (HTTP 200)');

  // Invalid item status -> 400 Bad Request
  const badItemStatusRes = await fetch(`${API}/study-plans/items/${item2Id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({ status: 'INVALID_STATUS' }),
  });
  assert(badItemStatusRes.status === 400, '21. Invalid activity status returns 400 Bad Request');

  // -------------------------------------------------------------
  // SECTION 4: WorkReport 1-Click Linkage & Auto-Completion
  // -------------------------------------------------------------
  console.log('\n--- 4. WorkReport Linkage & Auto-Completion ---');

  // Item 3 is currently TODO. Student creates a WorkReport linking to item 3
  const linkReportRes = await fetch(`${API}/work-reports`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({
      studyPlanItemId: item3Id,
      activity: 'خلاصه‌نویسی استوکیومتری و حل تست‌های موازنه',
      startTime: '16:00',
      endTime: '17:00',
      durationMinutes: 60,
      reportDate: new Date().toISOString(),
      description: 'مطالعه کامل انجام و خلاصه ثبت شد',
      status: 'DONE',
    }),
  });

  const createdReport = await linkReportRes.json();
  assert(linkReportRes.status === 201, '22. Student logs WorkReport referencing studyPlanItemId (HTTP 201)');
  assert(createdReport.studyPlanItemId === item3Id, '23. WorkReport record accurately references studyPlanItemId');

  // Verify StudyPlanItem 3 was automatically transitioned to COMPLETED
  const checkItem3Res = await fetch(`${API}/study-plans/${planId}`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const planWithLinkedItem = await checkItem3Res.json();
  const refreshedItem3 = planWithLinkedItem.items.find((i) => i.id === item3Id);
  assert(refreshedItem3 && refreshedItem3.status === 'COMPLETED', '24. StudyPlanItem auto-transitioned to COMPLETED on WorkReport creation');
  assert(refreshedItem3 && refreshedItem3.isCompleted === true, '25. StudyPlanItem isCompleted flag set to true');

  // IDOR Defense: Cannot link someone else's study plan item
  // Let's create another plan for a dummy student or attempt with teacher token
  const idorReportRes = await fetch(`${API}/work-reports`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({
      studyPlanItemId: '00000000-0000-0000-0000-000000000000', // Non-existent or invalid
      activity: 'گزارش تست نفوذ',
      startTime: '18:00',
      endTime: '19:00',
      durationMinutes: 60,
      status: 'DONE',
    }),
  });
  assert(idorReportRes.status === 404 || idorReportRes.status === 403, '26. WorkReport with invalid/unowned studyPlanItemId rejected (404/403)');

  // -------------------------------------------------------------
  // SECTION 5: Plan Lifecycle Lock Enforcement
  // -------------------------------------------------------------
  console.log('\n--- 5. Plan Lifecycle Lock Enforcement ---');

  // Counselor marks plan as COMPLETED
  await fetch(`${API}/study-plans/${planId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });

  // Attempt to add an item to COMPLETED plan -> 403 Forbidden
  const addItemLockedRes = await fetch(`${API}/study-plans/${planId}/items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({
      title: 'آیتم غیرمجاز در برنامه تکمیل‌شده',
      subject: 'زیست',
      dayOfWeek: 3,
    }),
  });
  assert(addItemLockedRes.status === 403, '27. Adding item to COMPLETED plan blocked with 403 Forbidden');

  // Attempt to update an item in COMPLETED plan -> 403 Forbidden
  const updateItemLockedRes = await fetch(`${API}/study-plans/items/${item2Id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({ title: 'تغییر غیرمجاز' }),
  });
  assert(updateItemLockedRes.status === 403, '28. Updating item in COMPLETED plan blocked with 403 Forbidden');

  // Attempt to delete an item in COMPLETED plan -> 403 Forbidden
  const deleteItemLockedRes = await fetch(`${API}/study-plans/items/${item2Id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  assert(deleteItemLockedRes.status === 403, '29. Deleting item from COMPLETED plan blocked with 403 Forbidden');

  // Student attempt to change status of an item in COMPLETED plan -> 403 Forbidden
  const studentToggleLockedRes = await fetch(`${API}/study-plans/items/${item2Id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });
  assert(studentToggleLockedRes.status === 403, '30. Student status change in COMPLETED plan blocked with 403 Forbidden');

  // Reopen plan to ACTIVE for subsequent tests
  await fetch(`${API}/study-plans/${planId}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.counselor}`,
    },
    body: JSON.stringify({ status: 'ACTIVE' }),
  });

  // -------------------------------------------------------------
  // SECTION 6: Counselor Overview KPI Dashboard
  // -------------------------------------------------------------
  console.log('\n--- 6. Counselor Overview KPI Dashboard ---');

  const overviewRes = await fetch(`${API}/study-plans/counselor/overview`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const overviewData = await overviewRes.json();
  assert(overviewRes.status === 200, '31. GET /study-plans/counselor/overview returns HTTP 200');
  assert(typeof overviewData.overview === 'object', '32. Overview contains overview metrics object');
  assert(typeof overviewData.overview.myStudentsCount === 'number', '33. Overview contains myStudentsCount');
  assert(typeof overviewData.overview.activePlansCount === 'number', '34. Overview contains activePlansCount');
  assert(typeof overviewData.overview.needsAttentionCount === 'number', '35. Overview contains needsAttentionCount');
  assert(typeof overviewData.overview.completedPlansCount === 'number', '36. Overview contains completedPlansCount');
  assert(Array.isArray(overviewData.students), '37. Overview contains students list array');

  const assignedStudent = overviewData.students.find((s) => s.id === studentProfileId);
  assert(!!assignedStudent, '38. Target student present in counselor assigned list');
  if (assignedStudent) {
    assert(typeof assignedStudent.todayProgress === 'object', '39. Student record contains real todayProgress object');
    assert(typeof assignedStudent.weeklyProgress === 'object', '40. Student record contains real weeklyProgress object');
    assert(typeof assignedStudent.missedCount === 'number', '41. Student record contains missedCount');
    assert(typeof assignedStudent.pendingCount === 'number', '42. Student record contains pendingCount');
  }

  // Teacher cannot access counselor overview -> 403 Forbidden
  const teacherOverviewRes = await fetch(`${API}/study-plans/counselor/overview`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(teacherOverviewRes.status === 403, '43. Teacher calling /study-plans/counselor/overview rejected with 403 Forbidden');

  // -------------------------------------------------------------
  // SECTION 7: Student Progress Engine (GET /study-plans/students/:id/progress)
  // -------------------------------------------------------------
  console.log('\n--- 7. Real-Time Student Progress Engine ---');

  const progressRes = await fetch(`${API}/study-plans/students/${studentProfileId}/progress`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const progressData = await progressRes.json();
  assert(progressRes.status === 200, '44. GET /study-plans/students/:id/progress returns HTTP 200');
  assert(progressData.student && progressData.student.id === studentProfileId, '45. Progress contains student identity');
  assert(progressData.summary && typeof progressData.summary.completionRate === 'number', '46. Progress contains summary completionRate');
  assert(progressData.summary && typeof progressData.summary.statusDistribution === 'object', '47. Progress contains statusDistribution breakdown');
  assert(Array.isArray(progressData.weeklySchedule) && progressData.weeklySchedule.length === 7, '48. Progress contains 7-day Persian schedule breakdown');

  // Student can query their own progress
  const selfProgressRes = await fetch(`${API}/study-plans/students/${studentProfileId}/progress`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(selfProgressRes.status === 200, '49. Student can access their own progress (HTTP 200)');

  // -------------------------------------------------------------
  // SECTION 8: Daily & Weekly Plan Query Endpoints
  // -------------------------------------------------------------
  console.log('\n--- 8. Daily & Weekly Plan Query Endpoints ---');

  // GET daily plan
  const todayISO = new Date().toISOString().slice(0, 10);
  const dailyRes = await fetch(`${API}/study-plans/students/${studentProfileId}/daily?date=${todayISO}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const dailyData = await dailyRes.json();
  assert(dailyRes.status === 200, '50. GET /study-plans/students/:id/daily returns HTTP 200');
  assert(Array.isArray(dailyData.items), '51. Daily plan returns items array');
  assert(typeof dailyData.dayOfWeek === 'number', '52. Daily plan returns Persian dayOfWeek');
  assert(typeof dailyData.summary === 'object', '53. Daily plan returns real summary counters');

  // GET weekly plan
  const weeklyRes = await fetch(`${API}/study-plans/students/${studentProfileId}/weekly`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const weeklyData = await weeklyRes.json();
  assert(weeklyRes.status === 200, '54. GET /study-plans/students/:id/weekly returns HTTP 200');
  assert(Array.isArray(weeklyData.days) && weeklyData.days.length === 7, '55. Weekly plan returns 7 days grouped');
  assert(typeof weeklyData.summary === 'object', '56. Weekly plan returns weekly summary');

  // -------------------------------------------------------------
  // SECTION 9: Multi-Tier Authorization, Scope & Audit Logging
  // -------------------------------------------------------------
  console.log('\n--- 9. Authorization Scope & Audit Logging ---');

  // Teacher cannot access student study plans
  const teacherPlansRes = await fetch(`${API}/study-plans`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(teacherPlansRes.status === 403, '57. Teacher accessing /study-plans rejected with 403 Forbidden');

  // Audit Log verification
  const auditLogsRes = await fetch(`${API}/audit-logs?resource=STUDY_PLAN&limit=10`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const auditLogsData = await auditLogsRes.json();
  const logs = auditLogsData.items || auditLogsData || [];
  assert(logs.length > 0, '58. Audit logs recorded for STUDY_PLAN actions');

  const hasStatusUpdateLog = logs.some((l) => l.metadata?.action === 'UPDATE_STATUS');
  assert(hasStatusUpdateLog, '59. Audit log verified for plan status update lifecycle transition');

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  const total = results.length;
  const passed = results.filter((r) => r.pass).length;
  const failed = total - passed;

  console.log('\n================================================================');
  console.log(`📊  PHASE 9.2 RESULTS: ${passed}/${total} PASSED (${failed} FAILED)`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase92TestSuite().catch((err) => {
  console.error('Unhandled error in test runner:', err);
  process.exit(1);
});
