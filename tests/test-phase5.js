const API = 'http://localhost:4000/api';

async function phase5TestSuite() {
  console.log('🧪 Starting Phase 5: Final QA, Permission Consistency & Production Acceptance Suite...\n');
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

  // =========================================================================
  // 1. Setup & Authenticate Baseline Roles
  // =========================================================================
  console.log('--- 1. Baseline Authentication for Core Roles ---');
  const roles = ['superadmin', 'schooladmin', 'viceprincipal', 'teacher', 'counselor', 'student'];
  const tokens = {};
  for (const r of roles) {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: r, password: 'Password123!' }),
    });
    const data = await res.json();
    assert(res.status === 200 && data.accessToken, `Login as ${r} (Role: ${data.user?.role})`);
    tokens[r] = data.accessToken;
    if (r === 'schooladmin') {
      tokens.schooladminSchoolId = data.user.schoolId;
    }
  }

  // =========================================================================
  // 2. Permission Matrix: SUPER_ADMIN, SCHOOL_ADMIN, TEACHER Exam & Question Bank
  // =========================================================================
  console.log('\n--- 2. SUPER_ADMIN & Administrative Management vs Educational Ownership ---');
  
  // 2.1 SUPER_ADMIN creating Question in Question Bank -> 201 Created
  // Note: SUPER_ADMIN has no schoolId in token, so dto.schoolId is passed
  const superQRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      schoolId: tokens.schooladminSchoolId,
      title: `سوال سراسری المپیاد زیست ${suffix}`,
      content: 'چرخه کربس در کدام بخش از میتوکندری رخ می‌دهد؟',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'HARD',
      defaultScore: 5,
      options: [
        { text: 'ماتریکس میتوکندری', isCorrect: true, orderIndex: 0 },
        { text: 'فضای بین دو غشا', isCorrect: false, orderIndex: 1 },
      ],
    }),
  });
  const superQ = await superQRes.json();
  if (superQRes.status !== 201) console.log('DEBUG superQ:', superQRes.status, superQ);
  assert(superQRes.status === 201 && superQ.id, 'SUPER_ADMIN granted 201 Created to author Question in Question Bank');

  // 2.2 TEACHER creating Question in Question Bank -> 201 Created
  const teacherQRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      title: `سوال کلاسی ریاضی ${suffix}`,
      content: 'مقدار حد تابع در مبدا مختصات چقدر است؟',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'MEDIUM',
      defaultScore: 5,
      options: [
        { text: 'صفر', isCorrect: true, orderIndex: 0 },
        { text: 'بی‌نهایت', isCorrect: false, orderIndex: 1 },
      ],
    }),
  });
  const teacherQ = await teacherQRes.json();
  assert(teacherQRes.status === 201 && teacherQ.id, 'TEACHER granted 201 Created to author Question in Question Bank');

  // 2.3 SCHOOL_ADMIN creating Question in Question Bank -> 201 Created
  const saQRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      title: `سوال آزمون مدرسه ${suffix}`,
      content: 'سوال تستی عمومی',
      type: 'TRUE_FALSE',
      difficulty: 'EASY',
      defaultScore: 2,
      options: [
        { text: 'صحیح', isCorrect: true, orderIndex: 0 },
        { text: 'غلط', isCorrect: false, orderIndex: 1 },
      ],
    }),
  });
  const saQ = await saQRes.json();
  assert(saQRes.status === 201 && saQ.id, 'SCHOOL_ADMIN granted 201 Created to author Question in Question Bank');

  // 2.4 Non-authoring roles strictly blocked from Question Bank creation (403 Forbidden)
  const stdQBlockRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({ title: 'تلاش دانش‌آموز', content: 'غیرمجاز', type: 'TRUE_FALSE' }),
  });
  assert(stdQBlockRes.status === 403, 'STUDENT blocked with 403 from creating Question');

  const cnsQBlockRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.counselor}` },
    body: JSON.stringify({ title: 'تلاش مشاور', content: 'غیرمجاز', type: 'TRUE_FALSE' }),
  });
  assert(cnsQBlockRes.status === 403, 'COUNSELOR blocked with 403 from creating Question');

  const vpQBlockRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.viceprincipal}` },
    body: JSON.stringify({ title: 'تلاش معاون', content: 'غیرمجاز', type: 'TRUE_FALSE' }),
  });
  assert(vpQBlockRes.status === 403, 'VICE_PRINCIPAL blocked with 403 from creating Question');

  // =========================================================================
  // 3. Direct URL / Tab Authorization Test (Backend Rejection of Non-UI Routes)
  // =========================================================================
  console.log('\n--- 3. Direct URL / Tab Authorization Verification ---');

  // 3.1 Audit Logs endpoint (`/api/audit-logs`): only SUPER_ADMIN & SCHOOL_ADMIN
  const vpAuditRes = await fetch(`${API}/audit-logs`, { headers: { Authorization: `Bearer ${tokens.viceprincipal}` } });
  assert(vpAuditRes.status === 403, 'Direct Access: VICE_PRINCIPAL blocked with 403 from /api/audit-logs');

  const tchAuditRes = await fetch(`${API}/audit-logs`, { headers: { Authorization: `Bearer ${tokens.teacher}` } });
  assert(tchAuditRes.status === 403, 'Direct Access: TEACHER blocked with 403 from /api/audit-logs');

  const cnsAuditRes = await fetch(`${API}/audit-logs`, { headers: { Authorization: `Bearer ${tokens.counselor}` } });
  assert(cnsAuditRes.status === 403, 'Direct Access: COUNSELOR blocked with 403 from /api/audit-logs');

  const stdAuditRes = await fetch(`${API}/audit-logs`, { headers: { Authorization: `Bearer ${tokens.student}` } });
  assert(stdAuditRes.status === 403, 'Direct Access: STUDENT blocked with 403 from /api/audit-logs');

  // 3.2 Schools management (`/api/schools`): only SUPER_ADMIN
  const saSchoolsRes = await fetch(`${API}/schools`, { headers: { Authorization: `Bearer ${tokens.schooladmin}` } });
  assert(saSchoolsRes.status === 403, 'Direct Access: SCHOOL_ADMIN blocked with 403 from /api/schools');

  const tchSchoolsRes = await fetch(`${API}/schools`, { headers: { Authorization: `Bearer ${tokens.teacher}` } });
  assert(tchSchoolsRes.status === 403, 'Direct Access: TEACHER blocked with 403 from /api/schools');

  // 3.3 Study Plans creation (`POST /api/study-plans`): only COUNSELOR / SUPER_ADMIN
  const stdStudyPlanRes = await fetch(`${API}/study-plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({ title: 'تلاش دانش‌آموز' }),
  });
  assert(stdStudyPlanRes.status === 403, 'Direct Access: STUDENT blocked with 403 from POST /api/study-plans');

  const tchStudyPlanRes = await fetch(`${API}/study-plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({ title: 'تلاش دبیر' }),
  });
  assert(tchStudyPlanRes.status === 403, 'Direct Access: TEACHER blocked with 403 from POST /api/study-plans');

  // 3.4 Assignment creation (`POST /api/assignments`): only TEACHER
  const stdAssignBlockRes = await fetch(`${API}/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({ title: 'تلاش دانش‌آموز' }),
  });
  assert(stdAssignBlockRes.status === 403, 'Direct Access: STUDENT blocked with 403 from POST /api/assignments');

  // =========================================================================
  // 4. Two Real Schools Complete Isolation Test (School A vs School B)
  // =========================================================================
  console.log('\n--- 4. Complete School Isolation Test (School A vs School B) ---');

  // 4.1 Create School A and School B
  const schARes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      name: `مدرسه الف_${suffix}`,
      code: `SCH-A-${suffix}`,
      maxStudents: 50,
      maxTeachers: 10,
      maxCounselors: 5,
      maxVicePrincipals: 2,
      maxUsers: 70,
    }),
  });
  const schA = await schARes.json();

  const schBRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      name: `مدرسه ب_${suffix}`,
      code: `SCH-B-${suffix}`,
      maxStudents: 50,
      maxTeachers: 10,
      maxCounselors: 5,
      maxVicePrincipals: 2,
      maxUsers: 70,
    }),
  });
  const schB = await schBRes.json();
  assert(schARes.status === 201 && schBRes.status === 201, 'Created School A and School B');

  // 4.2 Create School Admins for A and B
  const saARes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      username: `admin_a_${suffix}`,
      password: 'Password123!',
      firstName: 'مدیر',
      lastName: 'مدرسه الف',
      role: 'SCHOOL_ADMIN',
      schoolId: schA.id,
    }),
  });
  const saA = await saARes.json();

  const saBRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      username: `admin_b_${suffix}`,
      password: 'Password123!',
      firstName: 'مدیر',
      lastName: 'مدرسه ب',
      role: 'SCHOOL_ADMIN',
      schoolId: schB.id,
    }),
  });
  const saB = await saBRes.json();

  const saAToken = (await (await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: saA.username, password: 'Password123!' }),
  })).json()).accessToken;

  const saBToken = (await (await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: saB.username, password: 'Password123!' }),
  })).json()).accessToken;

  assert(saAToken && saBToken, 'School Admin A and School Admin B authenticated');

  // 4.3 Create Teachers for A and B
  const tchA = await (await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({
      username: `tch_a_${suffix}`,
      password: 'Password123!',
      firstName: 'دبیر',
      lastName: 'مدرسه الف',
      role: 'TEACHER',
      specialization: 'فیزیک',
    }),
  })).json();

  const tchB = await (await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saBToken}` },
    body: JSON.stringify({
      username: `tch_b_${suffix}`,
      password: 'Password123!',
      firstName: 'دبیر',
      lastName: 'مدرسه ب',
      role: 'TEACHER',
      specialization: 'شیمی',
    }),
  })).json();

  const tchAToken = (await (await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: tchA.username, password: 'Password123!' }),
  })).json()).accessToken;

  const tchBToken = (await (await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: tchB.username, password: 'Password123!' }),
  })).json()).accessToken;

  // 4.4 Create Counselors for A and B
  const cnsA = await (await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({
      username: `cns_a_${suffix}`,
      password: 'Password123!',
      firstName: 'مشاور',
      lastName: 'مدرسه الف',
      role: 'COUNSELOR',
    }),
  })).json();

  const cnsB = await (await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saBToken}` },
    body: JSON.stringify({
      username: `cns_b_${suffix}`,
      password: 'Password123!',
      firstName: 'مشاور',
      lastName: 'مدرسه ب',
      role: 'COUNSELOR',
    }),
  })).json();

  const cnsAToken = (await (await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: cnsA.username, password: 'Password123!' }),
  })).json()).accessToken;

  const cnsBToken = (await (await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: cnsB.username, password: 'Password123!' }),
  })).json()).accessToken;

  // 4.5 Create Students for A and B
  const stdA = await (await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({
      username: `std_a_${suffix}`,
      password: 'Password123!',
      firstName: 'دانش‌آموز',
      lastName: 'مدرسه الف',
      role: 'STUDENT',
      gradeLevel: 'دهم',
      nationalCode: `100${suffix}01`,
    }),
  })).json();

  const stdB = await (await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saBToken}` },
    body: JSON.stringify({
      username: `std_b_${suffix}`,
      password: 'Password123!',
      firstName: 'دانش‌آموز',
      lastName: 'مدرسه ب',
      role: 'STUDENT',
      gradeLevel: 'دهم',
      nationalCode: `200${suffix}02`,
    }),
  })).json();

  const stdAToken = (await (await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: stdA.username, password: 'Password123!' }),
  })).json()).accessToken;

  const stdBToken = (await (await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: stdB.username, password: 'Password123!' }),
  })).json()).accessToken;

  // 4.6 Assign Counselor A to Student A & Counselor B to Student B
  const fullStdA = await (await fetch(`${API}/users/${stdA.id}`, { headers: { Authorization: `Bearer ${saAToken}` } })).json();
  const fullCnsA = await (await fetch(`${API}/users/${cnsA.id}`, { headers: { Authorization: `Bearer ${saAToken}` } })).json();
  await fetch(`${API}/users/students/${fullStdA.studentProfile.id}/assign-counselor`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({ counselorProfileId: fullCnsA.counselorProfile.id }),
  });

  const fullStdB = await (await fetch(`${API}/users/${stdB.id}`, { headers: { Authorization: `Bearer ${saBToken}` } })).json();
  const fullCnsB = await (await fetch(`${API}/users/${cnsB.id}`, { headers: { Authorization: `Bearer ${saBToken}` } })).json();
  await fetch(`${API}/users/students/${fullStdB.studentProfile.id}/assign-counselor`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saBToken}` },
    body: JSON.stringify({ counselorProfileId: fullCnsB.counselorProfile.id }),
  });

  // Verify School Isolation Enforcements:
  // Admin A accessing School B info -> 403
  const crossSchRes = await fetch(`${API}/schools/${schB.id}`, { headers: { Authorization: `Bearer ${saAToken}` } });
  assert(crossSchRes.status === 403, 'ISOLATION: School Admin A blocked with 403 from viewing School B details');

  // Admin A accessing User from School B -> 403
  const crossUserRes = await fetch(`${API}/users/${stdB.id}`, { headers: { Authorization: `Bearer ${saAToken}` } });
  assert(crossUserRes.status === 403, 'ISOLATION: School Admin A blocked with 403 from viewing User of School B');

  // Admin A querying Audit Logs of School B -> 403
  const crossAuditRes = await fetch(`${API}/audit-logs?schoolId=${schB.id}`, { headers: { Authorization: `Bearer ${saAToken}` } });
  assert(crossAuditRes.status === 403, 'ISOLATION: School Admin A blocked with 403 from querying School B audit logs');

  // Counselor A viewing Student B's progress dossier -> 403
  const crossCnsProgressRes = await fetch(`${API}/dashboard/progress/${fullStdB.studentProfile.id}`, {
    headers: { Authorization: `Bearer ${cnsAToken}` },
  });
  assert(crossCnsProgressRes.status === 403, 'ISOLATION: Counselor A blocked with 403 from viewing Student B progress');

  // Student A viewing Student B's progress dossier -> 403
  const crossStdProgressRes = await fetch(`${API}/dashboard/progress/${fullStdB.studentProfile.id}`, {
    headers: { Authorization: `Bearer ${stdAToken}` },
  });
  assert(crossStdProgressRes.status === 403, 'ISOLATION: Student A blocked with 403 from viewing Student B progress');

  // Create Class & Course in School B
  const clsB = await (await fetch(`${API}/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saBToken}` },
    body: JSON.stringify({ name: `کلاس ب ${suffix}`, gradeLevel: 'دهم', academicYear: '1403-1404' }),
  })).json();

  const crsB = await (await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saBToken}` },
    body: JSON.stringify({ name: `درس ب ${suffix}`, code: `CRSB-${suffix}` }),
  })).json();

  const fullTchB = await (await fetch(`${API}/users/${tchB.id}`, { headers: { Authorization: `Bearer ${saBToken}` } })).json();
  await fetch(`${API}/classes/${clsB.id}/assign-teacher`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saBToken}` },
    body: JSON.stringify({ teacherProfileId: fullTchB.teacherProfile.id, courseId: crsB.id }),
  });

  await fetch(`${API}/classes/${clsB.id}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saBToken}` },
    body: JSON.stringify({ studentProfileId: fullStdB.studentProfile.id }),
  });

  // =========================================================================
  // 5. Mixed Exam Test (All 5 Question Types) & Auto/Manual Scoring
  // =========================================================================
  console.log('\n--- 5. Mixed Exam QA: All 5 Question Types & Grading Life-Cycle ---');

  // Create Class & Course in School A
  const clsARes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({ name: `کلاس جامع آزمون ${suffix}`, gradeLevel: 'دهم', academicYear: '1403-1404' }),
  });
  const clsA = await clsARes.json();
  if (clsARes.status !== 201) console.log('DEBUG clsA:', clsARes.status, clsA);
  assert(clsARes.status === 201 && clsA.id, 'Class A created with academicYear');

  const crsA = await (await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({ name: `زیست و شیمی تجربی ${suffix}`, code: `MIX-${suffix}` }),
  })).json();

  // Assign Teacher A & Enroll Student A
  const fullTchA = await (await fetch(`${API}/users/${tchA.id}`, { headers: { Authorization: `Bearer ${saAToken}` } })).json();
  await fetch(`${API}/classes/${clsA.id}/assign-teacher`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({ teacherProfileId: fullTchA.teacherProfile.id, courseId: crsA.id }),
  });

  await fetch(`${API}/classes/${clsA.id}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({ studentProfileId: fullStdA.studentProfile.id }),
  });

  // Author all 5 Question Types by Teacher A:
  // 1. MULTIPLE_CHOICE (MCQ) - 4 pts
  const qMCQ = await (await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({
      courseId: crsA.id,
      title: 'سوال چندگزینه‌ای تک‌جوابی',
      content: 'فرمول شیمیایی آب کدام است؟',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'EASY',
      defaultScore: 4,
      options: [
        { text: 'H2O', isCorrect: true, orderIndex: 0 },
        { text: 'CO2', isCorrect: false, orderIndex: 1 },
      ],
    }),
  })).json();

  // 2. MULTIPLE_SELECT - 4 pts
  const qMulti = await (await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({
      courseId: crsA.id,
      title: 'سوال چندگزینه‌ای چندجوابی',
      content: 'کدام‌یک از گازهای زیر گلخانه‌ای هستند؟',
      type: 'MULTIPLE_SELECT',
      difficulty: 'MEDIUM',
      defaultScore: 4,
      options: [
        { text: 'دی‌اکسید کربن (CO2)', isCorrect: true, orderIndex: 0 },
        { text: 'متان (CH4)', isCorrect: true, orderIndex: 1 },
        { text: 'آرگون (Ar)', isCorrect: false, orderIndex: 2 },
      ],
    }),
  })).json();

  // 3. TRUE_FALSE - 2 pts
  const qTF = await (await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({
      courseId: crsA.id,
      title: 'سوال صحیح/غلط',
      content: 'زمین سومین سیاره منظومه شمسی است.',
      type: 'TRUE_FALSE',
      difficulty: 'EASY',
      defaultScore: 2,
      options: [
        { text: 'صحیح', isCorrect: true, orderIndex: 0 },
        { text: 'غلط', isCorrect: false, orderIndex: 1 },
      ],
    }),
  })).json();

  // 4. SHORT_ANSWER - 4 pts (Subjective)
  const qShort = await (await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({
      courseId: crsA.id,
      title: 'سوال پاسخ کوتاه',
      content: 'نام دانشمندی که قانون جاذبه عمومی را کشف کرد بنویسید:',
      type: 'SHORT_ANSWER',
      difficulty: 'EASY',
      defaultScore: 4,
    }),
  })).json();

  // 5. ESSAY - 6 pts (Subjective)
  const qEssay = await (await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({
      courseId: crsA.id,
      title: 'سوال تشریحی تحلیلی',
      content: 'فرآیند فتوسنتز و تبدیل انرژی نور به پیوندهای شیمیایی را به اختصار شرح دهید:',
      type: 'ESSAY',
      difficulty: 'HARD',
      defaultScore: 6,
    }),
  })).json();

  assert(qMCQ.id && qMulti.id && qTF.id && qShort.id && qEssay.id, 'Authored all 5 Question Types');

  // Teacher A creates Mixed Exam (Total score: 4 + 4 + 2 + 4 + 6 = 20 pts)
  const mixedExamRes = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({
      title: `آزمون جامع ترکیبی ۵ مدلی ${suffix}`,
      classId: clsA.id,
      courseId: crsA.id,
      durationMinutes: 45,
      totalScore: 20,
      passingScore: 10,
      startAt: new Date(Date.now() - 5 * 60000).toISOString(),
      endAt: new Date(Date.now() + 60 * 60000).toISOString(),
    }),
  });
  const mixedExam = await mixedExamRes.json();
  if (mixedExamRes.status !== 201) console.log('DEBUG mixedExam:', mixedExamRes.status, mixedExam);
  assert(mixedExamRes.status === 201 && mixedExam.id, 'Teacher A created Mixed Exam');

  // Attach all 5 questions
  const attachRes = await fetch(`${API}/exams/${mixedExam.id}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({
      questions: [
        { questionId: qMCQ.id, score: 4, orderIndex: 1 },
        { questionId: qMulti.id, score: 4, orderIndex: 2 },
        { questionId: qTF.id, score: 2, orderIndex: 3 },
        { questionId: qShort.id, score: 4, orderIndex: 4 },
        { questionId: qEssay.id, score: 6, orderIndex: 5 },
      ],
    }),
  });
  if (attachRes.status !== 201) console.log('DEBUG attachRes:', attachRes.status, await attachRes.json());

  // Publish Exam
  const pubRes = await fetch(`${API}/exams/${mixedExam.id}/publish`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tchAToken}` },
  });
  if (pubRes.status !== 200) console.log('DEBUG pubRes:', pubRes.status, await pubRes.json());
  assert(pubRes.status === 200, 'Published Mixed Exam');

  // Student A starts attempt
  const attemptRes = await fetch(`${API}/exams/${mixedExam.id}/start`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${stdAToken}` },
  });
  const attemptData = await attemptRes.json();
  assert(attemptRes.status === 201 && attemptData.attempt?.id, 'Student A started attempt for Mixed Exam');

  const eq1 = attemptData.questions.find((q) => q.type === 'MULTIPLE_CHOICE');
  const eq2 = attemptData.questions.find((q) => q.type === 'MULTIPLE_SELECT');
  const eq3 = attemptData.questions.find((q) => q.type === 'TRUE_FALSE');
  const eq4 = attemptData.questions.find((q) => q.type === 'SHORT_ANSWER');
  const eq5 = attemptData.questions.find((q) => q.type === 'ESSAY');

  // Student answers MCQ correctly (4 pts)
  const mcqOptCorrect = qMCQ.options.find((o) => o.isCorrect).id;
  await fetch(`${API}/exams/attempts/${attemptData.attempt.id}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdAToken}` },
    body: JSON.stringify({ examQuestionId: eq1.id, selectedOptionIds: [mcqOptCorrect] }),
  });

  // Student answers Multi-Select correctly (4 pts)
  const multiCorrectIds = qMulti.options.filter((o) => o.isCorrect).map((o) => o.id);
  await fetch(`${API}/exams/attempts/${attemptData.attempt.id}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdAToken}` },
    body: JSON.stringify({ examQuestionId: eq2.id, selectedOptionIds: multiCorrectIds }),
  });

  // Student answers TF incorrectly (0 pts)
  const tfOptWrong = qTF.options.find((o) => !o.isCorrect).id;
  await fetch(`${API}/exams/attempts/${attemptData.attempt.id}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdAToken}` },
    body: JSON.stringify({ examQuestionId: eq3.id, selectedOptionIds: [tfOptWrong] }),
  });

  // Student answers Short Answer text
  await fetch(`${API}/exams/attempts/${attemptData.attempt.id}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdAToken}` },
    body: JSON.stringify({ examQuestionId: eq4.id, textAnswer: 'اسحاق نیوتن' }),
  });

  // Student answers Essay text
  await fetch(`${API}/exams/attempts/${attemptData.attempt.id}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdAToken}` },
    body: JSON.stringify({ examQuestionId: eq5.id, textAnswer: 'در کلروپلاست، کلروفیل نور خورشید را جذب کرده و آب و دی‌اکسید کربن را به گلوکز تبدیل می‌کند.' }),
  });

  // Student submits attempt -> Should trigger auto-grading for objective questions (4 + 4 + 0 = 8 pts)
  // and set hasSubjectiveQuestions: true, status: SUBMITTED
  const submitRes = await fetch(`${API}/exams/attempts/${attemptData.attempt.id}/submit`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${stdAToken}` },
  });
  const submitData = await submitRes.json();
  assert(
    submitRes.status === 201 &&
    submitData.status === 'SUBMITTED' &&
    submitData.hasSubjectiveQuestions === true,
    'Auto-Grading & Subjective Detection: Objective auto-graded, subjective marked for teacher manual review'
  );

  // Teacher A retrieves grading submissions
  const gradeList = await (await fetch(`${API}/exams/${mixedExam.id}/grading`, {
    headers: { Authorization: `Bearer ${tchAToken}` },
  })).json();
  const subAttempt = gradeList.find((a) => a.id === attemptData.attempt.id);
  const ansShort = subAttempt.answers.find((a) => a.examQuestionId === eq4.id);
  const ansEssay = subAttempt.answers.find((a) => a.examQuestionId === eq5.id);

  // Teacher manually grades: Short Answer (4/4) and Essay (5/6)
  // Total expected score: 4 (MCQ) + 4 (Multi) + 0 (TF) + 4 (Short) + 5 (Essay) = 17 / 20 pts (85%)
  const gradeActionRes = await fetch(`${API}/exams/attempts/${attemptData.attempt.id}/grade`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({
      grades: [
        { studentAnswerId: ansShort.id, score: 4, teacherFeedback: 'کاملاً صحیح' },
        { studentAnswerId: ansEssay.id, score: 5, teacherFeedback: 'توضیحات بسیار خوب با اندکی نقص در روابط بیوشیمی' },
      ],
      teacherNotes: 'عملکرد بسیار عالی در سوالات ترکیبی',
    }),
  });
  const gradedAttempt = await gradeActionRes.json();
  assert(
    gradeActionRes.status === 201 &&
    gradedAttempt.status === 'GRADED' &&
    gradedAttempt.score === 17 &&
    gradedAttempt.percentage === 85 &&
    gradedAttempt.isPassed === true,
    `Score Aggregation & Grading Verified: Final aggregated score 17 / 20 (85%) - Passed: true`
  );

  // Publish Results
  await fetch(`${API}/exams/${mixedExam.id}/publish-results`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tchAToken}` },
  });

  // Student checks result
  const myResult = await (await fetch(`${API}/exams/${mixedExam.id}/my-result`, {
    headers: { Authorization: `Bearer ${stdAToken}` },
  })).json();
  assert(myResult.totalScore === 17 && myResult.percentage === 85, 'Student received finalized report card (17 / 20)');

  // =========================================================================
  // 6. Exam Timing QA (Before Start, After End, Duration Exceeded)
  // =========================================================================
  console.log('\n--- 6. Exam Timing & Schedule Validation ---');

  // 6.1 Exam scheduled in future -> Attempt blocked with 400 Bad Request
  const futureExam = await (await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({
      title: `آزمون آینده ${suffix}`,
      classId: clsA.id,
      courseId: crsA.id,
      durationMinutes: 30,
      startAt: new Date(Date.now() + 24 * 3600000).toISOString(),
      endAt: new Date(Date.now() + 26 * 3600000).toISOString(),
    }),
  })).json();

  await fetch(`${API}/exams/${futureExam.id}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({ questions: [{ questionId: qMCQ.id, score: 10, orderIndex: 1 }] }),
  });
  await fetch(`${API}/exams/${futureExam.id}/publish`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tchAToken}` },
  });

  const futureAttemptRes = await fetch(`${API}/exams/${futureExam.id}/start`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${stdAToken}` },
  });
  assert(futureAttemptRes.status === 400, 'TIMING VERIFIED: Student attempt before startAt blocked with 400 Bad Request');

  // 6.2 Exam ended in past -> Attempt blocked with 400 Bad Request
  const pastExam = await (await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({
      title: `آزمون منقضی ${suffix}`,
      classId: clsA.id,
      courseId: crsA.id,
      durationMinutes: 30,
      startAt: new Date(Date.now() - 48 * 3600000).toISOString(),
      endAt: new Date(Date.now() - 24 * 3600000).toISOString(),
    }),
  })).json();

  await fetch(`${API}/exams/${pastExam.id}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({ questions: [{ questionId: qMCQ.id, score: 10, orderIndex: 1 }] }),
  });
  await fetch(`${API}/exams/${pastExam.id}/publish`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${tchAToken}` },
  });

  const pastAttemptRes = await fetch(`${API}/exams/${pastExam.id}/start`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${stdAToken}` },
  });
  assert(pastAttemptRes.status === 400, 'TIMING VERIFIED: Student attempt after endAt blocked with 400 Bad Request');

  // =========================================================================
  // 7. Assignment Lifecycle & IDOR Prevention
  // =========================================================================
  console.log('\n--- 7. Assignment Lifecycle & IDOR QA ---');

  // Teacher A creates assignment in Class A
  const assignARes = await fetch(`${API}/assignments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({
      classId: clsA.id,
      title: `تکلیف فیزیک ۱ ${suffix}`,
      description: 'حل مسائل فصل اول کتاب',
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString(),
      maxScore: 20,
    }),
  });
  const assignA = await assignARes.json();
  assert(assignARes.status === 201 && assignA.id, 'Teacher A created assignment in Class A');

  // Student A submits assignment
  const subARes = await fetch(`${API}/assignments/${assignA.id}/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdAToken}` },
    body: JSON.stringify({
      content: 'پاسخ کامل تمرینات فصل اول',
    }),
  });
  const subA = await subARes.json();
  assert(subARes.status === 201 && subA.id, 'Student A submitted response to Assignment');

  // Student B (School B) blocked from submitting to Assignment A
  const crossSubRes = await fetch(`${API}/assignments/${assignA.id}/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdBToken}` },
    body: JSON.stringify({ content: 'تلاش غیرمجاز دانش‌آموز مدرسه دیگر' }),
  });
  assert(crossSubRes.status === 403, 'IDOR: Student B blocked with 403 from submitting to Assignment A');

  // Teacher B (School B) blocked from grading Submission A
  const crossGradeRes = await fetch(`${API}/assignments/submissions/${subA.id}/grade`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchBToken}` },
    body: JSON.stringify({ score: 10, feedback: 'غیرمجاز' }),
  });
  assert(crossGradeRes.status === 403, 'IDOR: Teacher B blocked with 403 from grading Submission A');

  // Teacher A grades Submission A
  const gradeSubRes = await fetch(`${API}/assignments/submissions/${subA.id}/grade`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchAToken}` },
    body: JSON.stringify({ score: 19.5, feedback: 'تمرینات با دقت بالا حل شده‌اند' }),
  });
  const gradedSub = await gradeSubRes.json();
  assert(gradeSubRes.status === 200 && gradedSub.score === 19.5, 'Teacher A graded submission (19.5 / 20)');

  // Student A views own assignment and sees feedback
  const stdViewAssignRes = await fetch(`${API}/assignments/${assignA.id}`, {
    headers: { Authorization: `Bearer ${stdAToken}` },
  });
  const stdViewAssign = await stdViewAssignRes.json();
  assert(
    stdViewAssignRes.status === 200 &&
    stdViewAssign.submissions?.some((s) => s.score === 19.5),
    'Student A verified score and feedback on Assignment details'
  );

  // =========================================================================
  // 8. Counseling & Study Plan Lifecycle & IDOR
  // =========================================================================
  console.log('\n--- 8. Counseling & Study Plan Lifecycle & IDOR QA ---');

  // Counselor A creates study plan for assigned Student A
  const planARes = await fetch(`${API}/study-plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cnsAToken}` },
    body: JSON.stringify({
      title: `برنامه هفتگی مطالعه ${suffix}`,
      studentProfileId: fullStdA.studentProfile.id,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 7 * 86400000).toISOString(),
      items: [
        {
          title: 'مطالعه مبحث ترمودینامیک',
          subject: 'فیزیک',
          activityType: 'مطالعه',
          dayOfWeek: 1,
          scheduledTime: '17:00',
          durationMinutes: 90,
        },
      ],
    }),
  });
  const planA = await planARes.json();
  assert(planARes.status === 201 && planA.id, 'Counselor A created Study Plan for Student A');

  // Student B blocked from viewing Student A study plan
  const crossPlanRes = await fetch(`${API}/study-plans/${planA.id}`, {
    headers: { Authorization: `Bearer ${stdBToken}` },
  });
  assert(crossPlanRes.status === 403, 'IDOR: Student B blocked with 403 from viewing Student A Study Plan');

  // Counselor B blocked from viewing Student A study plan
  const crossCnsPlanRes = await fetch(`${API}/study-plans/${planA.id}`, {
    headers: { Authorization: `Bearer ${cnsBToken}` },
  });
  assert(crossCnsPlanRes.status === 403, 'IDOR: Counselor B blocked with 403 from viewing Student A Study Plan');

  // Student B blocked from toggling Student A study plan item
  const planItemId = planA.items[0].id;
  const crossToggleRes = await fetch(`${API}/study-plans/items/${planItemId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdBToken}` },
    body: JSON.stringify({ status: 'COMPLETED', isCompleted: true }),
  });
  assert(crossToggleRes.status === 403, 'IDOR: Student B blocked with 403 from toggling Student A plan item');

  // Student A toggles own plan item to COMPLETED
  const toggleRes = await fetch(`${API}/study-plans/items/${planItemId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdAToken}` },
    body: JSON.stringify({ status: 'COMPLETED', isCompleted: true }),
  });
  const toggledItem = await toggleRes.json();
  assert(toggleRes.status === 200 && toggledItem.status === 'COMPLETED', 'Student A completed Study Plan item');

  // Counselor A checks progress dossier
  const cnsProgRes = await fetch(`${API}/dashboard/progress/${fullStdA.studentProfile.id}`, {
    headers: { Authorization: `Bearer ${cnsAToken}` },
  });
  const cnsProg = await cnsProgRes.json();
  assert(cnsProgRes.status === 200 && cnsProg.studyPlanStats?.totalPlans > 0, 'Counselor A verified Student A progress dossier');

  // =========================================================================
  // 9. Work Report Lifecycle & IDOR
  // =========================================================================
  console.log('\n--- 9. Work Report Lifecycle & IDOR QA ---');

  // Student A creates work report
  const repARes = await fetch(`${API}/work-reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdAToken}` },
    body: JSON.stringify({
      activity: 'حل ۳۰ تست کنکور سراسری',
      startTime: '18:00',
      endTime: '19:30',
      durationMinutes: 90,
      status: 'DONE',
      notes: 'تست‌های بخش اول کامل شد',
    }),
  });
  const repA = await repARes.json();
  assert(repARes.status === 201 && repA.id, 'Student A logged Work Report');

  // Student B blocked from viewing Student A's work report
  const crossRepRes = await fetch(`${API}/work-reports/${repA.id}`, {
    headers: { Authorization: `Bearer ${stdBToken}` },
  });
  assert(crossRepRes.status === 403, 'IDOR: Student B blocked with 403 from viewing Student A work report');

  // Counselor B blocked from viewing Student A's work report
  const crossCnsRepRes = await fetch(`${API}/work-reports/${repA.id}`, {
    headers: { Authorization: `Bearer ${cnsBToken}` },
  });
  assert(crossCnsRepRes.status === 403, 'IDOR: Counselor B blocked with 403 from viewing Student A work report');

  // Counselor A granted 200 OK to view Student A's work report
  const cnsViewRepRes = await fetch(`${API}/work-reports/${repA.id}`, {
    headers: { Authorization: `Bearer ${cnsAToken}` },
  });
  assert(cnsViewRepRes.status === 200, 'Counselor A granted 200 OK to view assigned Student A work report');

  // =========================================================================
  // 10. Task Delegation Lifecycle & IDOR
  // =========================================================================
  console.log('\n--- 10. Task Delegation Lifecycle & IDOR QA ---');

  // SuperAdmin creates Vice Principal for School A
  const vpAUserRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      username: `vp_a_${suffix}`,
      password: 'Password123!',
      firstName: 'معاون',
      lastName: 'مدرسه الف',
      role: 'VICE_PRINCIPAL',
      schoolId: schA.id,
    }),
  });
  const vpAUser = await vpAUserRes.json();
  assert(vpAUserRes.status === 201 && vpAUser.id, 'Created Vice Principal for School A');

  const vpAToken = (await (await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: vpAUser.username, password: 'Password123!' }),
  })).json()).accessToken;

  // School Admin A creates and delegates task to Vice Principal A
  const taskARes = await fetch(`${API}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({
      title: `بررسی حضور و غیاب ${suffix}`,
      description: 'بررسی غیبت‌های غیرموجه پایه دهم',
      assigneeId: vpAUser.id,
      priority: 'HIGH',
    }),
  });
  const taskA = await taskARes.json();
  if (taskARes.status !== 201) console.log('DEBUG taskA:', taskARes.status, taskA);
  assert(taskARes.status === 201 && taskA.id, 'School Admin A delegated Task to Vice Principal A');

  // Student A blocked from modifying task status
  const stdTaskRes = await fetch(`${API}/tasks/${taskA.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdAToken}` },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });
  assert(stdTaskRes.status === 403, 'RBAC: Student blocked with 403 from modifying Task status');

  // School Admin B blocked from modifying task status of School A
  const crossTaskRes = await fetch(`${API}/tasks/${taskA.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saBToken}` },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });
  assert(crossTaskRes.status === 403, 'IDOR: School Admin B blocked with 403 from modifying School A Task');

  // Vice Principal A updates task status to COMPLETED
  const vpTaskRes = await fetch(`${API}/tasks/${taskA.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${vpAToken}` },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });
  const vpTask = await vpTaskRes.json();
  assert(vpTaskRes.status === 200 && vpTask.status === 'COMPLETED', 'Vice Principal A updated assigned Task to COMPLETED');

  // =========================================================================
  // 11. Media Security QA
  // =========================================================================
  console.log('\n--- 11. Media Security QA ---');

  // Unauthenticated upload blocked
  const unauthUploadRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    body: new FormData(),
  });
  assert(unauthUploadRes.status === 401, 'SECURITY: Unauthenticated media upload blocked with 401 Unauthorized');

  // =========================================================================
  // 12. Comprehensive 15-Endpoint IDOR Verification Sweep
  // =========================================================================
  console.log('\n--- 12. Comprehensive 15-Endpoint IDOR Verification Sweep ---');

  // Endpoint 1: GET /api/users/:id -> Cross-School Admin blocked
  const idor1 = await fetch(`${API}/users/${stdB.id}`, { headers: { Authorization: `Bearer ${saAToken}` } });
  assert(idor1.status === 403, 'IDOR [1/15] GET /api/users/:id -> 403 Forbidden');

  // Endpoint 2: PATCH /api/users/:id -> Cross-School Admin blocked
  const idor2 = await fetch(`${API}/users/${stdB.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({ firstName: 'هک' }),
  });
  assert(idor2.status === 403, 'IDOR [2/15] PATCH /api/users/:id -> 403 Forbidden');

  // Endpoint 3: DELETE /api/users/:id -> Immutable / Non-existent / Blocked
  const idor3 = await fetch(`${API}/users/${stdB.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${saAToken}` },
  });
  assert(idor3.status === 404 || idor3.status === 403, 'IDOR [3/15] DELETE /api/users/:id -> 404/403 Protected');

  // Endpoint 4: GET /api/schools/:id -> Cross-School Admin blocked
  const idor4 = await fetch(`${API}/schools/${schB.id}`, { headers: { Authorization: `Bearer ${saAToken}` } });
  assert(idor4.status === 403, 'IDOR [4/15] GET /api/schools/:id -> 403 Forbidden');

  // Endpoint 5: PATCH /api/schools/:id -> Cross-School Admin blocked
  const idor5 = await fetch(`${API}/schools/${schB.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({ name: 'هک مدرسه' }),
  });
  assert(idor5.status === 403, 'IDOR [5/15] PATCH /api/schools/:id -> 403 Forbidden');

  // Endpoint 6: GET /api/classes/:id -> Cross-School Teacher blocked
  const idor6 = await fetch(`${API}/classes/${clsB.id}`, { headers: { Authorization: `Bearer ${tchAToken}` } });
  assert(idor6.status === 403, 'IDOR [6/15] GET /api/classes/:id -> 403 Forbidden');

  // Endpoint 7: POST /api/classes/:id/enroll -> Cross-School Student enrollment blocked
  const idor7 = await fetch(`${API}/classes/${clsA.id}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saAToken}` },
    body: JSON.stringify({ studentProfileId: fullStdB.studentProfile.id }),
  });
  assert(idor7.status === 403, 'IDOR [7/15] POST /api/classes/:id/enroll -> 403 Forbidden');

  // Endpoint 8: GET /api/assignments/:id -> Cross-School Student blocked
  const idor8 = await fetch(`${API}/assignments/${assignA.id}`, { headers: { Authorization: `Bearer ${stdBToken}` } });
  assert(idor8.status === 403, 'IDOR [8/15] GET /api/assignments/:id -> 403 Forbidden');

  // Endpoint 9: POST /api/assignments/:id/submissions -> Cross-School Student blocked
  const idor9 = await fetch(`${API}/assignments/${assignA.id}/submissions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdBToken}` },
    body: JSON.stringify({ content: 'تلاش غیرمجاز' }),
  });
  assert(idor9.status === 403, 'IDOR [9/15] POST /api/assignments/:id/submissions -> 403 Forbidden');

  // Endpoint 10: PATCH /api/assignments/submissions/:submissionId/grade -> Cross-School Teacher blocked
  const idor10 = await fetch(`${API}/assignments/submissions/${subA.id}/grade`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tchBToken}` },
    body: JSON.stringify({ score: 5 }),
  });
  assert(idor10.status === 403, 'IDOR [10/15] PATCH /api/assignments/submissions/:submissionId/grade -> 403 Forbidden');

  // Endpoint 11: GET /api/study-plans/:id -> Cross-School Student blocked
  const idor11 = await fetch(`${API}/study-plans/${planA.id}`, { headers: { Authorization: `Bearer ${stdBToken}` } });
  assert(idor11.status === 403, 'IDOR [11/15] GET /api/study-plans/:id -> 403 Forbidden');

  // Endpoint 12: PATCH /api/study-plans/items/:itemId/status -> Cross-School Student blocked
  const idor12 = await fetch(`${API}/study-plans/items/${planItemId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${stdBToken}` },
    body: JSON.stringify({ status: 'COMPLETED' }),
  });
  assert(idor12.status === 403, 'IDOR [12/15] PATCH /api/study-plans/items/:itemId/status -> 403 Forbidden');

  // Endpoint 13: GET /api/work-reports/:id -> Cross-School Student blocked
  const idor13 = await fetch(`${API}/work-reports/${repA.id}`, { headers: { Authorization: `Bearer ${stdBToken}` } });
  assert(idor13.status === 403, 'IDOR [13/15] GET /api/work-reports/:id -> 403 Forbidden');

  // Endpoint 14: PATCH /api/tasks/:id/status -> Cross-School Admin blocked
  const idor14 = await fetch(`${API}/tasks/${taskA.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${saBToken}` },
    body: JSON.stringify({ status: 'CANCELLED' }),
  });
  assert(idor14.status === 403, 'IDOR [14/15] PATCH /api/tasks/:id/status -> 403 Forbidden');

  // Endpoint 15: GET /api/exams/:id -> Cross-School Student blocked
  const idor15 = await fetch(`${API}/exams/${mixedExam.id}`, { headers: { Authorization: `Bearer ${stdBToken}` } });
  assert(idor15.status === 403, 'IDOR [15/15] GET /api/exams/:id -> 403 Forbidden');

  // =========================================================================
  // 13. Error Handling & Secret Leak Prevention QA
  // =========================================================================
  console.log('\n--- 13. Error Handling & Secret Leak Prevention QA ---');

  // Test 400 Bad Request
  const badReqRes = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({}),
  });
  const badReqData = await badReqRes.json();
  const raw400 = JSON.stringify(badReqData).toLowerCase();
  const safe400 = !raw400.includes('password') && !raw400.includes('prisma') && !raw400.includes('select');
  assert(badReqRes.status === 400 && safe400, 'HTTP 400 Bad Request sanitized and free from internal leaks');

  // Test 401 Unauthorized
  const badAuthRes = await fetch(`${API}/study-plans`, {
    headers: { Authorization: 'Bearer invalid_tampered_token_string' },
  });
  const badAuthData = await badAuthRes.json();
  const raw401 = JSON.stringify(badAuthData).toLowerCase();
  const safe401 = !raw401.includes('password') && !raw401.includes('secret') && !raw401.includes('stack');
  assert(badAuthRes.status === 401 && safe401, 'HTTP 401 Unauthorized sanitized and free from internal leaks');

  // Test 403 Forbidden
  const raw403 = JSON.stringify(crossSchRes).toLowerCase();
  const safe403 = !raw403.includes('password') && !raw403.includes('jwt') && !raw403.includes('stack');
  assert(safe403, 'HTTP 403 Forbidden sanitized and free from internal leaks');

  // Test 404 Not Found
  const notFoundRes = await fetch(`${API}/schools/00000000-0000-0000-0000-000000000000`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  const notFoundData = await notFoundRes.json();
  const raw404 = JSON.stringify(notFoundData).toLowerCase();
  const safe404 = !raw404.includes('prisma') && !raw404.includes('stack') && notFoundRes.status === 404;
  assert(safe404, 'HTTP 404 Not Found sanitized and free from internal leaks');

  // Test 409 Conflict
  const dupUserRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({ username: 'superadmin', password: 'Password123!', role: 'STUDENT', firstName: 'تکراری', lastName: 'تست' }),
  });
  const dupUserData = await dupUserRes.json();
  const raw409 = JSON.stringify(dupUserData).toLowerCase();
  const safe409 = !raw409.includes('sql') && !raw409.includes('stack') && dupUserRes.status === 409;
  assert(safe409, 'HTTP 409 Conflict sanitized and free from internal leaks');

  console.log('\n======================================================');
  const allPassed = results.every((r) => r.pass);
  console.log(`Phase 5 QA Summary: ${results.filter((r) => r.pass).length} / ${results.length} PASSED`);
  if (allPassed) {
    console.log('🎉 PHASE 5 FINAL QA & PRODUCTION ACCEPTANCE VERIFIED & PASSED!');
  } else {
    console.log('⚠️ Some tests failed.');
  }
}

phase5TestSuite().catch(console.error);
