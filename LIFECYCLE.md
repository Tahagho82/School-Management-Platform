# Resource Lifecycle & State Machine Specification — School Management SaaS v1.0.1

This document specifies the state machines, transitions, mutation rules, dependency protection locks, and lifecycle workflows across core domain entities.

---

## 1. Exam Lifecycle & State Machine

```
      ┌─────────────┐
      │    DRAFT    │ ◄─── Initial State (Full edits permitted, add/remove questions)
      └──────┬──────┘
             │
      publish() / schedule()
             ▼
      ┌─────────────┐
      │  SCHEDULED  │ ◄─── startAt in future (Structural fields courseId/classId locked)
      └──────┬──────┘
             │
       now >= startAt
             ▼
      ┌─────────────┐
      │   ACTIVE    │ ◄─── Ongoing Exam (Questions locked, duration/passing score locked)
      └──────┬──────┘
             │
        now > endAt
             ▼
      ┌─────────────┐
      │  COMPLETED  │ ◄─── Immutable Educational Record (Grading enabled, edits blocked)
      └─────────────┘

      * ANY STATE (except COMPLETED) ──cancel()──► ┌─────────────┐
                                                  │  CANCELLED  │ ◄─── Terminated (Read-only)
                                                  └─────────────┘
```

### Mutation & Deletion Rules:
1. **DRAFT**:
   - All fields mutable (`title`, `description`, `durationMinutes`, `totalScore`, `passingScore`, `startAt`, `endAt`, `classId`, `courseId`).
   - Questions can be added (`POST /exams/:id/questions`) or removed (`DELETE /exams/:id/questions/:examQuestionId`).
   - Hard deletion allowed via `DELETE /exams/:id` if no attempts exist.
2. **SCHEDULED**:
   - Structural associations (`courseId`, `classId`) are locked to prevent breaking enrolled student rosters.
   - Questions are locked from deletion.
   - Schedule windows (`startAt`, `endAt`) can be modified.
   - Exam can be cancelled via `PATCH /exams/:id/cancel`.
3. **ACTIVE**:
   - Locked fields: `courseId`, `classId`, `durationMinutes`, `totalScore`, `passingScore`, and attached questions.
   - Only non-structural metadata (`title`, `description`) and emergency extension of `endAt` are allowed.
   - Deletion is strictly blocked (HTTP 400).
4. **COMPLETED**:
   - All edits blocked.
   - Deletion strictly blocked (HTTP 400: educational records & student attempts must be permanently preserved).
5. **CANCELLED**:
   - Terminal state. Read-only. Attempts are archived. Deletion allowed only if 0 student attempts exist.

---

## 2. Assignment Lifecycle

```
      ┌─────────────┐
      │    ACTIVE   │ ◄─── Initial State (Submissions accepted until dueDate)
      └──────┬──────┘
             │
        softArchive() (or hard delete if 0 submissions)
             ▼
      ┌─────────────┐
      │  ARCHIVED   │ ◄─── Read-only Historical Record (Submissions preserved)
      └─────────────┘
```

### Mutation & Deletion Rules:
1. **No Submissions Exist**:
   - Full edits permitted (`title`, `description`, `dueDate`, `maxScore`, `courseId`, `classId`).
   - Hard deletion permitted via `DELETE /assignments/:id`.
2. **Submissions Exist**:
   - Structural lock: `courseId` and `classId` cannot be changed (prevents orphaned student submissions).
   - Calling `DELETE /assignments/:id` does NOT destroy student work; it soft-archives the assignment (`isArchived = true`).
   - Student submissions, attachments, grades, and teacher feedbacks remain permanently preserved.

---

## 3. Task Lifecycle

```
      ┌─────────────┐
      │   PENDING   │ ◄─── Assigned by Admin / Super Admin
      └──────┬──────┘
             │
             ├──► IN_PROGRESS
             │         │
             ▼         ▼
      ┌─────────────┐  ┌─────────────┐
      │  COMPLETED  │  │  CANCELLED  │
      └─────────────┘  └─────────────┘
```

