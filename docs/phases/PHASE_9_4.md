# مستندات فنی و اجرایی فاز ۹.۴: پرتال اولیا و زیرساخت ارتباطی (Parent Portal + Communication)

> **سامانه جامع مدیریت هوشمند مدارس (School Management SaaS)**  
> **نسخه:** Phase 9.4 — Production Ready  
> **تاریخ تکمیل:** سپتامبر ۲۰۲۶

---

## ۱. اهداف و اصول معماری فاز ۹.۴

هدف فاز ۹.۴، اضافه کردن نقش اولیا (`PARENT`) و برقراری ارتباط موثر و شفاف بین خانواده و مدرسه با رعایت کامل اصول امنیتی و ایزولاسیون داده‌ها است:

1. **اصل دسترسی محض به فرزندان منتسب (Strict Scope Isolation):**
   $$\text{Parent} \longrightarrow \text{Linked Children} \longrightarrow \text{Child Educational Records}$$
   هیچ والدی تحت هیچ شرایطی امکان مشاهده یا دسترسی به اطلاعات دانش‌آموزی غیر از فرزندان رسماً متصل به حساب کاربری خود را ندارد.
2. **محافظت قطعی در برابر IDOR:**
   در تمام ۷ اندپوینت آموزشی فرزند، ارتباط والد با دانش‌آموز از طریق جدول رابط `ParentStudent` اعتبارسنجی شده و در صورت عدم انتساب، خطای `403 Forbidden` صادر می‌شود.
3. **اصل عدم تغییرپذیری و دسترسی فقط-خواندنی (Read-Only Guarantee):**
   نقش والد فقط دارای دسترسی مشاهده سوابق آموزشی فرزند است؛ هرگونه تلاش برای ایجاد برنامه مطالعاتی، ثبت گزارش کار، ارسال پاسخ تکلیف یا شرکت در آزمون با خطای `403 Forbidden` مسدود می‌گردد.
4. **عدم استفاده از داده‌های ساختگی (Zero Mock Data):**
   تمام کارت‌های شاخص (KPIs)، وضعیت برنامه‌ها و نمرات مستقیماً از دیتابیس استخراج می‌شوند. شاخص نیاز به بررسی به عنوان یک **شاخص مبتنی بر ضوابط آموزشی (Rule-Based Review Indicator)** نمایش داده می‌شود.
5. **زیرساخت ارتباطی متمرکز و ایزوله:**
   ثبت و ارسال اعلان‌های سیستمی بر اساس رویدادهای آموزشی (تعریف تکلیف، صدور برنامه مطالعاتی و اعلام نمرات) بدون نیاز به ابزارهای سنگین یا خارج از اسکوپ (مانند وب‌سوکت، SMS یا Kafka).

---

## ۲. مدل داده و مایگریشن پایگاه‌داده (Database Layer)

مایگریشن رسمی پریزما به نام `20260917122644_phase_9_4_parent_portal` ایجاد و روی دیتابیس اعمال گردید:

```prisma
enum Role {
  SUPER_ADMIN
  SCHOOL_ADMIN
  VICE_PRINCIPAL
  TEACHER
  COUNSELOR
  STUDENT
  PARENT // اضافه شده در فاز ۹.۴
}

enum ParentRelationship {
  FATHER
  MOTHER
  GUARDIAN
  OTHER
}

enum NotificationType {
  ASSIGNMENT_CREATED
  ASSIGNMENT_DUE
  EXAM_SCHEDULED
  EXAM_RESULT
  STUDY_PLAN_UPDATED
  WORK_REPORT_CREATED
  GENERAL
}

model ParentProfile {
  id        String          @id @default(uuid())
  userId    String          @unique
  user      User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  schoolId  String?
  school    School?         @relation(fields: [schoolId], references: [id], onDelete: Cascade)
  phone     String?
  createdAt DateTime        @default(now())
  updatedAt DateTime        @updatedAt

  children  ParentStudent[]

  @@index([schoolId])
}

model ParentStudent {
  id           String             @id @default(uuid())
  parentId     String
  parent       ParentProfile      @relation(fields: [parentId], references: [id], onDelete: Cascade)
  studentId    String
  student      StudentProfile     @relation(fields: [studentId], references: [id], onDelete: Cascade)
  relationship ParentRelationship @default(OTHER)
  isPrimary    Boolean            @default(false)
  createdAt    DateTime           @default(now())
  updatedAt    DateTime           @updatedAt

  @@unique([parentId, studentId])
  @@index([parentId])
  @@index([studentId])
}

model Notification {
  id        String           @id @default(uuid())
  userId    String
  user      User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  title     String
  message   String
  type      NotificationType
  link      String?
  metadata  Json?
  isRead    Boolean          @default(false)
  readAt    DateTime?
  createdAt DateTime         @default(now())

  @@index([userId, isRead])
  @@index([userId, createdAt])
}
```

