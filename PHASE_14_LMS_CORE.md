# گزارش جامع پیاده‌سازی فاز ۱۴ — LMS Core 2.0
## سامانه دانا | DANA — Intelligent School Management Platform

---

### ۱. مقدمه و معماری فاز ۱۴

فاز ۱۴ با تمرکز بر **سامانه مدیریت یادگیری هوشمند (LMS Core 2.0)** بر بستر معماری چندمستأجره (Multi-Tenant) سامانه دانا پیاده‌سازی گردید. هدف اصلی این فاز ارائه یک زنجیره آموزشی کامل بدون موازی‌کاری داده‌ای و با بالاترین سطح ایزولاسیون سازمانی و امنیت Anti-IDOR بود.

#### زنجیره سلسله‌مراتبی آموزش:
```text
School -> AcademicYear -> Term -> Class -> Course -> TeacherAssignment (ClassTeacher) -> LmsWorkspace -> LmsModule -> LmsLesson -> LmsMaterial / Assignment -> Submission -> Feedback
```

---

### ۲. تغییرات پایگاه داده و مدل‌ها (Schema & Models)

برای حفظ اصل عدم تکرار و استفاده از زیرساخت‌های پایدار موجود:
1. **MaterialType**: اضافه شدن شمارنده انحصاری `TEXT`، `FILE`، `VIDEO`، `LINK`.
2. **LmsWorkspace**: نگه‌داری فضای آموزشی دوره بر اساس پیوند منحصر‌به‌فرد `(classId, courseId)`.
3. **LmsModule**: سرفصل‌ها و فصول آموزشی تحت هر فضای دوره با ترتیب چینش (`order`).
4. **LmsLesson**: جلسات آموزشی با کنترل وضعیت انتشار (`isPublished`) جهت تفکیک چرک‌نویس از منتشرشده.
5. **LmsMaterial**: محتواهای آموزشی متنی، لینک، ویدیو یا فایل با لینک امن به Storage Service.
6. **توسعه مدل تکالیف موجود (`Assignment`)**: 
   - افزودن کلیدهای خارجی اختیاری `workspaceId` و `lessonId` به جدول `Assignment` موجود.
   - بدون تعریف مدل‌های موازی، جدول‌های `Assignment` و `AssignmentSubmission` به صورت مستقیم درون فضای دوره تعبیه شدند.
7. **AuditResource**: اضافه شدن منابع جدید `LMS_WORKSPACE`، `LMS_MODULE`، `LMS_LESSON`، `LMS_MATERIAL`.

---

### ۳. امنیت و ماتریس دسترسی (Permissions & Anti-IDOR Matrix)

| نقش کاربر | ایجاد/ویرایش فضای دوره | مدیریت سرفصل و درس | مشاهده درس‌های چرک‌نویس | ارسال تکالیف | نمره‌دهی و فیدبک |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **SuperAdmin / SchoolAdmin** | مجاز (کل مدرسه) | مجاز (نظارتی) | مجاز | غیرمجاز | مجاز |
| **Teacher (معلم تخصیص‌یافته)** | مجاز (کلاس‌های خود) | مجاز (فضاهای خود) | مجاز | غیرمجاز | مجاز |
| **Teacher (سایر معلمان/مدارس)** | ❌ غیرمجاز (403 IDOR) | ❌ غیرمجاز (403 IDOR) | ❌ غیرمجاز | غیرمجاز | ❌ غیرمجاز |
| **Student (دانش‌آموز عضو کلاس)** | غیرمجاز | غیرمجاز | ❌ فیلترشده خودکار | مجاز | غیرمجاز |
| **Student (دانش‌آموز خارج از کلاس)**| ❌ غیرمجاز (403) | ❌ غیرمجاز (403) | ❌ غیرمجاز | ❌ غیرمجاز | ❌ غیرمجاز |
| **Parent (اولیاء دانش‌آموز)** | فقط خواندنی | فقط خواندنی | ❌ فیلترشده خودکار | غیرمجاز | غیرمجاز |

