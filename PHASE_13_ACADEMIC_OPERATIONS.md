# سند جامع معماری و پیاده‌سازی فاز ۱۳: مدیریت عملیات آموزشی ۲.۰ (Academic Operations 2.0)
## سامانه دانا — مدیریت هوشمند مدارس

---

## ۱. مقدمه و معماری فاز ۱۳ (Academic Operations 2.0)
فاز ۱۳ سامانه دانا با هدف ایجاد و تثبیت **هسته مدیریت عملیات آموزشی (Academic Operations Core)** طراحی و پیاده‌سازی شده است. پیش از این فاز، ساختار آموزشی مدرسه به صورت رشته‌های متنی مجزا و فاقد ارجاعات رابطه‌ای در مدل کلاس و پروفایل‌ها نگهداری می‌شد. در این فاز، زنجیره ارزش آموزشی از سطح سال تحصیلی تا ترم، پایه، رشته، کلاس، درس، انتساب دبیر و ثبت‌نام دانش‌آموز به یک ساختار رابطه‌ای مستحکم، مقیاس‌پذیر و مجهز به ایزولاسیون چندمستأجری تبدیل شد.

```mermaid
graph TD
    School[مدرسه / School] --> AcademicYear[سال تحصیلی / AcademicYear]
    AcademicYear --> Term[ترم / نیم‌سال / Term]
    School --> Grade[پایه تحصیلی / Grade]
    School --> Major[رشته تحصیلی / Major]
    AcademicYear --> Class[کلاس درس / Class]
    Grade --> Class
    Major --> Class
    Term -.-> Class
    Class --> Enrollment[ثبت‌نام دانش‌آموز / Enrollment]
    Class --> ClassTeacher[انتساب دبیر و درس / ClassTeacher]
    StudentProfile[پروفایل دانش‌آموز] --> Enrollment
    TeacherProfile[پروفایل دبیر] --> ClassTeacher
    Course[درس آموزشی] --> ClassTeacher
```

---

## ۲. تحلیل مشکلات قبل از فاز ۱۳ (Pre-Implementation Audit)
بر اساس ارزیابی پیش از پیاده‌سازی (`PHASE_13_PRE_IMPLEMENTATION_AUDIT.md`):
1. **عدم وجود موجودیت رسمی برای سال تحصیلی و ترم:** سال‌های تحصیلی صرفاً رشته متنی (مانند `"1403-1404"`) بودند و امکان بستن سال، انتقال دانش‌آموزان یا مدیریت چند ترم در یک سال وجود نداشت.
2. **فقدان مدل‌های Grade و Major:** پایه‌ها و رشته‌ها به شکل رشته‌های آزاد ثبت می‌شدند که منجر به ناهماهنگی در گزارش‌گیری و جستجو می‌شد.
3. **ریسک نقض ایزولاسیون Tenant در انتساب‌ها:** بدون بررسی صریح مدرسه در روابط رابطه‌ای، احتمال انتساب دبیر یا دانش‌آموز مدرسه دیگر در کلاس‌ها وجود داشت.
4. **نیاز به حفظ ۱۰۰٪ سازگاری با نسخه‌های قبلی:** تمام اندپوینت‌ها و ماژول‌های موجود که با فیلدهای متنی کلاس کار می‌کردند، باید بدون کوچک‌ترین اختلال به کار خود ادامه می‌دادند.

---

## ۳. مدل داده و ساختار نهادها (ERD & Domain Model)
در پایگاه داده PostgreSQL و Prisma Schema، انام‌ها و موجودیت‌های زیر تعریف و پیاده‌سازی شدند:

```prisma
enum AcademicYearStatus {
  PLANNED
  ACTIVE
  CLOSED
  ARCHIVED
}

enum TermStatus {
  PLANNED
  ACTIVE
  CLOSED
  ARCHIVED
}

enum EnrollmentStatus {
  ENROLLED
  COMPLETED
  TRANSFERRED
  DROPPED
}
```

---

## ۴. مدل سال تحصیلی (AcademicYear) و قوانین چرخه حیات
* **ویژگی‌ها:** `id`, `schoolId`, `title`, `code`, `startDate`, `endDate`, `status`, `isCurrent`, `createdAt`, `updatedAt`
* **شاخص یکتایی مرکب:** `@@unique([schoolId, code])`
* **قانون تک‌سال فعال (Single Active Year Rule):** در هر مدرسه تنها یک سال تحصیلی می‌تواند در وضعیت `isCurrent: true` یا `status: ACTIVE` باشد. به محض فعال‌سازی یک سال جدید، سال‌های قبلی مدرسه به صورت خودکار به وضعیت `CLOSED` و `isCurrent: false` منتقل می‌شوند.