---

## ۳. اندپوینت‌های Backend و ماتریس دسترسی (APIs)

### الف) اندپوینت‌های پرتال والد (`/api/parents/me/...`)
| مسیر (Route) | متد | نقش مجاز | شرح عملکرد و امنیت |
| :--- | :--- | :--- | :--- |
| `/parents/me` | GET | PARENT | دریافت مشخصات پروفایل والد و فهرست خلاصه فرزندان متصل |
| `/parents/me/children` | GET | PARENT | دریافت لیست فرزندان متصل با نام کلاس و نسبت خانوادگی |
| `/parents/me/children/:studentId/overview` | GET | PARENT | داشبورد خلاصه وضعیت تحصیلی فرزند (کلاس، مشاور، شاخص‌های کلیدی) |
| `/parents/me/children/:studentId/study-plan` | GET | PARENT | مشاهده برنامه مطالعاتی فعال هفتگی/روزانه فرزند (فقط-خواندنی) |
| `/parents/me/children/:studentId/assignments` | GET | PARENT | لیست تکالیف کلاسی، مهلت تحویل، وضعیت ارسال، نمره و بازخورد معلم |
| `/parents/me/children/:studentId/exams` | GET | PARENT | لیست آزمون‌های کلاسی پیش‌رو و تاریخ‌های برگزاری |
| `/parents/me/children/:studentId/results` | GET | PARENT | کارنامه و ریز نمرات رسمی اعلام‌شده در آزمون‌ها |
| `/parents/me/children/:studentId/work-reports` | GET | PARENT | گزارش کارهای ثبت‌شده مطالعه روزانه فرزند با تفکیک ساعات و دروس |
| `/parents/me/children/:studentId/analytics` | GET | PARENT | تحلیل آموزشی موتور فاز ۹.۳ (معدل، روند، ساعات مطالعه و شاخص ضابطه‌مند) |

> **نکته امنیتی:** در تمامی اندپوینت‌های فوق، متد `validateParentChildLink` در سرویس اجرا می‌شود و اگر `studentId` ارائه‌شده متعلق به فرزندان منتسب به والد نباشد، فوراً خطای `403 Forbidden` پرتاب می‌گردد.

### ب) اندپوینت‌های مدیریت اولیا توسط مدیر مدرسه (`/api/parents/...`)
| مسیر (Route) | متد | نقش مجاز | شرح عملکرد |
| :--- | :--- | :--- | :--- |
| `/parents` | GET | SCHOOL_ADMIN, VICE_PRINCIPAL, SUPER_ADMIN | جستجو و مشاهده اولیای مدرسه با دانش‌آموزان منتسب |
| `/parents` | POST | SCHOOL_ADMIN, SUPER_ADMIN | ایجاد حساب والد جدید با امکان اتصال اولیه به دانش‌آموز |
| `/parents/:id/link` | POST | SCHOOL_ADMIN, SUPER_ADMIN | اتصال والد به دانش‌آموز دوم در همان مدرسه |
| `/parents/:id/unlink` | POST | SCHOOL_ADMIN, SUPER_ADMIN | لغو اتصال والد از دانش‌آموز |
| `/parents/:id/status` | PATCH | SCHOOL_ADMIN, SUPER_ADMIN | فعال‌سازی یا غیرفعال‌سازی حساب کاربری والد |

### ج) اندپوینت‌های سیستم اعلان‌ها (`/api/notifications/...`)
| مسیر (Route) | متد | نقش مجاز | شرح عملکرد |
| :--- | :--- | :--- | :--- |
| `/notifications` | GET | ALL (Authenticated) | دریافت لیست اعلان‌های اختصاصی کاربر با فیلتر خوانده‌نشده |
| `/notifications/:id/read` | PATCH | ALL (Authenticated) | علامت‌گذاری یک اعلان به عنوان خوانده‌شده (با احراز مالکیت اعلان) |
| `/notifications/read-all` | PATCH | ALL (Authenticated) | علامت‌گذاری همگانی کلیه اعلان‌های کاربر به عنوان خوانده‌شده |

---

