# گزارش ممیزی پیش از پیاده‌سازی معماری آموزشی (Phase 13 Pre-Implementation Audit)
## سامانه دانا | مدیریت هوشمند مدارس — Academic Operations 2.0

---

## ۱. تحلیل و وضعیت مدل‌های فعلی (Current Models & Relations)

در حال حاضر پایگاه‌داده پروژه دارای ۲۲ مدل در `schema.prisma` است. وضعیت مدل‌های مرتبط با عملیات آموزشی (Academic Operations) به شرح زیر است:

### مدل‌های موجود آموزشی:
1. **`School`**: موجودیت ریشه مستأجر. دارای ارتباط ۱:N با کلاس‌ها، دروس، کاربران، زمان‌بندی‌ها و غیره.
2. **`Class`**:
   - فیلدهای فعلی: `id`, `schoolId`, `name`, `gradeLevel` (string), `academicYear` (string), `major` (string?), `status` (string @default("ACTIVE")), `teacherId` (string?), `createdAt`, `updatedAt`.
   - ارتباطات: `enrollments`, `assignments`, `classTeachers`, `exams`, `schedules`, `classSessions`.
3. **`Course`**:
   - فیلدهای فعلی: `id`, `name`, `code`, `schoolId`, `status` ("ACTIVE"), `createdAt`, `updatedAt`.
   - قید یکتایی: `@@unique([schoolId, code])`.
   - ارتباطات: `classTeachers`, `assignments`, `exams`, `questions`, `studyPlanItems`, `schedules`, `classSessions`.
4. **`Enrollment`**:
   - فیلدهای فعلی: `id`, `classId`, `studentId`, `enrolledAt`.
   - قید یکتایی: `@@unique([classId, studentId])`.
5. **`ClassTeacher` (تخصیص دبیر / TeacherAssignment)**:
   - فیلدهای فعلی: `id`, `classId`, `teacherId`, `courseId?`, `createdAt`.
   - قید یکتایی: `@@unique([classId, teacherId, courseId])`.
6. **`Schedule` & `ClassSession`**:
   - نگهداری جدول زمانی هفتگی و جلسات ثبت‌شده بر اساس `classId`, `courseId`, `teacherId`, `academicYear` (string).

---

## ۲. مفاهیم مفقوده، چالش‌های ساختاری و ریسک‌ها (Missing Concepts & Identified Risks)

### الف) مفاهیم مفقوده ساختاری (Missing Entities):
1. **`AcademicYear` (سال تحصیلی رسمی)**:
   - *وضعیت فعلی:* به صورت رشته متنی ساده (`"1403-1404"`) در `Class` و `Schedule` ذخیره می‌شود.
   - *مشکل:* امکان تعریف تاریخ شروع و پایان (`startDate`, `endDate`)، چرخه حیات سال (`PLANNED`, `ACTIVE`, `CLOSED`, `ARCHIVED`)، تفکیک سال جاری (`isCurrent: true`) و انتقال بدون ریسک داده‌های تاریخی وجود ندارد.
2. **`Term` / `Semester` (ترم تحصیلی)**:
   - *وضعیت فعلی:* وجود ندارد.
   - *مشکل:* امکان تفکیک امتحانات، حضور و غیاب، نمرات و زمان‌بندی بین نیم‌سال اول و دوم بدون تداخل وجود ندارد.
3. **`Grade` (پایه تحصیلی)**:
   - *وضعیت فعلی:* رشته خام مانند `"دهم"` یا `"یازدهم"`.
   - *مشکل:* عدم امکان ترتیب‌بندی استاندارد (`orderIndex`)، کدگذاری یکتا در سطح مدرسه و فیلترینگ سیستماتیک.
4. **`Major` (رشته تحصیلی)**:
   - *وضعیت فعلی:* فیلد رشته‌ای اختیاری در پروفایل دانش‌آموز و کلاس.
   - *مشکل:* عدم استانداردسازی نام و کدهای رشته‌ها در سطح مدرسه (مانند ریاضی، تجربی، انسانی، شبکه).

### ب) ریسک‌های تفکیک مستأجر و مالکیت (Tenant & Ownership Risks):
- هنگام انتساب دانش‌آموز به کلاس (`Enrollment`) یا انتساب دبیر به کلاس (`ClassTeacher`)، باید تضمین شود که هر دو موجودیت دقیقاً متعلق به همان `schoolId` باشند.
- در انتساب سال تحصیلی و ترم، نباید امکان اتصال ترم مدرسه الف به سال تحصیلی مدرسه ب یا کلاس مدرسه ب وجود داشته باشد.

### ج) ریسک داده‌های تاریخی (Historical Data Integrity):
- با فعال‌سازی یک سال تحصیلی جدید یا اتمام سال قبل، رکوردهای ثبت‌نام (`Enrollment`) و تخصیص دبیران نباید بازنویسی شوند. تاریخچه تحصیلی دانش‌آموز (کلاس‌های سال‌های پیشین) باید در دیتابیس پایدار بماند.

---

## ۳. طرح معماری مدل داده جدید (Target Domain Architecture)