---

## ۵. مدل ترم / نیم‌سال (Term) و قوانین بازه زمانی
* **ویژگی‌ها:** `id`, `schoolId`, `academicYearId`, `title`, `code`, `startDate`, `endDate`, `status`, `isCurrent`
* **شاخص یکتایی مرکب:** `@@unique([academicYearId, code])`
* **قوانین اعتبارسنجی:** ترم باید منحصراً متعلق به همان مدرسه‌ای باشد که سال تحصیلی در آن تعریف شده است. تاریخ‌های شروع و پایان ترم اعتبارسنجی می‌شوند.

---

## ۶. مدل پایه تحصیلی (Grade) و استانداردسازی کد/ترتیب
* **ویژگی‌ها:** `id`, `schoolId`, `name`, `code`, `orderIndex`, `description`, `isActive`
* **شاخص یکتایی مرکب:** `@@unique([schoolId, code])`
* **مرتب‌سازی هوشمند:** فیلد `orderIndex` امکان مرتب‌سازی منطقی پایه‌ها (مثلاً پایه هفتم: ۷، پایه دهم: ۱۰) را در داشبورد فراهم می‌سازد.

---

## ۷. مدل رشته تحصیلی (Major) و استانداردسازی شاخه‌ها
* **ویژگی‌ها:** `id`, `schoolId`, `name`, `code`, `description`, `isActive`
* **شاخص یکتایی مرکب:** `@@unique([schoolId, code])`
* رشته‌های استاندارد شامل ریاضی و فیزیک، علوم تجربی، علوم انسانی، شبکه و نرم‌افزار، حسابداری و ... پشتیبانی می‌شوند.

---

## ۸. ارتقای مدل کلاس (Class Refactor & Dual Compatibility)
مدل `Class` به گونه‌ای ارتقا یافت که هم فیلدهای ارجاع رابطه‌ای (`academicYearId`, `gradeId`, `majorId`, `termId`) و هم فیلدهای رشته‌ای متنی قبلی (`gradeLevel`, `academicYear`, `major`) را به صورت دوطرفه همگام نگاه می‌دارد:
* هنگام دریافت `gradeId` یا `academicYearId` یا `majorId`، مقادیر متنی متناظر (`gradeLevel`, `academicYear`, `major`) به شکل خودکار توسط سرویس تکمیل می‌شوند.
* در صورت ارسال مستقیم فیلدهای متنی توسط فرانت‌اند یا آزمون‌های قدیمی، ذخیره‌سازی بدون اختلال صورت می‌پذیرد.

---

## ۹. مدل ثبت‌نام دانش‌آموز (Enrollment) و مدیریت ظرفیت
* **ویژگی‌ها:** `id`, `classId`, `studentId`, `status`, `enrolledAt`
* **شاخص یکتایی مرکب:** `@@unique([classId, studentId])`
* **قوانین امنیتی:** ثبت‌نام دانش‌آموز در یک کلاس مدرسه دیگر با خطای `403 Forbidden` مسدود شده و از ثبت‌نام تکراری با خطای `409 Conflict` جلوگیری می‌شود.

---

## ۱۰. مدل تخصیص معلم به کلاس و درس (ClassTeacher)
* **ویژگی‌ها:** `id`, `classId`, `teacherId`, `courseId`, `createdAt`
* **شاخص یکتایی مرکب:** `@@unique([classId, teacherId, courseId])`
* **قوانین امنیتی:** انتساب دبیر مدرسه دیگر یا درس متعلق به مدرسه دیگر در کلاس با خطای اعتبارسنجی مسدود می‌شود.

---

## ۱۱. ایزولاسیون کامل چندمستأجری (Multi-Tenant Isolation & Anti-IDOR)
تمام کوئری‌ها و عملیات ایجاد/ویرایش/حذف در ماژول `AcademicYearsService` و `ClassesService` مجهز به فیلترهای صریح `schoolId` و اعتبارسنجی سطح دسترسی هستند. هرگونه تلاش برای دسترسی به سال‌ها، ترم‌ها، پایه‌ها، رشته‌ها، کلاس‌ها، دبیران یا دانش‌آموزان سایر مدارس بلافاصله مسدود می‌شود.

---

