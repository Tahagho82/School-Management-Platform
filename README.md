# Dana — Smart School Management Platform

**Language:** English | [فارسی (Persian)](README.fa.md)

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![NestJS](https://img.shields.io/badge/NestJS-10-ea2845?logo=nestjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-5-2d3748?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06b6d4?logo=tailwindcss)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

A full-stack, multi-tenant **Smart School Management & Learning Platform** built with a **Modular Monolith** architecture (**NestJS + Prisma + PostgreSQL**) and a modern, responsive **RTL Persian UI** (**Next.js 14 App Router + Tailwind CSS**).

Designed to unify school administration, teaching, academic counseling, parent engagement, LMS delivery, online examinations, and direct consultation in a single role-scoped platform.

---

## Key Features

### 1. Seven Role-Based Workspaces (Enforced RBAC)
Every request is authenticated with JWT + hashed Refresh Tokens and guarded by server-side role and school-ownership checks:
- **Super Admin (`SUPER_ADMIN`)**: Multi-school provisioning, user & quota management, platform-wide analytics, security audit logs, and global tasks.
- **School Admin (`SCHOOL_ADMIN`)**: Academic years, classes, courses, staff/student/parent management, schedules, attendance, LMS oversight, and school reports.
- **Vice Principal (`VICE_PRINCIPAL`)**: Academic supervision, timetable and attendance monitoring, LMS inspection, and task workflows.
- **Teacher (`TEACHER`)**: Assigned classes, LMS course authoring, assignment creation & grading, online exam builder, attendance recording, and Student 360° access.
- **Counselor (`COUNSELOR`)**: Student caseloads, personalized daily/weekly study plans, work-report reviews, exam tracking, and direct student/parent consultation.
- **Student (`STUDENT`)**: Interactive study plan checklist, quick study/work-report timer, LMS courses, online exams with KaTeX math rendering, assignments, and counselor/teacher chat requests.
- **Parent (`PARENT`)**: Linked child overview, academic progress analytics, attendance logs, study plan visibility, grades, and direct chat requests with teachers/counselors.

### 2. Core Modules
- **LMS Core**: Structured courses, modules, lessons, rich media attachments, and student progress tracking.
- **Online Exams & Assignments**: Timed exams, question banks, auto-grading and manual review, plus LaTeX/KaTeX mathematical formula support.
- **Student 360° Dossier**: Unified slide-over profile aggregating identity, academic analytics, attendance summary, assignments/exams, study reports, and activity timeline.
- **Direct Chat & Consultation System**: Request-approved messaging workflow where students or parents request a consultation with a teacher or counselor, and upon approval a real-time polling chat drawer opens (supports left/right dock toggling via React Portal).
- **Academic Operations**: Academic year lifecycle, weekly class timetables, academic calendar events, attendance tracking, and in-app notification bell.
- **Security & Auditing**: Rate limiting (`@nestjs/throttler`), DTO validation (`class-validator`), bcrypt password hashing, and audit logging.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | NestJS 10, TypeScript, Passport JWT, `bcryptjs`, `class-validator`, `@nestjs/throttler` |
| **Database & ORM** | PostgreSQL 16, Prisma ORM 5 (migrations + seeding) |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript |
| **Styling & UI** | Tailwind CSS, Lucide Icons, KaTeX (math rendering), native RTL layout |
| **Infrastructure** | Docker Compose (local PostgreSQL), Render Blueprint (`render.yaml`) |

---

## Project Structure

```text
├── backend/                  # NestJS Modular Monolith API
│   ├── prisma/               # Prisma schema, migrations, and seed script
│   └── src/
│       └── modules/          # 22 domain modules (auth, lms, exams, chat, analytics, etc.)
├── frontend/                 # Next.js 14 App Router application
│   └── src/
│       ├── app/              # Pages (landing, login, dashboard, about, features)
│       ├── components/       # Role views, chat drawer, Student 360, UI primitives
│       └── lib/              # API client, auth context, utilities
├── docs/                     # Architecture, lifecycle, backup, and phase documentation
├── tests/                    # E2E, RBAC, load, and responsive UI verification scripts
├── docker-compose.yml        # Local PostgreSQL 16 container (port 5475)
└── render.yaml               # Render.com deployment blueprint
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js** 18+
- **Docker** (for PostgreSQL)

### 1. Start PostgreSQL
```bash
docker compose up -d
```
> PostgreSQL runs on port `5475` to avoid conflicts with local Postgres instances.

### 2. Configure & Start Backend
```bash
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npx prisma db seed
npm run build
npm run start:prod
```
Backend API runs at `http://localhost:4000/api`.

### 3. Configure & Start Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run build
npm run start
```
Frontend runs at `http://localhost:3001`.

---

## Demo Accounts (Seeded Data)

All seeded accounts share the development password **`Password123!`** and are also available via **1-click quick login** on the `/login` page:

| Role | Username | Description |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | `superadmin` | Platform-wide administration & school provisioning |
| `SCHOOL_ADMIN` | `schooladmin` | School management (Alborz High School) |
| `VICE_PRINCIPAL` | `viceprincipal` | Academic supervision & task tracking |
| `TEACHER` | `teacher` | Mathematics teacher — LMS, exams, assignments, attendance |
| `COUNSELOR` | `counselor` | Academic counselor — study plans, work reports, consultations |
| `STUDENT` | `student` | 11th-grade student — study checklist, exams, LMS, chat |
| `PARENT` | `parent` | Parent linked to `student` — progress & attendance tracking |

---

## Testing & Verification

The `tests/` directory contains automated verification scripts covering E2E flows, RBAC isolation, LMS/exam pipelines, load benchmarks, and responsive UI checks:

```bash
# Static responsive & UI safety checks (no server required)
node tests/test-phase12-1.js

# End-to-end API & RBAC suite (requires running backend on port 4000)
node tests/test-e2e.js
```

---

## AI-Assisted Engineering

This project was designed, built, audited, and tested using an **AI Agentic Engineering workflow** — combining human architectural direction, product requirements, and domain review with AI coding agents for rapid full-stack implementation, automated RBAC/E2E verification, and iterative UX/security hardening.

---

## License

This project is licensed under the [MIT License](LICENSE).
