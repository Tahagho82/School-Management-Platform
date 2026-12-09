/**
 * Phase 10 Automated Verification Test Suite
 * Scheduling, Calendar & Attendance (زمان‌بندی، تقویم آموزشی و حضور و غیاب)
 */

const API = process.env.API_URL || 'http://localhost:4000/api';

async function runPhase10TestSuite() {
  console.log('================================================================');
  console.log('🎯  PHASE 10 TEST SUITE: SCHEDULING, CALENDAR & ATTENDANCE');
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
  // SECTION 1: Multi-Role Authentication & Baseline Setup
  // -------------------------------------------------------------
  console.log('--- 1. Multi-Role Authentication & Baseline Setup ---');
  const baseRoles = ['superadmin', 'schooladmin', 'viceprincipal', 'teacher', 'counselor', 'student'];
  const tokens = {};
  const userProfiles = {};

  for (const r of baseRoles) {
    const res = await fetch(`${API}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: r, password: 'Password123!' }),
    });
    const body = await res.json();
    assert(res.status === 200 && !!body.accessToken, `Authenticated as ${r}`);
    tokens[r] = body.accessToken;
    userProfiles[r] = body.user;
  }

  const schoolAId = userProfiles.schooladmin.schoolId;
  const schoolId = schoolAId;
  assert(!!schoolId, `Target School ID resolved: ${schoolId}`);

  // Create Parent user for testing Parent blocking
  const parentUsername = `parent_test_${suffix}`;
  const createParentRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokens.schooladmin}`,
    },
    body: JSON.stringify({
      username: parentUsername,
      password: 'Password123!',
      firstName: 'ولی',
      lastName: 'دانش‌آموز',
      role: 'PARENT',
      schoolId: schoolAId,
    }),
  });
  const loginParentRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: parentUsername, password: 'Password123!' }),
  });
  const loginParentData = await loginParentRes.json();
  tokens.parent = loginParentData.accessToken;
  userProfiles.parent = loginParentData.user;
  assert(!!tokens.parent, 'Created and authenticated Parent user');

  const superHeaders = { Authorization: `Bearer ${tokens.superadmin}`, 'Content-Type': 'application/json' };
  const adminHeaders = { Authorization: `Bearer ${tokens.schooladmin}`, 'Content-Type': 'application/json' };
  const teacherHeaders = { Authorization: `Bearer ${tokens.teacher}`, 'Content-Type': 'application/json' };
  const studentHeaders = { Authorization: `Bearer ${tokens.student}`, 'Content-Type': 'application/json' };
  const parentHeaders = { Authorization: `Bearer ${tokens.parent}`, 'Content-Type': 'application/json' };

  // Create a second teacher in the school for conflict and isolation testing
  console.log('\n--- 2. Setting up Academic Structure (Classes, Courses, Teachers) ---');
  let teacherProfileId = userProfiles.teacher?.teacherProfile?.id;
  if (!teacherProfileId) {
    const profRes = await fetch(`${API}/users/profile`, { headers: teacherHeaders });
    const prof = await profRes.json();
    teacherProfileId = prof.teacherProfile?.id;
  }
  assert(!!teacherProfileId, `Primary Teacher Profile ID: ${teacherProfileId}`);

  // Create or retrieve Course
  const courseRes = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ name: `ریاضیات تست ۱۰_${suffix}`, code: `MATH10_${suffix}` }),
  });
  const course = await courseRes.json();
  const courseId = course.id;
  assert(!!courseId, `Course created: ${course.name}`);

  // Create Course 2
  const course2Res = await fetch(`${API}/classes/courses`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ name: `فیزیک تست ۱۰_${suffix}`, code: `PHYS10_${suffix}` }),
  });
  const course2 = await course2Res.json();
  const course2Id = course2.id;
  assert(!!course2Id, `Course 2 created: ${course2.name}`);

  // Create Class
  const classRes = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      name: `کلاس دهم الف_${suffix}`,
      gradeLevel: 'دهم',
      academicYear: '1403-1404',
      teacherId: teacherProfileId,
    }),
  });
  const cls = await classRes.json();
  const classId = cls.id;
  assert(!!classId, `Class created: ${cls.name}`);

  // Create Class 2
  const class2Res = await fetch(`${API}/classes`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      name: `کلاس دهم ب_${suffix}`,
      gradeLevel: 'دهم',
      academicYear: '1403-1404',
    }),
  });
  const cls2 = await class2Res.json();
  const class2Id = cls2.id;
  assert(!!class2Id, `Class 2 created: ${cls2.name}`);

  // Enroll demo student in Class 1
  let studentProfileId = userProfiles.student?.studentProfile?.id;
  if (!studentProfileId) {
    const profRes = await fetch(`${API}/users/profile`, { headers: studentHeaders });
    const prof = await profRes.json();
    studentProfileId = prof.studentProfile?.id;
  }
  assert(!!studentProfileId, `Demo Student Profile ID: ${studentProfileId}`);

  const enrollRes = await fetch(`${API}/classes/${classId}/enroll`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ studentProfileId }),
  });
  assert(enrollRes.ok, `Demo student enrolled in class [${enrollRes.status}]`);

  // Create a second teacher for conflict testing
  const t2Username = `teacher2_${suffix}`;
  const t2CreateRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      username: t2Username,
      password: 'Password123!',
      firstName: 'حمید',
      lastName: 'دبیر دوم',
      role: 'TEACHER',
      specialization: 'فیزیک',
    }),
  });
  const t2User = await t2CreateRes.json();
  const teacher2ProfileId = t2User.teacherProfile?.id;
  assert(!!teacher2ProfileId, `Teacher 2 created with profile ID: ${teacher2ProfileId}`);

  // -------------------------------------------------------------
  // SECTION 3: Schedule Management & Conflict Detection Engine
  // -------------------------------------------------------------
  console.log('\n--- 3. Schedule Management & Conflict Detection Engine ---');
  const academicYear = `1403_${suffix}`;
  const room1 = `اتاق ۱۰۱_${suffix}`;
  const room2 = `اتاق ۱۰۲_${suffix}`;
  const room3 = `اتاق ۱۰۳_${suffix}`;

  // Test 3.1: Invalid time boundaries (startTime >= endTime)
  const invalidTimeRes = await fetch(`${API}/schedules`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      classId,
      courseId,
      teacherId: teacherProfileId,
      dayOfWeek: 'SATURDAY',
      startTime: '10:00',
      endTime: '08:30',
      room: room1,
      academicYear,
    }),
  });
  assert(invalidTimeRes.status === 400, 'Invalid time range (startTime >= endTime) returns 400 Bad Request');

  // Test 3.2: Valid Schedule Creation (Saturday 08:00 - 09:30)
  const sched1Res = await fetch(`${API}/schedules`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      classId,
      courseId,
      teacherId: teacherProfileId,
      dayOfWeek: 'SATURDAY',
      startTime: '08:00',
      endTime: '09:30',
      room: room1,
      academicYear,
    }),
  });
  assert(sched1Res.status === 201, `Valid schedule created (Saturday 08:00-09:30) [${sched1Res.status}]`);
  const sched1 = await sched1Res.json();
  const schedule1Id = sched1.id;

  // Test 3.3: Teacher Conflict Detection (Same teacher, same day, overlapping: 08:30 - 10:00)
  const teacherConflictRes = await fetch(`${API}/schedules`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      classId: class2Id,
      courseId: course2Id,
      teacherId: teacherProfileId, // Same teacher
      dayOfWeek: 'SATURDAY',
      startTime: '08:30',
      endTime: '10:00',
      room: room2,
      academicYear,
    }),
  });
  assert(teacherConflictRes.status === 409, `Teacher conflict detected and rejected with 409 Conflict [${teacherConflictRes.status}]`);

  // Test 3.4: Class Conflict Detection (Same class, same day, overlapping: 09:00 - 10:30)
  const classConflictRes = await fetch(`${API}/schedules`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      classId, // Same class
      courseId: course2Id,
      teacherId: teacher2ProfileId,
      dayOfWeek: 'SATURDAY',
      startTime: '09:00',
      endTime: '10:30',
      room: room3,
      academicYear,
    }),
  });
  assert(classConflictRes.status === 409, `Class conflict detected and rejected with 409 Conflict [${classConflictRes.status}]`);

  // Test 3.5: Room Conflict Detection (Same room, same day, overlapping: 09:00 - 10:30)
  const roomConflictRes = await fetch(`${API}/schedules`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      classId: class2Id,
      courseId: course2Id,
      teacherId: teacher2ProfileId,
      dayOfWeek: 'SATURDAY',
      startTime: '09:00',
      endTime: '10:30',
      room: room1, // Same room
      academicYear,
    }),
  });
  assert(roomConflictRes.status === 409, `Room conflict detected and rejected with 409 Conflict [${roomConflictRes.status}]`);

  // Test 3.6: Non-overlapping Schedule Creation (Saturday 09:30 - 11:00) -> MUST SUCCEED
  const sched2Res = await fetch(`${API}/schedules`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      classId,
      courseId: course2Id,
      teacherId: teacher2ProfileId,
      dayOfWeek: 'SATURDAY',
      startTime: '09:30',
      endTime: '11:00',
      room: room1,
      academicYear,
    }),
  });
  assert(sched2Res.status === 201, `Non-overlapping schedule created successfully (09:30-11:00) [${sched2Res.status}]`);

  // Test 3.7: Query schedules by classId
  const listSchedRes = await fetch(`${API}/schedules?classId=${classId}`, { headers: adminHeaders });
  const listSched = await listSchedRes.json();
  assert(Array.isArray(listSched) && listSched.length >= 2, `Schedules listed for class (${listSched.length} found)`);

  // -------------------------------------------------------------
  // SECTION 4: Session Generation & Deduplication
  // -------------------------------------------------------------
  console.log('\n--- 4. Session Generation & Deduplication ---');

  // Test 4.1: Generate sessions for a 2-week date range
  const today = new Date();
  const startDateStr = today.toISOString().split('T')[0];
  const nextTwoWeeks = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
  const endDateStr = nextTwoWeeks.toISOString().split('T')[0];

  const gen1Res = await fetch(`${API}/schedules/generate-sessions`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      startDate: startDateStr,
      endDate: endDateStr,
      classId,
      academicYear,
    }),
  });
  assert(gen1Res.ok, `Session generation executed for 2 weeks [${gen1Res.status}]`);
  const gen1 = await gen1Res.json();
  assert(gen1.generatedCount > 0, `Initial sessions generated: ${gen1.generatedCount} sessions created`);

  // Test 4.2: Deduplication Test (Run generation again for the exact same date range)
  const gen2Res = await fetch(`${API}/schedules/generate-sessions`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      startDate: startDateStr,
      endDate: endDateStr,
      classId,
      academicYear,
    }),
  });
  const gen2 = await gen2Res.json();
  assert(gen2.generatedCount === 0, `Deduplication verified: 0 new sessions generated on rerun`);
  assert(gen2.existingCount > 0, `Deduplication counted existing sessions: ${gen2.existingCount}`);

  // Test 4.3: Query generated sessions
  const sessionsRes = await fetch(`${API}/sessions?classId=${classId}`, { headers: adminHeaders });
  const sessions = await sessionsRes.json();
  assert(Array.isArray(sessions) && sessions.length > 0, `Generated sessions retrieved (${sessions.length} sessions)`);
  const targetSession = sessions.find((s) => s.teacherId === teacherProfileId) || sessions[0];
  const targetSessionId = targetSession.id;

  // -------------------------------------------------------------
  // SECTION 5: Attendance Recording & Bulk Transaction
  // -------------------------------------------------------------
  console.log('\n--- 5. Attendance Recording & Bulk Transaction ---');

  // Test 5.1: Get session attendance roster
  const rosterRes = await fetch(`${API}/attendance/sessions/${targetSessionId}`, { headers: teacherHeaders });
  assert(rosterRes.ok, `Session attendance roster fetched by teacher [${rosterRes.status}]`);
  const roster = await rosterRes.json();
  assert(roster.session && roster.students, 'Roster payload contains session metadata and students array');
  const enrolledInRoster = roster.students.find((s) => s.studentId === studentProfileId);
  assert(!!enrolledInRoster, `Enrolled student found in session roster: ${enrolledInRoster?.firstName} ${enrolledInRoster?.lastName}`);

  // Test 5.2: Teacher Bulk Record Attendance (Mark student as PRESENT)
  const bulk1Res = await fetch(`${API}/attendance/sessions/${targetSessionId}/bulk`, {
    method: 'POST',
    headers: teacherHeaders,
    body: JSON.stringify({
      records: [
        {
          studentId: studentProfileId,
          status: 'PRESENT',
          note: 'حضور به موقع در کلاس درس',
        },
      ],
      markSessionCompleted: true,
    }),
  });
  assert(bulk1Res.ok, `Teacher successfully recorded attendance [${bulk1Res.status}]`);
  const bulk1 = await bulk1Res.json();
  assert(bulk1.count === 1, `Recorded attendance for 1 student`);

  // Test 5.3: Verify session status updated to COMPLETED
  const sessionDetailRes = await fetch(`${API}/sessions/${targetSessionId}`, { headers: adminHeaders });
  const sessionDetail = await sessionDetailRes.json();
  assert(sessionDetail.status === 'COMPLETED', `Session status automatically transitioned to COMPLETED`);

  // Test 5.4: Idempotent Upsert (Update student attendance to LATE)
  const bulkUpdateRes = await fetch(`${API}/attendance/sessions/${targetSessionId}/bulk`, {
    method: 'POST',
    headers: teacherHeaders,
    body: JSON.stringify({
      records: [
        {
          studentId: studentProfileId,
          status: 'LATE',
          note: 'تأخیر ۱۰ دقیقه‌ای',
        },
      ],
    }),
  });
  assert(bulkUpdateRes.ok, `Attendance updated to LATE cleanly via upsert [${bulkUpdateRes.status}]`);

  // Test 5.5: Foreign student protection (Attempting to record attendance for unenrolled student)
  const fakeStudentBulkRes = await fetch(`${API}/attendance/sessions/${targetSessionId}/bulk`, {
    method: 'POST',
    headers: teacherHeaders,
    body: JSON.stringify({
      records: [
        {
          studentId: 'non-existent-student-uuid',
          status: 'ABSENT',
        },
      ],
    }),
  });
  assert(fakeStudentBulkRes.status === 400, `Unenrolled foreign student rejected with 400 Bad Request [${fakeStudentBulkRes.status}]`);

  // -------------------------------------------------------------
  // SECTION 6: Attendance Analytics & Student 360 History
  // -------------------------------------------------------------
  console.log('\n--- 6. Attendance Analytics & Student History ---');

  // Test 6.1: Student views own attendance history
  const studentAttRes = await fetch(`${API}/attendance/students/${studentProfileId}`, { headers: studentHeaders });
  assert(studentAttRes.ok, `Student viewed own attendance history [${studentAttRes.status}]`);
  const studentAtt = await studentAttRes.json();
  assert(studentAtt.summary && Array.isArray(studentAtt.records), 'Student attendance contains summary and records');
  assert(studentAtt.summary.totalRecords > 0, `Total recorded sessions: ${studentAtt.summary.totalRecords}`);
  assert(studentAtt.summary.lateCount >= 1, `Late sessions tracked: ${studentAtt.summary.lateCount}`);

  // Test 6.2: Zero-division safety (Student with 0 attendance records)
  // Create a brand new student in the school with 0 attendance
  const zeroStudentUsername = `student_zero_${suffix}`;
  const zeroStudentCreateRes = await fetch(`${API}/users`, {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      username: zeroStudentUsername,
      password: 'Password123!',
      firstName: 'علی',
      lastName: 'صفر',
      role: 'STUDENT',
      gradeLevel: 'دهم',
    }),
  });
  const zeroStudentUser = await zeroStudentCreateRes.json();
  const zeroStudentProfId = zeroStudentUser.studentProfile?.id;

  const zeroAttRes = await fetch(`${API}/attendance/students/${zeroStudentProfId}`, { headers: adminHeaders });
  const zeroAtt = await zeroAttRes.json();
  assert(zeroAtt.summary.totalRecords === 0, 'Zero student has 0 total records');
  assert(zeroAtt.summary.attendanceRate === null, 'Zero division rate safely returns null (not NaN or Infinity)');
  assert(zeroAtt.summary.attendanceRateLabel === 'N/A', 'Zero division rate label safely returns "N/A"');

  // Test 6.3: School Attendance Stats
  const statsRes = await fetch(`${API}/attendance/stats`, { headers: adminHeaders });
  assert(statsRes.ok, `School attendance stats fetched [${statsRes.status}]`);
  const stats = await statsRes.json();
  assert(typeof stats.totalSessions === 'number', `Stats contains totalSessions: ${stats.totalSessions}`);

  // Test 6.4: Student 360 includes Attendance Section
  const s360Res = await fetch(`${API}/students/${studentProfileId}/profile`, { headers: adminHeaders });
  assert(s360Res.ok, `Student 360 profile fetched [${s360Res.status}]`);
  const s360 = await s360Res.json();
  assert(!!s360.attendance, 'Student 360 profile includes attendance section');
  assert(s360.metrics.attendanceRate !== undefined, 'Student 360 metrics includes attendanceRate');

  // -------------------------------------------------------------
  // SECTION 7: Security Scoping & Cross-Tenant IDOR Defense
  // -------------------------------------------------------------
  console.log('\n--- 7. Security Scoping & Cross-Tenant IDOR Defense ---');

  // Test 7.1: Student accessing another student's attendance -> MUST BE 403
  const studentCrossRes = await fetch(`${API}/attendance/students/${zeroStudentProfId}`, { headers: studentHeaders });
  assert(studentCrossRes.status === 403, `Student accessing another student's attendance blocked with 403 Forbidden [${studentCrossRes.status}]`);

  // Test 7.2: Student attempting to mark attendance -> MUST BE 403
  const studentMarkRes = await fetch(`${API}/attendance/sessions/${targetSessionId}/bulk`, {
    method: 'POST',
    headers: studentHeaders,
    body: JSON.stringify({
      records: [{ studentId: studentProfileId, status: 'PRESENT' }],
    }),
  });
  assert(studentMarkRes.status === 403, `Student attempting to mark attendance blocked with 403 Forbidden [${studentMarkRes.status}]`);

  // Test 7.3: Teacher 2 attempting to mark attendance for Teacher 1's session -> MUST BE 403
  // Login as Teacher 2
  const t2LoginRes = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: t2Username, password: 'Password123!' }),
  });
  const t2Login = await t2LoginRes.json();
  const t2Headers = { Authorization: `Bearer ${t2Login.accessToken}`, 'Content-Type': 'application/json' };

  const teacherCrossMarkRes = await fetch(`${API}/attendance/sessions/${targetSessionId}/bulk`, {
    method: 'POST',
    headers: t2Headers,
    body: JSON.stringify({
      records: [{ studentId: studentProfileId, status: 'PRESENT' }],
    }),
  });
  assert(teacherCrossMarkRes.status === 403, `Unauthorized teacher marking another teacher's session blocked with 403 [${teacherCrossMarkRes.status}]`);

  // -------------------------------------------------------------
  // SECTION 8: Unified Calendar API Verification
  // -------------------------------------------------------------
  console.log('\n--- 8. Unified Calendar API Verification ---');

  // Test 8.1: Query Calendar for date window
  const calRes = await fetch(`${API}/calendar?startDate=${startDateStr}&endDate=${endDateStr}`, { headers: adminHeaders });
  assert(calRes.ok, `Unified Calendar endpoint responds with 200 OK [${calRes.status}]`);
  const calEvents = await calRes.json();
  assert(Array.isArray(calEvents), 'Calendar returns array of unified events');

  const sessionEvents = calEvents.filter((e) => e.type === 'CLASS_SESSION');
  assert(sessionEvents.length > 0, `Calendar contains CLASS_SESSION events (${sessionEvents.length} found)`);

  const sampleEvent = sessionEvents[0];
  assert(sampleEvent.id && sampleEvent.title && sampleEvent.date && sampleEvent.start, 'Calendar event has standardized format (id, title, date, start)');

  // Test 8.2: Student Calendar Scoping
  const studentCalRes = await fetch(`${API}/calendar?startDate=${startDateStr}&endDate=${endDateStr}`, { headers: studentHeaders });
  assert(studentCalRes.ok, `Student queries own calendar [${studentCalRes.status}]`);
  const studentCal = await studentCalRes.json();
  assert(Array.isArray(studentCal), `Student calendar returns scoped events (${studentCal.length} events)`);

  // -------------------------------------------------------------
  // SECTION 9: Audit Logging Verification
  // -------------------------------------------------------------
  console.log('\n--- 9. Audit Logging Verification ---');
  const auditLogsRes = await fetch(`${API}/audit-logs?schoolId=${schoolId}&limit=50`, { headers: superHeaders });
  if (auditLogsRes.ok) {
    const auditData = await auditLogsRes.json();
    const logs = auditData.items || auditData.data || (Array.isArray(auditData) ? auditData : []);
    const hasScheduleAudit = logs.some((l) => l.resource === 'SCHEDULE');
    const hasSessionAudit = logs.some((l) => l.resource === 'CLASS_SESSION');
    const hasAttendanceAudit = logs.some((l) => l.resource === 'ATTENDANCE');

    assert(hasScheduleAudit, 'Audit log recorded for SCHEDULE mutations');
    assert(hasSessionAudit, 'Audit log recorded for CLASS_SESSION mutations');
    assert(hasAttendanceAudit, 'Audit log recorded for ATTENDANCE mutations');
  } else {
    console.log('  ⚠️ Note: Audit logs endpoint returned status', auditLogsRes.status);
  }

  // -------------------------------------------------------------
  // FINAL SUMMARY
  // -------------------------------------------------------------
  console.log('\n================================================================');
  const total = results.length;
  const passed = results.filter((r) => r.pass).length;
  const failed = total - passed;
  console.log(`📊 PHASE 10 VERIFICATION SUMMARY: ${passed}/${total} PASS (${failed} FAIL)`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase10TestSuite().catch((e) => {
  console.error('Fatal error in Phase 10 test suite:', e);
  process.exit(1);
});
