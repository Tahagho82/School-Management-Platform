# مستند ممیزی پیش از پیاده‌سازی فاز ۱۴ — سامانه دانا
## Phase 14: LMS Core 2.0 — Pre-Implementation Audit & Architecture Specification

> **پروژه:** سامانه جامع و هوشمند مدیریت مدارس (دانا | DANA Platform)  
> **مرحله:** Phase 14 — LMS Core 2.0  
> **رویکرد مهندسی:** اتصال هسته LMS به Domain واقعی Academic بدون ایجاد موجودیت‌های تکراری (Zero Duplicate Domain).

---

### ۱. ممیزی موجودیت‌ها و مدل‌های فعلی (Existing LMS Models Audit)

در ممیزی انجام‌شده روی `prisma/schema.prisma` و کدهای موجود، مدل‌های زیر شناسایی شدند:

| مدل در دیتابیس | وضعیت فعلی در سامانه | ارتباط با ساختار آکادمیک | قابلیت استفاده مجدد در LMS |
| :--- | :--- | :--- | :--- |
| **`Assignment`** | موجود در `AssignmentsModule` | متصل به `classId`, `teacherId`, `courseId` | **استفاده مستقیم (۱۰۰٪ Reuse)**؛ اضافه کردن اختیاری `workspaceId` و `lessonId` |
| **`AssignmentSubmission`** | ثبت پاسخ تکالیف دانش‌آموز | دارای کلید یکتای ترکیبی `(assignmentId, studentId)` | **استفاده مستقیم (۱۰۰٪ Reuse)**؛ ثبت نمره، فیدبک، وضعیت LATE و فایل پیوست |
| **`ClassTeacher`** | انتساب دبیر به کلاس و درس | `classId`, `teacherId`, `courseId`, `status`, `role` | **نماینده زیربنایی TeacherAssignment برای ایجاد Workspace** |
| **`Enrollment`** | ثبت‌نام رسمی دانش‌آموز در کلاس | `classId`, `studentId`, `status: ACTIVE` | **مرجع احراز دسترسی دانش‌آموز به محتوا و تکالیف کلاس** |
| **`Class`** | کلاس آموزشی | `schoolId`, `academicYearId`, `termId`, `gradeId` | **محدوده والد فیزیکی/آموزشی** |
| **`Course`** | عنوان درسی مصوب | متصل به `schoolId` و کدهای استاندارد | **موضوع درس در برنامه آموزشی** |
| **`Media` / `MediaAttachment`** | ذخیره‌سازی و سرو امن فایل‌ها | `mimeType`, `storageKey`, `schoolId`, `uploadedById` | **پشتیبانی مستقیم از محتواهای نوع FILE و VIDEO در مواد آموزشی** |
| **`ParentStudent`** | ارتباط والد-فرزند | متصل به `parentId` و `studentId` | **مبنای دسترسی Read-only والدین به کارپوشه فرزند** |

#### بخش‌های ناموجود که باید در LMS Core 2.0 پیاده‌سازی شوند:
* سلسله‌مراتب سرفصل‌های آموزشی: `LmsWorkspace` (فضای کار درس)، `LmsModule` (فصل/پودمان)، `LmsLesson` (جلسه/درس)، `LmsMaterial` (محتوای آموزشی: متن، فایل، ویدئو، لینک).

---

### ۲. ممیزی APIها و سرویس‌های موجود (Existing APIs Audit)

* **کنترلر تکالیف (`/api/assignments`):**
  * `POST /api/assignments`: ثبت تکلیف با بررسی انتساب دبیر به کلاس.
  * `GET /api/assignments`: دریافت تکالیف فیلترشده با اسکوپ دبیر و دانش‌آموز و مدرسه.
  * `GET /api/assignments/:id`: مشاهده جزئیات تکلیف با بررسی عدم نشت بین‌مدرسه‌ای و عضویت دانش‌آموز.
  * `POST /api/assignments/:id/submissions`: ارسال پاسخ توسط دانش‌آموز با بررسی سرور-ساید Deadline و وضعیت `LATE`.
  * `PATCH /api/assignments/submissions/:submissionId/grade`: ثبت نمره و فیدبک تشریحی توسط دبیر مالک تکلیف.
* **سرویس‌های مدیا و ذخیره‌سازی (`/api/media`):**
  * آپلود با اعتبارسنجی جادویی بایت‌ها (Magic Numbers)، ممانعت از اجرای اسکریپت و کلیدهای یکتای UUID.

