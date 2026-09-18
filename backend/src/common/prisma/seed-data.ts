import { Role, ParentRelationship, TaskPriority, TaskStatus, WorkReportStatus, AssignmentStatus, StudyPlanItemStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

export async function seedDatabase(prisma: any) {
  console.log('🌱 Starting automatic database seeding for demo accounts...');

  const defaultPasswordHash = await bcrypt.hash('Password123!', 10);

  // 1. Create Super Admin (Platform Manager)
  const superAdmin = await prisma.user.upsert({
    where: { username: 'superadmin' },
    update: {},
    create: {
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
  console.log('✅ Super Admin ensured: superadmin');

  // 2. Create Demo Schools
  let alborzSchool = await prisma.school.findFirst({ where: { code: 'ALBORZ-101' } });
  if (!alborzSchool) {
    alborzSchool = await prisma.school.create({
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
  }

  let allamehSchool = await prisma.school.findFirst({ where: { code: 'HELLI-202' } });
  if (!allamehSchool) {
    allamehSchool = await prisma.school.create({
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
  }
  console.log('✅ Demo Schools ensured: البرز and علامه حلی');

  // 3. Create School Admin
  const schoolAdmin = await prisma.user.upsert({
    where: { username: 'schooladmin' },
    update: {},
    create: {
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
  console.log('✅ School Admin ensured: schooladmin');

  // 4. Create Vice Principal
  const vicePrincipal = await prisma.user.upsert({
    where: { username: 'viceprincipal' },
    update: {},
    create: {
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
  console.log('✅ Vice Principal ensured: viceprincipal');

  // 5. Create Teacher and Profile
  const teacherUser = await prisma.user.upsert({
    where: { username: 'teacher' },
    update: {},
    create: {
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

  let teacherProfile = await prisma.teacherProfile.findFirst({ where: { userId: teacherUser.id } });
  if (!teacherProfile) {
    teacherProfile = await prisma.teacherProfile.create({
      data: {
        userId: teacherUser.id,
        schoolId: alborzSchool.id,
        specialization: 'ریاضیات، حسابان و گسسته',
        degree: 'دکتری آموزش ریاضی',
        employeeCode: 'T-8821',
      },
    });
  }
  console.log('✅ Teacher profile ensured: teacher');

  // 6. Create Counselor and Profile
  const counselorUser = await prisma.user.upsert({
    where: { username: 'counselor' },
    update: {},
    create: {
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

  let counselorProfile = await prisma.counselorProfile.findFirst({ where: { userId: counselorUser.id } });
  if (!counselorProfile) {
    counselorProfile = await prisma.counselorProfile.create({
      data: {
        userId: counselorUser.id,
        schoolId: alborzSchool.id,
        specialization: 'هدایت تحصیلی، مشاوره انگیزشی و کنکور سراسری',
        roomNumber: 'اتاق مشاوره ۲۰۴',
      },
    });
  }
  console.log('✅ Counselor profile ensured: counselor');

  // 7. Create Student and Profile
  const studentUser = await prisma.user.upsert({
    where: { username: 'student' },
    update: {},
    create: {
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

  let studentProfile = await prisma.studentProfile.findFirst({ where: { userId: studentUser.id } });
  if (!studentProfile) {
    studentProfile = await prisma.studentProfile.create({
      data: {
        userId: studentUser.id,
        schoolId: alborzSchool.id,
        counselorId: counselorProfile.id,
        gradeLevel: 'یازدهم',
        major: 'ریاضی و فیزیک',
        studentNumber: '40311029',
      },
    });
  }
  console.log('✅ Student profile ensured: student');

  // 8. Create Parent and Link
  const parentUser = await prisma.user.upsert({
    where: { username: 'parent' },
    update: {},
    create: {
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

  let parentProfile = await prisma.parentProfile.findFirst({ where: { userId: parentUser.id } });
  if (!parentProfile) {
    parentProfile = await prisma.parentProfile.create({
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
  }
  console.log('✅ Parent profile ensured: parent');

  // 9. Create Courses & Class & Enrollment
  let courseCalculus = await prisma.course.findFirst({ where: { code: 'CALC-11', schoolId: alborzSchool.id } });
  if (!courseCalculus) {
    courseCalculus = await prisma.course.create({
      data: {
        name: 'حسابان ۱',
        code: 'CALC-11',
        schoolId: alborzSchool.id,
        status: 'ACTIVE',
      },
    });
  }

  let coursePhysics = await prisma.course.findFirst({ where: { code: 'PHYS-11', schoolId: alborzSchool.id } });
  if (!coursePhysics) {
    coursePhysics = await prisma.course.create({
      data: {
        name: 'فیزیک ۲',
        code: 'PHYS-11',
        schoolId: alborzSchool.id,
        status: 'ACTIVE',
      },
    });
  }

  let classObj = await prisma.class.findFirst({ where: { name: 'کلاس ۲۰۱ ریاضی - پیشرفته', schoolId: alborzSchool.id } });
  if (!classObj) {
    classObj = await prisma.class.create({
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
  }
  console.log('✅ Class and Courses ensured');

  // 10. Create Assignments & Submissions if none exist
  const assignmentCount = await prisma.assignment.count({ where: { classId: classObj.id } });
  if (assignmentCount === 0) {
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
  }

  // 11. Create Tasks if none exist
  const taskCount = await prisma.task.count({ where: { schoolId: alborzSchool.id } });
  if (taskCount === 0) {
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
  }

  // 12. Create Study Plan if none exists
  const planCount = await prisma.studyPlan.count({ where: { studentId: studentProfile.id } });
  if (planCount === 0) {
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
          title: 'مطالعه پیوستگی توابع کسری و مثلثاتی',
          subject: 'حسابان ۱',
          activityType: 'مطالعه مفهومی',
          dayOfWeek: 0, // شنبه
          scheduledTime: '16:00',
          durationMinutes: 90,
          priority: TaskPriority.HIGH,
          isCompleted: true,
          status: StudyPlanItemStatus.COMPLETED,
        },
        {
          studyPlanId: studyPlan.id,
          title: 'تست‌زنی میدان الکتریکی و خازن',
          subject: 'فیزیک ۲',
          activityType: 'تست‌زنی',
          dayOfWeek: 1, // یکشنبه
          scheduledTime: '17:30',
          durationMinutes: 75,
          priority: TaskPriority.HIGH,
          isCompleted: false,
          status: StudyPlanItemStatus.IN_PROGRESS,
        },
      ],
    });
  }

  // 13. Create Work Reports if none exist
  const reportCount = await prisma.workReport.count({ where: { studentId: studentProfile.id } });
  if (reportCount === 0) {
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
  }

  console.log('🎉 Automatic seeding finished successfully!');
}