#### حفظ یکپارچگی تاریخی (Historical Data Integrity):
- چنانچه کلاسی دارای تکالیف تحویل‌شده یا داده‌های آموزشی تاریخی باشد، حذف کامل فضا مسدود شده (`400 Bad Request`) و اطلاعات دانش‌آموزان به عنوان سابقه مستند حفظ می‌گردد.

---

### ۴. اندپوینت‌های RESTful پیاده‌سازی شده

- `POST /api/lms/workspaces/init` — راه‌اندازی یا بازیابی فضای دوره (Idempotent)
- `GET /api/lms/workspaces` — فهرست فضاهای مرتبط با کاربر بر اساس مدرسه و نقش
- `GET /api/lms/workspaces/:id` — جزئیات فضای دوره، سرفصل‌ها، جلسات، محتواها و تکالیف
- `PATCH /api/lms/workspaces/:id` — به‌روزرسانی اطلاعات دوره (توضیحات و سرفصل)
- `DELETE /api/lms/workspaces/:id` — حذف ایمن با محافظت از سوابق تحویلی دانش‌آموزان
- `GET /api/lms/workspaces/:id/progress/:studentId` — تحلیل نرخ تکمیل و نمرات دانش‌آموز (360 Analytics)
- `POST /api/lms/modules` & `PATCH /api/lms/modules/:id` & `DELETE /api/lms/modules/:id` — مدیریت سرفصل‌ها
- `POST /api/lms/lessons` & `PATCH /api/lms/lessons/:id` & `DELETE /api/lms/lessons/:id` — مدیریت جلسات
- `POST /api/lms/materials` & `PATCH /api/lms/materials/:id` & `DELETE /api/lms/materials/:id` — مدیریت محتواها

---

### ۵. رابط کاربری فرانت‌اند (UI/UX)

- کامپوننت جامع `LmsWorkspaceView.tsx` با قابلیت‌های زیر:
  - سوئیچ بین حالت فهرست فضاهای دوره و مشاهده تفصیلی فضا
  - درخت سرفصل‌ها (Accordion) با قابلیت باز/بسته کردن جلسات
  - پایش پیشرفت تحصیلی (Progress Bar، تعداد دروس تکمیل‌شده، میانگین نمرات)
  - کنترل‌های ایجاد سرفصل، جلسه (با برچسب چرک‌نویس / منتشرشده)، محتوا و تکلیف
  - فرم تحویل تکلیف دانش‌آموز و پنل ثبت نمره و بازخورد معلم
  - هماهنگی با زبان طراحی مدرن (تم نیلی/اسلیت دانا) و پشتیبانی کامل از واکنش‌گرایی موبایل
- ادغام در `Sidebar.tsx` برای دسترسی فوری تمامی نقش‌ها (معلم، مدیر، معاون، دانش‌آموز و والد).

---

### ۶. نتایج آزمون‌ها و اعتبارسنجی کیفی

| سوئیت آزمون | فایل آزمون | وضعیت | تعداد تست‌ها |
| :--- | :--- | :---: | :---: |
| **LMS Core 2.0 (Phase 14)** | `test-phase14.js` | **100% PASSED** | **50 / 50** |
| Academic Operations (Phase 13) | `test-phase13.js` | **100% PASSED** | **29 / 29** |
| Grade/Major/Enrollment (Phase 12-2) | `test-phase12-2.js` | **100% PASSED** | **38 / 38** |
| Academic Year/Terms (Phase 12-1) | `test-phase12-1.js` | **100% PASSED** | **30 / 30** |
| Scheduling & Calendar (Phase 12) | `test-phase12.js` | **100% PASSED** | **41 / 41** |
| Management Dashboard (Phase 11) | `test-phase11.js` | **100% PASSED** | **61 / 61** |
| Parent Portal (Phase 10) | `test-phase10.js` | **100% PASSED** | **60 / 60** |
| Student 360 & Analytics (Phase 9) | `test-phase9.js` | **100% PASSED** | **33 / 33** |
| **مجموع کل آزمون‌های فعال** | — | **ALL GREEN** | **342 / 342** |