```mermaid
erDiagram
    School ||--o{ AcademicYear : "has"
    School ||--o{ Grade : "has"
    School ||--o{ Major : "has"
    School ||--o{ Course : "has"
    School ||--o{ Class : "has"

    AcademicYear ||--o{ Term : "contains"
    AcademicYear ||--o{ Class : "spans"
    AcademicYear ||--o{ Schedule : "spans"

    Grade ||--o{ Class : "categorizes"
    Major ||--o{ Class : "specializes"

    Class ||--o{ Enrollment : "enrolls"
    StudentProfile ||--o{ Enrollment : "participates"

    Class ||--o{ ClassTeacher : "assigned"
    TeacherProfile ||--o{ ClassTeacher : "teaches"
    Course ||--o{ ClassTeacher : "subject"
```

### استراتژی سازگاری ۱۰۰٪ رو به عقب (Backward Compatibility Strategy):
- مدل‌های جدید `AcademicYear`, `Term`, `Grade`, `Major` با قیدهای تفکیک چندمستأجری (`schoolId`) اضافه می‌شوند.
- در مدل `Class`، فیلدهای ارجاعی `academicYearId?`, `termId?`, `gradeId?`, `majorId?` در کنار فیلدهای متنی موجود (`academicYear`, `gradeLevel`, `major`) نگهداری می‌شوند تا هیچ‌کدام از ۲۰۰+ تست و اندپوینت‌های موجود با شکست مواجه نشوند.
- به صورت خودکار در صورت عدم ارسال `academicYear` متنی در ساخت کلاس، مقدار از سال تحصیلی فعال استخراج می‌شود و برعکس.

---

## ۴. تغییرات مورد نیاز در لایه API و سرویس‌ها (Required API Changes)

1. **ماژول سال‌های تحصیلی و ترم‌ها (`/api/academic-years`):**
   - `GET /api/academic-years` (با فیلترهای صفحه‌بندی و وضعیت)
   - `POST /api/academic-years` (ساخت سال با اعتبارسنجی تداخل و چرخه حیات)
   - `GET /api/academic-years/:id`
   - `PATCH /api/academic-years/:id`
   - `PATCH /api/academic-years/:id/activate` (فعال‌سازی سال جاری و غیرفعال‌سازی سال‌های دیگر همان مدرسه)
   - `DELETE /api/academic-years/:id` (با محافظت از حذف در صورت وجود کلاس وابسته)
   - `GET /api/academic-years/:id/terms`
   - `POST /api/academic-years/:id/terms`
   - `PATCH /api/academic-years/:id/terms/:termId`
   - `DELETE /api/academic-years/:id/terms/:termId`

2. **ماژول پایه‌ها و رشته‌ها (`/api/grades`, `/api/majors`):**
   - `GET /api/grades`, `POST /api/grades`, `PATCH /api/grades/:id`, `DELETE /api/grades/:id`
   - `GET /api/majors`, `POST /api/majors`, `PATCH /api/majors/:id`, `DELETE /api/majors/:id`

3. **ارتقای ماژول کلاس‌ها (`/api/classes`):**
   - ارتقای DTOهای ساخت و ویرایش برای پذیرش شناسه `academicYearId`, `gradeId`, `majorId`.
   - اعتبارسنجی هم‌مدرسه‌ای بودن تمامی شناسه‌های والد.

4. **ارتقای ماژول تخصیص دبیر و ثبت‌نام دانش‌آموز:**
   - اضافه شدن متادیتا و وضعیت به `Enrollment` و `ClassTeacher`.

---

## ۵. تغییرات لایه کاربری فرانت‌اند (Required Frontend Changes)

1. **پنل مدیریت مدرسه (School Admin Dashboard):**
   - اضافه شدن تب یا بخش اختصاصی **«مدیریت سال‌های تحصیلی و دوره‌ها» (Academic Operations)**.
   - فرم‌های افزودن/ویرایش سال تحصیلی با تعیین بازه زمانی و سوییچ وضعیت فعال.
   - مدیریت پایه‌ها و رشته‌ها.
   - بهبود انتخابگر کلاس‌ها با فیلتر سال تحصیلی و پایه.
2. **پشتیبانی از تجربه کاربری ریسپانسیو و دیزاین سیستم فاز ۷.۵ و ۱۲.۱.**

---

## ۶. ماتریس تست‌های مورد نیاز (Verification & Test Matrix)

- ساخت سوییت اختصاصی `test-phase13.js` با پوشش:
  1. Multi-Tenant isolation بر روی سال‌های تحصیلی، ترم‌ها، پایه‌ها و رشته‌ها.
  2. اعتبارسنجی قانون «تک سال تحصیلی فعال» در هر مدرسه.
  3. اعتبارسنجی قید عدم انتساب متقاطع (Cross-School Enrollment / Cross-School Teacher Assignment).
  4. حفظ و پایداری داده‌های تاریخی کلاس‌ها و نمرات پس از بسته شدن سال تحصیلی.
  5. ممیزی عدم وجود نشت داده (IDOR) در تمام اندپوینت‌های جدید.
  6. آزمون رگرسیون کامل فازهای ۹.۴، ۱۱، ۱۲، ۱۲.۱ و ۱۲.۲.
