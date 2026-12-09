const API = 'http://localhost:4000/api';

async function phase6TestSuite() {
  console.log('🧪 Starting Phase 6: Media Storage & Rich Exam Content Test Suite...\n');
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
  console.log('--- 1. Authentication for Roles ---');
  const roles = ['superadmin', 'schooladmin', 'teacher', 'student'];
  const tokens = {};
  const userProfiles = {};

  for (const r of roles) {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: r, password: 'Password123!' }),
    });
    const data = await res.json();
    assert(res.status === 200 && data.accessToken, `Login as ${r} (Role: ${data.user?.role})`);
    tokens[r] = data.accessToken;
    userProfiles[r] = data.user;
  }

  // Create a second student for privacy tests
  console.log('\n--- 2. Create Second Student and Cross-School Actor for Isolation Testing ---');
  let student2Token = '';
  let student2User = null;
  const s2Username = `student2_${suffix}`;
  const regRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({
      username: s2Username,
      password: 'Password123!',
      firstName: 'دانش‌آموز',
      lastName: `تست‌دوم ${suffix}`,
      role: 'STUDENT',
      nationalCode: `00${suffix}9988`.slice(0, 10),
    }),
  });
  if (regRes.status === 201) {
    const s2LoginRes = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: s2Username, password: 'Password123!' }),
    });
    const s2Data = await s2LoginRes.json();
    student2Token = s2Data.accessToken;
    student2User = s2Data.user;
    assert(!!student2Token, 'Created and logged in Student 2');
  } else {
    // Fallback if user creation fails
    student2Token = tokens.student;
  }

  // Create School 2 and SchoolAdmin 2 for cross-tenant isolation testing
  let school2AdminToken = '';
  const s2SchoolRes = await fetch(`${API}/schools`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
    body: JSON.stringify({
      name: `مدرسه نمونه دولتی رازی ${suffix}`,
      code: `SCH-RAZI-${suffix}`,
      address: 'خیابان ولیعصر',
      phone: '02188776655',
    }),
  });
  const school2Data = await s2SchoolRes.json();
  if (s2SchoolRes.status === 201) {
    const s2AdminUserRes = await fetch(`${API}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.superadmin}` },
      body: JSON.stringify({
        username: `razi_admin_${suffix}`,
        password: 'Password123!',
        firstName: 'مدیر',
        lastName: `رازی ${suffix}`,
        role: 'SCHOOL_ADMIN',
        schoolId: school2Data.id,
        nationalCode: `11${suffix}5544`.slice(0, 10),
      }),
    });
    const s2AdminData = await s2AdminUserRes.json();
    const loginRes = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: `razi_admin_${suffix}`, password: 'Password123!' }),
    });
    const loginData = await loginRes.json();
    school2AdminToken = loginData.accessToken;
    assert(!!school2AdminToken, 'Created and logged in SchoolAdmin 2 (Tenant 2)');
  }

  // 3. Media Upload Security: Anonymous Upload Blocked (401)
  console.log('\n--- 3. Media Upload Authentication & Security ---');
  const fakePngBuffer = Buffer.from('NOT_A_REAL_IMAGE_DATA');
  const validPngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  const validJpgBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  const validGifBuffer = Buffer.from('GIF89a\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00!\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;');
  const validWebpBuffer = Buffer.concat([
    Buffer.from('RIFF'),
    Buffer.from([0x20, 0x00, 0x00, 0x00]),
    Buffer.from('WEBP'),
    Buffer.from('VP8 '),
    Buffer.from([0x14, 0x00, 0x00, 0x00, 0x30, 0x01, 0x00, 0x9d, 0x01, 0x2a, 0x01, 0x00, 0x01, 0x00]),
  ]);

  // 3.1 Anonymous upload rejected
  const formAnon = new FormData();
  formAnon.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'test.png');
  const anonRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    body: formAnon,
  });
  assert(anonRes.status === 401, 'Anonymous upload returns 401 Unauthorized');

  // 3.2 Invalid magic number rejected (renamed text file as PNG)
  const formFake = new FormData();
  formFake.append('file', new Blob([fakePngBuffer], { type: 'image/png' }), 'fake.png');
  const fakeRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
    body: formFake,
  });
  assert(fakeRes.status === 400, 'Invalid image magic number rejected with 400 Bad Request');

  // 3.3 Valid PNG accepted
  const formPng = new FormData();
  formPng.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'diagram.png');
  formPng.append('purpose', 'QUESTION_BODY');
  const pngRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
    body: formPng,
  });
  const pngData = await pngRes.json();
  assert(pngRes.status === 201 && pngData.media?.id, 'Valid PNG magic number uploaded successfully (201 Created)');
  const teacherMediaId = pngData.media?.id;

  // 3.4 Valid JPEG accepted
  const formJpg = new FormData();
  formJpg.append('file', new Blob([validJpgBuffer], { type: 'image/jpeg' }), 'formula.jpg');
  const jpgRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
    body: formJpg,
  });
  const jpgData = await jpgRes.json();
  assert(jpgRes.status === 201 && jpgData.media?.id, 'Valid JPEG magic number uploaded successfully (201 Created)');

  // 3.5 Valid WebP accepted
  const formWebp = new FormData();
  formWebp.append('file', new Blob([validWebpBuffer], { type: 'image/webp' }), 'graph.webp');
  const webpRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
    body: formWebp,
  });
  const webpData = await webpRes.json();
  assert(webpRes.status === 201 && webpData.media?.id, 'Valid WebP magic number uploaded successfully (201 Created)');

  // 3.6 Valid GIF accepted
  const formGif = new FormData();
  formGif.append('file', new Blob([validGifBuffer], { type: 'image/gif' }), 'animation.gif');
  const gifRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
    body: formGif,
  });
  const gifData = await gifRes.json();
  assert(gifRes.status === 201 && gifData.media?.id, 'Valid GIF magic number uploaded successfully (201 Created)');

  // 3.7 Oversized file rejected (> 5MB)
  console.log('\n--- 4. File Size Limits & Collision Safety ---');
  const largeBuffer = Buffer.alloc(5.5 * 1024 * 1024); // 5.5MB
  largeBuffer[0] = 0x89;
  largeBuffer[1] = 0x50;
  largeBuffer[2] = 0x4e;
  largeBuffer[3] = 0x47;
  const formLarge = new FormData();
  formLarge.append('file', new Blob([largeBuffer], { type: 'image/png' }), 'large.png');
  const largeRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
    body: formLarge,
  });
  assert(largeRes.status === 400, 'File larger than MEDIA_MAX_SIZE_MB (5.5MB > 5MB) returns 400 Bad Request');

  // 3.8 UUID Collision Safety
  const formDup1 = new FormData();
  formDup1.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'duplicate-name.png');
  const resDup1 = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
    body: formDup1,
  });
  const dataDup1 = await resDup1.json();

  const formDup2 = new FormData();
  formDup2.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'duplicate-name.png');
  const resDup2 = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
    body: formDup2,
  });
  const dataDup2 = await resDup2.json();

  assert(
    dataDup1.media?.id !== dataDup2.media?.id &&
      dataDup1.media?.storageKey !== dataDup2.media?.storageKey,
    'Identical original file names receive unique UUID storage keys (no collision/overwriting)',
  );

  // 4. Role & Ownership Checks on Upload
  console.log('\n--- 5. Upload Role & Purpose Boundaries ---');
  // 4.1 Student uploading with TEACHER_FEEDBACK -> 403
  const formStudentFeedback = new FormData();
  formStudentFeedback.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'feedback.png');
  formStudentFeedback.append('purpose', 'TEACHER_FEEDBACK');
  const sfRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.student}` },
    body: formStudentFeedback,
  });
  assert(sfRes.status === 403, 'Student uploading with purpose=TEACHER_FEEDBACK returns 403 Forbidden');

  // 4.2 Student attaching media directly to Question Bank question -> 403
  const formStudentQ = new FormData();
  formStudentQ.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'q.png');
  formStudentQ.append('questionId', 'dummy-question-id');
  const sqRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.student}` },
    body: formStudentQ,
  });
  assert(sqRes.status === 403, 'Student attempting to attach media to a question returns 403 Forbidden');

  // 5. File Retrieval & Cross-Tenant Isolation
  console.log('\n--- 6. Media Retrieval, Streaming & Multi-Tenant Isolation ---');
  // 5.1 Teacher retrieving their uploaded media -> 200 OK
  const getMediaRes = await fetch(`${API}/media/${teacherMediaId}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(getMediaRes.status === 200, 'Teacher can retrieve uploaded media stream (200 OK)');

  // 5.2 SuperAdmin retrieving School 1 media -> 200 OK
  const getSuperRes = await fetch(`${API}/media/${teacherMediaId}`, {
    headers: { Authorization: `Bearer ${tokens.superadmin}` },
  });
  assert(getSuperRes.status === 200, 'SuperAdmin can retrieve media across all schools (200 OK)');

  // 5.3 SchoolAdmin 2 from different school attempting to retrieve School 1 media -> 403 Forbidden
  if (school2AdminToken) {
    const crossSchoolRes = await fetch(`${API}/media/${teacherMediaId}`, {
      headers: { Authorization: `Bearer ${school2AdminToken}` },
    });
    assert(crossSchoolRes.status === 403, 'User from School 2 cannot access School 1 media (403 Forbidden)');
  }

  // 6. Published Exam Media Protection & Student Answer Privacy
  console.log('\n--- 7. Published Exam Media Protection & Privacy ---');
  // Create a dedicated class and course in School 1 and assign teacher and student
  const testClassRes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({ name: `کلاس تخصصی ریاضی ${suffix}`, gradeLevel: 'یازدهم', academicYear: '1403-1404' }),
  });
  const testClass = await testClassRes.json();

  const testCourseRes = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({ name: `حسابان ۲ ${suffix}`, code: `CALC-${suffix}` }),
  });
  const testCourse = await testCourseRes.json();

  const teacherMe = await (await fetch(`${API}/auth/me`, { headers: { Authorization: `Bearer ${tokens.teacher}` } })).json();
  const studentMe = await (await fetch(`${API}/auth/me`, { headers: { Authorization: `Bearer ${tokens.student}` } })).json();

  await fetch(`${API}/classes/${testClass.id}/assign-teacher`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({ teacherProfileId: teacherMe.teacherProfile?.id, courseId: testCourse.id }),
  });

  await fetch(`${API}/classes/${testClass.id}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({ studentProfileId: studentMe.studentProfile?.id }),
  });

  if (student2User?.studentProfile?.id) {
    await fetch(`${API}/classes/${testClass.id}/enroll`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
      body: JSON.stringify({ studentProfileId: student2User.studentProfile.id }),
    });
  }

  // Upload an image specifically for a question
  const formQImg = new FormData();
  formQImg.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'geometry.png');
  formQImg.append('purpose', 'QUESTION_BODY');
  const qImgUploadRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
    body: formQImg,
  });
  const qImgData = await qImgUploadRes.json();
  const questionMediaId = qImgData.media.id;

  // Create question in bank with this media
  const createQRes = await fetch(`${API}/exams/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      courseId: testCourse?.id,
      title: `مسئله هندسه با شکل ${suffix}`,
      content: 'با توجه به شکل زیر، زاویه $x$ را محاسبه نمایید: $$\\sin(x) = \\frac{1}{2}$$',
      type: 'MULTIPLE_CHOICE',
      difficulty: 'MEDIUM',
      defaultScore: 3,
      explanation: 'با توجه به دایره مثلثاتی، $x = 30^\\circ$ یا $\\frac{\\pi}{6}$ رادیان است.',
      media: [{ mediaId: questionMediaId, purpose: 'QUESTION_BODY', order: 0 }],
      options: [
        { text: '$30^\\circ$', isCorrect: true, orderIndex: 0 },
        { text: '$45^\\circ$', isCorrect: false, orderIndex: 1 },
      ],
    }),
  });
  const createdQ = await createQRes.json();
  assert(createQRes.status === 201 && createdQ.id, 'Created Question Bank question with formula and media attachment');

  // Create exam and attach question
  const now = new Date();
  const startAt = new Date(now.getTime() - 5 * 60 * 1000).toISOString();
  const endAt = new Date(now.getTime() + 60 * 60 * 1000).toISOString();

  const createExamRes = await fetch(`${API}/exams`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      classId: testClass?.id,
      courseId: testCourse?.id,
      title: `آزمون ریاضیات کنکور ${suffix}`,
      durationMinutes: 45,
      totalScore: 20,
      passingScore: 10,
      startAt,
      endAt,
    }),
  });
  const examData = await createExamRes.json();
  assert(createExamRes.status === 201, 'Created Exam in DRAFT status');

  // Add question to exam
  const addQRes = await fetch(`${API}/exams/${examData.id}/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
    body: JSON.stringify({
      questions: [{ questionId: createdQ.id, score: 3 }],
    }),
  });
  assert(addQRes.status === 201, 'Added question with media to exam');

  // Publish exam
  const pubRes = await fetch(`${API}/exams/${examData.id}/publish`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(pubRes.status === 200, 'Published exam successfully');

  // Try to delete media attached to this published exam -> 403 Forbidden
  const deletePublishedMediaRes = await fetch(`${API}/media/${questionMediaId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(
    deletePublishedMediaRes.status === 403,
    'Deleting media attached to an active/published exam returns 403 Forbidden',
  );

  // 7. Student Answer Media & Privacy Isolation
  console.log('\n--- 8. Student Answer Media Privacy ---');
  // Student 1 starts exam
  const startExamRes = await fetch(`${API}/exams/${examData.id}/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
  });
  const startData = await startExamRes.json();
  assert(startExamRes.status === 201, 'Student 1 started the online exam');

  const examQuestionId = startData.questions?.[0]?.id;
  const attemptId = startData.attempt?.id;

  // Student 1 uploads answer handwritten solution photo
  const formStudentAns = new FormData();
  formStudentAns.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'student_solution.png');
  formStudentAns.append('purpose', 'STUDENT_ANSWER');
  formStudentAns.append('examAttemptId', attemptId);
  formStudentAns.append('examQuestionId', examQuestionId);

  const uploadAnsRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.student}` },
    body: formStudentAns,
  });
  const uploadAnsData = await uploadAnsRes.json();
  assert(uploadAnsRes.status === 201, 'Student 1 uploaded answer handwritten solution photo (201 Created)');
  const studentAnsMediaId = uploadAnsData.media.id;

  // Student 1 can view their own answer media
  const getOwnAnswerRes = await fetch(`${API}/media/${studentAnsMediaId}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(getOwnAnswerRes.status === 200, 'Student 1 can access their own uploaded answer media');

  // Student 2 attempts to view Student 1's answer media -> 403 Forbidden
  if (student2Token && student2Token !== tokens.student) {
    const getOtherAnswerRes = await fetch(`${API}/media/${studentAnsMediaId}`, {
      headers: { Authorization: `Bearer ${student2Token}` },
    });
    assert(
      getOtherAnswerRes.status === 403,
      'Student 2 cannot access Student 1 answer media (403 Forbidden - privacy enforced)',
    );
  }

  // Teacher can view Student 1's answer media for grading -> 200 OK
  const getTeacherAnsRes = await fetch(`${API}/media/${studentAnsMediaId}`, {
    headers: { Authorization: `Bearer ${tokens.teacher}` },
  });
  assert(getTeacherAnsRes.status === 200, 'Teacher can access student answer media for grading (200 OK)');

  // 8. Question Explanation Leak Prevention
  console.log('\n--- 9. Question Explanation Leak Prevention ---');
  // Upload an explanation image
  const formExpImg = new FormData();
  formExpImg.append('file', new Blob([validPngBuffer], { type: 'image/png' }), 'explanation.png');
  formExpImg.append('purpose', 'QUESTION_EXPLANATION');
  formExpImg.append('questionId', createdQ.id);
  const expUploadRes = await fetch(`${API}/media/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokens.teacher}` },
    body: formExpImg,
  });
  const expData = await expUploadRes.json();
  assert(expUploadRes.status === 201, 'Uploaded explanation image attached to question');

  const expMediaId = expData.media.id;
  // Student 1 has exam attempt IN_PROGRESS -> accessing explanation media returns 403 Forbidden
  const studentAccessExpRes = await fetch(`${API}/media/${expMediaId}`, {
    headers: { Authorization: `Bearer ${tokens.student}` },
  });
  assert(
    studentAccessExpRes.status === 403,
    'Student blocked from accessing question explanation media before exam is finalized (403 Forbidden)',
  );

  // 9. Orphan Media Cleanup Endpoint
  console.log('\n--- 10. Orphan Media Cleanup Endpoint ---');
  // Student trying to cleanup orphans -> 403
  const studentCleanupRes = await fetch(`${API}/media/cleanup-orphans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.student}` },
    body: JSON.stringify({ olderThanHours: 0 }),
  });
  assert(studentCleanupRes.status === 403, 'Student calling cleanup-orphans returns 403 Forbidden');

  // SchoolAdmin calling cleanup-orphans -> 201/200
  const adminCleanupRes = await fetch(`${API}/media/cleanup-orphans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.schooladmin}` },
    body: JSON.stringify({ olderThanHours: 0 }),
  });
  const adminCleanupData = await adminCleanupRes.json();
  assert(
    adminCleanupRes.status === 201 || adminCleanupRes.status === 200,
    `Admin successfully triggers orphan cleanup (deletedCount: ${adminCleanupData.deletedCount ?? 0})`,
  );

  // 10. Rich Math (LaTeX / KaTeX) & XSS Security Verification
  console.log('\n--- 11. Rich Math (LaTeX / KaTeX) & XSS Protection Verification ---');
  let katex;
  try {
    katex = require('../frontend/node_modules/katex');
  } catch {
    katex = require('katex');
  }

  // Test 1: Inline Math Tokenizer & Renderer
  const inlineFormula = 'x^2 + y^2 = r^2';
  const renderedInline = katex.renderToString(inlineFormula, { displayMode: false, throwOnError: false, trust: false });
  assert(
    renderedInline.includes('katex') && !renderedInline.includes('<script>'),
    'KaTeX renders inline math into safe KaTeX HTML elements',
  );

  // Test 2: Block Math Tokenizer & Renderer
  const blockFormula = '\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}';
  const renderedBlock = katex.renderToString(blockFormula, { displayMode: true, throwOnError: false, trust: false });
  assert(
    renderedBlock.includes('katex-display') && renderedBlock.includes('sqrt'),
    'KaTeX renders block math with displayMode: true',
  );

  // Test 3: XSS Neutralization
  const maliciousPayload = '<script>alert("xss")</script>';
  const renderedMalicious = katex.renderToString(maliciousPayload, { displayMode: false, throwOnError: false, trust: false });
  assert(
    !renderedMalicious.includes('<script>') && !renderedMalicious.includes('onerror'),
    'KaTeX trust:false neutralizes HTML/script injection in formula tokens',
  );

  // Test 4: Persian & Mixed Text Compatibility
  const mixedText = 'اگر $f(x) = 2x + 1$ باشد، حاصل $f(3)$ را بیابید.';
  const regex = /(\$\$[\s\S]*?\$\$|\$[^\$\n]+?\$)/g;
  const matches = mixedText.match(regex);
  assert(
    matches?.length === 2 && matches[0] === '$f(x) = 2x + 1$' && matches[1] === '$f(3)$',
    'Mixed Persian and LaTeX math expressions correctly parsed into formulas and text nodes',
  );

  // =========================================================================
  // Summary
  // =========================================================================
  console.log('\n=================================================================');
  const total = results.length;
  const passed = results.filter((r) => r.pass).length;
  const failed = total - passed;
  console.log(`Phase 6 Test Results: ${passed}/${total} PASSED (${failed} failed)`);
  console.log('=================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

phase6TestSuite().catch((err) => {
  console.error('Test Suite Error:', err);
  process.exit(1);
});
