import { PrismaClient, Role, ParentRelationship, TaskPriority, TaskStatus, WorkReportStatus, AssignmentStatus, StudyPlanItemStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting comprehensive database seeding...');

  // 1. Clean existing records in reverse dependency order
  await prisma.workReport.deleteMany();
  await prisma.studyPlanItem.deleteMany();
  await prisma.studyPlan.deleteMany();
  await prisma.assignmentSubmission.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.classTeacher.deleteMany();
  await prisma.course.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.parentStudent.deleteMany();
  await prisma.parentProfile.deleteMany();
  await prisma.class.deleteMany();
  await prisma.task.deleteMany();
  await prisma.studentProfile.deleteMany();
  await prisma.teacherProfile.deleteMany();
  await prisma.counselorProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.school.deleteMany();

  const defaultPasswordHash = await bcrypt.hash('Password123!', 10);

  // 2. Create Super Admin (Platform Manager)
  const superAdmin = await prisma.user.create({
    data: {
      username: 'superadmin',
      email: 'superadmin@school.ir',
      passwordHash: defaultPasswordHash,
      firstName: 'علیرضا',
      lastName: 'تهرانی',
      nationalCode: '0011223344',
      phone: '09121111111',
      role: Role.SUPER_ADMIN,
    },
  });
  console.log('✅ Super Admin created: superadmin');

  // 3. Create Demo School
  const alborzSchool = await prisma.school.create({
    data: {
      name: 'دبیرستان ماندگار البرز',
      code: 'ALBORZ-101',
      address: 'تهران، خیابان انقلاب، چهارراه حافظ، دبیرستان البرز',
      phone: '021-66400000',
      maxStudents: 800,
      maxTeachers: 60,
      maxUsers: 1000,
      isActive: true,
    },
  });

  const allamehSchool = await prisma.school.create({
    data: {
      name: 'دبیرستان استعدادهای درخشان علامه حلی',
      code: 'HELLI-202',
      address: 'تهران، خیابان شریعتی',
      phone: '021-77889900',
      maxStudents: 600,
      maxTeachers: 50,
      maxUsers: 750,
      isActive: true,
    },
  });
  console.log('✅ Schools created: البرز and علامه حلی');

  // 4. Create School Admin
  const schoolAdmin = await prisma.user.create({
    data: {
      username: 'schooladmin',
      email: 'admin@alborz.ir',
      passwordHash: defaultPasswordHash,
      firstName: 'محمد',
      lastName: 'رضایی',
      nationalCode: '0022334455',
      phone: '09122222222',
      role: Role.SCHOOL_ADMIN,
      schoolId: alborzSchool.id,
    },
  });
  console.log('✅ School Admin created: schooladmin');

  // 5. Create Vice Principal
  const vicePrincipal = await prisma.user.create({
    data: {
      username: 'viceprincipal',
      email: 'vp@alborz.ir',
      passwordHash: defaultPasswordHash,
      firstName: 'حسین',
      lastName: 'کریمی',
      nationalCode: '0033445566',
      phone: '09123333333',
      role: Role.VICE_PRINCIPAL,
      schoolId: alborzSchool.id,
    },
  });
  console.log('✅ Vice Principal created: viceprincipal');

  // 6. Create Teacher and Profile
  const teacherUser = await prisma.user.create({
    data: {
      username: 'teacher',
      email: 'teacher@alborz.ir',
      passwordHash: defaultPasswordHash,
      firstName: 'دکتر بهرام',
      lastName: 'افشار',
      nationalCode: '0044556677',
      phone: '09124444444',
      role: Role.TEACHER,
      schoolId: alborzSchool.id,
    },
  });

  const teacherProfile = await prisma.teacherProfile.create({
    data: {
      userId: teacherUser.id,
      schoolId: alborzSchool.id,
      specialization: 'ریاضیات، حسابان و گسسته',
      degree: 'دکتری آموزش ریاضی',
      employeeCode: 'T-8821',
    },
  });
  console.log('✅ Teacher created: teacher');

  // 7. Create Counselor and Profile
  const counselorUser = await prisma.user.create({
    data: {
      username: 'counselor',
      email: 'counselor@alborz.ir',
      passwordHash: defaultPasswordHash,
      firstName: 'سید مهران',
      lastName: 'موسوی',
      nationalCode: '0055667788',
      phone: '09125555555',
      role: Role.COUNSELOR,
      schoolId: alborzSchool.id,
    },
  });

  const counselorProfile = await prisma.counselorProfile.create({
    data: {
      userId: counselorUser.id,
      schoolId: alborzSchool.id,
      specialization: 'هدایت تحصیلی، مشاوره انگیزشی و کنکور سراسری',
      roomNumber: 'اتاق مشاوره ۲۰۴',
    },
  });
  console.log('✅ Counselor created: counselor');

  // 8. Create Student and Profile (Assigned to Counselor)
  const studentUser = await prisma.user.create({
    data: {
      username: 'student',
      email: 'student@alborz.ir',
      passwordHash: defaultPasswordHash,
      firstName: 'آرمان',
      lastName: 'امیدی',
      nationalCode: '0066778899',
      phone: '09126666666',
      role: Role.STUDENT,
      schoolId: alborzSchool.id,
    },
  });

  const studentProfile = await prisma.studentProfile.create({
    data: {
      userId: studentUser.id,
      schoolId: alborzSchool.id,
      counselorId: counselorProfile.id,
      gradeLevel: 'یازدهم',
      major: 'ریاضی و فیزیک',
      studentNumber: '40311029',
    },
  });
  console.log('✅ Student created: student');

  // 8.5. Create Parent and Link to Student
  const parentUser = await prisma.user.create({
    data: {
      username: 'parent',
      email: 'parent@alborz.ir',
      passwordHash: defaultPasswordHash,
      firstName: 'محمدرضا',
      lastName: 'امیدی',
      nationalCode: '0077889900',
      phone: '09127777777',
      role: Role.PARENT,
      schoolId: alborzSchool.id,
    },
  });

  const parentProfile = await prisma.parentProfile.create({
    data: {
      userId: parentUser.id,
      schoolId: alborzSchool.id,
      phone: '09127777777',
    },
  });

  await prisma.parentStudent.create({
    data: {
      parentId: parentProfile.id,
      studentId: studentProfile.id,
      relationship: ParentRelationship.FATHER,
      isPrimary: true,
    },
  });
  console.log('✅ Parent created: parent (linked to student)');

  // 9. Create Courses & Class & Enrollment
  const courseCalculus = await prisma.course.create({
    data: {
      name: 'حسابان ۱',
      code: 'CALC-11',
      schoolId: alborzSchool.id,
      status: 'ACTIVE',
    },
  });

  const coursePhysics = await prisma.course.create({
    data: {
      name: 'فیزیک ۲',
      code: 'PHYS-11',
      schoolId: alborzSchool.id,
      status: 'ACTIVE',
    },
  });

  const courseGeometry = await prisma.course.create({
    data: {
      name: 'هندسه ۲',
      code: 'GEOM-11',
      schoolId: alborzSchool.id,
      status: 'ACTIVE',
    },
  });
  console.log('✅ Courses created: حسابان ۱, فیزیک ۲, هندسه ۲');

  const classObj = await prisma.class.create({
    data: {
      name: 'کلاس ۲۰۱ ریاضی - پیشرفته',
      gradeLevel: 'یازدهم',
      academicYear: '1403-1404',
      major: 'ریاضی و فیزیک',
      status: 'ACTIVE',
      schoolId: alborzSchool.id,
      teacherId: teacherProfile.id,
    },
  });

  // Assign teacher to class and course
  await prisma.classTeacher.create({
    data: {
      classId: classObj.id,
      teacherId: teacherProfile.id,
      courseId: courseCalculus.id,
    },
  });

  await prisma.enrollment.create({
    data: {
      classId: classObj.id,
      studentId: studentProfile.id,
    },
  });
  console.log('✅ Class, ClassTeacher and Enrollment created: کلاس ۲۰۱ ریاضی');

  // 10. Create Assignments
  const assignment1 = await prisma.assignment.create({
    data: {
      classId: classObj.id,
      teacherId: teacherProfile.id,
      courseId: courseCalculus.id,
      title: 'تمرین‌های فصل ۲ حسابان (حد و پیوستگی)',
      description: 'حل سوالات صفحات ۴۵ تا ۴۸ کتاب درسی و ارسال تصویر پاسخ‌ها در سامانه.',
      status: 'PUBLISHED',
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.assignmentSubmission.create({
    data: {
      assignmentId: assignment1.id,
      studentId: studentProfile.id,
      content: 'پاسخ کامل تمرین‌های حد و پیوستگی حل شد و فایل به پیوست ارائه می‌گردد.',
      status: AssignmentStatus.SUBMITTED,
      feedback: 'پاسخ‌ها به خوبی تشریح شده است.',
      score: 19.5,
    },
  });
  console.log('✅ Assignment and Submission created');

  // 11. Create Generic Tasks
  await prisma.task.create({
    data: {
      schoolId: alborzSchool.id,
      creatorId: schoolAdmin.id,
      assigneeId: teacherUser.id,
      title: 'ثبت نمرات مستمر ماهانه در کارتابل',
      description: 'لطفاً حداکثر تا چهارشنبه نمرات مستمر کلاس ۲۰۱ را وارد نمایید.',
      priority: TaskPriority.HIGH,
      status: TaskStatus.IN_PROGRESS,
      dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.task.create({
    data: {
      schoolId: alborzSchool.id,
      creatorId: counselorUser.id,
      assigneeId: studentUser.id,
      title: 'حل ۵۰ تست کنکور مبحث مثلثات',
      description: 'بررسی تست‌های کنکور ۳ سال اخیر و یادداشت اشکالات برای جلسه مشاوره بعدی.',
      priority: TaskPriority.MEDIUM,
      status: TaskStatus.TODO,
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.task.create({
    data: {
      schoolId: alborzSchool.id,
      creatorId: schoolAdmin.id,
      assigneeId: vicePrincipal.id,
      title: 'بررسی غیبت‌های غیرموجه هفته جاری',
      description: 'تماس با اولیای دانش‌آموزانی که بیش از ۲ روز غیبت داشته‌اند.',
      priority: TaskPriority.URGENT,
      status: TaskStatus.TODO,
      dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
    },
  });
  console.log('✅ Tasks created');

  // 12. Create Study Plan & Items
  const studyPlan = await prisma.studyPlan.create({
    data: {
      schoolId: alborzSchool.id,
      counselorId: counselorProfile.id,
      studentId: studentProfile.id,
      title: 'برنامه مطالعاتی هفتگی - فاز تثبیت نیم‌سال اول',
      startDate: new Date(),
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      notes: 'تأکید بر مرور مفهومی حسابان و خلاصه‌نویسی فیزیک.',
    },
  });

  await prisma.studyPlanItem.createMany({
    data: [
      {
        studyPlanId: studyPlan.id,
        title: 'مطالعه درس‌نامه قضایای حد',
        subject: 'حسابان ۱',
        activityType: 'مطالعه مفهومی',
        dayOfWeek: 0, // شنبه
        scheduledTime: '16:00',
        durationMinutes: 75,
        priority: TaskPriority.HIGH,
        isCompleted: true,
        status: StudyPlanItemStatus.COMPLETED,
      },
      {
        studyPlanId: studyPlan.id,
        title: 'تست‌زنی دینامیک و قوانین نیوتون',
        subject: 'فیزیک ۲',
        activityType: 'تست‌زنی زمان‌دار',
        dayOfWeek: 1, // یکشنبه
        scheduledTime: '17:30',
        durationMinutes: 90,
        priority: TaskPriority.MEDIUM,
        isCompleted: false,
        status: StudyPlanItemStatus.IN_PROGRESS,
      },
      {
        studyPlanId: studyPlan.id,
        title: 'خلاصه‌نویسی استوکیومتری و واکنش‌ها',
        subject: 'شیمی ۲',
        activityType: 'خلاصه‌نویسی و حفظیات',
        dayOfWeek: 2, // دوشنبه
        scheduledTime: '18:00',
        durationMinutes: 60,
        priority: TaskPriority.LOW,
        isCompleted: false,
        status: StudyPlanItemStatus.TODO,
      },
      {
        studyPlanId: studyPlan.id,
        title: 'حل تمارین کتاب درسی هندسه تحلیلی',
        subject: 'هندسه ۲',
        activityType: 'حل تمرین',
        dayOfWeek: 3, // سه‌شنبه
        scheduledTime: '16:30',
        durationMinutes: 80,
        priority: TaskPriority.MEDIUM,
        isCompleted: false,
        status: StudyPlanItemStatus.TODO,
      },
    ],
  });
  console.log('✅ Study Plan and Items created');

  // 13. Create Work Reports (Student daily logs)
  await prisma.workReport.create({
    data: {
      schoolId: alborzSchool.id,
      studentId: studentProfile.id,
      reportDate: new Date(),
      startTime: '16:00',
      endTime: '17:20',
      durationMinutes: 80,
      activity: 'مطالعه فصل ۲ حسابان و حل ۱۵ تست تالیفی',
      description: 'مبحث حد و رفع ابهام مرور شد و اشکالات در دفتر ثبت شد.',
      status: WorkReportStatus.DONE,
      notes: 'تمرکز عالی بود.',
    },
  });

  await prisma.workReport.create({
    data: {
      schoolId: alborzSchool.id,
      studentId: studentProfile.id,
      reportDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
      startTime: '18:00',
      endTime: '19:30',
      durationMinutes: 90,
      activity: 'تست‌زنی فیزیک مبحث الکتریسیته ساکن',
      description: '۳۵ تست آموزشی کار شد، درصد تخمینی ۶۵٪.',
      status: WorkReportStatus.DONE,
      notes: 'نیاز به مرور مجدد فرمول‌های خازن.',
    },
  });
  console.log('✅ Work Reports created');

  console.log('🎉 Seeding successfully completed! All 6 roles are ready.');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
