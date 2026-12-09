# سامانه دانا — پلتفرم هوشمند مدیریت مدارس و آموزش (LMS)

**زبان:** [English](README.md) | فارسی

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![NestJS](https://img.shields.io/badge/NestJS-10-ea2845?logo=nestjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-5-2d3748?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06b6d4?logo=tailwindcss)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

پلتفرم جامع و چندمستاجری (Multi-Tenant) **مدیریت هوشمند مدارس، آموزش الکترونیک (LMS)، آزمون آنلاین و مشاوره تحصیلی** با معماری **Modular Monolith** در سمت سرور (**NestJS + Prisma + PostgreSQL**) و رابط کاربری مدرن و کاملاً راست‌چین (**Next.js 14 App Router + Tailwind CSS**).

---

## ویژگی‌های کلیدی سامانه

### ۱. هفت نقش کاربری با کنترل دسترسی سخت‌گیرانه (Enforced RBAC)
تمامی درخواست‌ها با JWT و Refresh Token هش‌شده احراز هویت شده و در سطح سرور با Guardهای نقش و مالکیت مدرسه بررسی می‌شوند:
- **مدیر ارشد (`SUPER_ADMIN`)**: مدیریت کلان مدارس، تعریف کاربران و سقف ظرفیت مدرسه، تحلیل کلان سامانه، لاگ‌های امنیتی و تسک‌های سراسری.
- **مدیر مدرسه (`SCHOOL_ADMIN`)**: مدیریت سال تحصیلی، کلاس‌ها و دروس، کادر و دانش‌آموزان، اولیا، برنامه هفتگی، حضور و غیاب، نظارت بر LMS و گزارش‌ها.
- **معاون مدرسه (`VICE_PRINCIPAL`)**: نظارت آموزشی بر کلاس‌ها و دروس، پایش حضور و غیاب، پیگیری کارتابل تسک‌ها و LMS.
- **دبیر / معلم (`TEACHER`)**: مدیریت کلاس‌ها، تولید محتوای LMS، تعریف و تصحیح تکالیف، طراحی و نمره‌دهی آزمون آنلاین، ثبت حضور و غیاب و مشاهده پرونده Student 360.
- **مشاور تحصیلی (`COUNSELOR`)**: مدیریت پرونده دانش‌آموزان، تدوین برنامه مطالعاتی زمان‌بندی‌شده، بررسی گزارش کارهای روزانه، پایش نتایج آزمون‌ها و پاسخ به درخواست‌های مشاوره و چت مستقیم.
- **دانش‌آموز (`STUDENT`)**: مشاهده برنامه مطالعاتی امروز با تیک‌زدن آیتم‌ها، ثبت سریع گزارش کار، دسترسی به دوره‌های LMS، شرکت در آزمون‌های آنلاین با پشتیبانی فرمول‌های ریاضی KaTeX، ارسال تکلیف و درخواست گفتگو با مشاور یا دبیر.
- **اولیا (`PARENT`)**: نمای کلی وضعیت تحصیلی فرزند، پایش حضور و غیاب، مشاهده برنامه کلاسی و مطالعاتی، بررسی نمرات و تکالیف، و ارسال درخواست گفتگو با دبیر یا مشاور.

### ۲. ماژول‌های اصلی
- **هسته LMS**: مدیریت دوره‌ها، سرفصل‌ها، درس‌ها، فایل‌های پیوست و پیگیری پیشرفت یادگیری دانش‌آموزان.
- **آزمون آنلاین و تکالیف**: بانک سوال، آزمون‌های زمان‌دار، تصحیح خودکار و دستی، و رندر فرمول‌های ریاضی (LaTeX / KaTeX).
- **پرونده جامع دانش‌آموز (Student 360°)**: سایدبار یکپارچه شامل هویت تحصیلی، تحلیل آموزشی، خلاصه حضور و غیاب، تکالیف و آزمون‌ها، گزارش کارها و تایم‌لاین رویدادها.
- **سامانه چت مستقیم و مشاوره آنلاین**: فرآیند درخواست گفتگو توسط دانش‌آموز یا اولیا و تایید توسط مشاور یا دبیر، همراه با سایدبار کشویی (React Portal) با قابلیت تغییر جهت چپ/راست.
- **عملیات آموزشی**: مدیریت سال تحصیلی، برنامه هفتگی کلاس‌ها، تقویم آموزشی و زنگ اعلان‌های سامانه.
- **امنیت و پایداری**: محدودسازی نرخ درخواست (Rate Limiting)، اعتبارسنجی DTOها، هش‌کردن رمز عبور با `bcryptjs` و ثبت لاگ‌های ممیزی (Audit Logs).

---

## استک فناوری (Tech Stack)

| لایه | فناوری |
| :--- | :--- |
| **Backend** | NestJS 10، TypeScript، Passport JWT، `bcryptjs`، `class-validator`، `@nestjs/throttler` |
| **Database & ORM** | PostgreSQL 16، Prisma ORM 5 (Migration و Seed خودکار) |
| **Frontend** | Next.js 14 (App Router)، React 18، TypeScript |
| **Styling & UI** | Tailwind CSS، Lucide Icons، KaTeX (نمایش فرمول‌های ریاضی)، طراحی بومی RTL |
| **Infrastructure** | Docker Compose (PostgreSQL محلی) و `render.yaml` برای استقرار روی Render |

---

## ساختار پروژه

```text
├── backend/                  # API سرور با معماری Modular Monolith در NestJS
│   ├── prisma/               # اسکیمای Prisma، مایگریشن‌ها و اسکریپت Seed
│   └── src/
│       └── modules/          # ۲۲ ماژول مستقل (auth، lms، exams، chat، analytics و ...)
├── frontend/                 # اپلیکیشن Next.js 14 App Router
│   └── src/
│       ├── app/              # صفحات (لندینگ، لاگین، داشبورد و ...)
│       ├── components/       # پنل‌های ۷ نقش، سایدبار چت، Student 360 و اجزای UI
│       └── lib/              # کلاینت API، کانتکست احراز هویت و توابع کمکی
├── docs/                     # مستندات معماری، چرخه حیات، بکاپ و فازهای توسعه
├── tests/                    # تست‌های E2E، RBAC، تست بار و بررسی واکنش‌گرایی UI
├── docker-compose.yml        # کانتینر PostgreSQL 16 (روی پورت 5475)
└── render.yaml               # فایل استقرار Blueprint برای Render.com
```

---

## راه‌اندازی سریع (Local Development)

### پیش‌نیازها
- **Node.js** نسخه ۱۸ به بالا
- **Docker** (برای اجرای پایگاه‌داده PostgreSQL)

### ۱. اجرای پایگاه‌داده
```bash
docker compose up -d
```
> دیتابیس PostgreSQL روی پورت `5475` اجرا می‌شود تا با سرویس‌های محلی تداخل نداشته باشد.

### ۲. راه‌اندازی بک‌اند
```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npx prisma db seed
npm run build
npm run start:prod
```
سرور API روی آدرس `http://localhost:4000/api` در دسترس خواهد بود.

### ۳. راه‌اندازی فرانت‌اند
```bash
cd frontend
cp .env.example .env.local
npm install
npm run build
npm run start
```
رابط کاربری روی آدرس `http://localhost:3001` در دسترس است.

---

## حساب‌های کاربری دمو (Seeded Accounts)

رمز عبور تمام حساب‌های تست **`Password123!`** است و در صفحه `/login` امکان **ورود سریع با یک کلیک** نیز وجود دارد:

| نقش | نام کاربری | کاربرد تستی |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | `superadmin` | مدیریت کلان سامانه و تعریف مدارس و کاربران |
| `SCHOOL_ADMIN` | `schooladmin` | مدیریت مدرسه (دبیرستان ماندگار البرز) |
| `VICE_PRINCIPAL` | `viceprincipal` | نظارت آموزشی و کارتابل تسک‌ها |
| `TEACHER` | `teacher` | دبیر ریاضی — LMS، آزمون، تکلیف و حضور و غیاب |
| `COUNSELOR` | `counselor` | مشاور تحصیلی — برنامه مطالعاتی، گزارش کار و چت |
| `STUDENT` | `student` | دانش‌آموز پایه یازدهم — چک‌لیست مطالعه، آزمون، LMS و چت |
| `PARENT` | `parent` | ولی دانش‌آموز — پایش پیشرفت، حضور و غیاب و چت |

---

## تست و ارزیابی

اسکریپت‌های تست در پوشه `tests/` قرار دارند:

```bash
# تست استاتیک واکنش‌گرایی و سلامت UI (بدون نیاز به سرور)
node tests/test-phase12-1.js

# تست یکپارچه API و کنترل دسترسی‌ها (نیازمند اجرای بک‌اند روی پورت 4000)
node tests/test-e2e.js
```

---

## لایسنس

این پروژه تحت مجوز [MIT](LICENSE) منتشر شده است.