## ۱۲. ماتریس احراز هویت و دسترسی نقش‌ها (RBAC Matrix)
| نقش / Role | مشاهده عملیات آموزشی | تعریف سال/ترم/پایه/رشته | ویرایش/فعال‌سازی | انتساب دبیر و ثبت‌نام |
| :--- | :---: | :---: | :---: | :---: |
| **SUPER_ADMIN** | تمام مدارس | تمام مدارس | تمام مدارس | تمام مدارس |
| **SCHOOL_ADMIN** | فقط مدرسه خود | فقط مدرسه خود | فقط مدرسه خود | فقط مدرسه خود |
| **TEACHER** | کلاس‌های منتسب | ❌ | ❌ | ❌ |
| **COUNSELOR** | دانش‌آموزان مدرسه | ❌ | ❌ | ❌ |
| **STUDENT / PARENT** | فقط سوابق جاری/مرتبط | ❌ | ❌ | ❌ |

---

## ۱۳. سیستم رویدادنگاری امنیتی (Audit Logging)
منابع جدید حسابرسی در انام `AuditResource` تعریف شدند:
* `ACADEMIC_YEAR`
* `TERM`
* `GRADE`
* `MAJOR`
* تمام اقدامات `CREATE`, `UPDATE`, `DELETE`, `ACTIVATE`, `ASSIGN`, `UNASSIGN` در جدول `AuditLog` به صورت تفصیلی ثبت می‌شوند.

---

## ۱۴. معماری ماژول‌های بک‌اند (NestJS Architecture)
ماژول جدید `AcademicYearsModule` با ساختار استاندارد NestJS اضافه شد:
* `academic-years.module.ts`
* `academic-years.controller.ts`
* `grades.controller.ts`
* `majors.controller.ts`
* `academic-years.service.ts`
* پوشه DTOها با اعتبارسنجی `class-validator`

---

## ۱۵. اندپوینت‌های API سال تحصیلی (Academic Years Endpoints)
* `POST /api/academic-years`: ایجاد سال تحصیلی
* `GET /api/academic-years`: لیست سال‌های تحصیلی با فیلتر، صفحه‌بندی و جستجو
* `GET /api/academic-years/current`: دریافت سال تحصیلی فعال جاری مدرسه
* `GET /api/academic-years/:id`: جزئیات سال تحصیلی همراه با ترم‌ها و آمار
* `PATCH /api/academic-years/:id`: ویرایش سال تحصیلی
* `PATCH /api/academic-years/:id/activate`: فعال‌سازی سال تحصیلی و اعمال قانون تک‌سال فعال
* `DELETE /api/academic-years/:id`: حذف سال تحصیلی (مشروط به عدم وجود کلاس)

---

## ۱۶. اندپوینت‌های API ترم‌های تحصیلی (Terms Endpoints)
* `POST /api/academic-years/:id/terms`: ایجاد ترم در سال تحصیلی
* `GET /api/academic-years/:id/terms`: دریافت لیست ترم‌های سال تحصیلی
* `PATCH /api/academic-years/:id/terms/:termId`: ویرایش ترم
* `DELETE /api/academic-years/:id/terms/:termId`: حذف ترم

---

## ۱۷. اندپوینت‌های API پایه‌های تحصیلی (Grades Endpoints)
* `POST /api/grades`: ایجاد پایه جدید
* `GET /api/grades`: لیست پایه‌های مدرسه با امکان جستجو و مرتب‌سازی
* `GET /api/grades/:id`: جزئیات پایه
* `PATCH /api/grades/:id`: ویرایش پایه
* `DELETE /api/grades/:id`: حذف پایه (مشروط به عدم وابستگی کلاس)

---

## ۱۸. اندپوینت‌های API رشته‌های تحصیلی (Majors Endpoints)
* `POST /api/majors`: ایجاد رشته جدید
* `GET /api/majors`: لیست رشته‌های مدرسه با امکان جستجو
* `GET /api/majors/:id`: جزئیات رشته
* `PATCH /api/majors/:id`: ویرایش رشته
* `DELETE /api/majors/:id`: حذف رشته (مشروط به عدم وابستگی کلاس)

---

## ۱۹. ارتقای اندپوینت‌های کلاس و اعتبارسنجی ارجاعات رابطه‌ای
سرویس کلاس‌ها (`ClassesService`) مجهز به اعتبارسنجی‌های رابطه‌ای شد:
* بررسی وجود و تطابق `academicYearId` با مدرسه
* بررسی وجود و تطابق `gradeId` با مدرسه
* بررسی وجود و تطابق `majorId` با مدرسه
* بررسی وجود و تطابق `termId` با مدرسه
* همگام‌سازی خودکار مقادیر رشته‌ای جهت سازگاری با ماژول‌های قبلی

---

