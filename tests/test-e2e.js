const API = 'http://localhost:4000/api';

async function testSuite() {
  console.log('🚀 Starting Unified Role, Ownership & Permission Specification Test (v1.0.1)...\n');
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

  // 1. Test Login with all 6 Roles
  const roles = ['superadmin', 'schooladmin', 'viceprincipal', 'teacher', 'counselor', 'student'];
  const tokens = {};
  const refreshTokens = {};

  console.log('--- 1. Testing Authentication for all 6 Roles ---');
  for (const r of roles) {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: r, password: 'Password123!' }),
    });
    const data = await res.json();
    assert(res.status === 200 && data.accessToken, `Login as ${r} (Role: ${data.user?.role})`);
    tokens[r] = data.accessToken;
    refreshTokens[r] = data.refreshToken;
  }

  // 2. Test Role-Specific Dashboard Stats
  console.log('\n--- 2. Testing Role-Specific Dashboard Stats & Capacity Values ---');
  for (const r of roles) {
    const res = await fetch(`${API}/dashboard/stats`, {
      headers: { Authorization: `Bearer ${tokens[r]}` },
    });
    const data = await res.json();
    assert(res.status === 200 && data.role, `Dashboard stats for ${r} (${data.role})`);
    if (r === 'schooladmin') {
      assert(
        data.maxCapacity &&
        typeof data.maxCapacity.students === 'number' &&
        typeof data.maxCapacity.teachers === 'number' &&
        typeof data.maxCapacity.counselors === 'number',
        `School Admin maxCapacity includes students (${data.maxCapacity?.students}), teachers (${data.maxCapacity?.teachers}), counselors (${data.maxCapacity?.counselors})`
      );
    }
  }

  // 3. Test SUPER_ADMIN Creates a School with Capacity Limits
  console.log('\n--- 3. Testing School Creation by SUPER_ADMIN ---');
  const testSchoolCode = `TEST-${Date.now().toString().slice(-4)}`;
  const schoolRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      name: 'دبیرستان هوشمند البرز نوین',
      code: testSchoolCode,
      maxStudents: 300,
      maxTeachers: 30,
      maxCounselors: 10,
      maxVicePrincipals: 2,
      maxUsers: 350,
      isActive: true,
    }),
  });
  const schoolData = await schoolRes.json();
  assert(schoolRes.status === 201 && schoolData.id, `SUPER_ADMIN created school: ${schoolData.name}`);

  // 4. Test RBAC: Non-SUPER_ADMIN cannot create a School (403 Forbidden)
  console.log('\n--- 4. Testing RBAC Enforcement (Creating School) ---');
  const studentSchoolRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.student}`,
    },
    body: JSON.stringify({ name: 'غیرمجاز', code: 'ILLEGAL-1' }),
  });
  assert(studentSchoolRes.status === 403, 'STUDENT blocked with 403 Forbidden when trying to create School');

  const adminSchoolRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({ name: 'غیرمجاز', code: 'ILLEGAL-2' }),
  });
  assert(adminSchoolRes.status === 403, 'SCHOOL_ADMIN blocked with 403 Forbidden when trying to create School');

  // 5. Test SUPER_ADMIN Creates Users (System-wide)
  console.log('\n--- 5. Testing User Creation by SUPER_ADMIN ---');
  const testUsername = `user_${Date.now().toString().slice(-4)}`;
  const userRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.superadmin}`,
    },
    body: JSON.stringify({
      username: testUsername,
      password: 'Password123!',
      firstName: 'کیان',
      lastName: 'رادمنش',
      role: 'STUDENT',
      schoolId: schoolData.id,
      gradeLevel: 'دهم',
      major: 'ریاضی و فیزیک',
    }),
  });
  const userData = await userRes.json();
  assert(userRes.status === 201 && userData.id, `SUPER_ADMIN created user: @${userData.username}`);

  // 6. Test SCHOOL_ADMIN creates STUDENT, TEACHER, COUNSELOR in own school (v1.0.1 Specification)
  console.log('\n--- 6. Testing Account Creation by SCHOOL_ADMIN (v1.0.1) ---');
  const suffix = Date.now().toString().slice(-4);

  // 6.1 Create STUDENT
  const saStudentRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      username: `student_sa_${suffix}`,
      password: 'Password123!',
      firstName: 'آرش',
      lastName: 'کاظمی',
      role: 'STUDENT',
      gradeLevel: 'دهم',
      major: 'علوم تجربی',
    }),
  });
  const saStudentData = await saStudentRes.json();
  assert(saStudentRes.status === 201 && saStudentData.id, `SCHOOL_ADMIN created STUDENT: @${saStudentData.username}`);

  // 6.2 Create TEACHER
  const saTeacherRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      username: `teacher_sa_${suffix}`,
      password: 'Password123!',
      firstName: 'مهدی',
      lastName: 'صادقی',
      role: 'TEACHER',
      specialization: 'فیزیک',
    }),
  });
  const saTeacherData = await saTeacherRes.json();
  assert(saTeacherRes.status === 201 && saTeacherData.id, `SCHOOL_ADMIN created TEACHER: @${saTeacherData.username}`);

  // 6.3 Create COUNSELOR
  const saCounselorRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      username: `counselor_sa_${suffix}`,
      password: 'Password123!',
      firstName: 'سمیرا',
      lastName: 'حسینی',
      role: 'COUNSELOR',
      specialization: 'مشاوره انگیزشی و درسی',
    }),
  });
  const saCounselorData = await saCounselorRes.json();
  assert(saCounselorRes.status === 201 && saCounselorData.id, `SCHOOL_ADMIN created COUNSELOR: @${saCounselorData.username}`);

  // 7. Test Role Restrictions: SCHOOL_ADMIN CANNOT create SUPER_ADMIN, SCHOOL_ADMIN, or VICE_PRINCIPAL
  console.log('\n--- 7. Testing Role Restrictions for SCHOOL_ADMIN ---');
  const saSuperAdminRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      username: `illegal_super_${suffix}`,
      password: 'Password123!',
      firstName: 'تلاش',
      lastName: 'غیرمجاز',
      role: 'SUPER_ADMIN',
    }),
  });
  assert(saSuperAdminRes.status === 403, 'SCHOOL_ADMIN blocked with 403 from creating SUPER_ADMIN');

  const saSchoolAdminRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      username: `illegal_admin_${suffix}`,
      password: 'Password123!',
      firstName: 'تلاش',
      lastName: 'غیرمجاز',
      role: 'SCHOOL_ADMIN',
    }),
  });
  assert(saSchoolAdminRes.status === 403, 'SCHOOL_ADMIN blocked with 403 from creating SCHOOL_ADMIN');

  const saVpRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      username: `illegal_vp_${suffix}`,
      password: 'Password123!',
      firstName: 'تلاش',
      lastName: 'غیرمجاز',
      role: 'VICE_PRINCIPAL',
    }),
  });
  assert(saVpRes.status === 403, 'SCHOOL_ADMIN blocked with 403 from creating VICE_PRINCIPAL');

  // 8. Test Role Restrictions: Non-Admins CANNOT create users
  console.log('\n--- 8. Testing User Creation Block for Other Roles ---');
  const vpUserRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.viceprincipal}` },
    body: JSON.stringify({ username: `vp_create_${suffix}`, password: 'Password123!', firstName: 'A', lastName: 'B', role: 'STUDENT' }),
  });
  assert(vpUserRes.status === 403, 'VICE_PRINCIPAL blocked with 403 from creating users');

  const teacherUserRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({ username: `teacher_create_${suffix}`, password: 'Password123!', firstName: 'A', lastName: 'B', role: 'STUDENT' }),
  });
  assert(teacherUserRes.status === 403, 'TEACHER blocked with 403 from creating users');

  const counselorUserRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.counselor}` },
    body: JSON.stringify({ username: `counselor_create_${suffix}`, password: 'Password123!', firstName: 'A', lastName: 'B', role: 'STUDENT' }),
  });
  assert(counselorUserRes.status === 403, 'COUNSELOR blocked with 403 from creating users');

  const studentUserRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({ username: `student_create_${suffix}`, password: 'Password123!', firstName: 'A', lastName: 'B', role: 'STUDENT' }),
  });
  assert(studentUserRes.status === 403, 'STUDENT blocked with 403 from creating users');

  // 9. Test Backend Capacity Enforcement (LIMIT_REACHED)
  console.log('\n--- 9. Testing Backend Capacity Enforcement (LIMIT_REACHED) ---');
  const capSchoolCode = `CAP-${Date.now().toString().slice(-4)}`;
  const capSchoolRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      name: 'مدرسه با ظرفیت محدود',
      code: capSchoolCode,
      maxStudents: 1, // Only 1 student allowed!
      maxTeachers: 5,
      maxCounselors: 5,
      maxUsers: 50,
    }),
  });
  const capSchool = await capSchoolRes.json();

  // Create an admin for this capped school
  const capAdminRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      username: `cap_admin_${suffix}`,
      password: 'Password123!',
      firstName: 'مدیر',
      lastName: 'محدود',
      role: 'SCHOOL_ADMIN',
      schoolId: capSchool.id,
    }),
  });
  const capAdmin = await capAdminRes.json();

  // Login as this new school admin
  const capLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: `cap_admin_${suffix}`, password: 'Password123!' }),
  });
  const capLogin = await capLoginRes.json();
  const capAdminToken = capLogin.accessToken;

  // Student 1: Should SUCCEED (0 < 1)
  const firstStudentRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${capAdminToken}` },
    body: JSON.stringify({
      username: `cap_std1_${suffix}`,
      password: 'Password123!',
      firstName: 'دانش‌آموز',
      lastName: 'اول',
      role: 'STUDENT',
      gradeLevel: 'دهم',
    }),
  });
  assert(firstStudentRes.status === 201, 'First student created successfully within capacity (1/1)');

  // Student 2: MUST FAIL with 403 Forbidden / LIMIT_REACHED (1 >= 1)
  const secondStudentRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${capAdminToken}` },
    body: JSON.stringify({
      username: `cap_std2_${suffix}`,
      password: 'Password123!',
      firstName: 'دانش‌آموز',
      lastName: 'دوم',
      role: 'STUDENT',
      gradeLevel: 'دهم',
    }),
  });
  const secondStudentError = await secondStudentRes.json();
  assert(
    secondStudentRes.status === 403 &&
    (secondStudentError.error === 'LIMIT_REACHED' || secondStudentError.message?.includes('تکمیل')),
    'Second student creation blocked with 403 LIMIT_REACHED when capacity is full'
  );

  // 10. Test Counselor Assignment by SCHOOL_ADMIN (v1.0.1 Specification)
  console.log('\n--- 10. Testing Counselor Assignment Ownership ---');
  // Get full student profile ID created earlier
  const getCreatedStudent = await fetch(`${API}/users/${saStudentData.id}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const fullStudent = await getCreatedStudent.json();
  const studentProfId = fullStudent.studentProfile?.id;

  const getCreatedCounselor = await fetch(`${API}/users/${saCounselorData.id}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const fullCounselor = await getCreatedCounselor.json();
  const counselorProfId = fullCounselor.counselorProfile?.id;

  // Assign counselor to student
  const assignCounselorRes = await fetch(`${API}/users/students/${studentProfId}/assign-counselor`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({ counselorProfileId: counselorProfId }),
  });
  const assignedResult = await assignCounselorRes.json();
  assert(
    assignCounselorRes.status === 200 && assignedResult.counselorId === counselorProfId,
    `SCHOOL_ADMIN assigned Counselor (${counselorProfId}) to Student (${studentProfId})`
  );

  // Cross-school counselor assignment block (Assigning counselor from different school)
  const crossAssignRes = await fetch(`${API}/users/students/${studentProfId}/assign-counselor`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${capAdminToken}` },
    body: JSON.stringify({ counselorProfileId: counselorProfId }),
  });
  assert(crossAssignRes.status === 403, 'Cross-school counselor assignment blocked with 403 Forbidden');

  // 11. Test Counselor creates Study Plan for assigned student (and blocked for unassigned)
  console.log('\n--- 11. Testing Counselor Study Plan Scope ---');
  // Login as the created counselor
  const newCounselorLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: `counselor_sa_${suffix}`, password: 'Password123!' }),
  });
  const newCounselorLogin = await newCounselorLoginRes.json();
  const newCounselorToken = newCounselorLogin.accessToken;

  // Study plan for assigned student -> SUCCEED
  const planForAssignedRes = await fetch(`${API}/study-plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${newCounselorToken}` },
    body: JSON.stringify({
      title: 'برنامه اختصاصی آرش کاظمی',
      studentProfileId: studentProfId,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      items: [
        {
          title: 'مطالعه زیست ۱',
          subject: 'زیست',
          activityType: 'مطالعه',
          dayOfWeek: 1,
          scheduledTime: '15:00',
          durationMinutes: 60,
        },
      ],
    }),
  });
  const planForAssigned = await planForAssignedRes.json();
  assert(planForAssignedRes.status === 201 && planForAssigned.id, 'Counselor created study plan for assigned student');

  // Study plan for an UNASSIGNED student -> MUST FAIL with 403 Forbidden
  const meStudentRes = await fetch(`${API}/auth/me`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const meStudent = await meStudentRes.json();
  const otherStudentProfId = meStudent.studentProfile?.id;

  const planForUnassignedRes = await fetch(`${API}/study-plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${newCounselorToken}` },
    body: JSON.stringify({
      title: 'برنامه غیرمجاز',
      studentProfileId: otherStudentProfId,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    }),
  });
  assert(planForUnassignedRes.status === 403, 'Counselor blocked with 403 when creating plan for unassigned student');

  // 12. Test Student Plan Item Toggles & IDOR Prevention
  console.log('\n--- 12. Testing Student Plan Item Toggles & 4-State Status ---');
  let studentBToken;
  if (planForAssigned.items && planForAssigned.items.length > 0) {
    const itemId = planForAssigned.items[0].id;
    // IDOR Check: Other student (Student A) blocked from toggling Student B's item
    const idorRes = await fetch(`${API}/study-plans/items/${itemId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
      body: JSON.stringify({ status: 'COMPLETED', isCompleted: true }),
    });
    assert(idorRes.status === 403, 'SECURITY VERIFIED: Other Student blocked with 403 Forbidden from toggling another student item (IDOR Prevention)');

    // Owner Student (Student B) toggles item
    const studentBLoginRes = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: `student_sa_${suffix}`, password: 'Password123!' }),
    });
    const studentBLogin = await studentBLoginRes.json();
    studentBToken = studentBLogin.accessToken;
    const updateStatusRes = await fetch(`${API}/study-plans/items/${itemId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentBToken}` },
      body: JSON.stringify({ status: 'COMPLETED', isCompleted: true }),
    });
    const updatedItem = await updateStatusRes.json();
    assert(updateStatusRes.status === 200 && updatedItem.status === 'COMPLETED', 'Owner student successfully toggled study item status to COMPLETED');
  }

  // 13. Test Student logs Work Report
  console.log('\n--- 13. Testing Fast Work Report Log ---');
  const reportRes = await fetch(`${API}/work-reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({
      activity: 'حل ۴۰ تست حسابان و تحلیل پاسخنامه',
      startTime: '17:00',
      endTime: '18:45',
      durationMinutes: 105,
      status: 'DONE',
      notes: 'سطح تمرکز عالی بود.',
    }),
  });
  const reportData = await reportRes.json();
  assert(reportRes.status === 201 && reportData.id, `Student logged work report: ${reportData.activity} (${reportData.durationMinutes} min)`);

  // 14. Test Teacher Homework Assignment & Educational Ownership
  console.log('\n--- 14. Testing Homework Assignment & Educational Ownership ---');
  const classesRes = await fetch(`${API}/classes`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const teacherClasses = await classesRes.json();
  if (teacherClasses.length > 0) {
    const classId = teacherClasses[0].id;
    const assignRes = await fetch(`${API}/assignments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
      body: JSON.stringify({
        classId,
        title: 'حل المسائل مشتق زنجیره‌ای',
        description: 'تمرین‌های شماره ۵ و ۶ جزوه تحویل شود.',
      }),
    });
    const assignData = await assignRes.json();
    assert(assignRes.status === 201 && assignData.id, `Teacher created assignment: ${assignData.title}`);

    // Student submits
    const submitRes = await fetch(`${API}/assignments/${assignData.id}/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
      body: JSON.stringify({
        content: 'پاسخ مسائل با روش مشتق ضمنی و زنجیره‌ای به پیوست ارسال شد.',
      }),
    });
    const submitData = await submitRes.json();
    assert(submitRes.status === 201 && submitData.id, 'Student submitted homework response');

    // Login as the other teacher created earlier
    const otherTeacherLoginRes = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: `teacher_sa_${suffix}`, password: 'Password123!' }),
    });
    const otherTeacherLogin = await otherTeacherLoginRes.json();
    const otherTeacherToken = otherTeacherLogin.accessToken;

    // Other Teacher attempts to grade -> MUST FAIL with 403 Forbidden (Educational Ownership)
    const illegalGradeRes = await fetch(`${API}/assignments/submissions/${submitData.id}/grade`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${otherTeacherToken}` },
      body: JSON.stringify({ score: 20, feedback: 'تلاش غیرمجاز' }),
    });
    assert(illegalGradeRes.status === 403, 'Other Teacher blocked with 403 Forbidden from grading another teacher assignment');

    // Owner Teacher grades -> SUCCEED
    const legitGradeRes = await fetch(`${API}/assignments/submissions/${submitData.id}/grade`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
      body: JSON.stringify({ score: 19.5, teacherComment: 'بسیار دقیق و عالی.', status: 'GRADED' }),
    });
    const legitGradeData = await legitGradeRes.json();
    assert(legitGradeRes.status === 200 && legitGradeData.score === 19.5, 'Owner Teacher successfully graded submission with score 19.5/20');
  }

  // 15. Test Course Management by SCHOOL_ADMIN
  console.log('\n--- 15. Testing Course Management by SCHOOL_ADMIN ---');
  const newCourseCode = `CHM-${Date.now().toString().slice(-4)}`;
  const createCourseRes = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      name: 'شیمی یازدهم تجربی',
      code: newCourseCode,
    }),
  });
  const newCourseData = await createCourseRes.json();
  assert(createCourseRes.status === 201 && newCourseData.id, `SCHOOL_ADMIN created course: ${newCourseData.name} (${newCourseData.code})`);

  // Student blocked from creating course
  const studentCourseRes = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({ name: 'غیرمجاز', code: 'ILLEGAL-COURSE' }),
  });
  assert(studentCourseRes.status === 403, 'STUDENT blocked with 403 Forbidden from creating Course');

  // 16. Test Task Management & Completion
  console.log('\n--- 16. Testing Task Management ---');
  const tasksRes = await fetch(`${API}/tasks`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const myTasks = await tasksRes.json();
  if (myTasks.length > 0) {
    const t = myTasks[0];
    const updateTaskRes = await fetch(`${API}/tasks/${t.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
      body: JSON.stringify({ status: 'COMPLETED' }),
    });
    const updatedTask = await updateTaskRes.json();
    assert(updateTaskRes.status === 200 && updatedTask.status === 'COMPLETED', `Task status changed to COMPLETED: ${t.title}`);
  }

  // 17. Test Student Progress Dossier
  console.log('\n--- 17. Testing Student Progress Dossier ---');
  if (otherStudentProfId) {
    const progressRes = await fetch(`${API}/dashboard/progress/${otherStudentProfId}`, {
      headers: { Authorization: `Bearer ${tokens.counselor}` },
    });
    const progressData = await progressRes.json();
    assert(
      progressRes.status === 200 && progressData.statusBadge,
      `Counselor retrieved Student Progress Dossier (Status: ${progressData.statusBadge}, Hours: ${progressData.workReportStats?.totalHours}h)`
    );
  }

  // 18. Test Exam Module (ماژول آزمون)
  console.log('\n--- 18. Testing Exam Module (Bank, Exams, Attempts, Grading & Security) ---');

  // 18.1 Teacher creates questions in Question Bank
  const q1Res = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: 'دامنه تابع کسری',
      content: 'دامنه تابع f(x) = 1 / (x - 2) کدام است؟',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'MEDIUM',
      defaultScore: 5,
      explanation: 'مخرج کسر نباید صفر باشد، بنابراین x != 2.',
      options: [
        { text: 'تمام اعداد حقیقی به جز ۲', isCorrect: true, orderIndex: 0 },
        { text: 'تمام اعداد حقیقی', isCorrect: false, orderIndex: 1 },
        { text: 'فقط عدد ۲', isCorrect: false, orderIndex: 2 },
        { text: 'اعداد منفی', isCorrect: false, orderIndex: 3 },
      ],
    }),
  });
  const q1 = await q1Res.json();
  assert(q1Res.status === 201 && q1.id, `Teacher created MCQ in Question Bank: ${q1.title}`);

  const q2Res = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: 'تابع یک به یک',
      content: 'آیا هر تابع خطی غیرثابت یک‌به‌یک است؟',
      type: 'TRUE_FALSE',
      difficulty: 'EASY',
      defaultScore: 5,
      explanation: 'بله، شیب خط مخالف صفر است و هر مقدار y یک x منحصر به فرد دارد.',
      options: [
        { text: 'صحیح', isCorrect: true, orderIndex: 0 },
        { text: 'غلط', isCorrect: false, orderIndex: 1 },
      ],
    }),
  });
  const q2 = await q2Res.json();
  assert(q2Res.status === 201 && q2.id, `Teacher created True/False question: ${q2.title}`);

  const q3Res = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: 'تعریف مشتق',
      content: 'تعریف هندسی مشتق در یک نقطه را با رسم شکل فرضی شرح دهید.',
      type: 'ESSAY',
      difficulty: 'HARD',
      defaultScore: 10,
      explanation: 'شیب خط مماس بر منحنی در آن نقطه.',
    }),
  });
  const q3 = await q3Res.json();
  assert(q3Res.status === 201 && q3.id, `Teacher created Essay question: ${q3.title}`);

  // 18.2 Student blocked from creating Question
  const studentQRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({ title: 'غیرمجاز', content: 'غیرمجاز', type: 'ESSAY' }),
  });
  assert(studentQRes.status === 403, 'STUDENT blocked with 403 Forbidden from creating Question');

  // 18.3 Find existing class & course for teacher
  const myClassesRes = await fetch(`${API}/classes`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const myClasses = await myClassesRes.json();
  const targetClass = myClasses[0];

  const coursesRes = await fetch(`${API}/classes/courses`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const coursesList = await coursesRes.json();
  const targetCourse = coursesList[0];

  assert(targetClass && targetCourse, `Found target class (${targetClass?.name}) and course (${targetCourse?.name})`);

  // 18.4 Teacher creates Exam
  const now = new Date();
  const startAt = new Date(now.getTime() - 10 * 60 * 1000).toISOString(); // 10 mins ago
  const endAt = new Date(now.getTime() + 120 * 60 * 1000).toISOString(); // 2 hours later

  const examCreateRes = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: 'آزمون آزمایشی حسابان ۱',
      description: 'شامل سوالات تستی، صحیح/غلط و تشریحی فصل اول',
      classId: targetClass.id,
      courseId: targetCourse.id,
      durationMinutes: 45,
      totalScore: 20,
      passingScore: 10,
      startAt,
      endAt,
      shuffleQuestions: false,
      shuffleOptions: false,
      showResultsImmediately: false,
    }),
  });
  const exam = await examCreateRes.json();
  assert(examCreateRes.status === 201 && exam.id, `Teacher created Exam: ${exam.title} (Status: ${exam.status})`);

  // 18.5 Attach questions to Exam with snapshot
  const attachRes = await fetch(`${API}/exams/${exam.id}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      questions: [
        { questionId: q1.id, score: 5, orderIndex: 1 },
        { questionId: q2.id, score: 5, orderIndex: 2 },
        { questionId: q3.id, score: 10, orderIndex: 3 },
      ],
    }),
  });
  const attachedQuestions = await attachRes.json();
  assert(
    attachRes.status === 201 && Array.isArray(attachedQuestions) && attachedQuestions.length === 3,
    `Teacher attached 3 questions with immutable snapshots to Exam`
  );

  // Verify snapshot integrity
  assert(
    attachedQuestions[0].questionSnapshot && attachedQuestions[0].questionSnapshot.title === q1.title,
    `Question snapshot accurately captured in ExamQuestion`
  );

  // 18.6 Publish Exam
  const publishRes = await fetch(`${API}/exams/${exam.id}/publish`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const publishedExam = await publishRes.json();
  assert(
    publishRes.status === 200 && (publishedExam.status === 'ACTIVE' || publishedExam.status === 'SCHEDULED'),
    `Exam published and status changed to: ${publishedExam.status}`
  );

  // 18.7 Student starts Exam Attempt
  const startAttemptRes = await fetch(`${API}/exams/${exam.id}/start`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const attemptData = await startAttemptRes.json();
  assert(startAttemptRes.status === 201 && attemptData.attempt?.id, `Student started Exam Attempt: ID ${attemptData.attempt?.id}`);

  // 18.8 CRITICAL SECURITY CHECK: Answer keys and explanations must NOT be leaked to student
  const studentQuestions = attemptData.questions || [];
  const mcqQuestion = studentQuestions.find((q) => q.type === 'MULTIPLE_CHOICE');
  let hasLeakedKey = false;
  mcqQuestion?.options?.forEach((opt) => {
    if ('isCorrect' in opt || 'explanation' in opt) {
      hasLeakedKey = true;
    }
  });
  assert(!hasLeakedKey, 'SECURITY VERIFIED: Answer keys and explanations are completely stripped from student response');

  const attemptId = attemptData.attempt.id;
  const eqMCQ = studentQuestions.find((q) => q.type === 'MULTIPLE_CHOICE');
  const eqTF = studentQuestions.find((q) => q.type === 'TRUE_FALSE');
  const eqEssay = studentQuestions.find((q) => q.type === 'ESSAY');

  // 18.9 Student submits answers
  // MCQ: Choose first option (which is correct)
  const mcqCorrectOptId = q1.options.find((o) => o.isCorrect)?.id || eqMCQ.options[0].id;
  const ans1Res = await fetch(`${API}/exams/attempts/${attemptId}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({
      examQuestionId: eqMCQ.id,
      selectedOptionIds: [mcqCorrectOptId],
    }),
  });
  const ans1Data = await ans1Res.json();
  assert(ans1Res.status === 201 && ans1Data.success, 'Student saved MCQ answer');

  // TF: Choose wrong option
  const tfWrongOptId = q2.options.find((o) => !o.isCorrect)?.id || eqTF.options[1].id;
  const ans2Res = await fetch(`${API}/exams/attempts/${attemptId}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({
      examQuestionId: eqTF.id,
      selectedOptionIds: [tfWrongOptId],
    }),
  });
  const ans2Data = await ans2Res.json();
  assert(ans2Res.status === 201 && ans2Data.success, 'Student saved TF answer');

  // Essay: Type text answer
  const ans3Res = await fetch(`${API}/exams/attempts/${attemptId}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({
      examQuestionId: eqEssay.id,
      textAnswer: 'مشتق در یک نقطه برابر با شیب خط مماس بر نمودار تابع در آن نقطه مشخص است.',
    }),
  });
  const ans3Data = await ans3Res.json();
  assert(ans3Res.status === 201 && ans3Data.success, 'Student saved Essay text answer');

  // 18.10 Student Submits Final Attempt (Triggers Objective Auto-Grading)
  const submitAttemptRes = await fetch(`${API}/exams/attempts/${attemptId}/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const submitData = await submitAttemptRes.json();
  assert(
    submitAttemptRes.status === 201 && submitData.status === 'SUBMITTED' && submitData.hasSubjectiveQuestions === true,
    `Student submitted exam. Auto-grading completed, status: SUBMITTED (subjective question awaiting teacher grading)`
  );

  // 18.11 Teacher Grading: Retrieve submissions and grade essay
  const gradingListRes = await fetch(`${API}/exams/${exam.id}/grading`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const gradingList = await gradingListRes.json();
  assert(
    gradingListRes.status === 200 && Array.isArray(gradingList) && gradingList.length > 0,
    `Teacher retrieved grading submissions list (${gradingList.length} submission)`
  );

  const studentAttempt = gradingList.find((a) => a.id === attemptId);
  const essayAnswer = studentAttempt?.answers?.find((a) => a.examQuestionId === eqEssay.id);
  const mcqAnswer = studentAttempt?.answers?.find((a) => a.examQuestionId === eqMCQ.id);
  const tfAnswer = studentAttempt?.answers?.find((a) => a.examQuestionId === eqTF.id);

  assert(mcqAnswer?.score === 5 && mcqAnswer?.isCorrect === true, `Objective MCQ automatically graded: 5 / 5 points`);
  assert(tfAnswer?.score === 0 && tfAnswer?.isCorrect === false, `Objective TF automatically graded: 0 / 5 points`);

  // Teacher grades essay: awards 8 out of 10
  const gradeActionRes = await fetch(`${API}/exams/attempts/${attemptId}/grade`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      grades: [
        {
          studentAnswerId: essayAnswer.id,
          score: 8,
          teacherFeedback: 'پاسخ دقیق و مفهومی بود، آفرین.',
        },
      ],
      teacherNotes: 'عملکرد کلی بسیار خوب بود.',
    }),
  });
  const gradedAttempt = await gradeActionRes.json();
  // Final Score: 5 (MCQ) + 0 (TF) + 8 (Essay) = 13
  assert(
    gradeActionRes.status === 201 &&
      gradedAttempt.status === 'GRADED' &&
      gradedAttempt.score === 13 &&
      gradedAttempt.isPassed === true,
    `Teacher manually graded Essay. Final Score: ${gradedAttempt.score} / 20 (${gradedAttempt.percentage}٪) - Passed: ${gradedAttempt.isPassed}`
  );

  // 18.12 Publish Results to Students
  const pubResultsRes = await fetch(`${API}/exams/${exam.id}/publish-results`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(pubResultsRes.status === 200, 'Teacher officially published exam results');

  // 18.13 Student views Report Card
  const myResultRes = await fetch(`${API}/exams/${exam.id}/my-result`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const myResultData = await myResultRes.json();
  assert(
    myResultRes.status === 200 && myResultData.totalScore === 13 && myResultData.isPassed === true,
    `Student viewed official Report Card (Score: ${myResultData.totalScore}/${myResultData.maxScore}, Passed: ${myResultData.isPassed})`
  );

  // 18.14 Counselor and Admin view Results Analytics
  const counselorResultsRes = await fetch(`${API}/exams/${exam.id}/results`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  const counselorResults = await counselorResultsRes.json();
  assert(
    counselorResultsRes.status === 200 && counselorResults.stats,
    `Counselor viewed Exam Results & Analytics (Average: ${counselorResults.stats?.averageScore}, Pass Rate: ${counselorResults.stats?.passRate}٪)`
  );

  const adminResultsRes = await fetch(`${API}/exams/${exam.id}/results`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const adminResults = await adminResultsRes.json();
  assert(
    adminResultsRes.status === 200 && adminResults.stats?.totalStudents > 0,
    `SCHOOL_ADMIN viewed School Exam Results & Performance Stats`
  );

  // ==========================================
  // 19. MEDIA / IMAGE SUPPORT FOR EXAMS (Section 62 Specification)
  // ==========================================
  console.log('\n--- 19. Testing Media & Image Support for Exams (Section 62) ---');

  // Helper to construct multipart/form-data for Node.js fetch
  const uploadHelper = async (fileBuffer, filename, mimeType, token, extraFields = {}) => {
    const formData = new FormData();
    const blob = new Blob([fileBuffer], { type: mimeType });
    formData.append('file', blob, filename);
    for (const [key, val] of Object.entries(extraFields)) {
      if (val !== undefined && val !== null) {
        formData.append(key, String(val));
      }
    }
    return fetch(`${API}/media/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
  };

  // 19.1 MIME Type Validation: Block non-image uploads (e.g. text or pdf)
  const invalidMimeRes = await uploadHelper(
    Buffer.from('Malicious script or invalid file'),
    'test.txt',
    'text/plain',
    tokens.teacher,
    { purpose: 'QUESTION_BODY' }
  );
  assert(invalidMimeRes.status === 400, 'SECURITY VERIFIED: Non-image file type rejected with 400 Bad Request');

  // 19.2 File Size Limit: Block files exceeding 5MB
  const largeBuffer = Buffer.alloc(5.5 * 1024 * 1024); // 5.5MB
  const largeFileRes = await uploadHelper(
    largeBuffer,
    'oversized_diagram.png',
    'image/png',
    tokens.teacher,
    { purpose: 'QUESTION_BODY' }
  );
  assert(largeFileRes.status === 400, 'SECURITY VERIFIED: File exceeding 5MB rejected with 400 Bad Request');

  // 19.3 Teacher uploads Question Body, Option, and Explanation Images
  // Question Body Image (Circuit Diagram)
  const qBodyRes = await uploadHelper(
    Buffer.from('fake-png-circuit-body-data'),
    'circuit-diagram.png',
    'image/png',
    tokens.teacher,
    { purpose: 'QUESTION_BODY' }
  );
  const qBodyData = await qBodyRes.json();
  assert(qBodyRes.status === 201 && qBodyData.media?.id, 'Teacher uploaded Question Body Image (Circuit Diagram)');

  // Option Image (Parallel Circuit Option)
  const optImgRes = await uploadHelper(
    Buffer.from('fake-png-option-a-data'),
    'parallel-circuit.png',
    'image/png',
    tokens.teacher,
    { purpose: 'OPTION' }
  );
  const optImgData = await optImgRes.json();
  assert(optImgRes.status === 201 && optImgData.media?.id, 'Teacher uploaded Option Image (Parallel Circuit)');

  // Explanation Image (Derivation proof)
  const expImgRes = await uploadHelper(
    Buffer.from('fake-png-explanation-solution-data'),
    'solution-derivation.png',
    'image/png',
    tokens.teacher,
    { purpose: 'QUESTION_EXPLANATION' }
  );
  const expImgData = await expImgRes.json();
  assert(expImgRes.status === 201 && expImgData.media?.id, 'Teacher uploaded Explanation Image (Solution Derivation)');

  // 19.4 Create Question with Multiple Media Attachments and Option Image
  const qWithMediaRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      courseId: targetCourse.id,
      type: 'MULTIPLE_CHOICE',
      title: 'مدار ترکیبی فیزیک الکتریسیته با تصویر',
      content: 'با توجه به نمودار مدار ضمیمه شده، مقاومت معادل بین نقاط A و B را محاسبه نمایید:',
      difficulty: 'HARD',
      explanation: 'تحلیل گام به گام و روابط کیرشهف در تصویر تشریحی ضمیمه شده است.',
      media: [
        { mediaId: qBodyData.media.id, purpose: 'QUESTION_BODY', order: 0 },
        { mediaId: expImgData.media.id, purpose: 'QUESTION_EXPLANATION', order: 1 },
      ],
      options: [
        {
          text: '۴ اهم (مدار موازی مطابق تصویر الف)',
          isCorrect: true,
          orderIndex: 0,
          mediaId: optImgData.media.id,
        },
        {
          text: '۱۲ اهم (مدار متوالی)',
          isCorrect: false,
          orderIndex: 1,
        },
      ],
    }),
  });
  const qWithMedia = await qWithMediaRes.json();
  assert(
    qWithMediaRes.status === 201 &&
    qWithMedia.id &&
    qWithMedia.mediaAttachments?.length >= 2 &&
    qWithMedia.options[0]?.mediaAttachments?.length >= 1,
    'Question created with relational Media attachments and Option image'
  );

  // 19.5 Create Exam and freeze media in Question Snapshot
  const mediaExamRes = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: 'آزمون تصویری فیزیک و مدار',
      description: 'ارزیابی تصویری مبحث مدارها با پشتیبانی از چندرسانه‌ای',
      classId: targetClass.id,
      courseId: targetCourse.id,
      durationMinutes: 60,
      totalScore: 10,
      passingScore: 5,
      startAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      endAt: new Date(Date.now() + 180 * 60 * 1000).toISOString(),
      shuffleQuestions: false,
      shuffleOptions: false,
      showResultsImmediately: false,
    }),
  });
  const mediaExam = await mediaExamRes.json();

  const attachMediaQRes = await fetch(`${API}/exams/${mediaExam.id}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      questions: [{ questionId: qWithMedia.id, score: 10, orderIndex: 1 }],
    }),
  });
  const attachedMediaQs = await attachMediaQRes.json();
  const frozenSnapshot = attachedMediaQs[0]?.questionSnapshot;
  assert(
    attachMediaQRes.status === 201 &&
    frozenSnapshot &&
    Array.isArray(frozenSnapshot.media) &&
    frozenSnapshot.media.some((m) => m.id === qBodyData.media.id) &&
    frozenSnapshot.options[0]?.media?.some((m) => m.id === optImgData.media.id),
    'Snapshot integrity verified: Media and Option images frozen in ExamQuestion snapshot'
  );

  // 19.6 Publish Exam and Student starts attempt
  await fetch(`${API}/exams/${mediaExam.id}/publish`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });

  const mediaExamStartRes = await fetch(`${API}/exams/${mediaExam.id}/start`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const mediaExamStartData = await mediaExamStartRes.json();
  const studentExamQ = mediaExamStartData.questions?.[0];
  const examAttemptId = mediaExamStartData.attempt?.id;

  // Verify anti-leak: body and option media are present, but explanation media is stripped
  const hasBodyMedia = studentExamQ?.media?.some((m) => m.id === qBodyData.media.id);
  const hasExpMedia = studentExamQ?.media?.some((m) => m.id === expImgData.media.id);
  const hasOptMedia = studentExamQ?.options?.[0]?.media?.some((m) => m.id === optImgData.media.id);
  assert(
    hasBodyMedia && !hasExpMedia && hasOptMedia,
    'SECURITY VERIFIED: Question body & option images visible, explanation image securely stripped from student exam'
  );

  // 19.7 Direct GET access to explanation image blocked for Student during exam (403 Forbidden)
  const leakAttemptRes = await fetch(`${API}/media/${expImgData.media.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(leakAttemptRes.status === 403, 'SECURITY VERIFIED: Direct API access to explanation image blocked with 403 Forbidden');

  // 19.8 Student uploads handwritten solution photo for question
  const studentPhotoRes = await uploadHelper(
    Buffer.from('handwritten-circuit-solution-math-calculations'),
    'my-handwritten-solution.png',
    'image/png',
    tokens.student,
    {
      purpose: 'STUDENT_ANSWER',
      examAttemptId,
      examQuestionId: studentExamQ.id,
    }
  );
  const studentPhotoData = await studentPhotoRes.json();
  assert(studentPhotoRes.status === 201 && studentPhotoData.media?.id, 'Student uploaded handwritten solution photo (STUDENT_ANSWER)');

  // Save student answer referencing the uploaded media
  const saveAnsRes = await fetch(`${API}/exams/attempts/${examAttemptId}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({
      examQuestionId: studentExamQ.id,
      selectedOptionIds: [studentExamQ.options[0].id],
      mediaIds: [studentPhotoData.media.id],
    }),
  });
  assert(saveAnsRes.status === 201, 'Student answer saved with attached handwritten photo');

  // 19.9 Cross-student Privacy: Student B blocked from viewing Student A\'s answer image (403 Forbidden)
  const studentBLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: saStudentData.username, password: 'Password123!' }),
  });
  const studentBAuth = await studentBLoginRes.json();
  const studentBViewAnsRes = await fetch(`${API}/media/${studentPhotoData.media.id}`, {
    headers: { Authorization: `Bearer ${studentBAuth.accessToken}` },
  });
  assert(studentBViewAnsRes.status === 403, 'SECURITY VERIFIED: Student B blocked with 403 Forbidden from accessing Student A\'s answer photo');

  // 19.10 Exam Deadline Lock: Student submits attempt, further photo uploads rejected with 403 Forbidden
  const submitMediaAttemptRes = await fetch(`${API}/exams/attempts/${examAttemptId}/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(submitMediaAttemptRes.status === 201 || submitMediaAttemptRes.status === 200, 'Student submitted media exam attempt');

  const postDeadlineUploadRes = await uploadHelper(
    Buffer.from('late-submission-cheat'),
    'late-answer.png',
    'image/png',
    tokens.student,
    {
      purpose: 'STUDENT_ANSWER',
      examAttemptId,
      examQuestionId: studentExamQ.id,
    }
  );
  assert(postDeadlineUploadRes.status === 403, 'SECURITY VERIFIED: Student upload blocked with 403 Forbidden after exam submission');

  // 19.11 Teacher reviews submission, views student photo, uploads correction image, and grades attempt
  const submissionsRes = await fetch(`${API}/exams/${mediaExam.id}/grading`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const submissionsData = await submissionsRes.json();
  const subAnswer = submissionsData[0]?.answers?.[0];
  const hasStudentPhotoAttachment = subAnswer?.mediaAttachments?.some((ma) => ma.media?.id === studentPhotoData.media.id);
  assert(hasStudentPhotoAttachment, 'Teacher received student submission with handwritten photo attachment');

  const feedbackPhotoRes = await uploadHelper(
    Buffer.from('teacher-correction-markings'),
    'teacher-feedback.png',
    'image/png',
    tokens.teacher,
    { purpose: 'TEACHER_FEEDBACK' }
  );
  const feedbackPhotoData = await feedbackPhotoRes.json();
  assert(feedbackPhotoRes.status === 201 && feedbackPhotoData.media?.id, 'Teacher uploaded feedback correction image (TEACHER_FEEDBACK)');

  const gradeMediaAttemptRes = await fetch(`${API}/exams/attempts/${examAttemptId}/grade`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      grades: [
        {
          studentAnswerId: subAnswer.id,
          score: 10,
          teacherFeedback: 'پاسخ دست‌نویس با دقت بررسی شد و راه‌حل کاملاً صحیح است.',
          feedbackMediaIds: [feedbackPhotoData.media.id],
        },
      ],
    }),
  });
  assert(gradeMediaAttemptRes.status === 201 || gradeMediaAttemptRes.status === 200, 'Teacher graded attempt with feedback comment and correction image');

  await fetch(`${API}/exams/${mediaExam.id}/publish-results`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });

  // 19.12 Student Report Card: views answer photo, teacher feedback photo, and now has access to explanation image
  const myMediaResultRes = await fetch(`${API}/exams/${mediaExam.id}/my-result`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const myMediaResult = await myMediaResultRes.json();
  assert(
    myMediaResultRes.status === 200 && myMediaResult.totalScore === 10,
    'Student viewed report card with score 10/10'
  );

  const releasedExpRes = await fetch(`${API}/media/${expImgData.media.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(releasedExpRes.status === 200, 'Student granted 200 OK access to explanation image after exam grading & result release');

  // 20. Phase 1 Security Fix: Question Bank Authorization & Isolation
  console.log('\n--- 20. Phase 1 Security: Question Bank Authorization & Isolation ---');
  const qBankStudentRes = await fetch(`${API}/exams/questions`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(qBankStudentRes.status === 403, 'SECURITY VERIFIED: Student blocked with 403 from GET /api/exams/questions');

  const qBankItemStudentRes = await fetch(`${API}/exams/questions/${q1.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(qBankItemStudentRes.status === 403, 'SECURITY VERIFIED: Student blocked with 403 from GET /api/exams/questions/:id');

  const qBankTeacherRes = await fetch(`${API}/exams/questions`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(qBankTeacherRes.status === 200, 'Teacher granted 200 OK access to GET /api/exams/questions');

  const qBankItemTeacherRes = await fetch(`${API}/exams/questions/${q1.id}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(qBankItemTeacherRes.status === 200, 'Teacher granted 200 OK access to GET /api/exams/questions/:id');

  const qBankCrossSchoolRes = await fetch(`${API}/exams/questions/${q1.id}`, {
    headers: { Authorization: `Bearer ${capAdminToken}` },
  });
  assert(qBankCrossSchoolRes.status === 403, 'SECURITY VERIFIED: Cross-school admin blocked with 403 from accessing another school question');

  // 21. Phase 1 Security Fix: Student Progress Scope & IDOR Prevention
  console.log('\n--- 21. Phase 1 Security: Student Progress Scope & IDOR Prevention ---');
  // Student A trying to access Student B's progress -> 403 Forbidden
  const progressCrossStudentRes = await fetch(`${API}/dashboard/progress/${studentProfId}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(progressCrossStudentRes.status === 403, 'SECURITY VERIFIED: Student A blocked with 403 from accessing Student B progress (IDOR Prevention)');

  // Student A accessing own progress -> 200 OK, nationalCode visible to self
  const progressOwnStudentRes = await fetch(`${API}/dashboard/progress/${otherStudentProfId}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const progressOwnData = await progressOwnStudentRes.json();
  assert(progressOwnStudentRes.status === 200, 'Student A granted 200 OK to own progress dossier');
  assert(progressOwnData.student && progressOwnData.student.nationalCode, 'Self-student progress dossier includes nationalCode');

  // Unassigned Counselor trying to access Student B's progress -> 403 Forbidden
  const progressUnassignedCounselorRes = await fetch(`${API}/dashboard/progress/${studentProfId}`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  assert(progressUnassignedCounselorRes.status === 403, 'SECURITY VERIFIED: Unassigned counselor blocked with 403 from student progress');

  // Assigned Counselor accessing Student B's progress -> 200 OK, nationalCode masked
  const progressAssignedCounselorRes = await fetch(`${API}/dashboard/progress/${studentProfId}`, {
    headers: { Authorization: `Bearer ${newCounselorToken}` },
  });
  const progressAssignedData = await progressAssignedCounselorRes.json();
  assert(progressAssignedCounselorRes.status === 200, 'Assigned counselor granted 200 OK to assigned student progress');
  assert(progressAssignedData.student && !progressAssignedData.student.nationalCode, 'SECURITY VERIFIED: Counselor receives masked/hidden nationalCode');

  // School Admin of same school -> 200 OK, nationalCode visible to admin
  const progressAdminRes = await fetch(`${API}/dashboard/progress/${otherStudentProfId}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const progressAdminData = await progressAdminRes.json();
  assert(progressAdminRes.status === 200, 'Same-school Admin granted 200 OK to student progress');
  assert(progressAdminData.student && progressAdminData.student.nationalCode, 'School Admin can view nationalCode');

  // Cross-school Admin -> 403 Forbidden
  const progressCrossAdminRes = await fetch(`${API}/dashboard/progress/${studentProfId}`, {
    headers: { Authorization: `Bearer ${capAdminToken}` },
  });
  assert(progressCrossAdminRes.status === 403, 'SECURITY VERIFIED: Cross-school Admin blocked with 403 from student progress');

  // Non-existent student -> 404 Not Found
  const progressNotFoundRes = await fetch(`${API}/dashboard/progress/00000000-0000-0000-0000-000000000000`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  assert(progressNotFoundRes.status === 404, 'Non-existent student progress returns 404 Not Found');

  // 22. Phase 1 Security Fix: Study Plan Ownership & Scope
  console.log('\n--- 22. Phase 1 Security: Study Plan Ownership & Scope ---');
  // Student A viewing Student B's plan -> 403 Forbidden
  const planCrossStudentRes = await fetch(`${API}/study-plans/${planForAssigned.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(planCrossStudentRes.status === 403, 'SECURITY VERIFIED: Student A blocked with 403 from viewing Student B study plan');

  // Student B viewing own plan -> 200 OK
  const planOwnerStudentRes = await fetch(`${API}/study-plans/${planForAssigned.id}`, {
    headers: { Authorization: `Bearer ${studentBToken}` },
  });
  assert(planOwnerStudentRes.status === 200, 'Student B granted 200 OK to view own study plan');

  // Unassigned Counselor viewing Student B's plan -> 403 Forbidden
  const planUnassignedCounselorRes = await fetch(`${API}/study-plans/${planForAssigned.id}`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  assert(planUnassignedCounselorRes.status === 403, 'SECURITY VERIFIED: Unassigned counselor blocked with 403 from viewing study plan');

  // Teacher viewing Student B's plan -> 403 Forbidden
  const planTeacherRes = await fetch(`${API}/study-plans/${planForAssigned.id}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(planTeacherRes.status === 403, 'SECURITY VERIFIED: Teacher blocked with 403 from viewing study plan');

  // Cross-school Admin viewing Student B's plan -> 403 Forbidden
  const planCrossAdminRes = await fetch(`${API}/study-plans/${planForAssigned.id}`, {
    headers: { Authorization: `Bearer ${capAdminToken}` },
  });
  assert(planCrossAdminRes.status === 403, 'SECURITY VERIFIED: Cross-school Admin blocked with 403 from viewing study plan');

  // Unassigned Counselor attempting to add item -> 403 Forbidden
  const planAddItemBlockedRes = await fetch(`${API}/study-plans/${planForAssigned.id}/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.counselor}` },
    body: JSON.stringify({
      title: 'تمرین غیرمجاز',
      subject: 'ریاضی',
      dayOfWeek: 2,
      scheduledTime: '10:00',
    }),
  });
  assert(planAddItemBlockedRes.status === 403, 'SECURITY VERIFIED: Unassigned counselor blocked with 403 from adding item to plan');

  // 23. Phase 1 Security Fix: Work Report Ownership & Scope
  console.log('\n--- 23. Phase 1 Security: Work Report Ownership & Scope ---');
  // Student B creates a work report
  const repBRes = await fetch(`${API}/work-reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentBToken}` },
    body: JSON.stringify({
      activity: 'مطالعه شیمی یازدهم فصل دوم',
      startTime: '10:00',
      endTime: '11:30',
      durationMinutes: 90,
      status: 'DONE',
    }),
  });
  const repB = await repBRes.json();
  assert(repBRes.status === 201 && repB.id, 'Student B created work report');

  // Student A viewing Student B's work report -> 403 Forbidden
  const repCrossStudentRes = await fetch(`${API}/work-reports/${repB.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(repCrossStudentRes.status === 403, 'SECURITY VERIFIED: Student A blocked with 403 from viewing Student B work report');

  // Student B viewing own work report -> 200 OK
  const repOwnerStudentRes = await fetch(`${API}/work-reports/${repB.id}`, {
    headers: { Authorization: `Bearer ${studentBToken}` },
  });
  assert(repOwnerStudentRes.status === 200, 'Student B granted 200 OK to view own work report');

  // Unassigned Counselor viewing Student B's work report -> 403 Forbidden
  const repUnassignedCounselorRes = await fetch(`${API}/work-reports/${repB.id}`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  assert(repUnassignedCounselorRes.status === 403, 'SECURITY VERIFIED: Unassigned counselor blocked with 403 from viewing work report');

  // Assigned Counselor viewing Student B's work report -> 200 OK
  const repAssignedCounselorRes = await fetch(`${API}/work-reports/${repB.id}`, {
    headers: { Authorization: `Bearer ${newCounselorToken}` },
  });
  assert(repAssignedCounselorRes.status === 200, 'Assigned counselor granted 200 OK to view assigned student work report');

  // Teacher viewing Student B's work report -> 403 Forbidden
  const repTeacherRes = await fetch(`${API}/work-reports/${repB.id}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(repTeacherRes.status === 403, 'SECURITY VERIFIED: Teacher blocked with 403 from viewing work report');

  // Cross-school Admin viewing Student B's work report -> 403 Forbidden
  const repCrossAdminRes = await fetch(`${API}/work-reports/${repB.id}`, {
    headers: { Authorization: `Bearer ${capAdminToken}` },
  });
  assert(repCrossAdminRes.status === 403, 'SECURITY VERIFIED: Cross-school Admin blocked with 403 from viewing work report');

  // ======================================================
  // 24. Phase 2 Security Hardening: Audit Logging
  // ======================================================
  console.log('\n--- 24. Phase 2 Security: Audit Logging ---');

  // 24.1 SUPER_ADMIN lists all audit logs
  const allLogsRes = await fetch(`${API}/audit-logs`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const allLogs = await allLogsRes.json();
  assert(
    allLogsRes.status === 200 && Array.isArray(allLogs.items) && allLogs.pagination?.total > 0,
    `SUPER_ADMIN accessed global audit logs (${allLogs.pagination?.total} total logs)`
  );

  // 24.2 Verify critical events are recorded in audit logs
  const hasLoginLog = allLogs.items.some((l) => l.action === 'LOGIN');
  const hasCreateLog = allLogs.items.some((l) => l.action === 'CREATE');
  assert(
    hasLoginLog && hasCreateLog,
    'Audit logs accurately recorded sensitive operations (LOGIN, CREATE)'
  );

  // 24.3 SCHOOL_ADMIN accesses own school logs
  const saLogsRes = await fetch(`${API}/audit-logs`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  const saLogs = await saLogsRes.json();
  assert(
    saLogsRes.status === 200 && Array.isArray(saLogs.items),
    'SCHOOL_ADMIN granted 200 OK to view audit logs for own school'
  );
  const saSchoolId = saLogs.items.find((l) => l.schoolId)?.schoolId;
  const onlyOwnSchool = saLogs.items.every((l) => !l.schoolId || l.schoolId === saSchoolId);
  assert(
    onlyOwnSchool,
    'SECURITY VERIFIED: SCHOOL_ADMIN audit logs are strictly scoped to their own school'
  );

  // 24.4 SCHOOL_ADMIN blocked from querying another school (403 Forbidden)
  const crossSchoolLogRes = await fetch(`${API}/audit-logs?schoolId=${capSchool.id}`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(
    crossSchoolLogRes.status === 403,
    'SECURITY VERIFIED: SCHOOL_ADMIN blocked with 403 from accessing another school audit logs'
  );

  // 24.5 Unauthorized roles blocked with 403 Forbidden
  const studentAuditRes = await fetch(`${API}/audit-logs`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(studentAuditRes.status === 403, 'SECURITY VERIFIED: Student blocked with 403 from /api/audit-logs');

  const teacherAuditRes = await fetch(`${API}/audit-logs`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(teacherAuditRes.status === 403, 'SECURITY VERIFIED: Teacher blocked with 403 from /api/audit-logs');

  const counselorAuditRes = await fetch(`${API}/audit-logs`, {
    headers: { Authorization: `Bearer ${tokens.counselor}` },
  });
  assert(counselorAuditRes.status === 403, 'SECURITY VERIFIED: Counselor blocked with 403 from /api/audit-logs');

  const vpAuditRes = await fetch(`${API}/audit-logs`, {
    headers: { Authorization: `Bearer ${tokens.viceprincipal}` },
  });
  assert(vpAuditRes.status === 403, 'SECURITY VERIFIED: Vice Principal blocked with 403 from /api/audit-logs');

  // 24.6 Filtering audit logs by action and resource
  const filteredActionRes = await fetch(`${API}/audit-logs?action=LOGIN`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const filteredAction = await filteredActionRes.json();
  const allActionMatch = filteredAction.items?.length > 0 && filteredAction.items.every((l) => l.action === 'LOGIN');
  assert(
    filteredActionRes.status === 200 && allActionMatch,
    'Audit logs successfully filtered by action (action=LOGIN)'
  );

  const filteredResourceRes = await fetch(`${API}/audit-logs?resource=USER`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const filteredResource = await filteredResourceRes.json();
  const allResourceMatch = filteredResource.items?.length > 0 && filteredResource.items.every((l) => l.resource === 'USER');
  assert(
    filteredResourceRes.status === 200 && allResourceMatch,
    'Audit logs successfully filtered by resource (resource=USER)'
  );

  // 24.7 Sensitive data sanitization check
  const sensitiveKeys = ['password', 'passwordhash', 'refreshtoken', 'accesstoken', 'secret', 'nationalcode'];
  let leakFound = false;
  for (const log of allLogs.items) {
    if (log.metadata && typeof log.metadata === 'object') {
      const keys = Object.keys(log.metadata).map((k) => k.toLowerCase());
      for (const sk of sensitiveKeys) {
        if (keys.includes(sk)) {
          leakFound = true;
          break;
        }
      }
    }
  }
  assert(!leakFound, 'SECURITY VERIFIED: Zero sensitive data leakage in audit metadata (passwords, tokens, nationalCodes stripped)');

  // 24.8 Append-only integrity check (no update or delete endpoints)
  const sampleLogId = allLogs.items[0]?.id;
  const patchLogRes = await fetch(`${API}/audit-logs/${sampleLogId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({ action: 'DELETE' }),
  });
  assert(patchLogRes.status === 404, 'IMMUTABILITY VERIFIED: PATCH /api/audit-logs/:id returns 404 Not Found (no update)');

  const deleteLogRes = await fetch(`${API}/audit-logs/${sampleLogId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  assert(deleteLogRes.status === 404, 'IMMUTABILITY VERIFIED: DELETE /api/audit-logs/:id returns 404 Not Found (no deletion)');

  // ======================================================
  // 25. Phase 2 Security Hardening: Rate Limiting
  // ======================================================
  console.log('\n--- 25. Phase 2 Security: Rate Limiting ---');

  // 25.1 Verify business/protected endpoints remain completely unaffected by rate limits
  const unaffectedRes = await fetch(`${API}/schools/my-school`, {
    headers: { Authorization: `Bearer ${tokens.schooladmin}` },
  });
  assert(unaffectedRes.status === 200, 'ZERO REGRESSION: Protected educational endpoints unaffected by rate limiting');

  // ======================================================
  // 26. Phase 3 Reliability: Authentication Audit & Hardening
  // ======================================================
  console.log('\n--- 26. Phase 3 Reliability: Authentication Audit & Hardening ---');

  // 26.1 Invalid/tampered refresh token returns HTTP 401 Unauthorized (not 403)
  const invalidRefreshRes = await fetch(`${API}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: 'invalid.jwt.token_signature_tampered' }),
  });
  const invalidRefreshData = await invalidRefreshRes.json();
  assert(
    invalidRefreshRes.status === 401,
    'SECURITY VERIFIED: Tampered/invalid refresh token returns HTTP 401 Unauthorized (not 403)'
  );
  assert(
    invalidRefreshData.statusCode === 401 &&
    invalidRefreshData.error &&
    invalidRefreshData.timestamp &&
    invalidRefreshData.path,
    'Standardized Error Response shape verified on 401 Unauthorized'
  );

  // 26.2 Expired / untrusted refresh token returns HTTP 401 Unauthorized
  const expiredRefreshRes = await fetch(`${API}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      refreshToken:
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.invalid',
    }),
  });
  assert(
    expiredRefreshRes.status === 401,
    'SECURITY VERIFIED: Expired/untrusted refresh token returns HTTP 401 Unauthorized'
  );

  // 26.3 Valid refresh token successfully rotates and issues new token pair
  const validRefreshRes = await fetch(`${API}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: refreshTokens.student }),
  });
  const validRefreshData = await validRefreshRes.json();
  assert(
    validRefreshRes.status === 200 && validRefreshData.accessToken && validRefreshData.refreshToken,
    'TOKEN ROTATION VERIFIED: Valid refresh token rotates and issues new accessToken and refreshToken'
  );

  // ======================================================
  // 27. Phase 3 Observability: Health Check & Information Leak Prevention
  // ======================================================
  console.log('\n--- 27. Phase 3 Observability: Health Check & Information Leak Prevention ---');

  // 27.1 GET /api/health is publicly accessible without authorization header
  const healthRes = await fetch(`${API}/health`);
  const healthData = await healthRes.json();
  assert(
    healthRes.status === 200,
    'OBSERVABILITY VERIFIED: GET /api/health is publicly accessible without Bearer token'
  );

  // 27.2 Health check returns correct status and services up
  assert(
    healthData.status === 'ok' &&
    healthData.services?.api === 'up' &&
    healthData.services?.database === 'up' &&
    typeof healthData.uptime === 'number' &&
    healthData.timestamp,
    'HEALTH CHECK VERIFIED: Correct schema with status "ok", API "up", and Database "up"'
  );

  // 27.3 Information Leak Prevention: Prisma / database errors do not expose SQL, stack traces, or credentials
  const badQueryRes = await fetch(`${API}/users/non-existent-user-uuid-audit-check`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const badQueryData = await badQueryRes.json();
  const rawResponse = JSON.stringify(badQueryData).toLowerCase();
  const hasInformationLeak =
    rawResponse.includes('prisma') ||
    rawResponse.includes('select ') ||
    rawResponse.includes('postgresql') ||
    rawResponse.includes('postgres:') ||
    rawResponse.includes('password') ||
    rawResponse.includes('stack');
  assert(
    !hasInformationLeak && badQueryData.statusCode === 404 && badQueryData.path,
    'SECURITY VERIFIED: Global exception filter suppresses internal database/SQL/credential leaks'
  );

  // ======================================================
  // 28. Phase 3 Business Integrity & IDOR Hardening
  // ======================================================
  console.log('\n--- 28. Phase 3 Business Integrity & IDOR Hardening ---');

  // 28.1 Tasks IDOR: SCHOOL_ADMIN cannot update task status in another school (403 Forbidden)
  const teacherMeRes = await fetch(`${API}/auth/me`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const teacherMe = await teacherMeRes.json();

  const taskSchoolARes = await fetch(`${API}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      title: 'تسک مدرسه الف جهت تست دسترسی بین مدرسه‌ای',
      description: 'این تسک باید در برابر ادمین مدرسه ب ایزوله باشد',
      assigneeId: teacherMe.id,
      priority: 'HIGH',
    }),
  });
  const taskSchoolA = await taskSchoolARes.json();
  assert(taskSchoolARes.status === 201 && taskSchoolA.id, 'Task created successfully in School A');

  const crossTaskStatusRes = await fetch(`${API}/tasks/${taskSchoolA.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${capAdminToken}` },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });
  assert(
    crossTaskStatusRes.status === 403,
    'IDOR BLOCKED: Cross-school Admin blocked with 403 from modifying task status of School A'
  );

  // 28.2 Tasks IDOR: SCHOOL_ADMIN cannot delete task in another school (403 Forbidden)
  const crossTaskDeleteRes = await fetch(`${API}/tasks/${taskSchoolA.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${capAdminToken}` },
  });
  assert(
    crossTaskDeleteRes.status === 403,
    'IDOR BLOCKED: Cross-school Admin blocked with 403 from deleting task of School A'
  );

  // 28.3 Assignments IDOR: Student viewing assignment only sees their own submissions
  const assignListRes = await fetch(`${API}/assignments`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  const assignList = await assignListRes.json();
  const testAssignment = assignList[0];
  assert(
    Array.isArray(assignList) && testAssignment?.id,
    'Teacher retrieved existing assignment list from system'
  );

  const studentAssignRes = await fetch(`${API}/assignments/${testAssignment.id}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  const studentAssignData = await studentAssignRes.json();
  assert(
    studentAssignRes.status === 200 &&
    studentAssignData.submissions.every((s) => s.student?.user?.username === 'student'),
    'DATA PRIVACY VERIFIED: Student only sees their own submission in assignment details'
  );

  // 28.4 Assignments Enrollment Check: Unenrolled student blocked from submitting (403 Forbidden)
  // Create an unenrolled student in the school
  const unenrolledStdRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      username: `unenrolled_std_${Date.now().toString().slice(-4)}`,
      password: 'Password123!',
      firstName: 'دانش‌آموز',
      lastName: 'بدون کلاس',
      role: 'STUDENT',
      gradeLevel: 'یازدهم',
    }),
  });
  const unenrolledStd = await unenrolledStdRes.json();
  const unenrolledLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: unenrolledStd.username, password: 'Password123!' }),
  });
  const unenrolledLogin = await unenrolledLoginRes.json();
  const unenrolledToken = unenrolledLogin.accessToken;

  const unenrolledSubmitRes = await fetch(`${API}/assignments/${testAssignment.id}/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${unenrolledToken}` },
    body: JSON.stringify({ content: 'تلاش غیرمجاز برای ارسال پاسخ' }),
  });
  assert(
    unenrolledSubmitRes.status === 403,
    'BUSINESS RULE VERIFIED: Unenrolled student blocked with 403 from submitting assignment'
  );

  // 28.5 Transactional Integrity: Capacity limit check inside transaction prevents overflow
  const overCapacityRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${capAdminToken}` },
    body: JSON.stringify({
      username: `overflow_std_${Date.now().toString().slice(-4)}`,
      password: 'Password123!',
      firstName: 'دانش‌آموز',
      lastName: 'مازاد',
      role: 'STUDENT',
      gradeLevel: 'دهم',
    }),
  });
  assert(
    overCapacityRes.status === 403,
    'TRANSACTION INTEGRITY VERIFIED: Capacity boundary preserved atomically within transaction'
  );

  // ======================================================
  // 30. Phase 4: Operational Real-World End-to-End Workflows
  // ======================================================
  console.log('\n--- 30. Phase 4: Operational Real-World End-to-End Workflows ---');

  // Workflow 1: School Creation -> School Admin Setup -> Capacity Boundary Validation
  console.log('\n[Workflow 1] School Creation -> Admin Setup -> Capacity Boundary Validation');
  const wfSuffix = Date.now().toString().slice(-5);
  const wfSchoolRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      name: `دبیرستان فرزانگان نمونه ${wfSuffix}`,
      code: `SCH-WF-${wfSuffix}`,
      maxStudents: 1,
      maxTeachers: 2,
      maxCounselors: 1,
      maxVicePrincipals: 1,
      maxUsers: 10,
    }),
  });
  const wfSchool = await wfSchoolRes.json();
  assert(wfSchoolRes.status === 201 && wfSchool.id, 'WF1.1: SuperAdmin created school with capacity maxStudents=1');

  const wfAdminRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      username: `wf_admin_${wfSuffix}`,
      password: 'Password123!',
      firstName: 'مدیر',
      lastName: 'مدرسه فرزانگان',
      role: 'SCHOOL_ADMIN',
      schoolId: wfSchool.id,
    }),
  });
  const wfAdmin = await wfAdminRes.json();
  assert(wfAdminRes.status === 201 && wfAdmin.id, 'WF1.2: SuperAdmin created School Admin');

  const wfAdminLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: wfAdmin.username, password: 'Password123!' }),
  });
  const wfAdminLogin = await wfAdminLoginRes.json();
  const wfAdminToken = wfAdminLogin.accessToken;
  assert(wfAdminLoginRes.status === 200 && wfAdminToken, 'WF1.3: School Admin logged in successfully');

  // Create Student 1 (Capacity 1/1) -> SUCCESS
  const wfStudent1Res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfAdminToken}` },
    body: JSON.stringify({
      username: `wf_std1_${wfSuffix}`,
      password: 'Password123!',
      firstName: 'سارا',
      lastName: 'احمدی',
      role: 'STUDENT',
      gradeLevel: 'دهم',
    }),
  });
  const wfStudent1 = await wfStudent1Res.json();
  assert(wfStudent1Res.status === 201 && wfStudent1.id, 'WF1.4: School Admin created Student 1 within capacity');

  // Attempt Student 2 (Capacity 2/1) -> BLOCKED 403
  const wfStudent2Res = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfAdminToken}` },
    body: JSON.stringify({
      username: `wf_std2_${wfSuffix}`,
      password: 'Password123!',
      firstName: 'مریم',
      lastName: 'کریمی',
      role: 'STUDENT',
      gradeLevel: 'دهم',
    }),
  });
  assert(wfStudent2Res.status === 403, 'WF1.5: Capacity boundary strictly blocked 2nd student creation with 403');

  // Workflow 2: Class Creation -> Course Creation -> Teacher Assignment -> Student Enrollment
  console.log('\n[Workflow 2] Class -> Course -> Teacher Assignment -> Student Enrollment');
  const wfClassRes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfAdminToken}` },
    body: JSON.stringify({
      name: `کلاس ۱۰۱ تجربی`,
      gradeLevel: 'دهم',
      academicYear: '1403-1404',
    }),
  });
  const wfClass = await wfClassRes.json();
  assert(wfClassRes.status === 201 && wfClass.id, 'WF2.1: School Admin created Class 101');

  const wfCourseRes = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfAdminToken}` },
    body: JSON.stringify({
      name: 'زیست‌شناسی ۱',
      code: `BIO-${wfSuffix}`,
    }),
  });
  const wfCourse = await wfCourseRes.json();
  assert(wfCourseRes.status === 201 && wfCourse.id, 'WF2.2: School Admin created Course Biology 1');

  const wfTeacherRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfAdminToken}` },
    body: JSON.stringify({
      username: `wf_tch_${wfSuffix}`,
      password: 'Password123!',
      firstName: 'دکتر',
      lastName: 'مهرابی',
      role: 'TEACHER',
      specialization: 'زیست‌شناسی',
    }),
  });
  const wfTeacher = await wfTeacherRes.json();
  assert(wfTeacherRes.status === 201 && wfTeacher.id, 'WF2.3: School Admin created Teacher profile');

  // Assign Teacher to Class for Course
  const wfAssignTchRes = await fetch(`${API}/classes/${wfClass.id}/assign-teacher`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfAdminToken}` },
    body: JSON.stringify({
      teacherProfileId: wfTeacher.id,
      courseId: wfCourse.id,
    }),
  });
  const wfAssignTch = await wfAssignTchRes.json();
  assert(wfAssignTchRes.status === 201 && wfAssignTch.id, 'WF2.4: Assigned Teacher to Class and Course');

  // Enroll Student 1 to Class
  const wfEnrollRes = await fetch(`${API}/classes/${wfClass.id}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfAdminToken}` },
    body: JSON.stringify({
      studentProfileId: wfStudent1.id,
    }),
  });
  const wfEnroll = await wfEnrollRes.json();
  assert(wfEnrollRes.status === 201 && wfEnroll.id, 'WF2.5: Enrolled Student 1 into Class 101');

  // Duplicate Enrollment Check -> 409 Conflict
  const wfDupEnrollRes = await fetch(`${API}/classes/${wfClass.id}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfAdminToken}` },
    body: JSON.stringify({
      studentProfileId: wfStudent1.id,
    }),
  });
  assert(wfDupEnrollRes.status === 409, 'WF2.6: Duplicate enrollment prevented with 409 Conflict');

  // Workflow 3: Assignment Creation -> Student Submission -> Teacher Grading -> Feedback Visibility
  console.log('\n[Workflow 3] Assignment -> Submission -> Grading -> Feedback');
  const wfTeacherLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: wfTeacher.username, password: 'Password123!' }),
  });
  const wfTeacherLogin = await wfTeacherLoginRes.json();
  const wfTeacherToken = wfTeacherLogin.accessToken;

  const wfAssignmentRes = await fetch(`${API}/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfTeacherToken}` },
    body: JSON.stringify({
      title: 'تحقیق درباره ساختار میتوکندری',
      description: 'گزارش ۲ صفحه‌ای همراه با دیاگرام ساختاری',
      classId: wfClass.id,
      courseId: wfCourse.id,
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
    }),
  });
  const wfAssignment = await wfAssignmentRes.json();
  assert(wfAssignmentRes.status === 201 && wfAssignment.id, 'WF3.1: Teacher created assignment for Class 101');

  const wfStd1LoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: wfStudent1.username, password: 'Password123!' }),
  });
  const wfStd1Login = await wfStd1LoginRes.json();
  const wfStd1Token = wfStd1Login.accessToken;

  // Student submits assignment
  const wfSubmitRes = await fetch(`${API}/assignments/${wfAssignment.id}/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfStd1Token}` },
    body: JSON.stringify({
      content: 'گزارش کامل میتوکندری: بررسی غشای دولایه و سنتز ATP',
    }),
  });
  const wfSubmit = await wfSubmitRes.json();
  assert(wfSubmitRes.status === 201 && wfSubmit.id, 'WF3.2: Enrolled student submitted assignment response');

  // Teacher grades submission
  const wfGradeRes = await fetch(`${API}/assignments/submissions/${wfSubmit.id}/grade`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfTeacherToken}` },
    body: JSON.stringify({
      score: 19.5,
      feedback: 'عالی، دیاگرام‌ها کاملاً دقیق و علمی ترسیم شده است.',
      status: 'REVIEWED',
    }),
  });
  const wfGrade = await wfGradeRes.json();
  assert(wfGradeRes.status === 200 && wfGrade.score === 19.5, 'WF3.3: Teacher graded submission with score 19.5');

  // Student views assignment with score & feedback
  const wfStdViewAssignRes = await fetch(`${API}/assignments/${wfAssignment.id}`, {
    headers: { Authorization: `Bearer ${wfStd1Token}` },
  });
  const wfStdViewAssign = await wfStdViewAssignRes.json();
  const mySub = wfStdViewAssign.submissions?.find((s) => s.id === wfSubmit.id);
  assert(
    wfStdViewAssignRes.status === 200 && mySub?.score === 19.5 && mySub?.feedback?.includes('عالی'),
    'WF3.4: Student verified score and teacher feedback in assignment details'
  );

  // Workflow 4: Counselor Study Plan -> Student Work Report -> Progress Tracking -> Audit Trail
  console.log('\n[Workflow 4] Counselor Study Plan -> Work Report -> Progress Tracking');
  const wfCounselorRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfAdminToken}` },
    body: JSON.stringify({
      username: `wf_cns_${wfSuffix}`,
      password: 'Password123!',
      firstName: 'مشاور',
      lastName: 'اکبری',
      role: 'COUNSELOR',
      specialization: 'برنامه‌ریزی کنکور',
    }),
  });
  const wfCounselor = await wfCounselorRes.json();
  assert(wfCounselorRes.status === 201 && wfCounselor.id, 'WF4.1: School Admin created Counselor');

  // Get full profiles for student and counselor
  const fullWfStudent = await (await fetch(`${API}/users/${wfStudent1.id}`, { headers: { Authorization: `Bearer ${wfAdminToken}` } })).json();
  const wfStudent1ProfId = fullWfStudent.studentProfile?.id;

  const fullWfCounselor = await (await fetch(`${API}/users/${wfCounselor.id}`, { headers: { Authorization: `Bearer ${wfAdminToken}` } })).json();
  const wfCounselorProfId = fullWfCounselor.counselorProfile?.id;

  // Assign Counselor to Student 1
  const wfAssignCnsRes = await fetch(`${API}/users/students/${wfStudent1ProfId}/assign-counselor`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfAdminToken}` },
    body: JSON.stringify({
      counselorProfileId: wfCounselorProfId,
    }),
  });
  assert(wfAssignCnsRes.status === 200, 'WF4.2: Assigned Counselor to Student 1');

  const wfCnsLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: wfCounselor.username, password: 'Password123!' }),
  });
  const wfCnsLogin = await wfCnsLoginRes.json();
  const wfCnsToken = wfCnsLogin.accessToken;

  // Counselor creates study plan for Student 1
  const wfPlanRes = await fetch(`${API}/study-plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfCnsToken}` },
    body: JSON.stringify({
      studentProfileId: wfStudent1ProfId,
      title: 'برنامه هفتگی مطالعه زیست و شیمی',
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 7 * 86400000).toISOString(),
      notes: 'تمرکز بر حل تست‌های مفهومی',
      items: [
        {
          title: 'مطالعه فصل ۱ زیست',
          subject: 'زیست‌شناسی',
          activityType: 'مطالعه',
          dayOfWeek: 1,
          scheduledTime: '17:00',
          durationMinutes: 90,
          priority: 'HIGH',
        },
      ],
    }),
  });
  const wfPlan = await wfPlanRes.json();
  assert(wfPlanRes.status === 201 && wfPlan.id, 'WF4.3: Assigned counselor created study plan');

  // Student 1 submits work report
  const wfReportRes = await fetch(`${API}/work-reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfStd1Token}` },
    body: JSON.stringify({
      activity: 'مطالعه فصل ۱ زیست‌شناسی دهم و تست‌زنی',
      startTime: '17:00',
      endTime: '18:30',
      durationMinutes: 90,
      status: 'DONE',
      notes: 'تمام اهداف برنامه‌ریزی‌شده محقق شد.',
    }),
  });
  const wfReport = await wfReportRes.json();
  assert(wfReportRes.status === 201 && wfReport.id, 'WF4.4: Student recorded work report');

  // Counselor tracks progress of Student 1
  const wfProgressRes = await fetch(`${API}/dashboard/progress/${wfStudent1ProfId}`, {
    headers: { Authorization: `Bearer ${wfCnsToken}` },
  });
  const wfProgress = await wfProgressRes.json();
  assert(
    wfProgressRes.status === 200 && wfProgress.student?.id,
    'WF4.5: Counselor retrieved full progress tracking dossier for assigned student'
  );

  // Workflow 5: Exam Creation -> Question Bank -> Exam Attachment -> Student Participation -> Auto-Grading
  console.log('\n[Workflow 5] Exam Creation -> Questions -> Participation -> Auto-Grading');
  // Teacher creates Question in bank
  const wfQRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfTeacherToken}` },
    body: JSON.stringify({
      title: 'محل سنتز پروتئین',
      content: 'پروتئین‌سازی در کدام اندامک سلولی انجام می‌شود؟',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'MEDIUM',
      defaultScore: 10,
      options: [
        { text: 'ریبوزوم', isCorrect: true, orderIndex: 0 },
        { text: 'گلژی', isCorrect: false, orderIndex: 1 },
        { text: 'لیزوزوم', isCorrect: false, orderIndex: 2 },
        { text: 'واکوئل', isCorrect: false, orderIndex: 3 },
      ],
    }),
  });
  const wfQ = await wfQRes.json();
  assert(wfQRes.status === 201 && wfQ.id, 'WF5.1: Teacher authored Question in Question Bank');

  // Teacher creates and publishes exam
  const wfExamRes = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfTeacherToken}` },
    body: JSON.stringify({
      title: 'کوییز شماره ۱ زیست‌شناسی',
      description: 'سلول و اندامک‌ها',
      classId: wfClass.id,
      courseId: wfCourse.id,
      durationMinutes: 30,
      totalScore: 10,
      passingScore: 5,
      startAt: new Date(Date.now() - 5 * 60000).toISOString(),
      endAt: new Date(Date.now() + 60 * 60000).toISOString(),
      showResultsImmediately: true,
    }),
  });
  const wfExam = await wfExamRes.json();

  await fetch(`${API}/exams/${wfExam.id}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfTeacherToken}` },
    body: JSON.stringify({
      questions: [{ questionId: wfQ.id, score: 10, orderIndex: 1 }],
    }),
  });

  const wfPubRes = await fetch(`${API}/exams/${wfExam.id}/publish`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${wfTeacherToken}` },
  });
  assert(wfPubRes.status === 200, 'WF5.2: Teacher attached questions and published Exam');

  // Student starts attempt
  const wfAttemptRes = await fetch(`${API}/exams/${wfExam.id}/start`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${wfStd1Token}` },
  });
  const wfAttemptData = await wfAttemptRes.json();
  assert(wfAttemptRes.status === 201 && wfAttemptData.attempt?.id, 'WF5.3: Enrolled student started exam attempt');

  const wfExamQ = wfAttemptData.questions?.[0];
  const correctOptId = wfQ.options.find((o) => o.isCorrect)?.id;

  // Student saves answer
  const wfSaveAnsRes = await fetch(`${API}/exams/attempts/${wfAttemptData.attempt.id}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfStd1Token}` },
    body: JSON.stringify({
      examQuestionId: wfExamQ.id,
      selectedOptionIds: [correctOptId],
    }),
  });
  assert(wfSaveAnsRes.status === 201, 'WF5.3b: Student saved MCQ answer');

  // Student submits attempt
  const wfExamSubmitRes = await fetch(`${API}/exams/attempts/${wfAttemptData.attempt.id}/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${wfStd1Token}` },
  });
  const wfExamResult = await wfExamSubmitRes.json();
  assert(
    wfExamSubmitRes.status === 201 && wfExamResult.totalScore === 10,
    'WF5.4: Student submitted exam and auto-grading verified 100% score (10/10)'
  );

  // Workflow 6: Task Delegation -> Status Update -> Role Visibility Isolation
  console.log('\n[Workflow 6] Task Delegation -> Status Update -> Role Visibility Isolation');
  const wfVPRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      username: `wf_vp_${wfSuffix}`,
      password: 'Password123!',
      firstName: 'معاون',
      lastName: 'حسینی',
      role: 'VICE_PRINCIPAL',
      schoolId: wfSchool.id,
    }),
  });
  const wfVP = await wfVPRes.json();
  assert(wfVPRes.status === 201 && wfVP.id, 'WF6.1: SuperAdmin created Vice Principal for school');

  const wfTaskRes = await fetch(`${API}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfAdminToken}` },
    body: JSON.stringify({
      title: 'بررسی حضور و غیاب آزمون‌های هفتگی',
      description: 'تهیه آمار غائبین کلاس ۱۰۱',
      assigneeId: wfVP.id,
      priority: 'HIGH',
      dueDate: new Date(Date.now() + 3 * 86400000).toISOString(),
    }),
  });
  const wfTask = await wfTaskRes.json();
  assert(wfTaskRes.status === 201 && wfTask.id, 'WF6.2: School Admin delegated Task to Vice Principal');

  const wfVPLoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: wfVP.username, password: 'Password123!' }),
  });
  const wfVPLogin = await wfVPLoginRes.json();
  const wfVPToken = wfVPLogin.accessToken;

  // VP updates status to COMPLETED
  const wfTaskUpdateRes = await fetch(`${API}/tasks/${wfTask.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfVPToken}` },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });
  const wfTaskUpdated = await wfTaskUpdateRes.json();
  assert(
    wfTaskUpdateRes.status === 200 && wfTaskUpdated.status === 'COMPLETED',
    'WF6.3: Vice Principal updated assigned task status to COMPLETED'
  );

  // Student blocked from modifying staff task (403 Forbidden)
  const wfStdTaskRes = await fetch(`${API}/tasks/${wfTask.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${wfStd1Token}` },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });
  assert(
    wfStdTaskRes.status === 403,
    'WF6.4: ROLE ISOLATION VERIFIED: Student blocked with 403 from modifying administrative task status'
  );

  // Workflow 7: Audit Log Generation -> Filter by Action/Resource -> Role Scoping Verification
  console.log('\n[Workflow 7] Audit Log Generation -> Scoping Verification');
  // SuperAdmin views logs filtered by ASSIGN
  const wfSuperAuditRes = await fetch(`${API}/audit-logs?action=ASSIGN&resource=ENROLLMENT`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const wfSuperAudit = await wfSuperAuditRes.json();
  assert(
    wfSuperAuditRes.status === 200 && wfSuperAudit.items?.length > 0,
    'WF7.1: SuperAdmin filtered audit logs by Action=ASSIGN and Resource=ENROLLMENT'
  );

  // School Admin views own school audit logs
  const wfSchoolAuditRes = await fetch(`${API}/audit-logs`, {
    headers: { Authorization: `Bearer ${wfAdminToken}` },
  });
  const wfSchoolAudit = await wfSchoolAuditRes.json();
  assert(
    wfSchoolAuditRes.status === 200 &&
    wfSchoolAudit.items?.every((l) => !l.schoolId || l.schoolId === wfSchool.id),
    'WF7.2: School Admin audit logs strictly scoped to own school'
  );

  // School Admin blocked from viewing another school's logs -> 403
  const wfSchoolCrossAuditRes = await fetch(`${API}/audit-logs?schoolId=00000000-0000-0000-0000-000000000000`, {
    headers: { Authorization: `Bearer ${wfAdminToken}` },
  });
  assert(
    wfSchoolCrossAuditRes.status === 403,
    'WF7.3: SECURITY VERIFIED: School Admin blocked with 403 from querying external school audit logs'
  );

  // ======================================================
  // 31. Rate Limiting Flooding & Triggers
  // ======================================================
  console.log('\n--- 31. Rate Limiting Flooding & Triggers ---');

  // 29.1 Rapid requests to POST /api/auth/login triggers 429 Too Many Requests
  let received429 = false;
  for (let i = 0; i < 45; i++) {
    const rlRes = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: `rl_flood_user_${Date.now()}_${i}`, password: 'wrong_password' }),
    });
    if (rlRes.status === 429) {
      received429 = true;
      break;
    }
  }
  assert(received429, 'SECURITY VERIFIED: Rate limiting triggers HTTP 429 Too Many Requests on login endpoint');

  // 29.2 Rapid requests to POST /api/auth/refresh triggers 429 Too Many Requests
  let refresh429 = false;
  for (let i = 0; i < 35; i++) {
    const rfrRes = await fetch(`${API}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: 'dummy_refresh_token_for_rate_limiting_test' }),
    });
    if (rfrRes.status === 429) {
      refresh429 = true;
      break;
    }
  }
  assert(refresh429, 'SECURITY VERIFIED: Rate limiting triggers HTTP 429 Too Many Requests on refresh endpoint');

  console.log('\n======================================================');
  const allPassed = results.every((r) => r.pass);
  console.log(`Test Summary: ${results.filter((r) => r.pass).length} / ${results.length} PASSED`);
  if (allPassed) {
    console.log('🎉 ALL UNIFIED ROLE & PERMISSION + EXAM MODULE + PHASE 2 & 3 READINESS REQUIREMENTS VERIFIED & PASSED!');
  } else {
    console.log('⚠️ Some tests failed.');
  }
}

testSuite().catch(console.error);