---

### ۳. تحلیل ریسک‌های موازی‌سازی (Duplicate Domain Risks)

* **خطر ۱ (Parallel Assignment):** ایجاد چیزی به نام `LmsAssignment` یا `LmsTask`.  
  **تصمیم معماری:** به هیچ وجه موجودیت موازی ساخته نمی‌شود. از همان `Assignment` و `AssignmentSubmission` فعلی استفاده می‌شود و به صورت اختیاری ارتباط به درس/جلسه (`lessonId`) و فضای کار (`workspaceId`) به آن افزوده می‌شود.
* **خطر ۲ (Disconnected Workspace):** ایجاد فضاهای کاری بدون اعتبارسنجی کلاس و سال تحصیلی.  
  **تصمیم معماری:** هر `LmsWorkspace` الزاماً به یک ترکیب معتبر `(classId, courseId, teacherId)` متصل است که از طریق `ClassTeacher` اعتبارسنجی می‌شود.

---

### ۴. ماتریس دسترسی و نقش‌ها (Role & Permission Matrix)

| منبع (Resource) | مدیر ارشد (SuperAdmin) | مدیر مدرسه (SchoolAdmin) | دبیر (Teacher) | دانش‌آموز (Student) | ولی (Parent) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **LMS Workspace** | سراسری (System) | مدرسه خود (Own School) | فقط کلاس‌های منتسب | فقط کلاس‌های ثبت‌نامی | فقط کلاس‌های فرزند |
| **Module (فصل)** | سراسری (System) | مدرسه خود (Own School) | مدیریت کامل فضای خود | خواندن (فقط Published) | خواندن (فقط Published) |
| **Lesson (درس)** | سراسری (System) | مدرسه خود (Own School) | مدیریت کامل فضای خود | خواندن (فقط Published) | خواندن (فقط Published) |
| **Material (محتوا)** | سراسری (System) | مدرسه خود (Own School) | مدیریت کامل فضای خود | خواندن (فقط Published) | خواندن (فقط Published) |
| **Assignment (تکلیف)**| سراسری (System) | مدرسه خود (Own School) | ایجاد/ویرایش/انتشار | مشاهده و ارسال | فقط مشاهده |
| **Submission (پاسخ)** | سراسری (System) | مدرسه خود (Own School) | مشاهده پاسخ‌های درس خود | مشاهده و ویرایش پاسخ خود | فقط مشاهده پاسخ فرزند |
| **Feedback (بازخورد)** | سراسری (System) | مدرسه خود (Own School) | ثبت و ویرایش فیدبک | مشاهده فیدبک خود | مشاهده فیدبک فرزند |

---

### ۵. نقشه دامنه مفهومی (Domain Map)

```text
School
  └── AcademicYear (e.g. 1404-1405)
        └── Term (e.g. نیم‌سال اول)
              └── Class (e.g. دهم ریاضی الف)
                    ├── Enrollment (Student 1, Student 2, ...)
                    └── ClassTeacher (Teacher A + Course ریاضی ۱)
                              │
                              ▼
                        LmsWorkspace
                              │
                              ├── LmsModule (فصل ۱: تابع)
                              │     └── LmsLesson (درس ۱: اعمال جبری روی توابع)
                              │           ├── LmsMaterial (TEXT | FILE | VIDEO | LINK)
                              │           └── Assignment (تکلیف جلسه اول)
                              │                 └── AssignmentSubmission (Student Submission + Feedback)
                              │
                              └── LmsModule (فصل ۲: مثلثات)
                                    └── ...
```

---

### ۶. تصمیم‌گیری دیتابیس و مهاجرت (Database & Migration Decision)

1. افزودن مدل‌های جدید به‌صورت افزودنی خالص (Pure Additive):
   - `enum MaterialType { TEXT, FILE, VIDEO, LINK }`
   - `model LmsWorkspace`
   - `model LmsModule`
   - `model LmsLesson`
   - `model LmsMaterial`
2. ارتقای مدل موجود `Assignment`:
   - افزودن فیلدهای اختیاری `workspaceId String?` و `lessonId String?`.
3. تضمین Backward Compatibility ۱۰۰٪:
   - کلیه کوئری‌ها و روت‌های قدیمی بدون کوچک‌ترین شکست به کار خود ادامه می‌دهند و داده‌های قدیمی بدون تغییر حفظ می‌شوند.
