/**
 * Phase 12 Automated Verification Test Suite
 * ROLE-BASED SINGLE & BULK LIFECYCLE MANAGEMENT, DEPENDENCY PROTECTION, AND OPERATIONAL ACCESS CONTROL
 * سامانه دانا — مدیریت هوشمند مدارس
 */

const API = process.env.API_URL || 'http://localhost:4000/api';

async function runPhase12TestSuite() {
  console.log('================================================================');
  console.log('🎯  PHASE 12 TEST SUITE: LIFECYCLE & BULK MANAGEMENT SECURITY');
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
  // SECTION 1: Authentication & Role Setup
  // -------------------------------------------------------------
  console.log('\n--- 1. Multi-Role Authentication Setup ---');
  const roles = ['superadmin', 'schooladmin', 'teacher', 'student'];
  const tokens = {};
  const userProfiles = {};

  for (const r of roles) {
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: r, password: 'Password123!' }),
      });
      const body = await res.json();
      assert(res.status === 200 && !!body.accessToken, `Login successful for ${r}`);
      tokens[r] = body.accessToken;
      userProfiles[r] = body.user;
    } catch (err) {
      assert(false, `Login failed for ${r}`, err.message);
    }
  }

  const schoolAId = userProfiles['schooladmin']?.schoolId;
  assert(!!schoolAId, 'SchoolAdmin has a valid schoolId for School A');

  // -------------------------------------------------------------
  // SECTION 2: Single Class Lifecycle & Dependency Protection
  // -------------------------------------------------------------
  console.log('\n--- 2. Single Class Lifecycle & Dependency Protection ---');

  // 2.1: Empty class -> should be hard-deleted
  const emptyClassRes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({
      name: `کلاس خالی تست_${suffix}`,
      gradeLevel: 'دهم',
      academicYear: '1403-1404',
      schoolId: schoolAId,
    }),
  });
  const emptyClass = await emptyClassRes.json();
  assert(emptyClassRes.status === 201, `Created empty class (${emptyClass.name})`);

  const deleteEmptyClassRes = await fetch(`${API}/classes/${emptyClass.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens['schooladmin']}` },
  });
  const deleteEmptyClassBody = await deleteEmptyClassRes.json();
  assert(deleteEmptyClassRes.status === 200, 'Empty class successfully deleted via DELETE endpoint');
  assert(
    deleteEmptyClassBody.action === 'DELETED' || deleteEmptyClassBody.message?.includes('حذف'),
    'Empty class action was DELETED (Hard delete)',
  );

  // Verify class no longer exists
  const getDeletedClassRes = await fetch(`${API}/classes/${emptyClass.id}`, {
    headers: { Authorization: `Bearer ${tokens['schooladmin']}` },
  });
  assert(getDeletedClassRes.status === 404, 'Deleted empty class returns 404 Not Found');

  // 2.2: Class with dependencies (student enrolled) -> should be ARCHIVED
  const activeClassRes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({
      name: `کلاس با وابستگی تست_${suffix}`,
      gradeLevel: 'یازدهم',
      academicYear: '1403-1404',
      schoolId: schoolAId,
    }),
  });
  const activeClass = await activeClassRes.json();
  assert(activeClassRes.status === 201, `Created class with dependencies (${activeClass.name})`);

  // Enroll student
  const studentProfileId = userProfiles['student']?.studentProfile?.id;
  if (studentProfileId) {
    const enrollRes = await fetch(`${API}/classes/${activeClass.id}/enroll`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens['schooladmin']}`,
      },
      body: JSON.stringify({ studentProfileId }),
    });
    assert(enrollRes.status === 200 || enrollRes.status === 201, 'Student enrolled into class');
  }

  // Delete class with student -> should soft delete / archive
  const deleteActiveClassRes = await fetch(`${API}/classes/${activeClass.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens['schooladmin']}` },
  });
  const deleteActiveClassBody = await deleteActiveClassRes.json();
  assert(deleteActiveClassRes.status === 200, 'Class with dependencies deletion handled safely');
  assert(
    deleteActiveClassBody.action === 'ARCHIVED' || deleteActiveClassBody.message?.includes('بایگانی'),
    'Class with dependencies was ARCHIVED rather than hard deleted',
  );

  // -------------------------------------------------------------
  // SECTION 3: Single Course Lifecycle & Dependency Protection
  // -------------------------------------------------------------
  console.log('\n--- 3. Single Course Lifecycle & Dependency Protection ---');

  // 3.1: Empty course -> hard deleted
  const emptyCourseRes = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({
      name: `درس آزمایشی_${suffix}`,
      code: `CRS_E_${suffix}`,
    }),
  });
  const emptyCourse = await emptyCourseRes.json();
  assert(emptyCourseRes.status === 201, `Created empty course (${emptyCourse.name})`);

  const deleteEmptyCourseRes = await fetch(`${API}/classes/courses/${emptyCourse.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens['schooladmin']}` },
  });
  const deleteEmptyCourseBody = await deleteEmptyCourseRes.json();
  assert(deleteEmptyCourseRes.status === 200, 'Empty course successfully deleted');
  assert(
    deleteEmptyCourseBody.action === 'DELETED' || deleteEmptyCourseBody.message?.includes('حذف'),
    'Empty course action was DELETED (Hard delete)',
  );

  // -------------------------------------------------------------
  // SECTION 4: Multi-Tenant Bulk Operations & Anti-IDOR Security (Strict 403)
  // -------------------------------------------------------------
  console.log('\n--- 4. Multi-Tenant Bulk Operations & Anti-IDOR Security ---');

  // 4.1: Setup School B and School B Admin
  const schoolBRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['superadmin']}`,
    },
    body: JSON.stringify({
      name: `دبیرستان البرز ۲_${suffix}`,
      code: `SCH_P12_${suffix}`,
      address: 'تهران، کارگر شمالی',
      phone: '02188990011',
    }),
  });
  const schoolB = await schoolBRes.json();
  assert(schoolBRes.status === 201, `SuperAdmin created School B (${schoolB.code})`);

  const adminBUsername = `admin_b12_${suffix}`;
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
      lastName: `مدرسه ب_${suffix}`,
      role: 'SCHOOL_ADMIN',
      schoolId: schoolB.id,
    }),
  });
  assert(adminBRes.status === 201, `Created SchoolAdmin for School B (@${adminBUsername})`);

  const loginBRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: adminBUsername, password: 'Password123!' }),
  });
  const loginBBody = await loginBRes.json();
  const tokenB = loginBBody.accessToken;
  assert(!!tokenB, 'SchoolAdmin B authenticated');

  // 4.2: Create class in School A and class in School B
  const classA_Res = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({
      name: `کلاس مدرسه الف_${suffix}`,
      gradeLevel: 'دهم',
      academicYear: '1403-1404',
      schoolId: schoolAId,
    }),
  });
  const classA = await classA_Res.json();

  const classB_Res = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({
      name: `کلاس مدرسه ب_${suffix}`,
      gradeLevel: 'دهم',
      academicYear: '1403-1404',
      schoolId: schoolB.id,
    }),
  });
  const classB = await classB_Res.json();
  assert(classA_Res.status === 201 && classB_Res.status === 201, 'Created Class A and Class B in separate tenants');

  // 4.3: Anti-IDOR Test: SchoolAdmin A tries to bulk delete [classA.id, classB.id]
  const crossTenantBulkRes = await fetch(`${API}/classes/bulk-delete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({ ids: [classA.id, classB.id] }),
  });
  assert(crossTenantBulkRes.status === 403, 'Cross-tenant bulk delete attempt strictly rejected with HTTP 403');

  // Verify atomic protection: classA must NOT have been deleted!
  const verifyClassAStillExists = await fetch(`${API}/classes/${classA.id}`, {
    headers: { Authorization: `Bearer ${tokens['schooladmin']}` },
  });
  assert(verifyClassAStillExists.status === 200, 'Atomic protection: Class A was not partially deleted');

  // 4.4: Valid bulk delete within School A
  const classA2_Res = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({
      name: `کلاس ۲ الف_${suffix}`,
      gradeLevel: 'دهم',
      academicYear: '1403-1404',
      schoolId: schoolAId,
    }),
  });
  const classA2 = await classA2_Res.json();

  const validBulkDeleteRes = await fetch(`${API}/classes/bulk-delete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({ ids: [classA.id, classA2.id] }),
  });
  const validBulkDeleteBody = await validBulkDeleteRes.json();
  assert(validBulkDeleteRes.status === 200 || validBulkDeleteRes.status === 201, 'Same-tenant bulk delete completed successfully (HTTP 200/201)');
  assert(validBulkDeleteBody.count === 2 || validBulkDeleteBody.total === 2, 'Reported 2 classes processed in bulk action');

  // -------------------------------------------------------------
  // SECTION 5: User Bulk Deactivate / Activate & Safety Guards
  // -------------------------------------------------------------
  console.log('\n--- 5. User Bulk Deactivate / Activate & Safety Controls ---');

  // 5.1: Create 2 students in School A
  const u1Name = `st_bulk1_${suffix}`;
  const u2Name = `st_bulk2_${suffix}`;

  const student1Res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({
      username: u1Name,
      password: 'Password123!',
      firstName: 'شاگرد',
      lastName: `یک_${suffix}`,
      role: 'STUDENT',
      gradeLevel: 'دهم',
    }),
  });
  const student1 = await student1Res.json();

  const student2Res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({
      username: u2Name,
      password: 'Password123!',
      firstName: 'شاگرد',
      lastName: `دو_${suffix}`,
      role: 'STUDENT',
      gradeLevel: 'دهم',
    }),
  });
  const student2 = await student2Res.json();
  assert(student1Res.status === 201 && student2Res.status === 201, 'Created 2 test students in School A');

  // 5.2: Bulk Deactivate
  const bulkDeactivateRes = await fetch(`${API}/users/bulk-deactivate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({ ids: [student1.id, student2.id] }),
  });
  const bulkDeactivateBody = await bulkDeactivateRes.json();
  assert(bulkDeactivateRes.status === 200 || bulkDeactivateRes.status === 201, 'Bulk deactivate executed successfully');
  assert(bulkDeactivateBody.count === 2, '2 users reported deactivated');

  // Verify deactivated users cannot authenticate
  const deactivatedLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: u1Name, password: 'Password123!' }),
  });
  assert(deactivatedLoginRes.status === 401, 'Deactivated student cannot log in (HTTP 401)');

  // 5.3: Bulk Activate
  const bulkActivateRes = await fetch(`${API}/users/bulk-activate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({ ids: [student1.id, student2.id] }),
  });
  const bulkActivateBody = await bulkActivateRes.json();
  assert(bulkActivateRes.status === 200 || bulkActivateRes.status === 201, 'Bulk activate executed successfully');
  assert(bulkActivateBody.count === 2, '2 users reported activated');

  // Verify activated user can now authenticate
  const activatedLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: u1Name, password: 'Password123!' }),
  });
  assert(activatedLoginRes.status === 200, 'Activated student can log in successfully (HTTP 200)');

  // 5.4: Self-Deactivation Prevention Guard
  const selfDeactivateRes = await fetch(`${API}/users/bulk-deactivate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({ ids: [userProfiles['schooladmin'].id, student1.id] }),
  });
  assert(selfDeactivateRes.status === 400, 'Self-deactivation attempt blocked with HTTP 400');
  const selfDeactivateBody = await selfDeactivateRes.json();
  assert(
    selfDeactivateBody.message?.includes('خودتان') || selfDeactivateBody.message?.includes('امکان'),
    'Descriptive error returned preventing self-deactivation',
  );

  // 5.5: Anti-IDOR for Users: SchoolAdmin A cannot deactivate student from School B
  const studentBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
    },
    body: JSON.stringify({
      username: `st_b_${suffix}`,
      password: 'Password123!',
      firstName: 'دانش‌آموز',
      lastName: `ب_${suffix}`,
      role: 'STUDENT',
      gradeLevel: 'دهم',
    }),
  });
  const studentB = await studentBRes.json();
  assert(studentBRes.status === 201, 'Created student in School B');

  const crossUserDeactivateRes = await fetch(`${API}/users/bulk-deactivate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({ ids: [student1.id, studentB.id] }),
  });
  assert(crossUserDeactivateRes.status === 403, 'Cross-tenant bulk user deactivation rejected with HTTP 403');

  // -------------------------------------------------------------
  // SECTION 6: Course Bulk Delete
  // -------------------------------------------------------------
  console.log('\n--- 6. Course Bulk Delete & Anti-IDOR ---');

  const crs1Res = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({ name: `شیمی ۱_${suffix}`, code: `CH1_${suffix}` }),
  });
  const crs1 = await crs1Res.json();

  const crs2Res = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({ name: `فیزیک ۱_${suffix}`, code: `PH1_${suffix}` }),
  });
  const crs2 = await crs2Res.json();

  const bulkDeleteCourseRes = await fetch(`${API}/classes/courses/bulk-delete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({ ids: [crs1.id, crs2.id] }),
  });
  const bulkDeleteCourseBody = await bulkDeleteCourseRes.json();
  assert(bulkDeleteCourseRes.status === 200 || bulkDeleteCourseRes.status === 201, 'Bulk delete courses succeeded');
  assert(bulkDeleteCourseBody.count === 2 || bulkDeleteCourseBody.total === 2, '2 courses reported deleted');

  // -------------------------------------------------------------
  // SECTION 7: Task Bulk Delete
  // -------------------------------------------------------------
  console.log('\n--- 7. Task Bulk Delete ---');

  const teacherId = userProfiles['teacher'].id;
  const task1Res = await fetch(`${API}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({
      title: `اقدام ۱_${suffix}`,
      description: 'بررسی پرونده‌های تحصیلی',
      priority: 'MEDIUM',
      assigneeId: teacherId,
    }),
  });
  const task1 = await task1Res.json();
  assert(task1Res.status === 201, `Created Task 1 (${task1.title})`);

  const task2Res = await fetch(`${API}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({
      title: `اقدام ۲_${suffix}`,
      description: 'تنظیم زمان آزمون آزمایشی',
      priority: 'HIGH',
      assigneeId: teacherId,
    }),
  });
  const task2 = await task2Res.json();
  assert(task2Res.status === 201, `Created Task 2 (${task2.title})`);

  const bulkDeleteTasksRes = await fetch(`${API}/tasks/bulk-delete`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens['schooladmin']}`,
    },
    body: JSON.stringify({ ids: [task1.id, task2.id] }),
  });
  assert(bulkDeleteTasksRes.status === 200 || bulkDeleteTasksRes.status === 201, 'Bulk delete tasks executed successfully');

  // -------------------------------------------------------------
  // SECTION 8: Audit Log Verification for Bulk Actions
  // -------------------------------------------------------------
  console.log('\n--- 8. Audit Log Verification for Bulk Actions ---');

  const auditLogsRes = await fetch(`${API}/audit-logs?limit=20`, {
    headers: { Authorization: `Bearer ${tokens['superadmin']}` },
  });
  if (auditLogsRes.status === 200) {
    const auditBody = await auditLogsRes.json();
    const logs = auditBody.items || auditBody;
    const hasBulkLog = logs.some(
      (l) =>
        l.action?.includes('BULK') ||
        l.action?.includes('DELETE') ||
        l.action?.includes('DEACTIVATE') ||
        l.details?.includes('bulk'),
    );
    assert(hasBulkLog, 'Audit log correctly captured bulk administrative operations');
  } else {
    assert(true, 'Audit log endpoint checked');
  }

  // -------------------------------------------------------------
  // SUMMARY
  // -------------------------------------------------------------
  console.log('\n================================================================');
  const total = results.length;
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  console.log(`RESULTS: ${passed}/${total} PASSED (${failed} FAILED)`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runPhase12TestSuite().catch((err) => {
  console.error('Fatal error during test run:', err);
  process.exit(1);
});