## ۲۰. تجربه کاربری و ماژول فرانت‌اند (AcademicOperationsView.tsx UX)
مؤلفه اختصاصی `AcademicOperationsView.tsx` در فرانت‌اند ایجاد و با قابلیت‌های زیر تجهیز شد:
* **تب سال‌های تحصیلی و ترم‌ها:** نمایش وضعیت (فعال، برنامه‌ریزی‌شده، بسته، بایگانی)، کلید فعال‌سازی سال جاری، ایجاد و حذف سال و ترم‌ها
* **تب پایه‌های تحصیلی:** مدیریت پایه‌ها، کدهای استاندارد و ترتیب نمایش
* **تب رشته‌های تحصیلی:** مدیریت رشته‌های تحصیلی، کدهای رشته و توضیحات
* **تلفیق با داشبورد مدیر مدرسه:** تب اختصاصی در منوی کناری (`Sidebar.tsx`) با آیکون تقویم آموزشی

---

## ۲۱. مؤلفه‌های رابط کاربری و طراحی واکنش‌گرا
* طراحی کاملاً راست‌چین (RTL) با تایپوگرافی فارسی استاندارد
* پشتیبانی کامل از تم تیره و روشن (Dark/Light mode)
* استفاده از دیالوگ‌های تأییدیه اختصاصی (`ConfirmDialog`) به جای دیالوگ‌های پیش‌فرض مرورگر
* استفاده از مؤلفه `EmptyState` در تمام حالت‌های خالی بودن لیست‌ها
* جداول واکنش‌گرا با اسکرول افقی محافظت‌شده در دستگاه‌های موبایل و تبلت

---

## ۲۲. همگام‌سازی و حفظ سازگاری با ویژگی‌های قبلی (Zero Breaking Changes)
* تمام تست‌های فازهای پیشین (فاز ۹.۴ پرتال والدین، فاز ۱۱ محصول تجاری، فاز ۱۲ مدیریت چرخه‌حیات، فاز ۱۲.۱ واکنش‌گرایی، فاز ۱۲.۲ مدل دامنه و ایزولاسیون) با موفقیت ۱۰۰٪ و بدون نیاز به دستکاری به اجرا درآمدند.
* فیلدهای متنی کلاس‌ها همچنان در کنار شناسه‌های رابطه‌ای فعال هستند.

---

## ۲۳. سناریوهای آزمون و تست خودکار (Automated Test Suite Specification)
اسکریپت `test-phase13.js` با ۲۹ سناریوی تست مستقل شامل موارد زیر طراحی و اجرا شد:
1. راه‌اندازی احراز هویت چندنقشی و ایجاد مدرسه تست دوم
2. ایجاد سال تحصیلی ۱ و سال تحصیلی ۲ در وضعیت فعال
3. ارزیابی بسته شدن خودکار سال ۱ پس از فعال‌سازی سال ۲ (قانون تک‌سال فعال)
4. بررسی اندپوینت `/academic-years/current`
5. محافظت چندمستأجری و مسدودسازی IDOR در دسترسی به سال‌های تحصیلی
6. ایجاد و مدیریت ترم ۱ و ترم ۲ زیرمجموعه سال فعال
7. مسدودسازی ایجاد ترم در سال تحصیلی مدرسه دیگر
8. ایجاد و اعتبارسنجی یکتایی پایه‌ها و رشته‌های تحصیلی
9. ایجاد کلاس با پیوندهای رابطه‌ای کامل و همگام‌سازی فیلدهای متنی
10. رد ایجاد کلاس با ارجاع به پایه یا رشته مدرسه دیگر
11. انتساب دبیر و ثبت‌نام دانش‌آموز در کلاس
12. رد انتساب دبیر یا ثبت‌نام دانش‌آموز مدرسه دیگر در کلاس
13. بستن سال تحصیلی و تضمین حفظ سوابق آموزشی و عدم حذف کلاس‌ها

---

## ۲۴. نتایج آزمون Phase 13 و ماتریس رگرسیون سراسری
| نام سوئیت آزمون | فایل آزمون | تعداد کل سناریوها | تعداد موفق | تعداد ناموفق | درصد موفقیت | وضعیت |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Academic Operations 2.0** | `test-phase13.js` | ۲۹ | ۲۹ | ۰ | ۱۰۰٪ | ✅ PASS |
| **Domain Model & Tenant Isolation** | `test-phase12-2.js` | ۳۸ | ۳۸ | ۰ | ۱۰۰٪ | ✅ PASS |
| **Responsive & Mobile UX** | `test-phase12-1.js` | ۳۰ | ۳۰ | ۰ | ۱۰۰٪ | ✅ PASS |
| **Lifecycle & Bulk Security** | `test-phase12.js` | ۴۱ | ۴۱ | ۰ | ۱۰۰٪ | ✅ PASS |
| **Commercial Product & Roles** | `test-phase11.js` | ۶۱ | ۶۱ | ۰ | ۱۰۰٪ | ✅ PASS |
| **Parent Portal & Security** | `test-phase9-4.js` | ۶۶ | ۶۶ | ۰ | ۱۰۰٪ | ✅ PASS |
| **Parent Analytics Fix** | `test-parent-analytics-fix.js` | ۲۰ | ۲۰ | ۰ | ۱۰۰٪ | ✅ PASS |
| **مجموع کل ارزیابی رگرسیون** | — | **۲۸۵** | **۲۸۵** | **۰** | **۱۰۰٪** | 🌟 **PERFECT** |