### Mutation & Deletion Rules:
1. **PENDING / IN_PROGRESS**:
   - Assigner (Admin/SuperAdmin) can edit all task metadata, due date, priority, or assignee.
   - Assignee can update `status` to `IN_PROGRESS` or `COMPLETED`.
   - Deletion via `DELETE /tasks/:id` removes the task.
2. **COMPLETED / CANCELLED**:
   - Status updates logged in Audit Log.
   - Preserved for operational task reporting.

---

## 4. Class & Course Lifecycle

```
      ┌─────────────┐
      │   ACTIVE    │ ◄─── Operating in Academic Year
      └──────┬──────┘
             │
      archive() / softDelete()
             ▼
      ┌─────────────┐
      │  INACTIVE   │ ◄─── Deactivated / Archived
      └─────────────┘
```

### Dependency Protection Rules:
1. **Class**:
   - If class has **0 active enrollments and 0 assignments/exams**: Hard delete via `DELETE /classes/:id` removes the empty class.
   - If class has active student enrollments, teacher assignments, or assignments: Hard delete is blocked; class is marked `isActive = false` (archived).
2. **Course**:
   - If course is not linked to any class, exam, or question bank item: Hard delete via `DELETE /classes/courses/:id` removes the record.
   - If course has historical links: It is marked `isActive = false` to safeguard academic curriculum integrity.

---

## 5. Enrollment & Teacher Assignment Lifecycle

### Student Unenrollment:
- Endpoint: `DELETE /classes/:id/enroll/:studentProfileId`
- **Integrity Rule**: Removes the class enrollment record only.
- **Guarantee**: The student's user account, student profile, school association, and historical grades in other classes are **never** deleted.

### Teacher Unassignment:
- Endpoint: `DELETE /classes/:id/teachers/:classTeacherId`
- **Integrity Rule**: Unlinks the teacher assignment from the class/course.
- **Guarantee**: The teacher's user account and profile remain intact.

---

## 6. User Account Lifecycle

```
      ┌─────────────┐
      │   ACTIVE    │ ◄─── Can authenticate and access authorized routes
      └──────┬──────┘
             │
      PATCH /users/:id/deactivate
             ▼
      ┌─────────────┐
      │  INACTIVE   │ ◄─── Access revoked (JWT validation rejects with 401)
      └──────┬──────┘
             │
      PATCH /users/:id/activate
             ▼
      ┌─────────────┐
      │   ACTIVE    │ ◄─── Access restored
      └─────────────┘
```

### Protection Guards:
1. **Self-Deactivation Guard**:
   - An administrator (SUPER_ADMIN or SCHOOL_ADMIN) cannot deactivate their own account (`currentUser.id === id` throws HTTP 400).
2. **Tenant Boundary Guard**:
   - SCHOOL_ADMIN can only toggle users belonging to their own `schoolId`.
3. **Role Boundary Guard**:
   - SCHOOL_ADMIN cannot deactivate or modify other SCHOOL_ADMIN or SUPER_ADMIN accounts.

---

## 7. School Lifecycle

```
      ┌─────────────┐
      │   ACTIVE    │ ◄─── Full tenant operation
      └──────┬──────┘
             │
      PATCH /schools/:id/status (isActive: false)
             ▼
      ┌─────────────┐
      │  INACTIVE   │ ◄─── Suspended (All users belonging to school blocked on login)
      └─────────────┘
```

### Protection Guards:
1. **Capacity Floor Guard**:
   - When modifying school capacity quotas (`maxUsers`, `maxStudents`, `maxTeachers`, `maxCounselors`, `maxVicePrincipals`), the new limit cannot be lower than the existing active count of users in that role.
2. **Multi-Tenant Suspension Guard**:
   - When a school is set to `isActive = false`, the JWT validation strategy immediately blocks authentication and API access for all users of that school (`SUPER_ADMIN` remains unaffected).
