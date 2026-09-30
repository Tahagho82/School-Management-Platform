export type Role =
  | 'SUPER_ADMIN'
  | 'SCHOOL_ADMIN'
  | 'VICE_PRINCIPAL'
  | 'TEACHER'
  | 'COUNSELOR'
  | 'STUDENT'
  | 'PARENT';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' | 'CANCELLED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type WorkReportStatus = 'PLANNED' | 'DONE' | 'PARTIAL' | 'MISSED';
export type AssignmentStatus = 'PENDING' | 'SUBMITTED' | 'REVIEWED' | 'GRADED' | 'LATE' | 'RETURNED';

export interface Course {
  id: string;
  name: string;
  code: string;
  schoolId: string;
  status: string;
}

export interface User {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  nationalCode?: string;
  role: Role;
  schoolId?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  school?: School;
  studentProfile?: StudentProfile;
  teacherProfile?: TeacherProfile;
  counselorProfile?: CounselorProfile;
  parentProfile?: ParentProfile;
}

export interface School {
  id: string;
  name: string;
  code: string;
  address?: string;
  phone?: string;
  maxStudents: number;
  maxTeachers: number;
  maxCounselors?: number;
  maxVicePrincipals?: number;
  maxUsers: number;
  isActive: boolean;
  createdAt?: string;
  stats?: {
    totalUsers: number;
    studentCount: number;
    teacherCount: number;
    counselorCount: number;
    adminCount: number;
    classesCount: number;
    tasksCount: number;
  };
}

export interface StudentProfile {
  id: string;
  userId: string;
  schoolId?: string;
  counselorId?: string;
  gradeLevel: string;
  major?: string;
  studentNumber?: string;
  user?: User;
  counselor?: CounselorProfile;
}

export interface TeacherProfile {
  id: string;
  userId: string;
  schoolId?: string;
  specialization?: string;
  employeeCode?: string;
  degree?: string;
  user?: User;
}

export interface CounselorProfile {
  id: string;
  userId: string;
  schoolId?: string;
  specialization?: string;
  roomNumber?: string;
  user?: User;
  students?: StudentProfile[];
}

export type AcademicYearStatus = 'PLANNED' | 'ACTIVE' | 'CLOSED' | 'ARCHIVED';
export type TermStatus = 'PLANNED' | 'ACTIVE' | 'CLOSED' | 'ARCHIVED';
export type EnrollmentStatus = 'ACTIVE' | 'COMPLETED' | 'WITHDRAWN' | 'TRANSFERRED';

export interface AcademicYear {
  id: string;
  schoolId: string;
  title: string;
  code: string;
  startDate?: string;
  endDate?: string;
  status: AcademicYearStatus;
  isCurrent: boolean;
  createdAt?: string;
  updatedAt?: string;
  terms?: Term[];
  _count?: {
    classes?: number;
    schedules?: number;
  };
}

