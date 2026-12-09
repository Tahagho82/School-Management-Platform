# Complete CRUD & Resource Lifecycle Matrix — School Management SaaS v1.0.1

This matrix documents the complete CRUD capabilities, lifecycle operations, authorization roles, and multi-tenant isolation constraints across all resources in the platform.

---

## 1. Resource CRUD Matrix

| Resource | Create | Read (List/Single) | Update | Delete / Archive | Soft Deactivate | Allowed Roles | Isolation Scope |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **School** | ✅ | ✅ | ✅ | ❌ (Protected) | ✅ `PATCH /schools/:id/status` | SUPER_ADMIN (Full), SCHOOL_ADMIN (Read/Edit Own Info) | Global (SUPER_ADMIN) / Own School (SCHOOL_ADMIN) |
| **User** | ✅ | ✅ | ✅ | ❌ (Soft delete) | ✅ `PATCH /users/:id/deactivate`, `activate` | SUPER_ADMIN (All), SCHOOL_ADMIN (Staff/Students), Self (Profile) | School boundary; Self-deactivation forbidden |
| **StudentProfile** | ✅ (via User) | ✅ | ✅ (Atomic with User) | ❌ (Cascades with User) | N/A (Inherits User.isActive) | SUPER_ADMIN, SCHOOL_ADMIN, Self | School boundary |
| **TeacherProfile** | ✅ (via User) | ✅ | ✅ (Atomic with User) | ❌ (Cascades with User) | N/A (Inherits User.isActive) | SUPER_ADMIN, SCHOOL_ADMIN, Self | School boundary |
| **CounselorProfile**| ✅ (via User) | ✅ | ✅ (Atomic with User) | ❌ (Cascades with User) | N/A (Inherits User.isActive) | SUPER_ADMIN, SCHOOL_ADMIN, Self | School boundary |
| **Class** | ✅ | ✅ | ✅ | ✅ (Empty) / Archive (With data) | ✅ `isActive` flag | SUPER_ADMIN, SCHOOL_ADMIN | School boundary; Hard delete blocked if enrollments/assignments exist |
| **Course** | ✅ | ✅ | ✅ | ✅ (Unused) / Archive (With data) | ✅ `isActive` flag | SUPER_ADMIN, SCHOOL_ADMIN | School boundary; Hard delete blocked if assigned to classes/exams |
| **Enrollment** | ✅ | ✅ | ❌ (Atomic) | ✅ `DELETE /classes/:id/enroll/:studentProfileId` | N/A (Record removed, student user preserved) | SUPER_ADMIN, SCHOOL_ADMIN | School boundary; Preserves student user account and historical submissions |
| **Teacher Assignment** | ✅ | ✅ | ❌ (Atomic) | ✅ `DELETE /classes/:id/teachers/:classTeacherId` | N/A (Assignment record unlinked) | SUPER_ADMIN, SCHOOL_ADMIN | School boundary; Preserves teacher user account |
| **Assignment** | ✅ | ✅ | ✅ | ✅ (No submissions) / Archive (With submissions) | ✅ `isArchived` flag | SUPER_ADMIN, SCHOOL_ADMIN, TEACHER (Author) | School & Class boundary; Structural lock if submissions exist |
| **Submission** | ✅ | ✅ | ✅ (Teacher Grade) | ❌ (Immutable educational record) | N/A | STUDENT (Submit), TEACHER (Grade), SCHOOL_ADMIN/SUPER_ADMIN (Read) | Class/Enrollment boundary; Anti-tamper on submitted work |
| **Question Bank** | ✅ | ✅ | ✅ | ✅ (Unused) / Deactivate (In exams) | ✅ `isActive` flag | SUPER_ADMIN, SCHOOL_ADMIN, TEACHER (Author) | School boundary; Hard delete blocked if referenced in any exam |
| **Exam** | ✅ | ✅ | ✅ | ✅ (Draft/Unattempted) | ✅ `PATCH /exams/:id/cancel` | SUPER_ADMIN, SCHOOL_ADMIN, TEACHER (Author) | Class/School boundary; Hard delete blocked if student attempts exist |
| **Exam Question Link** | ✅ | ✅ | ✅ (Score/Order) | ✅ `DELETE /exams/:id/questions/:examQuestionId` | N/A | SUPER_ADMIN, SCHOOL_ADMIN, TEACHER (Author) | Allowed only in DRAFT status |
| **Exam Attempt** | ✅ | ✅ | ✅ (Submit/Grade) | ❌ (Immutable educational record) | N/A | STUDENT (Attempt), TEACHER (Grade), Admin (Read) | Class/Student boundary; Complete audit trail preserved |
| **Study Plan** | ✅ | ✅ | ✅ | ✅ `DELETE /study-plans/:id` | N/A | SUPER_ADMIN, SCHOOL_ADMIN, COUNSELOR (Author) | Counselor-Student assignment boundary |
| **Study Plan Item** | ✅ | ✅ | ✅ | ✅ `DELETE /study-plans/items/:itemId` | N/A (Status toggled) | COUNSELOR, STUDENT (Toggle completion only) | Study Plan boundary |
| **Work Report** | ✅ | ✅ | ✅ | ✅ `DELETE /work-reports/:id` | N/A | STUDENT (Author), COUNSELOR/ADMIN (Read) | Student ownership boundary; Counselor assigned scope |
| **Task** | ✅ | ✅ | ✅ | ✅ `DELETE /tasks/:id` | N/A (Cancelled/Archived status) | SUPER_ADMIN, SCHOOL_ADMIN (Assigner), Assignee (Status) | School boundary |
| **Media File** | ✅ | ✅ | ❌ (Immutable) | ✅ (Orphan/Draft only) | N/A | SUPER_ADMIN, SCHOOL_ADMIN, TEACHER, STUDENT (Allowed purposes) | School boundary; Protected if linked to published exam |
| **Audit Log** | System | ✅ | ❌ (Immutable WORM) | ❌ (Immutable WORM) | N/A | SUPER_ADMIN (All), SCHOOL_ADMIN (Own School) | Write Once Read Many; Non-deletable compliance log |

---

## 2. Capacity & Floor Protection Rules

| Boundary | Enforcement Point | Description |
| :--- | :--- | :--- |
| **Max Users Floor** | `PATCH /schools/:id` | Cannot lower `maxUsers` below current active user count in the school. |
| **Max Students Floor** | `PATCH /schools/:id` | Cannot lower `maxStudents` below active student count in the school. |
| **Max Teachers Floor** | `PATCH /schools/:id` | Cannot lower `maxTeachers` below active teacher count in the school. |
| **Max Counselors Floor** | `PATCH /schools/:id` | Cannot lower `maxCounselors` below active counselor count in the school. |
| **Self-Deactivation Guard** | `PATCH /users/:id/deactivate` | Users (including SUPER_ADMIN and SCHOOL_ADMIN) are strictly blocked from deactivating their own account (HTTP 400). |
| **School Isolation** | Global JWT & Service Guards | Every query enforces `schoolId = currentUser.schoolId` unless actor is `SUPER_ADMIN`. Cross-tenant edits throw HTTP 403. |