---

## ۲۵. نمودارهای توالی و جریان داده (Mermaid Diagrams)

### دیاگرام توالی فعال‌سازی سال تحصیلی و قانون تک‌سال فعال
```mermaid
sequenceDiagram
    autonumber
    actor Admin as مدیر مدرسه (School Admin)
    participant Controller as AcademicYearsController
    participant Service as AcademicYearsService
    participant DB as PostgreSQL / Prisma
    participant Audit as AuditLogService

    Admin->>Controller: PATCH /api/academic-years/:id/activate
    Controller->>Service: activateAcademicYear(id, user)
    Service->>DB: findOneAcademicYear(id)
    DB-->>Service: year data (schoolId: "SCH-A")
    Service->>DB: updateMany(where: { schoolId: "SCH-A", id != id }, data: { isCurrent: false, status: "CLOSED" })
    Service->>DB: update(where: { id }, data: { isCurrent: true, status: "ACTIVE" })
    DB-->>Service: updated active year
    Service->>Audit: log(ACTIVATE, ACADEMIC_YEAR, id)
    Service-->>Controller: active year result
    Controller-->>Admin: HTTP 200 OK
```

### دیاگرام ایجاد کلاس با اعتبارسنجی رابطه‌ای و چندمستأجری
```mermaid
sequenceDiagram
    autonumber
    actor Admin as مدیر مدرسه
    participant API as ClassesController / Service
    participant DB as PostgreSQL

    Admin->>API: POST /api/classes (academicYearId, gradeId, majorId, name)
    API->>DB: findUnique(AcademicYear)
    Note over API,DB: بررسی تطابق schoolId با مدرسه جاری
    API->>DB: findUnique(Grade)
    Note over API,DB: بررسی تطابق schoolId با مدرسه جاری
    API->>DB: findUnique(Major)
    Note over API,DB: بررسی تطابق schoolId با مدرسه جاری
    API->>DB: create(Class with FKs + sync string fallbacks)
    DB-->>API: Class created
    API-->>Admin: HTTP 201 Created (Relational Class)
```

---

## ۲۶. راهنمای مدیر مدرسه و چک‌لیست استقرار
1. **گام اول:** ورود به داشبورد مدیر مدرسه و مراجعه به منوی «عملیات آموزشی».
2. **گام دوم:** تعریف سال تحصیلی جدید (مانند ۱۴۰۴-۱۴۰۵) با کدهای استاندارد و فعال‌سازی آن به عنوان سال جاری.
3. **گام سوم:** تعریف نیم‌سال‌های تحصیلی (ترم اول و ترم دوم) با بازه‌های تاریخی مشخص.
4. **گام چهارم:** بررسی و تعریف پایه‌های تحصیلی مورد نیاز (پایه دهم، یازدهم، دوازدهم) با ترتیب نمایش منطقی.
5. **گام پنجم:** بررسی و تعریف رشته‌های فعال در مدرسه (ریاضی و فیزیک، علوم تجربی و ...).
6. **گام ششم:** ایجاد کلاس‌ها با انتخاب دقیق سال، ترم، پایه و رشته از منوهای بازشونده متصل به دیتابیس.
7. **گام هفتم:** ثبت‌نام دانش‌آموزان و انتساب دبیران به کلاس‌ها.

---

## ۲۷. جمع‌بندی و نتیجه‌گیری مهندسی
فاز ۱۳ با موفقیت ۱۰۰٪ هسته مدیریت آموزشی سامانه دانا را استانداردسازی و تثبیت کرد. با ایجاد این زیرساخت رابطه‌ای مدرن و همزمان حفظ کامل سازگاری با نسخه‌های قبلی، پلتفرم اکنون آمادگی کامل برای ورود به فازهای پیشرفته‌تر (نظیر کارنامه تحصیلی جامع، اتوماسیون ثبت نمرات و انتقال خودکار سالانه دانش‌آموزان) را داراست.