export interface Term {
  id: string;
  schoolId: string;
  academicYearId: string;
  title: string;
  code: string;
  startDate?: string;
  endDate?: string;
  status: TermStatus;
  isCurrent: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Grade {
  id: string;
  schoolId: string;
  name: string;
  code: string;
  orderIndex: number;
  description?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  _count?: {
    classes?: number;
  };
}

export interface Major {
  id: string;
  schoolId: string;
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  _count?: {
    classes?: number;
  };
}

export interface Class {
  id: string;
  name: string;
  gradeLevel: string;
  academicYear: string;
  major?: string;
  status?: string;
  schoolId: string;
  teacherId?: string;
  teacher?: TeacherProfile;
  academicYearId?: string;
  academicYearRef?: AcademicYear;
  termId?: string;
  termRef?: Term;
  gradeId?: string;
  gradeRef?: Grade;
  majorId?: string;
  majorRef?: Major;
  _count?: {
    enrollments: number;
    assignments?: number;
  };
  enrollments?: Array<{
    id: string;
    student: StudentProfile;
    status?: EnrollmentStatus;
  }>;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string;
  completedAt?: string;
  creatorId: string;
  assigneeId: string;
  schoolId: string;
  createdAt: string;
  creator?: {
    id: string;
    firstName: string;
    lastName: string;
    role: Role;
  };
  assignee?: {
    id: string;
    firstName: string;
    lastName: string;
    role: Role;
  };
  school?: {
    id: string;
    name: string;
  };
}

export interface StudyPlanItem {
  id: string;
  studyPlanId: string;
  title: string;
  subject: string;
  activityType?: string;
  dayOfWeek: number;
  scheduledTime?: string;
  durationMinutes: number;
  priority: TaskPriority;
  isCompleted: boolean;
  status?: string;
  notes?: string;
}

export interface StudyPlan {
  id: string;
  title: string;
  schoolId: string;
  counselorId: string;
  studentId: string;
  startDate: string;
  endDate: string;
  notes?: string;
  items?: StudyPlanItem[];
  student?: {
    id: string;
    user: User;
    gradeLevel: string;
  };
  counselor?: {
    id: string;
    user: User;
  };
}

export interface WorkReport {
  id: string;
  schoolId: string;
  studentId: string;
  reportDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  activity: string;
  description?: string;
  status: WorkReportStatus;
  notes?: string;
  student?: {
    user: {
      id: string;
      firstName: string;
      lastName: string;
      username: string;
    };
  };
}

export interface Assignment {
  id: string;
  classId: string;
  teacherId: string;
  courseId?: string;
  title: string;
  description: string;
  status?: string;
  dueDate?: string;
  createdAt: string;
  class?: Class;
  course?: Course;
  teacher?: TeacherProfile;
  submissions?: AssignmentSubmission[];
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  content?: string;
  fileUrl?: string;
  status: AssignmentStatus;
  score?: number;
  feedback?: string;
  submittedAt: string;
  student?: StudentProfile;
}

export type ExamType = 'ONLINE' | 'OFFLINE';
export type ExamStatus = 'DRAFT' | 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type QuestionType = 'MULTIPLE_CHOICE' | 'MULTIPLE_SELECT' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'ESSAY';
export type QuestionDifficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type ExamAssignmentStatus = 'ASSIGNED' | 'IN_PROGRESS' | 'SUBMITTED' | 'MISSED' | 'GRADED';
export type ExamAttemptStatus = 'IN_PROGRESS' | 'SUBMITTED' | 'AUTO_SUBMITTED' | 'TIMED_OUT' | 'GRADED';
export type ExamResultStatus = 'PENDING' | 'FINALIZED';
export type MediaType = 'IMAGE' | 'DOCUMENT' | 'AUDIO' | 'VIDEO';
export type MediaAttachmentPurpose =
  | 'QUESTION_BODY'
  | 'QUESTION_EXPLANATION'
  | 'OPTION'
  | 'STUDENT_ANSWER'
  | 'TEACHER_FEEDBACK';

export interface Media {
  id: string;
  fileName: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  mediaType: MediaType;
  schoolId?: string;
  uploadedById: string;
  isDeleted: boolean;
  createdAt: string;
}

export interface MediaAttachment {
  id: string;
  mediaId: string;
  media: Media;
  purpose: MediaAttachmentPurpose;
  order: number;
  questionId?: string;
  questionOptionId?: string;
  studentAnswerId?: string;
}

export interface QuestionOption {
  id?: string;
  text: string;
  isCorrect: boolean;
  orderIndex?: number;
  explanation?: string;
  mediaAttachments?: MediaAttachment[];
  media?: Array<{
    id: string;
    url: string;
    fileName: string;
    originalName: string;
    mimeType: string;
    purpose?: string;
    order?: number;
  }>;
}

export interface Question {
  id: string;
  schoolId: string;
  courseId?: string;
  creatorId: string;
  title: string;
  content: string;
  type: QuestionType;
  difficulty: QuestionDifficulty;
  defaultScore: number;
  explanation?: string;
  tags?: string[];
  isActive: boolean;
  options?: QuestionOption[];
  mediaAttachments?: MediaAttachment[];
  media?: Array<{
    id: string;
    url: string;
    fileName: string;
    originalName: string;
    mimeType: string;
    purpose?: string;
    order?: number;
  }>;
  course?: Course;
  creator?: { id: string; firstName: string; lastName: string };
  createdAt: string;
}

export interface ExamQuestion {
  id: string;
  examId: string;
  questionId?: string;
  orderIndex: number;
  score: number;
  questionSnapshot: {
    id?: string;
    title: string;
    content: string;
    type: QuestionType;
    difficulty?: QuestionDifficulty;
    explanation?: string;
    options?: QuestionOption[];
    media?: Array<{
      id: string;
      url: string;
      fileName: string;
      originalName: string;
      mimeType: string;
      purpose?: string;
      order?: number;
    }>;
  };
  question?: Question;
}

export interface Exam {
  id: string;
  schoolId: string;
  courseId: string;
  classId: string;
  teacherId: string;
  title: string;
  description?: string;
  type: ExamType;
  status: ExamStatus;
  durationMinutes: number;
  totalScore: number;
  passingScore: number;
  startAt: string;
  endAt: string;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultsImmediately: boolean;
  allowReview: boolean;
  maxAttempts: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  course?: Course;
  class?: Class;
  teacher?: { user?: { firstName: string; lastName: string } };
  examQuestions?: ExamQuestion[];
  _count?: {
    examQuestions: number;
    assignments: number;
    attempts: number;
  };
  myAssignment?: ExamAssignment;
  myAttempts?: ExamAttempt[];
  myResult?: ExamResult;
}

export interface ExamAssignment {
  id: string;
  examId: string;
  studentId: string;
  status: ExamAssignmentStatus;
  assignedAt: string;
}

export interface ExamAttempt {
  id: string;
  examId: string;
  studentId: string;
  attemptNumber: number;
  status: ExamAttemptStatus;
  startedAt: string;
  submittedAt?: string;
  durationMinutes?: number;
  score?: number;
  percentage?: number;
  isPassed?: boolean;
  teacherNotes?: string;
  answers?: StudentAnswer[];
  student?: { user: { firstName: string; lastName: string; username: string } };
}

export interface StudentAnswer {
  id: string;
  attemptId: string;
  examQuestionId: string;
  selectedOptionIds: string[];
  textAnswer?: string;
  score?: number;
  isCorrect?: boolean;
  isAutoGraded: boolean;
  teacherFeedback?: string;
  mediaAttachments?: MediaAttachment[];
  examQuestion?: ExamQuestion;
}

export interface ExamResult {
  id: string;
  examId: string;
  studentId: string;
  attemptId?: string;
  totalScore: number;
  maxScore: number;
  percentage: number;
  isPassed: boolean;
  rank?: number;
  status: ExamResultStatus;
  publishedAt?: string;
  student?: {
    user: { firstName: string; lastName: string; username: string };
    counselor?: { user: { firstName: string; lastName: string } };
  };
}

export type ParentRelationship = 'FATHER' | 'MOTHER' | 'GUARDIAN' | 'OTHER';

export type NotificationType =
  | 'ASSIGNMENT_CREATED'
  | 'ASSIGNMENT_DUE'
  | 'EXAM_SCHEDULED'
  | 'EXAM_RESULT'
  | 'STUDY_PLAN_UPDATED'
  | 'WORK_REPORT_CREATED'
  | 'GENERAL';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  link?: string;
  metadata?: Record<string, any>;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}

