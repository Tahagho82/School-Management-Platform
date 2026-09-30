'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Class, User, Task, WorkReport, Role } from '../../types';
import { StatsCard } from '../ui/StatsCard';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useToast } from '../ui/Toast';
import { DashboardSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import { Pagination, FilterBar, FilterChip, DetailDrawer, DetailItem } from '../ui';
import { PersianDatePicker } from '../ui/PersianDatePicker';
import {
  Users,
  GraduationCap,
  Briefcase,
  Layers,
  CheckSquare,
  Plus,
  Info,
  Layers3,
  Calendar,
  Clock,
  CheckCircle2,
  UserPlus,
  HeartHandshake,
  Search,
  Filter,
  ShieldCheck,
  AlertCircle,
  ToggleLeft,
  ToggleRight,
  BookOpen,
  Edit2,
  Trash2,
  UserCheck,
  UserX,
  Eye,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  BarChart3,
  ArrowLeft,
  CalendarDays,
  FileCheck,
} from 'lucide-react';
import { translateRole, translateTaskStatus, translatePriority, formatDate } from '../../lib/utils';
import { ExamManagementView } from './ExamManagementView';
import { Student360Drawer } from './Student360Drawer';
import { SchoolAdminParentManagement } from './SchoolAdminParentManagement';
import { SchoolManagementAnalyticsView } from './SchoolManagementAnalyticsView';
import { TimetableManagementView } from './TimetableManagementView';
import { CalendarView } from './CalendarView';
import { AttendanceManagementView } from './AttendanceManagementView';
import { AcademicOperationsView } from './AcademicOperationsView';
import { LmsWorkspaceView } from './LmsWorkspaceView';

export function SchoolAdminView({
  activeTab,
  onTabChange,
}: {
  activeTab: string;
  onTabChange?: (tab: string) => void;
}) {
  const [stats, setStats] = useState<any>(null);
  const [classes, setClasses] = useState<Class[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [staff, setStaff] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [reports, setReports] = useState<WorkReport[]>([]);
  const [schoolAnalytics, setSchoolAnalytics] = useState<any>(null);
  const [classesAnalytics, setClassesAnalytics] = useState<any[]>([]);
  const [coursesAnalytics, setCoursesAnalytics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  const [student360Id, setStudent360Id] = useState<string | null>(null);
  const [isStudent360Open, setIsStudent360Open] = useState(false);

  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant?: 'destructive' | 'warning' | 'primary';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Multi-selection states (Phase 12)
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);

  useEffect(() => {
    setSelectedClassIds([]);
    setSelectedCourseIds([]);
    setSelectedStaffIds([]);
  }, [activeTab]);

  // New Class modal
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [newClass, setNewClass] = useState({
    name: '',
    gradeLevel: 'دهم',
    academicYear: '1403-1404',
    teacherId: '',
  });

  // Course modal
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [newCourse, setNewCourse] = useState({ name: '', code: '' });

  // Class Details & Enrollment / Teacher Assignment modal
  const [selectedClass, setSelectedClass] = useState<any | null>(null);
  const [isClassDetailModalOpen, setIsClassDetailModalOpen] = useState(false);
  const [enrollStudentId, setEnrollStudentId] = useState('');
  const [assignTeacherId, setAssignTeacherId] = useState('');
  const [assignCourseId, setAssignCourseId] = useState('');
  const [assignTeacherSearch, setAssignTeacherSearch] = useState('');

  // Task creation modal
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    assigneeId: '',
    priority: 'MEDIUM',
    dueDate: '',
  });

  // User creation modal (SCHOOL_ADMIN can create TEACHER, COUNSELOR, STUDENT)
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    username: '',
    password: '',
    firstName: '',
    lastName: '',
    role: 'STUDENT' as Role,
    email: '',
    phone: '',
    nationalCode: '',
    gradeLevel: 'دهم',
    major: 'ریاضی و فیزیک',
    studentNumber: '',
    specialization: '',
    employeeCode: '',
    degree: '',
    roomNumber: '',
    counselorId: '',
  });

  // Counselor assignment modal
  const [isCounselorModalOpen, setIsCounselorModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<User | null>(null);
  const [assignedCounselorId, setAssignedCounselorId] = useState<string>('');

  // Filtering and Search for Staff/Students
  const [staffRoleFilter, setStaffRoleFilter] = useState<string>('ALL');
  const [staffStatusFilter, setStaffStatusFilter] = useState<string>('ALL');
  const [staffSearch, setStaffSearch] = useState<string>('');
  const [staffPage, setStaffPage] = useState<number>(1);
  const [staffLimit, setStaffLimit] = useState<number>(10);
  const [selectedStaffDetail, setSelectedStaffDetail] = useState<User | null>(null);
  const [isStaffDrawerOpen, setIsStaffDrawerOpen] = useState(false);

  // Filtering and Search for Classes
  const [classSearch, setClassSearch] = useState<string>('');
  const [classGradeFilter, setClassGradeFilter] = useState<string>('ALL');
  const [classPage, setClassPage] = useState<number>(1);
  const [classLimit, setClassLimit] = useState<number>(10);
  const [selectedClassDetail, setSelectedClassDetail] = useState<Class | null>(null);
  const [isClassDrawerOpen, setIsClassDrawerOpen] = useState(false);

  // Filtering and Search for Courses
  const [courseSearch, setCourseSearch] = useState<string>('');
  const [coursePage, setCoursePage] = useState<number>(1);
  const [courseLimit, setCourseLimit] = useState<number>(10);
  const [selectedCourseDetail, setSelectedCourseDetail] = useState<any | null>(null);
  const [isCourseDrawerOpen, setIsCourseDrawerOpen] = useState(false);

  // Edit Class modal
  const [isEditClassModalOpen, setIsEditClassModalOpen] = useState(false);
  const [editClass, setEditClass] = useState({ id: '', name: '', gradeLevel: '', academicYear: '', teacherId: '' });

  // Edit Course modal
  const [isEditCourseModalOpen, setIsEditCourseModalOpen] = useState(false);
  const [editCourse, setEditCourse] = useState({ id: '', name: '', code: '' });

  // Edit User modal
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [editUser, setEditUser] = useState({
    id: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    nationalCode: '',
    role: 'STUDENT' as Role,
    gradeLevel: '',
    major: '',
    studentNumber: '',
    specialization: '',
    employeeCode: '',
    degree: '',
    roomNumber: '',
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsData, classesData, usersData, tasksData, reportsData, coursesData, schoolAnalyticsData, classesAnalyticsData, coursesAnalyticsData] = await Promise.all([
        api.get<any>('/dashboard/stats'),
        api.get<Class[]>('/classes'),
        api.get<User[]>('/users'),
        api.get<Task[]>('/tasks'),
        api.get<WorkReport[]>('/work-reports'),
        api.get<any[]>('/classes/courses').catch(() => []),
        api.get<any>('/analytics/school/overview').catch(() => null),
        api.get<any>('/analytics/classes').catch(() => null),
        api.get<any>('/analytics/courses').catch(() => null),
      ]);
      setStats(statsData);
      setClasses(classesData);
      setStaff(usersData);
      setTasks(tasksData);
      setReports(reportsData);
      setCourses(coursesData);
      setSchoolAnalytics(schoolAnalyticsData);
      setClassesAnalytics(classesAnalyticsData?.items || []);
      setCoursesAnalytics(coursesAnalyticsData?.items || []);

      if (usersData.length > 0 && !newTask.assigneeId) {
        setNewTask((prev) => ({ ...prev, assigneeId: usersData[0].id }));
      }
    } catch (err) {
      console.error('Error fetching school admin data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.post('/classes', newClass);
      setIsClassModalOpen(false);
      setNewClass({ name: '', gradeLevel: 'دهم', academicYear: '1403-1404', teacherId: '' });
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در تعریف کلاس');
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.post('/classes/courses', newCourse);
      setIsCourseModalOpen(false);
      setNewCourse({ name: '', code: '' });
      setActionSuccess('عنوان درسی با موفقیت تعریف شد');
      setTimeout(() => setActionSuccess(null), 4000);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در تعریف درس');
    }
  };

  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !enrollStudentId) return;
    setFormError(null);
    try {
      await api.post(`/classes/${selectedClass.id}/enroll`, {
        studentProfileId: enrollStudentId,
      });
      setActionSuccess('دانش‌آموز با موفقیت در کلاس ثبت‌نام شد');
      setEnrollStudentId('');
      setTimeout(() => setActionSuccess(null), 4000);
      const updatedClasses = await api.get<Class[]>('/classes');
      setClasses(updatedClasses);
      const updated = updatedClasses.find((c: any) => c.id === selectedClass.id);
      if (updated) setSelectedClass(updated);
    } catch (err: any) {
      setFormError(err.message || 'خطا در ثبت‌نام دانش‌آموز در کلاس');
    }
  };

  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass || !assignTeacherId) return;
    setFormError(null);
    try {
      await api.post(`/classes/${selectedClass.id}/assign-teacher`, {
        teacherProfileId: assignTeacherId,
        courseId: assignCourseId || undefined,
      });
      setActionSuccess('دبیر با موفقیت به درس/کلاس تخصیص یافت');
      setAssignTeacherId('');
      setAssignCourseId('');
      setTimeout(() => setActionSuccess(null), 4000);
      const updatedClasses = await api.get<Class[]>('/classes');
      setClasses(updatedClasses);
      const updated = updatedClasses.find((c: any) => c.id === selectedClass.id);
      if (updated) setSelectedClass(updated);
    } catch (err: any) {
      setFormError(err.message || 'خطا در تخصیص دبیر به کلاس');
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.post('/tasks', newTask);
      setIsTaskModalOpen(false);
      setNewTask({ title: '', description: '', assigneeId: staff[0]?.id || '', priority: 'MEDIUM', dueDate: '' });
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ارجاع تسک');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.post('/users', newUser);
      setIsUserModalOpen(false);
      setActionSuccess(`کاربر جدید (${newUser.firstName} ${newUser.lastName}) با موفقیت ایجاد شد`);
      setNewUser({
        username: '',
        password: '',
        firstName: '',
        lastName: '',
        role: 'STUDENT',
        email: '',
        phone: '',
        nationalCode: '',
        gradeLevel: 'دهم',
        major: 'ریاضی و فیزیک',
        studentNumber: '',
        specialization: '',
        employeeCode: '',
        degree: '',
        roomNumber: '',
        counselorId: '',
      });
      setTimeout(() => setActionSuccess(null), 4000);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ثبت کاربر جدید');
    }
  };

  const handleOpenEditClass = (c: Class) => {
    setEditClass({
      id: c.id,
      name: c.name,
      gradeLevel: c.gradeLevel,
      academicYear: c.academicYear,
      teacherId: c.teacherId || '',
    });
    setFormError(null);
    setIsEditClassModalOpen(true);
  };

  const handleSaveEditClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.patch(`/classes/${editClass.id}`, {
        name: editClass.name,
        gradeLevel: editClass.gradeLevel,
        academicYear: editClass.academicYear,
        teacherId: editClass.teacherId || undefined,
      });
      setIsEditClassModalOpen(false);
      setActionSuccess('اطلاعات کلاس با موفقیت به‌روزرسانی شد');
      setTimeout(() => setActionSuccess(null), 4000);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ویرایش کلاس');
    }
  };

  const handleDeleteClass = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف یا بایگانی کلاس',
      message: 'آیا از حذف یا بایگانی این کلاس اطمینان دارید؟ (در صورت داشتن دانش‌آموز یا تکلیف، کلاس بایگانی خواهد شد)',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/classes/${id}`);
          toast.success('کلاس با موفقیت حذف/بایگانی شد');
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف یا بایگانی کلاس');
        }
      },
    });
  };

  const handleBulkDeleteClasses = () => {
    if (selectedClassIds.length === 0) return;
    setConfirmConfig({
      isOpen: true,
      title: `حذف یا بایگانی گروهی (${selectedClassIds.length} کلاس)`,
      message: `آیا از حذف یا بایگانی این ${selectedClassIds.length} کلاس انتخاب‌شده اطمینان دارید؟ کلاس‌های دارای دانش‌آموز، تکلیف یا برنامه درسی به صورت خودکار بایگانی می‌شوند و کلاس‌های بدون وابستگی به‌طور کامل حذف خواهند شد.`,
      variant: 'destructive',
      onConfirm: async () => {
        try {
          const res: any = await api.post('/classes/bulk-delete', { ids: selectedClassIds });
          toast.success(res.message || `${selectedClassIds.length} کلاس با موفقیت تعیین تکلیف شدند`);
          setSelectedClassIds([]);
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف یا بایگانی گروهی کلاس‌ها');
        }
      },
    });
  };

  const handleOpenEditCourse = (crs: any) => {
    setEditCourse({
      id: crs.id,
      name: crs.name,
      code: crs.code,
    });
    setFormError(null);
    setIsEditCourseModalOpen(true);
  };

  const handleSaveEditCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.patch(`/classes/courses/${editCourse.id}`, {
        name: editCourse.name,
        code: editCourse.code,
      });
      setIsEditCourseModalOpen(false);
      toast.success('عنوان درس با موفقیت به‌روزرسانی شد');
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ویرایش درس');
    }
  };

  const handleDeleteCourse = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'حذف یا غیرفعال‌سازی درس',
      message: 'آیا از حذف یا غیرفعال‌سازی این درس اطمینان دارید؟ (در صورت داشتن تکلیف یا انتساب، درس غیرفعال خواهد شد)',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/classes/courses/${id}`);
          toast.success('درس با موفقیت حذف یا غیرفعال شد');
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف یا غیرفعال‌سازی درس');
        }
      },
    });
  };

  const handleBulkDeleteCourses = () => {
    if (selectedCourseIds.length === 0) return;
    setConfirmConfig({
      isOpen: true,
      title: `حذف یا غیرفعال‌سازی گروهی (${selectedCourseIds.length} درس)`,
      message: `آیا از حذف یا غیرفعال‌سازی این ${selectedCourseIds.length} درس انتخاب‌شده اطمینان دارید؟ دروس دارای تکلیف یا انتساب به کلاس به صورت خودکار غیرفعال خواهند شد و دروس بدون سابقه حذف خواهند شد.`,
      variant: 'destructive',
      onConfirm: async () => {
        try {
          const res: any = await api.post('/classes/courses/bulk-delete', { ids: selectedCourseIds });
          toast.success(res.message || `${selectedCourseIds.length} درس با موفقیت تعیین تکلیف شدند`);
          setSelectedCourseIds([]);
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف یا غیرفعال‌سازی گروهی دروس');
        }
      },
    });
  };

  const handleUnenrollStudent = (studentProfileId: string) => {
    if (!selectedClass) return;
    setConfirmConfig({
      isOpen: true,
      title: 'لغو ثبت‌نام دانش‌آموز',
      message: 'آیا از لغو ثبت‌نام این دانش‌آموز از کلاس اطمینان دارید؟ (حساب کاربری دانش‌آموز در سیستم محفوظ خواهد ماند)',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/classes/${selectedClass.id}/enroll/${studentProfileId}`);
          toast.success('ثبت‌نام دانش‌آموز از کلاس با موفقیت لغو گردید');
          const updatedClasses = await api.get<Class[]>('/classes');
          setClasses(updatedClasses);
          const updated = updatedClasses.find((c: any) => c.id === selectedClass.id);
          if (updated) setSelectedClass(updated);
        } catch (err: any) {
          toast.error(err.message || 'خطا در لغو ثبت‌نام دانش‌آموز');
        }
      },
    });
  };

  const handleRemoveTeacherAssignment = (classTeacherId: string) => {
    if (!selectedClass) return;
    setConfirmConfig({
      isOpen: true,
      title: 'حذف تخصیص دبیر',
      message: 'آیا از حذف تخصیص این دبیر به درس در این کلاس اطمینان دارید؟',
      variant: 'destructive',
      onConfirm: async () => {
        try {
          await api.delete(`/classes/${selectedClass.id}/teachers/${classTeacherId}`);
          toast.success('تخصیص دبیر با موفقیت حذف گردید');
          const updatedClasses = await api.get<Class[]>('/classes');
          setClasses(updatedClasses);
          const updated = updatedClasses.find((c: any) => c.id === selectedClass.id);
          if (updated) setSelectedClass(updated);
        } catch (err: any) {
          toast.error(err.message || 'خطا در حذف تخصیص دبیر');
        }
      },
    });
  };

  const handleOpenEditUser = (u: User) => {
    setEditUser({
      id: u.id,
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email || '',
      phone: u.phone || '',
      nationalCode: u.nationalCode || '',
      role: u.role,
      gradeLevel: u.studentProfile?.gradeLevel || '',
      major: u.studentProfile?.major || '',
      studentNumber: u.studentProfile?.studentNumber || '',
      specialization: u.teacherProfile?.specialization || u.counselorProfile?.specialization || '',
      employeeCode: u.teacherProfile?.employeeCode || '',
      degree: u.teacherProfile?.degree || '',
      roomNumber: u.counselorProfile?.roomNumber || '',
    });
    setFormError(null);
    setIsEditUserModalOpen(true);
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.patch(`/users/${editUser.id}`, {
        firstName: editUser.firstName,
        lastName: editUser.lastName,
        email: editUser.email || undefined,
        phone: editUser.phone || undefined,
        nationalCode: editUser.nationalCode || undefined,
        gradeLevel: editUser.role === 'STUDENT' ? editUser.gradeLevel : undefined,
        major: editUser.role === 'STUDENT' ? editUser.major : undefined,
        studentNumber: editUser.role === 'STUDENT' ? editUser.studentNumber : undefined,
        specialization: (editUser.role === 'TEACHER' || editUser.role === 'COUNSELOR') ? editUser.specialization : undefined,
        employeeCode: editUser.role === 'TEACHER' ? editUser.employeeCode : undefined,
        degree: editUser.role === 'TEACHER' ? editUser.degree : undefined,
        roomNumber: editUser.role === 'COUNSELOR' ? editUser.roomNumber : undefined,
      });
      setIsEditUserModalOpen(false);
      setActionSuccess('مشخصات کاربر با موفقیت به‌روزرسانی شد');
      setTimeout(() => setActionSuccess(null), 4000);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ویرایش مشخصات کاربر');
    }
  };

  const handleToggleActive = async (user: User) => {
    try {
      if (user.isActive) {
        await api.patch(`/users/${user.id}/deactivate`);
        toast.success(`کاربر (${user.firstName} ${user.lastName}) با موفقیت غیرفعال شد`);
      } else {
        await api.patch(`/users/${user.id}/activate`);
        toast.success(`کاربر (${user.firstName} ${user.lastName}) با موفقیت فعال شد`);
      }
      fetchData();
    } catch (err: any) {
      toast.error(err.message || 'خطا در تغییر وضعیت فعالیت کاربر');
    }
  };

  const handleBulkDeactivateUsers = () => {
    if (selectedStaffIds.length === 0) return;
    setConfirmConfig({
      isOpen: true,
      title: `غیرفعال‌سازی گروهی (${selectedStaffIds.length} کاربر)`,
      message: `آیا از غیرفعال‌سازی این ${selectedStaffIds.length} حساب کاربری اطمینان دارید؟ کاربران غیرفعال قادر به ورود به سامانه نخواهند بود اما سوابق تحصیلی آنان در سامانه محفوظ خواهد ماند.`,
      variant: 'warning',
      onConfirm: async () => {
        try {
          const res: any = await api.post('/users/bulk-deactivate', { ids: selectedStaffIds });
          toast.success(res.message || `${selectedStaffIds.length} کاربر با موفقیت غیرفعال شدند`);
          setSelectedStaffIds([]);
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در غیرفعال‌سازی گروهی کاربران');
        }
      },
    });
  };

  const handleBulkActivateUsers = () => {
    if (selectedStaffIds.length === 0) return;
    setConfirmConfig({
      isOpen: true,
      title: `فعال‌سازی گروهی (${selectedStaffIds.length} کاربر)`,
      message: `آیا از فعال‌سازی مجدد دسترسی این ${selectedStaffIds.length} کاربر به سامانه اطمینان دارید؟`,
      variant: 'primary',
      onConfirm: async () => {
        try {
          const res: any = await api.post('/users/bulk-activate', { ids: selectedStaffIds });
          toast.success(res.message || `${selectedStaffIds.length} کاربر با موفقیت فعال شدند`);
          setSelectedStaffIds([]);
          fetchData();
        } catch (err: any) {
          toast.error(err.message || 'خطا در فعال‌سازی گروهی کاربران');
        }
      },
    });
  };

  const handleOpenCounselorModal = (student: User) => {
    setSelectedStudent(student);
    setAssignedCounselorId(student.studentProfile?.counselorId || student.studentProfile?.counselor?.id || '');
    setIsCounselorModalOpen(true);
    setFormError(null);
  };

  const handleSaveCounselorAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setFormError(null);
    try {
      const studentProfileId = selectedStudent.studentProfile?.id || selectedStudent.id;
      await api.patch(`/users/students/${studentProfileId}/assign-counselor`, {
        counselorProfileId: assignedCounselorId || null,
      });
      setIsCounselorModalOpen(false);
      setActionSuccess('انتساب مشاور با موفقیت به‌روزرسانی شد');
      setTimeout(() => setActionSuccess(null), 4000);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در انتساب مشاور');
    }
  };

  const teachers = staff.filter((u) => u.role === 'TEACHER');
  const counselors = staff.filter((u) => u.role === 'COUNSELOR');
  const students = staff.filter((u) => u.role === 'STUDENT');

  // 1. Filter and paginate staff list
  const filteredStaff = staff.filter((u) => {
    const matchesRole =
      staffRoleFilter === 'ALL' ||
      (staffRoleFilter === 'STUDENT' && u.role === 'STUDENT') ||
      (staffRoleFilter === 'TEACHER' && u.role === 'TEACHER') ||
      (staffRoleFilter === 'COUNSELOR' && u.role === 'COUNSELOR') ||
      (staffRoleFilter === 'STAFF' && (u.role === 'SCHOOL_ADMIN' || u.role === 'VICE_PRINCIPAL'));

    const matchesStatus =
      staffStatusFilter === 'ALL' ||
      (staffStatusFilter === 'ACTIVE' && u.isActive) ||
      (staffStatusFilter === 'INACTIVE' && !u.isActive);

    const fullName = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase();
    const matchesSearch =
      !staffSearch ||
      fullName.includes(staffSearch.toLowerCase()) ||
      (u.username && u.username.toLowerCase().includes(staffSearch.toLowerCase())) ||
      (u.nationalCode && u.nationalCode.includes(staffSearch)) ||
      (u.phone && u.phone.includes(staffSearch));

    return matchesRole && matchesStatus && matchesSearch;
  });

  const staffTotalPages = Math.max(1, Math.ceil(filteredStaff.length / staffLimit));
  const paginatedStaff = filteredStaff.slice((staffPage - 1) * staffLimit, staffPage * staffLimit);

  const staffChips: FilterChip[] = [
    {
      key: 'role',
      label: 'نقش',
      value: staffRoleFilter,
      displayValue:
        staffRoleFilter === 'STUDENT'
          ? 'دانش‌آموزان'
          : staffRoleFilter === 'TEACHER'
          ? 'دبیران'
          : staffRoleFilter === 'COUNSELOR'
          ? 'مشاوران'
          : staffRoleFilter === 'STAFF'
          ? 'کادر مدیریت'
          : '',
    },
    {
      key: 'status',
      label: 'وضعیت',
      value: staffStatusFilter,
      displayValue: staffStatusFilter === 'ACTIVE' ? 'فقط فعال' : staffStatusFilter === 'INACTIVE' ? 'فقط غیرفعال' : '',
    },
  ];

  // 2. Filter and paginate classes
  const filteredClasses = classes.filter((c) => {
    const matchesGrade = classGradeFilter === 'ALL' || c.gradeLevel === classGradeFilter;
    const matchesSearch =
      !classSearch ||
      c.name.toLowerCase().includes(classSearch.toLowerCase()) ||
      (c.gradeLevel && c.gradeLevel.toLowerCase().includes(classSearch.toLowerCase())) ||
      (c.academicYear && c.academicYear.toLowerCase().includes(classSearch.toLowerCase()));

    return matchesGrade && matchesSearch;
  });

  const classTotalPages = Math.max(1, Math.ceil(filteredClasses.length / classLimit));
  const paginatedClasses = filteredClasses.slice((classPage - 1) * classLimit, classPage * classLimit);

  const classChips: FilterChip[] = [
    {
      key: 'grade',
      label: 'پایه',
      value: classGradeFilter,
      displayValue: classGradeFilter,
    },
  ];

  // 3. Filter and paginate courses
  const filteredCourses = courses.filter((c) => {
    const matchesSearch =
      !courseSearch ||
      c.name.toLowerCase().includes(courseSearch.toLowerCase()) ||
      (c.code && c.code.toLowerCase().includes(courseSearch.toLowerCase()));

    return matchesSearch;
  });

  const courseTotalPages = Math.max(1, Math.ceil(filteredCourses.length / courseLimit));
  const paginatedCourses = filteredCourses.slice((coursePage - 1) * courseLimit, coursePage * courseLimit);

  // Capacity checks
  const studentLimit = stats?.maxCapacity?.students || 500;
  const teacherLimit = stats?.maxCapacity?.teachers || 50;
  const counselorLimit = stats?.maxCapacity?.counselors || 10;
  const isStudentCapacityFull = students.length >= studentLimit;
  const isTeacherCapacityFull = teachers.length >= teacherLimit;
  const isCounselorCapacityFull = counselors.length >= counselorLimit;

  if (loading && !stats) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Executive Status Banner */}
      <div className="p-4 bg-gradient-to-r from-sky-50 to-indigo-50/70 border border-sky-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-sky-950 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="font-bold text-sm block text-slate-900">میز کار جامع مدیریت واحد آموزشی</span>
            <p className="text-slate-600 text-xs mt-0.5">
              نظارت یکپارچه بر ساختار کلاس‌ها، دبیران، ثبت‌نام دانش‌آموزان و تقویم تحصیلی
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-3 py-1 bg-white border border-sky-200 rounded-xl text-[11px] font-bold text-sky-700 shadow-2xs">
            {stats?.totalClasses || 0} کلاس فعال
          </span>
          <span className="px-3 py-1 bg-white border border-emerald-200 rounded-xl text-[11px] font-bold text-emerald-700 shadow-2xs">
            {stats?.totalStudents || 0} دانش‌آموز
          </span>
        </div>
      </div>

      {actionSuccess && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-xs text-emerald-800 font-bold">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Metrics Cards with Capacity Indicators */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        <StatsCard
          title="دانش‌آموزان"
          value={stats?.totalStudents || 0}
          subtitle={`سقف مجاز: ${studentLimit}`}
          icon={<GraduationCap className="w-5 h-5" />}
          color={isStudentCapacityFull ? 'rose' : 'emerald'}
        />
        <StatsCard
          title="دبیران"
          value={stats?.totalTeachers || 0}
          subtitle={`سقف مجاز: ${teacherLimit}`}
          icon={<Briefcase className="w-5 h-5" />}
          color={isTeacherCapacityFull ? 'rose' : 'blue'}
        />
        <StatsCard
          title="مشاوران"
          value={stats?.totalCounselors || 0}
          subtitle={`سقف مجاز: ${counselorLimit}`}
          icon={<HeartHandshake className="w-5 h-5" />}
          color={isCounselorCapacityFull ? 'rose' : 'amber'}
        />
        <StatsCard
          title="کلاس‌های درس"
          value={stats?.totalClasses || 0}
          icon={<Layers className="w-5 h-5" />}
          color="purple"
        />
        <StatsCard
          title="تسک‌های کادر"
          value={stats?.activeTasks || 0}
          subtitle={`${stats?.overdueTasks || 0} معوق`}
          icon={<CheckSquare className="w-5 h-5" />}
          color={stats?.overdueTasks > 0 ? 'rose' : 'indigo'}
        />
      </div>

      {/* Dedicated Executive Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Operational Status / Attention Indicators */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-brand-600" />
                  وضعیت سهمیه و ظرفیت مدرسه
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isStudentCapacityFull
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}>
                  {isStudentCapacityFull ? 'سقف تکمیل شده' : 'ظرفیت مجاز'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {stats?.totalStudents || 0} دانش‌آموز از مجموع {studentLimit} سهمیه اختصاص‌یافته در سیستم ثبت‌نام شده‌اند.
              </p>
              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    isStudentCapacityFull ? 'bg-rose-500' : 'bg-emerald-500'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.round(((stats?.totalStudents || 0) / Math.max(1, studentLimit)) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  حضور و غیاب و نظم آموزشی
                </span>
                <button
                  onClick={() => onTabChange?.('attendance')}
                  className="text-[11px] font-bold text-brand-600 hover:text-brand-800 transition flex items-center gap-1"
                >
                  <span>مدیریت</span>
                  <ArrowLeft className="w-3 h-3" />
                </button>
              </div>
              <p className="text-xs text-slate-500">
                ثبت روزانه جلسات کلاسی و پایش غیبت‌ها برای ارتقای نظم و استمرار آموزشی در جریان است.
              </p>
              <div className="flex items-center gap-2 text-[11px] text-slate-600 pt-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>فرآیند ثبت حضور و غیاب فعال است</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <CheckSquare className="w-4 h-4 text-indigo-600" />
                  ارجاعات و وظایف کادر مدرسه
                </span>
                <button
                  onClick={() => onTabChange?.('tasks')}
                  className="text-[11px] font-bold text-brand-600 hover:text-brand-800 transition flex items-center gap-1"
                >
                  <span>مشاهده</span>
                  <ArrowLeft className="w-3 h-3" />
                </button>
              </div>
              <p className="text-xs text-slate-500">
                {stats?.overdueTasks > 0
                  ? `${stats.overdueTasks} تسک کادر نیازمند پیگیری و هماهنگی مجدد است.`
                  : 'تمامی ارجاعات و وظایف محوله در وضعیت منظم و به‌موقع قرار دارند.'}
              </p>
              <div className="flex items-center gap-2 text-[11px] text-slate-600 pt-1">
                <span className={`w-2 h-2 rounded-full ${stats?.overdueTasks > 0 ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
                <span>{stats?.activeTasks || 0} تسک جاری در جریان اقدام</span>
              </div>
            </div>
          </div>

          {/* Quick Action Navigation Grid */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-600" />
              <span>دسترسی سریع به ماژول‌های مدیریتی</span>
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <button
                onClick={() => onTabChange?.('schedules')}
                className="p-3.5 bg-white hover:bg-slate-50 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-brand-300 transition-all text-right space-y-2 group"
              >
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div className="font-bold text-slate-900 text-xs">برنامه هفتگی</div>
                <p className="text-[10px] text-slate-400">تنظیم ساعات تدریس</p>
              </button>

              <button
                onClick={() => onTabChange?.('attendance')}
                className="p-3.5 bg-white hover:bg-slate-50 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-brand-300 transition-all text-right space-y-2 group"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div className="font-bold text-slate-900 text-xs">حضور و غیاب</div>
                <p className="text-[10px] text-slate-400">پایش روزانه جلسات</p>
              </button>

              <button
                onClick={() => onTabChange?.('calendar')}
                className="p-3.5 bg-white hover:bg-slate-50 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-brand-300 transition-all text-right space-y-2 group"
              >
                <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="font-bold text-slate-900 text-xs">تقویم آموزشی</div>
                <p className="text-[10px] text-slate-400">جلسات، آزمون و تکالیف</p>
              </button>

              <button
                onClick={() => onTabChange?.('classes')}
                className="p-3.5 bg-white hover:bg-slate-50 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-brand-300 transition-all text-right space-y-2 group"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                  <Layers className="w-5 h-5" />
                </div>
                <div className="font-bold text-slate-900 text-xs">کلاس‌های درس</div>
                <p className="text-[10px] text-slate-400">مدیریت شعب و پایه‌ها</p>
              </button>

              <button
                onClick={() => onTabChange?.('exams')}
                className="p-3.5 bg-white hover:bg-slate-50 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-brand-300 transition-all text-right space-y-2 group"
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                  <FileCheck className="w-5 h-5" />
                </div>
                <div className="font-bold text-slate-900 text-xs">آزمون‌ها</div>
                <p className="text-[10px] text-slate-400">ارزشیابی و بانک سوال</p>
              </button>

              <button
                onClick={() => onTabChange?.('analytics')}
                className="p-3.5 bg-white hover:bg-slate-50 rounded-2xl border border-slate-200/80 shadow-2xs hover:border-brand-300 transition-all text-right space-y-2 group"
              >
                <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold group-hover:scale-105 transition-transform">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div className="font-bold text-slate-900 text-xs">تحلیل آموزشی</div>
                <p className="text-[10px] text-slate-400">نمودارها و معدل‌ها</p>
              </button>
            </div>
          </div>

          {/* Executive Mini Snapshots (Classes & Tasks) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Recent Classes Snapshot */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-brand-600" />
                  <h4 className="font-bold text-slate-800 text-sm">کلاس‌های فعال مدرسه</h4>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                    {classes.length} کلاس
                  </span>
                </div>
                <button
                  onClick={() => onTabChange?.('classes')}
                  className="text-xs font-bold text-brand-600 hover:text-brand-800 transition flex items-center gap-1"
                >
                  <span>مشاهده همه کلاس‌ها</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>

              {classes.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  هنوز کلاسی ثبت نشده است
                </div>
              ) : (
                <div className="space-y-2.5">
                  {classes.slice(0, 4).map((cls: any) => (
                    <div
                      key={cls.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 flex items-center justify-between hover:bg-slate-100/70 transition"
                    >
                      <div>
                        <div className="font-bold text-slate-900 text-xs">{cls.name}</div>
                        <div className="text-[11px] text-slate-400">پایه: {cls.gradeLevel} • سال: {cls.academicYear}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="px-2 py-0.5 bg-brand-50 text-brand-700 text-[11px] font-bold rounded-lg border border-brand-100">
                          {cls.students?.length || cls._count?.students || 0} دانش‌آموز
                        </span>
                        <button
                          onClick={() => {
                            setSelectedClassDetail(cls);
                            setIsClassDrawerOpen(true);
                          }}
                          className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-white rounded-lg transition"
                          title="مشاهده جزئیات کلاس"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Tasks Snapshot */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-indigo-600" />
                  <h4 className="font-bold text-slate-800 text-sm">ارجاعات و تسک‌های جاری</h4>
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                    {tasks.length} تسک
                  </span>
                </div>
                <button
                  onClick={() => onTabChange?.('tasks')}
                  className="text-xs font-bold text-brand-600 hover:text-brand-800 transition flex items-center gap-1"
                >
                  <span>مشاهده همه تسک‌ها</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>

              {tasks.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  هیچ تسک فعالی برای کادر ثبت نشده است
                </div>
              ) : (
                <div className="space-y-2.5">
                  {tasks.slice(0, 4).map((tsk: any) => (
                    <div
                      key={tsk.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 flex items-center justify-between hover:bg-slate-100/70 transition"
                    >
                      <div className="space-y-0.5">
                        <div className="font-bold text-slate-900 text-xs">{tsk.title}</div>
                        <div className="text-[11px] text-slate-400">
                          ارجاع به: {tsk.assignedTo ? `${tsk.assignedTo.firstName} ${tsk.assignedTo.lastName}` : 'عمومی'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-lg ${translatePriority(tsk.priority).bg} ${translatePriority(tsk.priority).textCol}`}>
                          {translatePriority(tsk.priority).text}
                        </span>
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-lg ${translateTaskStatus(tsk.status).bg} ${translateTaskStatus(tsk.status).textCol}`}>
                          {translateTaskStatus(tsk.status).text}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View: Academic Operations & Years */}
      {activeTab === 'academic-years' && <AcademicOperationsView />}

      {/* View: Classes */}
      {activeTab === 'classes' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-800 text-base">کلاس‌های درس مدرسه</h3>
              <p className="text-xs text-slate-400 mt-0.5">مشاهده شعب آموزشی و تعداد دانش‌آموزان هر کلاس</p>
            </div>
            <button
              onClick={() => {
                setFormError(null);
                setIsClassModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>ایجاد کلاس جدید</span>
            </button>
          </div>

          {/* Classes FilterBar */}
          <div className="p-4 bg-slate-50/50 border-b border-slate-100">
            <FilterBar
              searchValue={classSearch}
              onSearchChange={(val) => {
                setClassSearch(val);
                setClassPage(1);
              }}
              searchPlaceholder="جستجو در نام کلاس، پایه، سال تحصیلی..."
              chips={classChips}
              onRemoveChip={() => {
                setClassGradeFilter('ALL');
                setClassPage(1);
              }}
              onClearAllChips={() => {
                setClassGradeFilter('ALL');
                setClassSearch('');
                setClassPage(1);
              }}
              resultCount={filteredClasses.length}
              filtersContent={
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                      فیلتر بر اساس پایه تحصیلی:
                    </label>
                    <select
                      value={classGradeFilter}
                      onChange={(e) => {
                        setClassGradeFilter(e.target.value);
                        setClassPage(1);
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    >
                      <option value="ALL">همه پایه‌ها</option>
                      <option value="دهم">دهم</option>
                      <option value="یازدهم">یازدهم</option>
                      <option value="دوازدهم">دوازدهم</option>
                    </select>
                  </div>
                </div>
              }
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                      checked={paginatedClasses.length > 0 && paginatedClasses.every(c => selectedClassIds.includes(c.id))}
                      onChange={(e) => {
                        if (e.target.checked) {
                          const pageIds = paginatedClasses.map(c => c.id);
                          setSelectedClassIds(prev => Array.from(new Set([...prev, ...pageIds])));
                        } else {
                          const pageIds = new Set(paginatedClasses.map(c => c.id));
                          setSelectedClassIds(prev => prev.filter(id => !pageIds.has(id)));
                        }
                      }}
                      title="انتخاب همه کلاس‌های صفحه جاری"
                    />
                  </th>
                  <th className="p-3.5">نام کلاس</th>
                  <th className="p-3.5">پایه تحصیلی</th>
                  <th className="p-3.5">سال تحصیلی</th>
                  <th className="p-3.5">دبیر مسئول</th>
                  <th className="p-3.5">دانش‌آموزان ثبت‌نامی</th>
                  <th className="p-3.5 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classes.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      هنوز کلاسی ثبت نشده است. با دکمه «ایجاد کلاس جدید» کلاس‌های سال جاری را تعریف نمایید.
                    </td>
                  </tr>
                ) : filteredClasses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center">
                      <EmptyState
                        title="کلاسی با این مشخصات یافت نشد"
                        description="عبارت جستجو یا فیلتر پایه را بازنشانی فرمایید."
                        action={
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setClassSearch('');
                              setClassGradeFilter('ALL');
                              setClassPage(1);
                            }}
                          >
                            پاک کردن فیلترها
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  paginatedClasses.map((c) => (
                    <tr key={c.id} className={`hover:bg-slate-50/70 transition ${selectedClassIds.includes(c.id) ? 'bg-brand-50/40' : ''}`}>
                      <td className="p-3.5 text-center">
                        <input
                          type="checkbox"
                          className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                          checked={selectedClassIds.includes(c.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedClassIds(prev => [...prev, c.id]);
                            } else {
                              setSelectedClassIds(prev => prev.filter(id => id !== c.id));
                            }
                          }}
                        />
                      </td>
                      <td className="p-3.5 font-bold text-slate-800 flex items-center gap-2">
                        <Layers3 className="w-4 h-4 text-brand-600" />
                        {c.name}
                      </td>
                      <td className="p-3.5 text-slate-600">{c.gradeLevel}</td>
                      <td className="p-3.5 font-mono text-slate-500">{c.academicYear}</td>
                      <td className="p-3.5 text-slate-700">
                        {c.teacher?.user ? `${c.teacher.user.firstName} ${c.teacher.user.lastName}` : 'تعیین‌نشده'}
                      </td>
                      <td className="p-3.5">
                        <span className="font-bold text-slate-800">{c._count?.enrollments || (c.enrollments?.length || 0)} نفر</span>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedClassDetail(c);
                              setIsClassDrawerOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                            title="مشاهده جزئیات کلاس"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedClass(c);
                              setIsClassDetailModalOpen(true);
                              setFormError(null);
                            }}
                            className="px-2 py-1 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 rounded-lg text-xs font-bold transition flex items-center gap-1"
                            title="مدیریت اعضا و دروس"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>اعضا و دروس</span>
                          </button>
                          <button
                            onClick={() => handleOpenEditClass(c)}
                            className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                            title="ویرایش کلاس"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteClass(c.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="حذف یا بایگانی کلاس"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={classPage}
            totalPages={classTotalPages}
            total={filteredClasses.length}
            limit={classLimit}
            onPageChange={(p) => setClassPage(p)}
            onLimitChange={(l) => {
              setClassLimit(l);
              setClassPage(1);
            }}
          />

          {/* Sticky/Floating Bulk Action Bar for Classes */}
          {selectedClassIds.length > 0 && (
            <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 backdrop-blur-md text-white px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-2xl shadow-2xl border border-slate-700/60 flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-start gap-2 sm:gap-4 w-[calc(100%-2rem)] max-w-lg animate-fade-in">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-400 animate-pulse shrink-0" />
                <span className="text-xs font-bold">{selectedClassIds.length} کلاس انتخاب شده</span>
              </div>
              <div className="hidden sm:block h-4 w-px bg-slate-700" />
              <div className="flex items-center gap-2 mr-auto sm:mr-0">
                <button
                  type="button"
                  onClick={() => setSelectedClassIds([])}
                  className="text-xs text-slate-300 hover:text-white transition cursor-pointer px-1.5 py-1"
                >
                  لغو انتخاب
                </button>
                <button
                  type="button"
                  onClick={handleBulkDeleteClasses}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف یا بایگانی گروهی</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* View: Courses Management */}
      {activeTab === 'courses' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-800 text-base">مدیریت عناوین درسی مدرسه</h3>
              <p className="text-xs text-slate-400 mt-0.5">ثبت عناوین دروس مصوب و آماده‌سازی برای تخصیص به دبیران و کلاس‌ها</p>
            </div>
            <button
              onClick={() => {
                setFormError(null);
                setIsCourseModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>تعریف درس جدید</span>
            </button>
          </div>

          {/* Courses FilterBar */}
          <div className="p-4 bg-slate-50/50 border-b border-slate-100">
            <FilterBar
              searchValue={courseSearch}
              onSearchChange={(val) => {
                setCourseSearch(val);
                setCoursePage(1);
              }}
              searchPlaceholder="جستجو در عنوان یا کد درس..."
              onClearAllChips={() => {
                setCourseSearch('');
                setCoursePage(1);
              }}
              resultCount={filteredCourses.length}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                      checked={paginatedCourses.length > 0 && paginatedCourses.every(crs => selectedCourseIds.includes(crs.id))}
                      onChange={(e) => {
                        if (e.target.checked) {
                          const pageIds = paginatedCourses.map(crs => crs.id);
                          setSelectedCourseIds(prev => Array.from(new Set([...prev, ...pageIds])));
                        } else {
                          const pageIds = new Set(paginatedCourses.map(crs => crs.id));
                          setSelectedCourseIds(prev => prev.filter(id => !pageIds.has(id)));
                        }
                      }}
                      title="انتخاب همه دروس صفحه جاری"
                    />
                  </th>
                  <th className="p-3.5">نام درس</th>
                  <th className="p-3.5">کد درس</th>
                  <th className="p-3.5">تعداد کلاس‌های دارای تخصیص</th>
                  <th className="p-3.5">تکالیف درسی ثبت‌شده</th>
                  <th className="p-3.5 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {courses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      هنوز هیچ درسی برای این مدرسه ثبت نشده است. با استفاده از دکمه «تعریف درس جدید» اقدام فرمایید.
                    </td>
                  </tr>
                ) : filteredCourses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center">
                      <EmptyState
                        title="درسی با این مشخصات یافت نشد"
                        description="عبارت جستجو را تغییر دهید یا بازنشانی نمایید."
                        action={
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setCourseSearch('');
                              setCoursePage(1);
                            }}
                          >
                            پاک کردن جستجو
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  paginatedCourses.map((crs) => (
                    <tr key={crs.id} className={`hover:bg-slate-50/70 transition ${selectedCourseIds.includes(crs.id) ? 'bg-brand-50/40' : ''}`}>
                      <td className="p-3.5 text-center">
                        <input
                          type="checkbox"
                          className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                          checked={selectedCourseIds.includes(crs.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedCourseIds(prev => [...prev, crs.id]);
                            } else {
                              setSelectedCourseIds(prev => prev.filter(id => id !== crs.id));
                            }
                          }}
                        />
                      </td>
                      <td className="p-3.5 font-bold text-slate-800 flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-indigo-600" />
                        {crs.name}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">{crs.code}</td>
                      <td className="p-3.5">
                        <span className="font-bold text-slate-700">{crs._count?.classTeachers || 0} تخصیص</span>
                      </td>
                      <td className="p-3.5">
                        <span className="font-bold text-slate-700">{crs._count?.assignments || 0} تکلیف</span>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedCourseDetail(crs);
                              setIsCourseDrawerOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                            title="مشاهده جزئیات درس"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEditCourse(crs)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                            title="ویرایش درس"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteCourse(crs.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                            title="حذف یا غیرفعال‌سازی درس"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={coursePage}
            totalPages={courseTotalPages}
            total={filteredCourses.length}
            limit={courseLimit}
            onPageChange={(p) => setCoursePage(p)}
            onLimitChange={(l) => {
              setCourseLimit(l);
              setCoursePage(1);
            }}
          />

          {/* Sticky/Floating Bulk Action Bar for Courses */}
          {selectedCourseIds.length > 0 && (
            <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 backdrop-blur-md text-white px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-2xl shadow-2xl border border-slate-700/60 flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-start gap-2 sm:gap-4 w-[calc(100%-2rem)] max-w-lg animate-fade-in">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-400 animate-pulse shrink-0" />
                <span className="text-xs font-bold">{selectedCourseIds.length} درس انتخاب شده</span>
              </div>
              <div className="hidden sm:block h-4 w-px bg-slate-700" />
              <div className="flex items-center gap-2 mr-auto sm:mr-0">
                <button
                  type="button"
                  onClick={() => setSelectedCourseIds([])}
                  className="text-xs text-slate-300 hover:text-white transition cursor-pointer px-1.5 py-1"
                >
                  لغو انتخاب
                </button>
                <button
                  type="button"
                  onClick={handleBulkDeleteCourses}
                  className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف یا غیرفعال‌سازی</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* View: Staff and Students */}
      {activeTab === 'staff' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-800 text-base">کادر اداری، آموزشی و دانش‌آموزان مدرسه</h3>
              <p className="text-xs text-slate-400 mt-0.5">مدیریت کاربران مدرسه، وضعیت فعالیت و انتساب مشاوران</p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => {
                  setFormError(null);
                  setIsUserModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
              >
                <UserPlus className="w-4 h-4" />
                <span>افزودن کاربر جدید (دبیر / مشاور / دانش‌آموز)</span>
              </button>
            </div>
          </div>

          {/* FilterBar for Staff & Students */}
          <div className="p-4 bg-slate-50/50 border-b border-slate-100">
            <FilterBar
              searchValue={staffSearch}
              onSearchChange={(val) => {
                setStaffSearch(val);
                setStaffPage(1);
              }}
              searchPlaceholder="جستجو در نام، نام خانوادگی، نام کاربری، کدملی، شماره تماس..."
              chips={staffChips}
              onRemoveChip={(key) => {
                if (key === 'role') setStaffRoleFilter('ALL');
                if (key === 'status') setStaffStatusFilter('ALL');
                setStaffPage(1);
              }}
              onClearAllChips={() => {
                setStaffRoleFilter('ALL');
                setStaffStatusFilter('ALL');
                setStaffSearch('');
                setStaffPage(1);
              }}
              resultCount={filteredStaff.length}
              filtersContent={
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                      فیلتر بر اساس نقش:
                    </label>
                    <select
                      value={staffRoleFilter}
                      onChange={(e) => {
                        setStaffRoleFilter(e.target.value);
                        setStaffPage(1);
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    >
                      <option value="ALL">همه نقش‌ها ({staff.length})</option>
                      <option value="STUDENT">دانش‌آموزان ({students.length})</option>
                      <option value="TEACHER">دبیران ({teachers.length})</option>
                      <option value="COUNSELOR">مشاوران ({counselors.length})</option>
                      <option value="STAFF">کادر اداری و معاونین</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                      فیلتر وضعیت حساب:
                    </label>
                    <select
                      value={staffStatusFilter}
                      onChange={(e) => {
                        setStaffStatusFilter(e.target.value);
                        setStaffPage(1);
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    >
                      <option value="ALL">همه وضعیت‌ها</option>
                      <option value="ACTIVE">فقط کاربران فعال</option>
                      <option value="INACTIVE">فقط کاربران غیرفعال</option>
                    </select>
                  </div>
                </div>
              }
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                      checked={
                        paginatedStaff.filter(u => u.role === 'STUDENT' || u.role === 'TEACHER' || u.role === 'COUNSELOR').length > 0 &&
                        paginatedStaff.filter(u => u.role === 'STUDENT' || u.role === 'TEACHER' || u.role === 'COUNSELOR').every(u => selectedStaffIds.includes(u.id))
                      }
                      onChange={(e) => {
                        const manageablePageUsers = paginatedStaff.filter(u => u.role === 'STUDENT' || u.role === 'TEACHER' || u.role === 'COUNSELOR');
                        if (e.target.checked) {
                          const pageIds = manageablePageUsers.map(u => u.id);
                          setSelectedStaffIds(prev => Array.from(new Set([...prev, ...pageIds])));
                        } else {
                          const pageIds = new Set(manageablePageUsers.map(u => u.id));
                          setSelectedStaffIds(prev => prev.filter(id => !pageIds.has(id)));
                        }
                      }}
                      title="انتخاب همه کاربران قابل مدیریت این صفحه"
                    />
                  </th>
                  <th className="p-3.5">نام و نام خانوادگی</th>
                  <th className="p-3.5">نام کاربری / شناسه</th>
                  <th className="p-3.5">نقش</th>
                  <th className="p-3.5">مشخصات / مشاور</th>
                  <th className="p-3.5">شماره تماس</th>
                  <th className="p-3.5">وضعیت</th>
                  <th className="p-3.5 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {staff.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400">
                      هنوز کاربری برای این مدرسه ثبت نشده است. با دکمه «افزودن کاربر جدید» اقدام فرمایید.
                    </td>
                  </tr>
                ) : filteredStaff.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center">
                      <EmptyState
                        title="کاربری با این مشخصات یافت نشد"
                        description="می‌توانید عبارت جستجو را تغییر دهید یا فیلترها را حذف کنید."
                        action={
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setStaffRoleFilter('ALL');
                              setStaffStatusFilter('ALL');
                              setStaffSearch('');
                              setStaffPage(1);
                            }}
                          >
                            پاک کردن همه فیلترها
                          </Button>
                        }
                      />
                    </td>
                  </tr>
                ) : (
                  paginatedStaff.map((u) => {
                    const isManageable = u.role === 'STUDENT' || u.role === 'TEACHER' || u.role === 'COUNSELOR';
                    return (
                      <tr key={u.id} className={`hover:bg-slate-50/70 transition ${selectedStaffIds.includes(u.id) ? 'bg-brand-50/40' : ''}`}>
                        <td className="p-3.5 text-center">
                          {isManageable ? (
                            <input
                              type="checkbox"
                              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
                              checked={selectedStaffIds.includes(u.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedStaffIds(prev => [...prev, u.id]);
                                } else {
                                  setSelectedStaffIds(prev => prev.filter(id => id !== u.id));
                                }
                              }}
                            />
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                        <td className="p-3.5 font-bold text-slate-800">
                          {u.firstName} {u.lastName}
                        </td>
                        <td className="p-3.5 font-mono text-slate-600">@{u.username}</td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700 text-[11px]">
                            {translateRole(u.role)}
                          </span>
                        </td>
                        <td className="p-3.5">
                          {u.role === 'STUDENT' ? (
                            <div className="flex items-center gap-2">
                              {u.studentProfile?.counselor ? (
                                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium text-[11px]">
                                  مشاور: {u.studentProfile.counselor.user ? `${u.studentProfile.counselor.user.firstName} ${u.studentProfile.counselor.user.lastName}` : 'اختصاص‌یافته'}
                                </span>
                              ) : (
                                <span className="text-slate-400 italic text-[11px]">بدون مشاور</span>
                              )}
                              <button
                                onClick={() => handleOpenCounselorModal(u)}
                                className="text-[10px] text-brand-600 hover:text-brand-700 font-bold underline"
                              >
                                تغییر
                              </button>
                            </div>
                          ) : u.role === 'TEACHER' ? (
                            <span className="text-slate-600 text-[11px]">
                              {u.teacherProfile?.specialization || 'عمومی'}
                            </span>
                          ) : u.role === 'COUNSELOR' ? (
                            <span className="text-slate-600 text-[11px]">
                              {u.counselorProfile?.specialization || 'مشاوره تحصیلی'}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </td>
                        <td className="p-3.5 font-mono text-slate-500" dir="ltr">{u.phone || '—'}</td>
                        <td className="p-3.5">
                          {u.isActive ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              فعال
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                              غیرفعال
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {u.role === 'STUDENT' && (
                              <button
                                onClick={() => {
                                  setStudent360Id(u.studentProfile?.id || u.id);
                                  setIsStudent360Open(true);
                                }}
                                className="p-1 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-lg transition"
                                title="مشاهده پرونده جامع تحصیلی (Student 360)"
                              >
                                <GraduationCap className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setSelectedStaffDetail(u);
                                setIsStaffDrawerOpen(true);
                              }}
                              className="p-1 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                              title="مشاهده پرونده کامل کاربر"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {isManageable && (
                              <>
                                <button
                                  onClick={() => handleOpenEditUser(u)}
                                  className="p-1 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                                  title="ویرایش مشخصات کاربر"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleToggleActive(u)}
                                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition ${
                                    u.isActive
                                      ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                                  }`}
                                >
                                  {u.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            page={staffPage}
            totalPages={staffTotalPages}
            total={filteredStaff.length}
            limit={staffLimit}
            onPageChange={(p) => setStaffPage(p)}
            onLimitChange={(l) => {
              setStaffLimit(l);
              setStaffPage(1);
            }}
          />

          {/* Sticky/Floating Bulk Action Bar for Staff */}
          {selectedStaffIds.length > 0 && (
            <div className="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 backdrop-blur-md text-white px-3.5 sm:px-5 py-2.5 sm:py-3 rounded-2xl shadow-2xl border border-slate-700/60 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 w-[calc(100%-2rem)] max-w-lg animate-fade-in">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-400 animate-pulse shrink-0" />
                  <span className="text-xs font-bold">{selectedStaffIds.length} کاربر انتخاب شده</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStaffIds([])}
                  className="text-xs text-slate-300 hover:text-white transition cursor-pointer px-2 py-1"
                >
                  لغو انتخاب
                </button>
              </div>
              <div className="hidden sm:block h-4 w-px bg-slate-700" />
              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={handleBulkDeactivateUsers}
                  className="flex-1 sm:flex-none px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer shrink-0"
                >
                  <UserX className="w-3.5 h-3.5" />
                  <span>غیرفعال‌سازی</span>
                </button>
                <button
                  type="button"
                  onClick={handleBulkActivateUsers}
                  className="flex-1 sm:flex-none px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer shrink-0"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>فعال‌سازی</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* View: Tasks & Delegation */}
      {activeTab === 'tasks' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-800 text-base">مدیریت و ارجاع تسک‌ها به کادر</h3>
              <p className="text-xs text-slate-400 mt-0.5">تخصیص کارها به معلمان، معاون و مشاوران</p>
            </div>
            <button
              onClick={() => {
                setFormError(null);
                setIsTaskModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>ارجاع تسک جدید</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">عنوان اقدام</th>
                  <th className="p-3.5">شخص مسئول</th>
                  <th className="p-3.5">اولویت</th>
                  <th className="p-3.5">وضعیت</th>
                  <th className="p-3.5">مهلت انجام</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((t) => {
                  const statusInfo = translateTaskStatus(t.status);
                  const prioInfo = translatePriority(t.priority);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-800">{t.title}</td>
                      <td className="p-3.5 text-slate-700 font-medium">
                        {t.assignee ? `${t.assignee.firstName} ${t.assignee.lastName}` : '—'}
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${prioInfo.bg} ${prioInfo.textCol}`}>
                          {prioInfo.text}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusInfo.bg} ${statusInfo.textCol}`}>
                          {statusInfo.text}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-500">{formatDate(t.dueDate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View: Reports */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-base">آخرین گزارش‌های مطالعاتی دانش‌آموزان</h3>
            <p className="text-xs text-slate-400 mt-0.5">پایش مستمر ساعات مطالعه و فعالیت‌های آموزشی ثبت شده</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">دانش‌آموز</th>
                  <th className="p-3.5">عنوان فعالیت</th>
                  <th className="p-3.5">ساعت</th>
                  <th className="p-3.5">مدت زمان</th>
                  <th className="p-3.5">تاریخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/70 transition">
                    <td className="p-3.5 font-bold text-slate-800">
                      {r.student?.user ? `${r.student.user.firstName} ${r.student.user.lastName}` : 'دانش‌آموز'}
                    </td>
                    <td className="p-3.5 text-slate-700">{r.activity}</td>
                    <td className="p-3.5 font-mono text-slate-500" dir="ltr">{r.startTime} - {r.endTime}</td>
                    <td className="p-3.5 font-bold text-brand-600">{r.durationMinutes} دقیقه</td>
                    <td className="p-3.5 text-slate-500">{formatDate(r.reportDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Exams Management Tab */}
      {activeTab === 'exams' && (
        <ExamManagementView userRole="SCHOOL_ADMIN" />
      )}

      {/* School Educational & Management Analytics Dashboard (Phase 9.5) */}
      {activeTab === 'analytics' && (
        <SchoolManagementAnalyticsView
          userRole="SCHOOL_ADMIN"
          onOpenStudent360={(id) => {
            setStudent360Id(id);
            setIsStudent360Open(true);
          }}
        />
      )}

      {/* View: Parents Management */}
      {activeTab === 'parents' && (
        <SchoolAdminParentManagement />
      )}

      {/* View: Timetable and Schedules (Phase 10) */}
      {activeTab === 'schedules' && (
        <TimetableManagementView />
      )}

      {/* View: Unified Calendar (Phase 10) */}
      {activeTab === 'calendar' && (
        <CalendarView />
      )}

      {/* View: Attendance Management (Phase 10) */}
      {activeTab === 'attendance' && (
        <AttendanceManagementView />
      )}

      {/* View: LMS Management (Phase 14) */}
      {activeTab === 'lms' && (
        <LmsWorkspaceView
          userRole="SCHOOL_ADMIN"
          onOpenStudent360={(id) => {
            setStudent360Id(id);
            setIsStudent360Open(true);
          }}
        />
      )}

      {/* User Creation Modal (SCHOOL_ADMIN) */}
      <Modal isOpen={isUserModalOpen} onClose={() => setIsUserModalOpen(false)} title="افزودن کاربر جدید به مدرسه">
        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{formError}</span>
          </div>
        )}

        {/* Capacity status for chosen role */}
        <div className="mb-4 p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="font-bold text-slate-700">وضعیت سقف ظرفیت:</span>
            <span className="font-mono font-bold text-slate-600">
              {newUser.role === 'STUDENT' && `${students.length} از ${studentLimit} دانش‌آموز`}
              {newUser.role === 'TEACHER' && `${teachers.length} از ${teacherLimit} دبیر`}
              {newUser.role === 'COUNSELOR' && `${counselors.length} از ${counselorLimit} مشاور`}
            </span>
          </div>
          {newUser.role === 'STUDENT' && isStudentCapacityFull && (
            <p className="text-rose-600 font-bold text-[11px] mt-1">⚠️ سقف ظرفیت دانش‌آموزان تکمیل است (LIMIT_REACHED).</p>
          )}
          {newUser.role === 'TEACHER' && isTeacherCapacityFull && (
            <p className="text-rose-600 font-bold text-[11px] mt-1">⚠️ سقف ظرفیت دبیران تکمیل است (LIMIT_REACHED).</p>
          )}
          {newUser.role === 'COUNSELOR' && isCounselorCapacityFull && (
            <p className="text-rose-600 font-bold text-[11px] mt-1">⚠️ سقف ظرفیت مشاوران تکمیل است (LIMIT_REACHED).</p>
          )}
        </div>

        <form onSubmit={handleCreateUser} className="space-y-3.5 text-xs">
          {/* Role selector: Only TEACHER, COUNSELOR, STUDENT allowed for SCHOOL_ADMIN */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">نقش کاربر جدید</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setNewUser({ ...newUser, role: 'STUDENT' })}
                className={`py-2 text-center rounded-xl font-bold border transition ${
                  newUser.role === 'STUDENT'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-700 ring-1 ring-emerald-500'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                دانش‌آموز
              </button>
              <button
                type="button"
                onClick={() => setNewUser({ ...newUser, role: 'TEACHER' })}
                className={`py-2 text-center rounded-xl font-bold border transition ${
                  newUser.role === 'TEACHER'
                    ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                دبیر
              </button>
              <button
                type="button"
                onClick={() => setNewUser({ ...newUser, role: 'COUNSELOR' })}
                className={`py-2 text-center rounded-xl font-bold border transition ${
                  newUser.role === 'COUNSELOR'
                    ? 'bg-amber-50 border-amber-500 text-amber-700 ring-1 ring-amber-500'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                مشاور
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">نام</label>
              <input
                type="text"
                required
                value={newUser.firstName}
                onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">نام خانوادگی</label>
              <input
                type="text"
                required
                value={newUser.lastName}
                onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">نام کاربری</label>
              <input
                type="text"
                required
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                placeholder="english_username"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">کلمه عبور اولیه</label>
              <input
                type="password"
                required
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="حداقل ۶ نویسه"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">کد ملی (اختیاری)</label>
              <input
                type="text"
                value={newUser.nationalCode}
                onChange={(e) => setNewUser({ ...newUser, nationalCode: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">شماره تماس (اختیاری)</label>
              <input
                type="text"
                value={newUser.phone}
                onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                placeholder="0912..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* Student Specific Fields */}
          {newUser.role === 'STUDENT' && (
            <div className="p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl space-y-3">
              <span className="font-bold text-emerald-800 block">اطلاعات تحصیلی دانش‌آموز</span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">پایه تحصیلی</label>
                  <select
                    value={newUser.gradeLevel}
                    onChange={(e) => setNewUser({ ...newUser, gradeLevel: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="دهم">دهم</option>
                    <option value="یازدهم">یازدهم</option>
                    <option value="دوازدهم">دوازدهم</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">رشته تحصیلی</label>
                  <input
                    type="text"
                    value={newUser.major}
                    onChange={(e) => setNewUser({ ...newUser, major: e.target.value })}
                    placeholder="ریاضی و فیزیک"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">مشاور اصلی (اختیاری)</label>
                <select
                  value={newUser.counselorId}
                  onChange={(e) => setNewUser({ ...newUser, counselorId: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
                >
                  <option value="">بدون انتساب مشاور</option>
                  {counselors.map((c) => (
                    <option key={c.counselorProfile?.id || c.id} value={c.counselorProfile?.id}>
                      {c.firstName} {c.lastName} ({c.counselorProfile?.specialization || 'مشاور'})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Teacher Specific Fields */}
          {newUser.role === 'TEACHER' && (
            <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl space-y-3">
              <span className="font-bold text-blue-800 block">اطلاعات آموزشی دبیر</span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">رشته تخصصی / تدریس</label>
                  <input
                    type="text"
                    value={newUser.specialization}
                    onChange={(e) => setNewUser({ ...newUser, specialization: e.target.value })}
                    placeholder="مثال: ریاضیات، فیزیک، شیمی"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">کد پرسنلی (اختیاری)</label>
                  <input
                    type="text"
                    value={newUser.employeeCode}
                    onChange={(e) => setNewUser({ ...newUser, employeeCode: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono text-left focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Counselor Specific Fields */}
          {newUser.role === 'COUNSELOR' && (
            <div className="p-3 bg-amber-50/50 border border-amber-100 rounded-xl space-y-3">
              <span className="font-bold text-amber-800 block">اطلاعات مشاور</span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">زمینه تخصصی مشاوره</label>
                  <input
                    type="text"
                    value={newUser.specialization}
                    onChange={(e) => setNewUser({ ...newUser, specialization: e.target.value })}
                    placeholder="هدایت تحصیلی و کنکور"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">شماره اتاق مشاوره</label>
                  <input
                    type="text"
                    value={newUser.roomNumber}
                    onChange={(e) => setNewUser({ ...newUser, roomNumber: e.target.value })}
                    placeholder="اتاق ۱۰۴"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={
              (newUser.role === 'STUDENT' && isStudentCapacityFull) ||
              (newUser.role === 'TEACHER' && isTeacherCapacityFull) ||
              (newUser.role === 'COUNSELOR' && isCounselorCapacityFull)
            }
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold rounded-xl shadow-sm transition"
          >
            ثبت و ایجاد کاربر در مدرسه
          </button>
        </form>
      </Modal>

      {/* Assign Counselor Modal */}
      <Modal
        isOpen={isCounselorModalOpen}
        onClose={() => setIsCounselorModalOpen(false)}
        title={`انتساب مشاور اصلی برای ${selectedStudent ? `${selectedStudent.firstName} ${selectedStudent.lastName}` : 'دانش‌آموز'}`}
      >
        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSaveCounselorAssignment} className="space-y-4 text-xs">
          <div className="p-3 bg-sky-50 border border-sky-100 rounded-xl text-sky-800 text-[11px]">
            طبق قاعده <strong>One Student → One Primary Counselor</strong>، هر دانش‌آموز در یک زمان فقط دارای یک مشاور اصلی است.
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">انتخاب مشاور</label>
            <select
              value={assignedCounselorId}
              onChange={(e) => setAssignedCounselorId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">بدون انتساب مشاور (حذف مشاور فعلی)</option>
              {counselors.map((c) => (
                <option key={c.counselorProfile?.id || c.id} value={c.counselorProfile?.id}>
                  {c.firstName} {c.lastName} ({c.counselorProfile?.specialization || 'مشاور مدرسه'})
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition"
          >
            ثبت انتساب مشاور
          </button>
        </form>
      </Modal>

      {/* Create Class Modal */}
      <Modal isOpen={isClassModalOpen} onClose={() => setIsClassModalOpen(false)} title="ایجاد کلاس درس جدید">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleCreateClass} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">نام کلاس</label>
            <input
              type="text"
              required
              value={newClass.name}
              onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
              placeholder="مثال: کلاس ۱۰۳ ریاضی و فیزیک"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">پایه تحصیلی</label>
              <input
                type="text"
                required
                value={newClass.gradeLevel}
                onChange={(e) => setNewClass({ ...newClass, gradeLevel: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">سال تحصیلی</label>
              <input
                type="text"
                required
                value={newClass.academicYear}
                onChange={(e) => setNewClass({ ...newClass, academicYear: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">دبیر مربوطه (اختیاری)</label>
            <select
              value={newClass.teacherId}
              onChange={(e) => setNewClass({ ...newClass, teacherId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">انتخاب نشده</option>
              {teachers.map((t) => (
                <option key={t.teacherProfile?.id || t.id} value={t.teacherProfile?.id}>
                  {t.firstName} {t.lastName}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition">
            ثبت کلاس در مدرسه
          </button>
        </form>
      </Modal>

      {/* Create Task Modal */}
      <Modal isOpen={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} title="تخصیص تسک جدید به کادر مدرسه">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleCreateTask} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">عنوان تسک</label>
            <input
              type="text"
              required
              value={newTask.title}
              onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              placeholder="مثال: تحویل لیست ریز نمرات تا چهارشنبه"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">ارجاع به شخص</label>
            <select
              value={newTask.assigneeId}
              onChange={(e) => setNewTask({ ...newTask, assigneeId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              {staff.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.firstName} {u.lastName} ({translateRole(u.role)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">اولویت</label>
              <select
                value={newTask.priority}
                onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="LOW">پایین</option>
                <option value="MEDIUM">متوسط</option>
                <option value="HIGH">بالا</option>
                <option value="URGENT">فوری و حیاتی</option>
              </select>
            </div>
            <div>
              <PersianDatePicker
                label="مهلت انجام (شمسی)"
                value={newTask.dueDate}
                onChange={(val) => setNewTask({ ...newTask, dueDate: val })}
                placeholder="انتخاب مهلت انجام..."
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">توضیحات تکمیلی</label>
            <textarea
              rows={2}
              value={newTask.description}
              onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm transition">
            ثبت و ارسال به کارتابل کاربر
          </button>
        </form>
      </Modal>

      {/* Create Course Modal */}
      <Modal isOpen={isCourseModalOpen} onClose={() => setIsCourseModalOpen(false)} title="تعریف عنوان درسی جدید">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleCreateCourse} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">نام درس</label>
            <input
              type="text"
              required
              value={newCourse.name}
              onChange={(e) => setNewCourse({ ...newCourse, name: e.target.value })}
              placeholder="مثال: هندسه ۱، فیزیک تجربی، شیمی ۲"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">کد درس</label>
            <input
              type="text"
              required
              value={newCourse.code}
              onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })}
              placeholder="مثال: GEO-101 یا PHYS-202"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm transition">
            ثبت درس در سامانه
          </button>
        </form>
      </Modal>

      {/* Class Details & Member Management Modal */}
      <Modal
        isOpen={isClassDetailModalOpen}
        onClose={() => setIsClassDetailModalOpen(false)}
        title={selectedClass ? `مدیریت کلاس: ${selectedClass.name} (${selectedClass.gradeLevel})` : 'مدیریت کلاس'}
      >
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        {actionSuccess && <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700">{actionSuccess}</div>}

        {selectedClass && (
          <div className="space-y-6 text-xs max-h-[75vh] overflow-y-auto pr-1">
            {/* Class Info Box */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-slate-500">سال تحصیلی:</span> <strong className="text-slate-800">{selectedClass.academicYear}</strong>
              </div>
              <div>
                <span className="text-slate-500">پایه:</span> <strong className="text-slate-800">{selectedClass.gradeLevel}</strong>
              </div>
              <div>
                <span className="text-slate-500">دبیر مسئول کلاس:</span> <strong className="text-slate-800">
                  {selectedClass.teacher?.user ? `${selectedClass.teacher.user.firstName} ${selectedClass.teacher.user.lastName}` : 'تعیین‌نشده'}
                </strong>
              </div>
            </div>

            {/* Section 1: Enrolled Students */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-emerald-600" />
                  دانش‌آموزان ثبت‌نامی ({selectedClass.enrollments?.length || 0} نفر)
                </h4>
              </div>

              {/* Enrollment list */}
              <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 bg-white border border-slate-100 rounded-lg">
                {(!selectedClass.enrollments || selectedClass.enrollments.length === 0) ? (
                  <p className="p-3 text-center text-slate-400">هنوز دانش‌آموزی در این کلاس ثبت‌نام نشده است.</p>
                ) : (
                  selectedClass.enrollments.map((enr: any) => (
                    <div key={enr.id} className="p-2.5 flex items-center justify-between hover:bg-slate-50">
                      <div>
                        <span className="font-bold text-slate-800">
                          {enr.student?.user?.firstName} {enr.student?.user?.lastName}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500 mr-2">
                          @{enr.student?.user?.username}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUnenrollStudent(enr.student?.id || enr.studentProfileId)}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="لغو ثبت‌نام دانش‌آموز از کلاس"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Enroll Form */}
              <form onSubmit={handleEnrollStudent} className="flex gap-2 pt-2 border-t border-slate-100">
                <select
                  value={enrollStudentId}
                  onChange={(e) => setEnrollStudentId(e.target.value)}
                  className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500 text-xs"
                >
                  <option value="">انتخاب دانش‌آموز برای ثبت‌نام...</option>
                  {students.map((st) => (
                    <option key={st.studentProfile?.id || st.id} value={st.studentProfile?.id || st.id}>
                      {st.firstName} {st.lastName} ({st.username})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!enrollStudentId}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-xs transition shrink-0"
                >
                  ثبت‌نام در کلاس
                </button>
              </form>
            </div>

            {/* Section 2: Teacher & Course Assignments */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-blue-600" />
                  دبیران و دروس تخصیص‌یافته ({selectedClass.classTeachers?.length || 0} تخصیص)
                </h4>
              </div>

              {/* Assignment list */}
              <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 bg-white border border-slate-100 rounded-lg">
                {(!selectedClass.classTeachers || selectedClass.classTeachers.length === 0) ? (
                  <p className="p-3 text-center text-slate-400">هنوز درسی به دبیران برای این کلاس تخصیص نیافته است.</p>
                ) : (
                  selectedClass.classTeachers.map((ct: any) => (
                    <div key={ct.id} className="p-2.5 flex items-center justify-between hover:bg-slate-50">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">
                          دبیر: {ct.teacher?.user?.firstName} {ct.teacher?.user?.lastName}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold text-[11px]">
                          درس: {ct.course?.name || 'کلاس عمومی'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveTeacherAssignment(ct.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="حذف تخصیص دبیر از کلاس"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Assign Teacher Form */}
              <form onSubmit={handleAssignTeacher} className="space-y-2 pt-2 border-t border-slate-100">
                <input
                  type="text"
                  placeholder="جستجوی سریع نام یا تخصص دبیر..."
                  value={assignTeacherSearch}
                  onChange={(e) => setAssignTeacherSearch(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={assignTeacherId}
                    onChange={(e) => setAssignTeacherId(e.target.value)}
                    className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500 text-xs"
                  >
                    <option value="">انتخاب دبیر...</option>
                    {teachers
                      .filter((tc) => {
                        if (!assignTeacherSearch) return true;
                        const q = assignTeacherSearch.toLowerCase().trim();
                        const name = `${tc.firstName} ${tc.lastName}`.toLowerCase();
                        const spec = (tc.teacherProfile?.specialization || '').toLowerCase();
                        return name.includes(q) || spec.includes(q);
                      })
                      .map((tc) => (
                        <option key={tc.teacherProfile?.id || tc.id} value={tc.teacherProfile?.id || tc.id}>
                          {tc.firstName} {tc.lastName} {tc.teacherProfile?.specialization ? `(${tc.teacherProfile.specialization})` : ''}
                        </option>
                      ))}
                  </select>
                  <select
                    value={assignCourseId}
                    onChange={(e) => setAssignCourseId(e.target.value)}
                    className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500 text-xs"
                  >
                    <option value="">انتخاب عنوان درس (اختیاری)...</option>
                    {courses.map((crs) => (
                      <option key={crs.id} value={crs.id}>
                        {crs.name} ({crs.code})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={!assignTeacherId}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl shadow-xs transition"
                >
                  تخصیص دبیر به درس در این کلاس
                </button>
              </form>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Class Modal */}
      <Modal isOpen={isEditClassModalOpen} onClose={() => setIsEditClassModalOpen(false)} title="ویرایش اطلاعات کلاس درس">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleSaveEditClass} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">نام کلاس</label>
            <input
              type="text"
              required
              value={editClass.name}
              onChange={(e) => setEditClass({ ...editClass, name: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">پایه تحصیلی</label>
              <input
                type="text"
                required
                value={editClass.gradeLevel}
                onChange={(e) => setEditClass({ ...editClass, gradeLevel: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">سال تحصیلی</label>
              <input
                type="text"
                required
                value={editClass.academicYear}
                onChange={(e) => setEditClass({ ...editClass, academicYear: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">دبیر مسئول (اختیاری)</label>
            <select
              value={editClass.teacherId}
              onChange={(e) => setEditClass({ ...editClass, teacherId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">انتخاب نشده</option>
              {teachers.map((t) => (
                <option key={t.teacherProfile?.id || t.id} value={t.teacherProfile?.id}>
                  {t.firstName} {t.lastName}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition">
            ذخیره تغییرات کلاس
          </button>
        </form>
      </Modal>

      {/* Edit Course Modal */}
      <Modal isOpen={isEditCourseModalOpen} onClose={() => setIsEditCourseModalOpen(false)} title="ویرایش عنوان درسی">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleSaveEditCourse} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">نام درس</label>
            <input
              type="text"
              required
              value={editCourse.name}
              onChange={(e) => setEditCourse({ ...editCourse, name: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">کد درس</label>
            <input
              type="text"
              required
              value={editCourse.code}
              onChange={(e) => setEditCourse({ ...editCourse, code: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>
          <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm transition">
            ذخیره تغییرات درس
          </button>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal isOpen={isEditUserModalOpen} onClose={() => setIsEditUserModalOpen(false)} title="ویرایش مشخصات کاربر">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleSaveEditUser} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">نام</label>
              <input
                type="text"
                required
                value={editUser.firstName}
                onChange={(e) => setEditUser({ ...editUser, firstName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">نام خانوادگی</label>
              <input
                type="text"
                required
                value={editUser.lastName}
                onChange={(e) => setEditUser({ ...editUser, lastName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">شماره تماس</label>
              <input
                type="text"
                value={editUser.phone}
                onChange={(e) => setEditUser({ ...editUser, phone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">کد ملی</label>
              <input
                type="text"
                value={editUser.nationalCode}
                onChange={(e) => setEditUser({ ...editUser, nationalCode: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">ایمیل</label>
            <input
              type="email"
              value={editUser.email}
              onChange={(e) => setEditUser({ ...editUser, email: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          {/* Profile specifics based on role */}
          {editUser.role === 'STUDENT' && (
            <div className="p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl space-y-3">
              <span className="font-bold text-emerald-800 block">مشخصات تحصیلی دانش‌آموز</span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">پایه تحصیلی</label>
                  <input
                    type="text"
                    value={editUser.gradeLevel}
                    onChange={(e) => setEditUser({ ...editUser, gradeLevel: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">رشته تحصیلی</label>
                  <input
                    type="text"
                    value={editUser.major}
                    onChange={(e) => setEditUser({ ...editUser, major: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">شماره دانش‌آموزی</label>
                <input
                  type="text"
                  value={editUser.studentNumber}
                  onChange={(e) => setEditUser({ ...editUser, studentNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono"
                />
              </div>
            </div>
          )}

          {editUser.role === 'TEACHER' && (
            <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl space-y-3">
              <span className="font-bold text-blue-800 block">مشخصات شغلی دبیر</span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">گرایش و تخصص</label>
                  <input
                    type="text"
                    value={editUser.specialization}
                    onChange={(e) => setEditUser({ ...editUser, specialization: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">مدرک تحصیلی</label>
                  <input
                    type="text"
                    value={editUser.degree}
                    onChange={(e) => setEditUser({ ...editUser, degree: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">کد پرسنلی</label>
                <input
                  type="text"
                  value={editUser.employeeCode}
                  onChange={(e) => setEditUser({ ...editUser, employeeCode: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono"
                />
              </div>
            </div>
          )}

          {editUser.role === 'COUNSELOR' && (
            <div className="p-3 bg-amber-50/50 border border-amber-100 rounded-xl space-y-3">
              <span className="font-bold text-amber-800 block">مشخصات مشاور</span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">زمینه مشاوره</label>
                  <input
                    type="text"
                    value={editUser.specialization}
                    onChange={(e) => setEditUser({ ...editUser, specialization: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">شماره اتاق / دفتر</label>
                  <input
                    type="text"
                    value={editUser.roomNumber}
                    onChange={(e) => setEditUser({ ...editUser, roomNumber: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>
          )}

          <button type="submit" className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-sm transition">
            ذخیره تغییرات کاربر
          </button>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        variant={confirmConfig.variant || 'destructive'}
        confirmText="بله، اطمینان دارم"
        cancelText="انصراف"
        onConfirm={async () => {
          await confirmConfig.onConfirm();
          setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        }}
        onClose={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* DetailDrawer: User Dossier */}
      <DetailDrawer
        isOpen={isStaffDrawerOpen}
        onClose={() => setIsStaffDrawerOpen(false)}
        title={selectedStaffDetail ? `${selectedStaffDetail.firstName} ${selectedStaffDetail.lastName}` : ''}
        subtitle={selectedStaffDetail ? `@${selectedStaffDetail.username}` : ''}
        footer={
          selectedStaffDetail && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsStaffDrawerOpen(false)}
              >
                بستن
              </Button>
              {selectedStaffDetail.role === 'STUDENT' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setIsStaffDrawerOpen(false);
                    setStudent360Id(selectedStaffDetail.studentProfile?.id || selectedStaffDetail.id);
                    setIsStudent360Open(true);
                  }}
                  className="bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 ml-1.5" />
                  پرونده جامع (360°)
                </Button>
              )}
              {(selectedStaffDetail.role === 'STUDENT' ||
                selectedStaffDetail.role === 'TEACHER' ||
                selectedStaffDetail.role === 'COUNSELOR') && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsStaffDrawerOpen(false);
                    handleOpenEditUser(selectedStaffDetail);
                  }}
                >
                  ویرایش اطلاعات
                </Button>
              )}
            </div>
          )
        }
      >
        {selectedStaffDetail && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 block">نقش سازمانی</span>
                <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {translateRole(selectedStaffDetail.role)}
                </span>
              </div>
              <StatusBadge status={selectedStaffDetail.isActive ? 'ACTIVE' : 'INACTIVE'} />
            </div>

            <div className="space-y-1">
              <DetailItem label="نام کاربری" value={`@${selectedStaffDetail.username}`} />
              <DetailItem label="کد ملی" value={selectedStaffDetail.nationalCode || '—'} />
              <DetailItem label="شماره تماس" value={selectedStaffDetail.phone || '—'} />
              <DetailItem label="پست الکترونیکی" value={selectedStaffDetail.email || '—'} />
              <DetailItem label="تاریخ ثبت‌نام" value={selectedStaffDetail.createdAt ? formatDate(selectedStaffDetail.createdAt) : '—'} />

              {selectedStaffDetail.role === 'STUDENT' && (
                <>
                  <DetailItem label="پایه تحصیلی" value={selectedStaffDetail.studentProfile?.gradeLevel || '—'} />
                  <DetailItem label="رشته تحصیلی" value={selectedStaffDetail.studentProfile?.major || '—'} />
                  <DetailItem label="شماره دانش‌آموزی" value={selectedStaffDetail.studentProfile?.studentNumber || '—'} />
                  <DetailItem
                    label="مشاور منتسب"
                    value={
                      selectedStaffDetail.studentProfile?.counselor?.user
                        ? `${selectedStaffDetail.studentProfile.counselor.user.firstName} ${selectedStaffDetail.studentProfile.counselor.user.lastName}`
                        : 'تعیین‌نشده'
                    }
                  />
                </>
              )}

              {selectedStaffDetail.role === 'TEACHER' && (
                <>
                  <DetailItem label="زمینه تدریس / تخصص" value={selectedStaffDetail.teacherProfile?.specialization || 'عمومی'} />
                  <DetailItem label="کد پرسنلی" value={selectedStaffDetail.teacherProfile?.employeeCode || '—'} />
                  <DetailItem label="مدرک تحصیلی" value={selectedStaffDetail.teacherProfile?.degree || '—'} />
                </>
              )}

              {selectedStaffDetail.role === 'COUNSELOR' && (
                <>
                  <DetailItem label="زمینه مشاوره" value={selectedStaffDetail.counselorProfile?.specialization || 'مشاوره تحصیلی'} />
                  <DetailItem label="شماره اتاق / دفتر" value={selectedStaffDetail.counselorProfile?.roomNumber || '—'} />
                </>
              )}
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* DetailDrawer: Class Dossier */}
      <DetailDrawer
        isOpen={isClassDrawerOpen}
        onClose={() => setIsClassDrawerOpen(false)}
        title={selectedClassDetail ? selectedClassDetail.name : ''}
        subtitle={selectedClassDetail ? `${selectedClassDetail.gradeLevel} - ${selectedClassDetail.academicYear}` : ''}
        footer={
          selectedClassDetail && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsClassDrawerOpen(false)}
              >
                بستن
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setIsClassDrawerOpen(false);
                  setSelectedClass(selectedClassDetail);
                  setIsClassDetailModalOpen(true);
                }}
              >
                مدیریت اعضا و دروس
              </Button>
            </div>
          )
        }
      >
        {selectedClassDetail && (
          <div className="space-y-4">
            <div className="space-y-1">
              <DetailItem label="پایه تحصیلی" value={selectedClassDetail.gradeLevel} />
              <DetailItem label="سال تحصیلی" value={selectedClassDetail.academicYear} />
              <DetailItem
                label="دبیر مسئول کلاس"
                value={
                  selectedClassDetail.teacher?.user
                    ? `${selectedClassDetail.teacher.user.firstName} ${selectedClassDetail.teacher.user.lastName}`
                    : 'تعیین‌نشده'
                }
              />
              <DetailItem
                label="تعداد دانش‌آموزان ثبت‌نامی"
                value={`${selectedClassDetail._count?.enrollments || selectedClassDetail.enrollments?.length || 0} نفر`}
              />
              <DetailItem
                label="تکالیف درسی ثبت‌شده"
                value={`${selectedClassDetail._count?.assignments || 0} مورد`}
              />
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* DetailDrawer: Course Dossier */}
      <DetailDrawer
        isOpen={isCourseDrawerOpen}
        onClose={() => setIsCourseDrawerOpen(false)}
        title={selectedCourseDetail ? selectedCourseDetail.name : ''}
        subtitle={selectedCourseDetail ? `کد درس: ${selectedCourseDetail.code}` : ''}
        footer={
          selectedCourseDetail && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsCourseDrawerOpen(false)}
              >
                بستن
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setIsCourseDrawerOpen(false);
                  handleOpenEditCourse(selectedCourseDetail);
                }}
              >
                ویرایش درس
              </Button>
            </div>
          )
        }
      >
        {selectedCourseDetail && (
          <div className="space-y-4">
            <div className="space-y-1">
              <DetailItem label="نام درس" value={selectedCourseDetail.name} />
              <DetailItem label="کد شناسه درس" value={selectedCourseDetail.code} />
              <DetailItem
                label="تعداد تخصیص به کلاس‌ها"
                value={`${selectedCourseDetail._count?.classTeachers || 0} کلاس`}
              />
              <DetailItem
                label="تکالیف درسی مرتبط"
                value={`${selectedCourseDetail._count?.assignments || 0} مورد`}
              />
            </div>
          </div>
        )}
      </DetailDrawer>

      <Student360Drawer
        isOpen={isStudent360Open}
        onClose={() => setIsStudent360Open(false)}
        studentId={student360Id}
      />
    </div>
  );
}