## ۴. اجزای رابط کاربری فرانت‌اند (Frontend)

1. **پرتال داشبورد اولیا (`ParentView.tsx`):**
   - سوییچر بصری فرزندان (در صورت داشتن بیش از ۱ فرزند)
   - تب «نمای کلی»: اطلاعات مدرسه، معلم راهنما، مشاور تحصیلی با شماره تماس، ۴ کارت KPI واقعی، خلاصه برنامه مطالعاتی فعال و بنر شاخص بررسی آموزشی مبتنی بر قواعد (Rule-Based Review Indicator).
   - تب «تحلیل پیشرفت تحصیلی»: معدل کل، نسبت قبولی، ساعات مطالعه، خلاصه مقایسه‌ای عملکرد تحصیلی (Performance Comparison) و جدول تفکیک دروس.
   - تب «برنامه مطالعاتی»: جدول واحدهای درسی هفتگی با ساعات و درصد تکمیل (بدون امکان ویرایش).
   - تب «تکالیف درسی»: لیست تکالیف با نشانگرهای وضعیت، نمرات و فیدبک دبیر.
   - تب «آزمون‌ها و نمرات»: کارنامه آزمون‌ها و آزمون‌های آینده.
   - تب «گزارش کارهای ثبت‌شده»: لیست جلسات مطالعه ثبت‌شده دانش‌آموز.
2. **کامپوننت اعلان‌ها در نوار بالا (`NotificationBell.tsx`):**
   - آیکون زنگوله با نشانگر قرمز تعداد پیام‌های خوانده‌نشده
   - منوی بازشو با آیکون تفکیک‌شده برای هر نوع اعلان
   - امکان خواندن تکی و کلید «خوانده‌شدن همه»
   - به‌روزرسانی خودکار هر ۴۵ ثانیه
3. **بخش مدیریت اولیا در پنل مدیر مدرسه (`SchoolAdminParentManagement.tsx`):**
   - فهرست جامع اولیا با جستجوی چندگانه
   - مودال ایجاد والد جدید با اعتبارسنجی سقف مدرسه و اتصال اختیاری به دانش‌آموز
   - مودال انتساب دانش‌آموز به والد با تعیین نسبت و فیلد سرپرست اصلی
   - عملیات لغو انتساب و سوییچ فعال/غیرفعال حساب والد

---

## ۵. نتایج اعتبارسنجی و تست‌های جامع (Verification Results)

اسکریپت تست جامع یکپارچه `test-phase9-4.js` شامل **۶۶ مورد آزمون خودکار** اجرا شد و به همراه تمام سوئیت‌های رگرسیون قبلی به موفقیت ۱۰۰٪ دست یافت:

| مجموعه تست | تعداد کل آزمون‌ها | موفق | ناموفق | نرخ موفقیت |
| :--- | :---: | :---: | :---: | :---: |
| **Phase 9.4 (Parent Portal + Communication)** | **۶۶** | **۶۶** | **۰** | **۱۰۰٪** |
| Phase 9.3 (Educational Analytics Engine) | ۸۳ | ۸۳ | ۰ | ۱۰۰٪ |
| Persona Assignment Scoping & Universal Search | ۳۶ | ۳۶ | ۰ | ۱۰۰٪ |
| Phase 9.2 (Academic Planning Engine) | ۶۳ | ۶۳ | ۰ | ۱۰۰٪ |
| Phase 9.1 (Student 360 & Academic Core) | ۵۴ | ۵۴ | ۰ | ۱۰۰٪ |
| Phase 9 (Production Hardening & Security) | ۳۳ | ۳۳ | ۰ | ۱۰۰٪ |
| **مجموع کل آزمون‌های خودکار سامانه** | **۳۳۵** | **۳۳۵** | **۰** | **۱۰۰٪** |

---

## ۶. خلاصه وضعیت پروژه و پایداری سرویس‌ها

- **پایگاه داده:** کانتینر PostgreSQL روی پورت `5475` فعال و تمام مایگریشن‌ها تطبیق دارند.
- **سرور Backend:** سرور NestJS روی پورت `4000` بدون خطا کامپایل و در حال اجراست (`http://localhost:4000/api`).
- **سرور Frontend:** اپلیکیشن Next.js 14 به صورت بیلد بهینه‌سازی‌شده روی پورت `3001` فعال است (`http://localhost:3001`).
- **کیفیت کد:** بدون هیچ‌گونه خطا یا اخطار تایپ‌اسکریپت در بک‌اند و فرانت‌اند (`0 type errors`).