export interface ParentStudent {
  id: string;
  parentId: string;
  studentId: string;
  relationship: ParentRelationship;
  isPrimary: boolean;
  createdAt: string;
  student?: StudentProfile;
}

export interface ParentProfile {
  id: string;
  userId: string;
  schoolId?: string;
  phone?: string;
  createdAt: string;
  updatedAt: string;
  user?: User;
  school?: School;
  children?: ParentStudent[];
}

export interface LinkedChildSummary {
  studentId: string;
  userId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  gradeLevel: string;
  major?: string;
  studentNumber?: string;
  className?: string;
  classId?: string;
  schoolName?: string;
  relationship: ParentRelationship;
  isPrimary: boolean;
}

export interface ChildOverviewData {
  student: {
    id: string;
    userId: string;
    firstName: string;
    lastName: string;
    fullName: string;
    gradeLevel: string;
    major?: string;
    studentNumber?: string;
    counselor?: {
      name: string;
      phone?: string;
    };
  };
  class?: {
    id: string;
    name: string;
    gradeLevel: string;
    mainTeacher?: string;
    coursesCount: number;
  };
  kpis: {
    pendingAssignments: number;
    upcomingExams: number;
    studyPlanCompletion: number;
    workReportsLast30Days: number;
  };
  studyPlanSummary?: {
    id: string;
    title: string;
    startDate: string;
    endDate: string;
    totalItems: number;
    completedItems: number;
    completionRate: number;
  };
  analyticsSnapshot?: {
    overall?: any;
    trend?: any;
    attention?: {
      needsAttention?: boolean;
      status?: string;
      reasons: string[];
    };
    performanceSummary?: any;
  };
}

export type ChatRequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CLOSED';

export interface ChatTarget {
  id: string;
  fullName: string;
  role: Role;
  specialization?: string;
  roomNumber?: string;
}

export interface ChatRequest {
  id: string;
  schoolId: string;
  senderId: string;
  receiverId: string;
  subject: string;
  message?: string;
  status: ChatRequestStatus;
  responseNote?: string;
  createdAt: string;
  updatedAt: string;
  sender?: {
    id: string;
    firstName: string;
    lastName: string;
    role: Role;
  };
  receiver?: {
    id: string;
    firstName: string;
    lastName: string;
    role: Role;
  };
  chatSession?: {
    id: string;
    isActive: boolean;
    lastMessageAt: string;
  };
}

export interface ChatSessionSummary {
  id: string;
  title: string;
  isActive: boolean;
  lastMessageAt: string;
  createdAt: string;
  otherParticipant: {
    id: string;
    firstName: string;
    lastName: string;
    role: Role;
  };
  lastMessage?: {
    id: string;
    content: string;
    createdAt: string;
    senderId: string;
    isRead: boolean;
  };
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
  sender?: {
    id: string;
    firstName: string;
    lastName: string;
    role: Role;
  };
}


