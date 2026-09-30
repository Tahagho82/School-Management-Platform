'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { School, User, Task, Role } from '../../types';
import { StatsCard } from '../ui/StatsCard';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useToast } from '../ui/Toast';
import { DashboardSkeleton } from '../ui/Skeleton';
import { EmptyState } from '../ui/EmptyState';
import { StatusBadge } from '../ui/StatusBadge';
import { Button } from '../ui/Button';
import {
  Building2,
  Users,
  GraduationCap,
  Briefcase,
  CheckSquare,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  School as SchoolIcon,
  UserPlus,
  ShieldAlert,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Edit2,
  Trash2,
  Power,
  UserCheck,
  UserX,
  Eye,
  TrendingUp,
  BarChart3,
  Clock,
  Layers,
  BookOpen,
  FileCheck,
  Download,
  FileSpreadsheet,
} from 'lucide-react';
import { translateRole, translateTaskStatus, translatePriority, formatDate } from '../../lib/utils';
import { FilterBar, FilterChip } from '../ui/FilterBar';
import { Pagination } from '../ui/Pagination';
import { DetailDrawer, DetailItem } from '../ui/DetailDrawer';
import { ExamManagementView } from './ExamManagementView';
import { CalendarView } from './CalendarView';

export function SuperAdminView({
  activeTab,
  onTabChange,
}: {
  activeTab: string;
  onTabChange?: (tab: string) => void;
}) {
  const [stats, setStats] = useState<any>(null);
  const [schools, setSchools] = useState<School[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [systemAnalytics, setSystemAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    variant?: 'destructive' | 'warning' | 'primary';
    onConfirm: () => Promise<void> | void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Management Intelligence State (Phase 9.5)
  const [mgmtData, setMgmtData] = useState<any>(null);
  const [mgmtLoading, setMgmtLoading] = useState<boolean>(false);
  const [mgmtSchoolFilter, setMgmtSchoolFilter] = useState<string>('ALL');
  const [mgmtTimeRange, setMgmtTimeRange] = useState<string>('all_time');

  const fetchManagementData = async () => {
    setMgmtLoading(true);
    try {
      const params = new URLSearchParams();
      if (mgmtSchoolFilter && mgmtSchoolFilter !== 'ALL') params.append('schoolId', mgmtSchoolFilter);
      if (mgmtTimeRange && mgmtTimeRange !== 'all_time') params.append('timeRange', mgmtTimeRange);
      const res = await api.get<any>(`/dashboard/management/system?${params.toString()}`);
      setMgmtData(res);
    } catch (err) {
      console.error('Error fetching management intelligence data', err);
    } finally {
      setMgmtLoading(false);
    }
  };

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditPagination, setAuditPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [auditFilterAction, setAuditFilterAction] = useState('');
  const [auditFilterResource, setAuditFilterResource] = useState('');
  const [auditLoading, setAuditLoading] = useState(false);

  // School modal state
  const [isSchoolModalOpen, setIsSchoolModalOpen] = useState(false);
  const [newSchool, setNewSchool] = useState({
    name: '',
    code: '',
    address: '',
    phone: '',
    maxStudents: 500,
    maxTeachers: 50,
    maxCounselors: 10,
    maxVicePrincipals: 2,
    maxUsers: 600,
  });

  // User modal state (Only SUPER_ADMIN can create users)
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
    schoolId: '',
    gradeLevel: 'دهم',
    major: 'ریاضی و فیزیک',
    specialization: '',
    employeeCode: '',
  });

  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Schools Filter, Search, Pagination & Detail Drawer
  const [schoolSearch, setSchoolSearch] = useState('');
  const [schoolStatusFilter, setSchoolStatusFilter] = useState('ALL');
  const [schoolPage, setSchoolPage] = useState(1);
  const [schoolLimit, setSchoolLimit] = useState(10);
  const [selectedSchoolDetail, setSelectedSchoolDetail] = useState<School | null>(null);
  const [isSchoolDrawerOpen, setIsSchoolDrawerOpen] = useState(false);

  // Users Filter, Search, Pagination & Detail Drawer
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('ALL');
  const [userStatusFilter, setUserStatusFilter] = useState('ALL');
  const [userSchoolFilter, setUserSchoolFilter] = useState('ALL');
  const [userPage, setUserPage] = useState(1);
  const [userLimit, setUserLimit] = useState(10);
  const [selectedUserDetail, setSelectedUserDetail] = useState<User | null>(null);
  const [isUserDrawerOpen, setIsUserDrawerOpen] = useState(false);

  // School edit state
  const [isEditSchoolModalOpen, setIsEditSchoolModalOpen] = useState(false);
  const [editSchool, setEditSchool] = useState({
    id: '',
    name: '',
    code: '',
    address: '',
    phone: '',
    maxStudents: 500,
    maxTeachers: 50,
    maxCounselors: 10,
    maxVicePrincipals: 2,
    maxUsers: 600,
  });

  // User edit state
  const [isEditUserModalOpen, setIsEditUserModalOpen] = useState(false);
  const [editUser, setEditUser] = useState({
    id: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    nationalCode: '',
    schoolId: '',
    role: 'STUDENT' as Role,
    gradeLevel: '',
    major: '',
    specialization: '',
    employeeCode: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsData, schoolsData, usersData, tasksData, sysAnalytics] = await Promise.all([
        api.get<any>('/dashboard/stats'),
        api.get<School[]>('/schools'),
        api.get<User[]>('/users'),
        api.get<Task[]>('/tasks'),
        api.get<any>('/analytics/system/overview').catch(() => null),
      ]);
      setStats(statsData);
      setSchools(schoolsData);
      setUsers(usersData);
      setTasks(tasksData);
      setSystemAnalytics(sysAnalytics);
      if (schoolsData.length > 0 && !newUser.schoolId) {
        setNewUser((prev) => ({ ...prev, schoolId: schoolsData[0].id }));
      }
    } catch (err) {
      console.error('Error fetching admin data', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditLogs = async (page = 1) => {
    setAuditLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', '15');
      if (auditFilterAction) params.append('action', auditFilterAction);
      if (auditFilterResource) params.append('resource', auditFilterResource);

      const res = await api.get<{ items: any[]; pagination: any }>(`/audit-logs?${params.toString()}`);
      setAuditLogs(res.items || []);
      setAuditPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      console.error('Error fetching audit logs', err);
    } finally {
      setAuditLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (activeTab === 'audit-logs') {
      fetchAuditLogs(1);
    }
  }, [activeTab, auditFilterAction, auditFilterResource]);

  useEffect(() => {
    if (activeTab === 'analytics') {
      fetchManagementData();
    }
  }, [activeTab, mgmtSchoolFilter, mgmtTimeRange]);

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.post('/schools', newSchool);
      setIsSchoolModalOpen(false);
      setNewSchool({
        name: '',
        code: '',
        address: '',
        phone: '',
        maxStudents: 500,
        maxTeachers: 50,
        maxCounselors: 10,
        maxVicePrincipals: 2,
        maxUsers: 600,
      });
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ایجاد مدرسه');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.post('/users', newUser);
      setIsUserModalOpen(false);
      setNewUser({
        username: '',
        password: '',
        firstName: '',
        lastName: '',
        role: 'STUDENT',
        email: '',
        phone: '',
        nationalCode: '',
        schoolId: schools[0]?.id || '',
        gradeLevel: 'دهم',
        major: 'ریاضی و فیزیک',
        specialization: '',
        employeeCode: '',
      });
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ایجاد کاربر');
    }
  };

  const handleOpenEditSchool = (s: School) => {
    setEditSchool({
      id: s.id,
      name: s.name,
      code: s.code,
      address: s.address || '',
      phone: s.phone || '',
      maxStudents: s.maxStudents ?? 500,
      maxTeachers: s.maxTeachers ?? 50,
      maxCounselors: s.maxCounselors ?? 10,
      maxVicePrincipals: s.maxVicePrincipals ?? 2,
      maxUsers: s.maxUsers ?? 600,
    });
    setFormError(null);
    setIsEditSchoolModalOpen(true);
  };

  const handleSaveEditSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.patch(`/schools/${editSchool.id}`, {
        name: editSchool.name,
        address: editSchool.address,
        phone: editSchool.phone,
        maxStudents: Number(editSchool.maxStudents),
        maxTeachers: Number(editSchool.maxTeachers),
        maxCounselors: Number(editSchool.maxCounselors),
        maxVicePrincipals: Number(editSchool.maxVicePrincipals),
        maxUsers: Number(editSchool.maxUsers),
      });
      setIsEditSchoolModalOpen(false);
      setActionSuccess('مشخصات مدرسه با موفقیت به‌روزرسانی شد');
      setTimeout(() => setActionSuccess(null), 4000);
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ویرایش مشخصات مدرسه');
    }
  };

  const handleToggleSchoolStatus = (s: School) => {
    if (s.isActive) {
      setConfirmConfig({
        isOpen: true,
        title: `غیرفعال‌سازی مدرسه (${s.name})`,
        message: `آیا از غیرفعال‌سازی این مدرسه اطمینان دارید؟ با غیرفعال‌سازی، ورود و فعالیت تمام کاربران وابسته به این مدرسه موقتاً متوقف خواهد شد.`,
        variant: 'warning',
        onConfirm: async () => {
          try {
            await api.patch(`/schools/${s.id}/status`);
            toast.success(`مدرسه (${s.name}) با موفقیت غیرفعال شد`);
            fetchData();
          } catch (err: any) {
            toast.error(err.message || 'خطا در تغییر وضعیت مدرسه');
          }
        },
      });
    } else {
      setConfirmConfig({
        isOpen: true,
        title: `فعال‌سازی مجدد مدرسه (${s.name})`,
        message: `آیا از فعال‌سازی مجدد این مدرسه و فعال شدن دسترسی کاربران آن به سامانه اطمینان دارید؟`,
        variant: 'primary',
        onConfirm: async () => {
          try {
            await api.patch(`/schools/${s.id}/status`);
            toast.success(`مدرسه (${s.name}) با موفقیت فعال شد`);
            fetchData();
          } catch (err: any) {
            toast.error(err.message || 'خطا در تغییر وضعیت مدرسه');
          }
        },
      });
    }
  };

  const handleOpenEditUser = (u: User) => {
    setEditUser({
      id: u.id,
      firstName: u.firstName,
      lastName: u.lastName,
      email: u.email || '',
      phone: u.phone || '',
      nationalCode: u.nationalCode || '',
      schoolId: u.schoolId || '',
      role: u.role,
      gradeLevel: u.studentProfile?.gradeLevel || '',
      major: u.studentProfile?.major || '',
      specialization: u.teacherProfile?.specialization || u.counselorProfile?.specialization || '',
      employeeCode: u.teacherProfile?.employeeCode || '',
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
        schoolId: editUser.schoolId || undefined,
        gradeLevel: editUser.role === 'STUDENT' ? editUser.gradeLevel : undefined,
        major: editUser.role === 'STUDENT' ? editUser.major : undefined,
        specialization: (editUser.role === 'TEACHER' || editUser.role === 'COUNSELOR') ? editUser.specialization : undefined,
        employeeCode: editUser.role === 'TEACHER' ? editUser.employeeCode : undefined,
      });
      setIsEditUserModalOpen(false);
      toast.success('مشخصات کاربر با موفقیت به‌روزرسانی شد');
      fetchData();
    } catch (err: any) {
      setFormError(err.message || 'خطا در ویرایش مشخصات کاربر');
    }
  };

  const handleToggleActiveUser = (u: User) => {
    if (u.isActive) {
      setConfirmConfig({
        isOpen: true,
        title: `غیرفعال‌سازی حساب کاربری (${u.firstName} ${u.lastName})`,
        message: `آیا از غیرفعال‌سازی این کاربر اطمینان دارید؟ کاربر قادر به ورود به سامانه نخواهد بود اما کلیه سوابق و داده‌های تاریخی در سیستم حفظ می‌شود.`,
        variant: 'warning',
        onConfirm: async () => {
          try {
            await api.patch(`/users/${u.id}/deactivate`);
            toast.success(`کاربر (${u.firstName} ${u.lastName}) با موفقیت غیرفعال شد`);
            fetchData();
          } catch (err: any) {
            toast.error(err.message || 'خطا در غیرفعال‌سازی کاربر');
          }
        },
      });
    } else {
      setConfirmConfig({
        isOpen: true,
        title: `فعال‌سازی حساب کاربری (${u.firstName} ${u.lastName})`,
        message: `آیا از برقراری مجدد دسترسی این کاربر به سامانه اطمینان دارید؟`,
        variant: 'primary',
        onConfirm: async () => {
          try {
            await api.patch(`/users/${u.id}/activate`);
            toast.success(`کاربر (${u.firstName} ${u.lastName}) با موفقیت فعال شد`);
            fetchData();
          } catch (err: any) {
            toast.error(err.message || 'خطا در فعال‌سازی کاربر');
          }
        },
      });
    }
  };

  // Filter and paginate Schools
  const filteredSchools = schools.filter((s) => {
    const matchesStatus =
      schoolStatusFilter === 'ALL' ||
      (schoolStatusFilter === 'ACTIVE' && s.isActive) ||
      (schoolStatusFilter === 'INACTIVE' && !s.isActive);
    const q = schoolSearch.toLowerCase().trim();
    const matchesSearch =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.code.toLowerCase().includes(q) ||
      (s.address && s.address.toLowerCase().includes(q)) ||
      (s.phone && s.phone.includes(q));

    return matchesStatus && matchesSearch;
  });

  const schoolTotalPages = Math.max(1, Math.ceil(filteredSchools.length / schoolLimit));
  const paginatedSchools = filteredSchools.slice((schoolPage - 1) * schoolLimit, schoolPage * schoolLimit);

  const schoolChips: FilterChip[] = [
    {
      key: 'status',
      label: 'وضعیت',
      value: schoolStatusFilter,
      displayValue: schoolStatusFilter === 'ACTIVE' ? 'فعال' : schoolStatusFilter === 'INACTIVE' ? 'غیرفعال' : '',
    },
  ];

  // Filter and paginate Users
  const filteredUsers = users.filter((u) => {
    const matchesRole = userRoleFilter === 'ALL' || u.role === userRoleFilter;
    const matchesStatus =
      userStatusFilter === 'ALL' ||
      (userStatusFilter === 'ACTIVE' && u.isActive) ||
      (userStatusFilter === 'INACTIVE' && !u.isActive);
    const matchesSchool = userSchoolFilter === 'ALL' || u.schoolId === userSchoolFilter;
    const q = userSearch.toLowerCase().trim();
    const matchesSearch =
      !q ||
      u.firstName.toLowerCase().includes(q) ||
      u.lastName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      (u.email && u.email.toLowerCase().includes(q)) ||
      (u.phone && u.phone.includes(q)) ||
      (u.nationalCode && u.nationalCode.includes(q));

    return matchesRole && matchesStatus && matchesSchool && matchesSearch;
  });

  const userTotalPages = Math.max(1, Math.ceil(filteredUsers.length / userLimit));
  const paginatedUsers = filteredUsers.slice((userPage - 1) * userLimit, userPage * userLimit);

  const userChips: FilterChip[] = [
    {
      key: 'role',
      label: 'نقش',
      value: userRoleFilter,
      displayValue: userRoleFilter !== 'ALL' ? translateRole(userRoleFilter as Role) : '',
    },
    {
      key: 'status',
      label: 'وضعیت',
      value: userStatusFilter,
      displayValue: userStatusFilter === 'ACTIVE' ? 'فعال' : userStatusFilter === 'INACTIVE' ? 'غیرفعال' : '',
    },
    {
      key: 'school',
      label: 'مدرسه',
      value: userSchoolFilter,
      displayValue:
        userSchoolFilter !== 'ALL'
          ? schools.find((s) => s.id === userSchoolFilter)?.name || userSchoolFilter
          : '',
    },
  ];

  const exportToCsv = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csvContent =
      '\uFEFF' +
      [headers.join(','), ...rows.map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))].join(
        '\n'
      );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${filename}-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportSchools = () => {
    const headers = ['نام مدرسه', 'کد اختصاصی', 'تعداد دانش‌آموز', 'سقف دانش‌آموز', 'تعداد دبیر', 'سقف دبیر', 'کلاس‌ها', 'وضعیت', 'تاریخ ثبت'];
    const rows = filteredSchools.map((s) => [
      s.name,
      s.code,
      s.stats?.studentCount || 0,
      s.maxStudents,
      s.stats?.teacherCount || 0,
      s.maxTeachers,
      s.stats?.classesCount || 0,
      s.isActive ? 'فعال' : 'غیرفعال',
      formatDate(s.createdAt),
    ]);
    exportToCsv('لیست-مدارس', headers, rows);
    toast.success('خروجی اکسل مدارس با موفقیت ایجاد و دانلود شد');
  };

  const handleExportUsers = () => {
    const headers = ['نام و نام خانوادگی', 'نام کاربری', 'نقش', 'کد ملی', 'تلفن', 'مدرسه', 'وضعیت', 'تاریخ عضویت'];
    const rows = filteredUsers.map((u) => [
      `${u.firstName} ${u.lastName}`,
      u.username,
      translateRole(u.role),
      u.nationalCode || '—',
      u.phone || '—',
      u.school?.name || 'سراسری',
      u.isActive ? 'فعال' : 'غیرفعال',
      formatDate(u.createdAt),
    ]);
    exportToCsv('لیست-کاربران', headers, rows);
    toast.success('خروجی اکسل کاربران با موفقیت ایجاد و دانلود شد');
  };

  if (loading && !stats) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatsCard
          title="تعداد کل مدارس کشور"
          value={stats?.totalSchools || 0}
          subtitle={`${stats?.activeSchools || 0} مدرسه فعال`}
          icon={<Building2 className="w-5 h-5" />}
          color="purple"
        />
        <StatsCard
          title="کل دانش‌آموزان ثبت‌شده"
          value={stats?.totalStudents || 0}
          icon={<GraduationCap className="w-5 h-5" />}
          color="emerald"
        />
        <StatsCard
          title="کادر آموزشی و معلمان"
          value={stats?.totalTeachers || 0}
          icon={<Briefcase className="w-5 h-5" />}
          color="blue"
        />
        <StatsCard
          title="تسک‌های فعال سامانه"
          value={stats?.activeTasks || 0}
          subtitle={`${stats?.overdueTasks || 0} تسک دارای تاخیر`}
          icon={<CheckSquare className="w-5 h-5" />}
          color={stats?.overdueTasks > 0 ? 'rose' : 'amber'}
        />
      </div>

      {/* View: Schools */}
      {(activeTab === 'schools' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-800 text-base">مدیریت و پایش مدارس تحت پوشش</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                تعریف سقف ظرفیت دانش‌آموزان و معلمان برای هر مدرسه به صورت مستقل
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExportSchools}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition border border-slate-200"
                title="دانلود خروجی اکسل از لیست مدارس"
              >
                <Download className="w-4 h-4 text-slate-500" />
                <span>خروجی اکسل</span>
              </button>
              <button
                onClick={() => {
                  setFormError(null);
                  setIsSchoolModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>ثبت مدرسه جدید</span>
              </button>
            </div>
          </div>

          {/* Schools FilterBar */}
          <div className="p-4 bg-slate-50/50 border-b border-slate-100">
            <FilterBar
              searchValue={schoolSearch}
              onSearchChange={(val) => {
                setSchoolSearch(val);
                setSchoolPage(1);
              }}
              searchPlaceholder="جستجو در نام، کد اختصاصی، آدرس، تلفن مدرسه..."
              chips={schoolChips}
              onRemoveChip={(key) => {
                if (key === 'status') setSchoolStatusFilter('ALL');
                setSchoolPage(1);
              }}
              onClearAllChips={() => {
                setSchoolStatusFilter('ALL');
                setSchoolSearch('');
                setSchoolPage(1);
              }}
              resultCount={filteredSchools.length}
              filtersContent={
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                      وضعیت مدرسه:
                    </label>
                    <select
                      value={schoolStatusFilter}
                      onChange={(e) => {
                        setSchoolStatusFilter(e.target.value);
                        setSchoolPage(1);
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    >
                      <option value="ALL">همه وضعیت‌ها</option>
                      <option value="ACTIVE">فقط مدارس فعال</option>
                      <option value="INACTIVE">فقط مدارس غیرفعال</option>
                    </select>
                  </div>
                </div>
              }
            />
          </div>

          <div className="overflow-x-auto">
            {filteredSchools.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title={
                    schoolSearch || schoolStatusFilter !== 'ALL'
                      ? 'مدرسه‌ای با مشخصات جستجوشده یافت نشد'
                      : 'هنوز مدرسه‌ای در سامانه تعریف نشده است'
                  }
                  description={
                    schoolSearch || schoolStatusFilter !== 'ALL'
                      ? 'لطفاً عبارت جستجو را بررسی کرده یا فیلتر وضعیت را بازنشانی کنید.'
                      : 'برای ثبت اولین واحد آموزشی، روی دکمه «ثبت مدرسه جدید» کلیک کنید.'
                  }
                  action={
                    schoolSearch || schoolStatusFilter !== 'ALL' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSchoolSearch('');
                          setSchoolStatusFilter('ALL');
                          setSchoolPage(1);
                        }}
                      >
                        پاک کردن فیلترها
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <table className="w-full text-right text-xs min-w-[640px]">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                  <tr>
                    <th className="p-3.5">نام مدرسه</th>
                    <th className="p-3.5">کد اختصاصی</th>
                    <th className="p-3.5">ظرفیت دانش‌آموز</th>
                    <th className="p-3.5">ظرفیت دبیر</th>
                    <th className="p-3.5">کلاس‌ها</th>
                    <th className="p-3.5">وضعیت</th>
                    <th className="p-3.5">تاریخ ثبت</th>
                    <th className="p-3.5 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedSchools.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-800 flex items-center gap-2">
                        <SchoolIcon className="w-4 h-4 text-brand-600 shrink-0" />
                        {s.name}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">{s.code}</td>
                      <td className="p-3.5">
                        {(() => {
                          const count = s.stats?.studentCount || 0;
                          const ratio = s.maxStudents > 0 ? (count / s.maxStudents) * 100 : 0;
                          return (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-bold text-slate-700">{count}</span>
                              <span className="text-slate-400"> / {s.maxStudents}</span>
                              {ratio >= 95 ? (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  تکمیل ظرفیت
                                </span>
                              ) : ratio >= 80 ? (
                                <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  نزدیک به تکمیل
                                </span>
                              ) : null}
                            </div>
                          );
                        })()}
                      </td>
                      <td className="p-3.5">
                        <span className="font-bold text-slate-700">{s.stats?.teacherCount || 0}</span>
                        <span className="text-slate-400"> / {s.maxTeachers}</span>
                      </td>
                      <td className="p-3.5 font-bold text-slate-700">{s.stats?.classesCount || 0}</td>
                      <td className="p-3.5">
                        <StatusBadge
                          status={s.isActive ? 'ACTIVE' : 'INACTIVE'}
                          label={s.isActive ? 'فعال' : 'غیرفعال'}
                        />
                      </td>
                      <td className="p-3.5 text-slate-400">{formatDate(s.createdAt)}</td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedSchoolDetail(s);
                              setIsSchoolDrawerOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                            title="مشاهده جزئیات کامل مدرسه"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEditSchool(s)}
                            className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                            title="ویرایش مشخصات مدرسه"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleToggleSchoolStatus(s)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition ${
                              s.isActive
                                ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                            }`}
                            title="تغییر وضعیت فعال/غیرفعال"
                          >
                            {s.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Schools Pagination */}
          <div className="p-4 border-t border-slate-100">
            <Pagination
              currentPage={schoolPage}
              totalPages={schoolTotalPages}
              onPageChange={setSchoolPage}
              limit={schoolLimit}
              onLimitChange={(l) => {
                setSchoolLimit(l);
                setSchoolPage(1);
              }}
              totalItems={filteredSchools.length}
            />
          </div>
        </div>
      )}

      {/* View: Users Management */}
      {(activeTab === 'users' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-800 text-base">مدیریت جامع کاربران و نقش‌ها</h3>
                <span className="px-2 py-0.5 bg-amber-100 text-amber-800 rounded-md text-[10px] font-bold">
                  انحصاری مدیر ارشد
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                تنها نقش مجاز برای تعریف مدیران مدارس، کادر، معلمان، مشاوران و دانش‌آموزان
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleExportUsers}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition border border-slate-200"
                title="دانلود خروجی اکسل از لیست کاربران"
              >
                <Download className="w-4 h-4 text-slate-500" />
                <span>خروجی اکسل</span>
              </button>
              <button
                onClick={() => {
                  setFormError(null);
                  setIsUserModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
              >
                <UserPlus className="w-4 h-4" />
                <span>تعریف کاربر جدید</span>
              </button>
            </div>
          </div>

          {/* Users FilterBar */}
          <div className="p-4 bg-slate-50/50 border-b border-slate-100">
            <FilterBar
              searchValue={userSearch}
              onSearchChange={(val) => {
                setUserSearch(val);
                setUserPage(1);
              }}
              searchPlaceholder="جستجو در نام، نام‌خانوادگی، نام کاربری، ایمیل، تلفن، کدملی..."
              chips={userChips}
              onRemoveChip={(key) => {
                if (key === 'role') setUserRoleFilter('ALL');
                if (key === 'status') setUserStatusFilter('ALL');
                if (key === 'school') setUserSchoolFilter('ALL');
                setUserPage(1);
              }}
              onClearAllChips={() => {
                setUserRoleFilter('ALL');
                setUserStatusFilter('ALL');
                setUserSchoolFilter('ALL');
                setUserSearch('');
                setUserPage(1);
              }}
              resultCount={filteredUsers.length}
              filtersContent={
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                      نقش کاربری:
                    </label>
                    <select
                      value={userRoleFilter}
                      onChange={(e) => {
                        setUserRoleFilter(e.target.value);
                        setUserPage(1);
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    >
                      <option value="ALL">تمام نقش‌ها</option>
                      <option value="SUPER_ADMIN">مدیر ارشد سامانه</option>
                      <option value="SCHOOL_ADMIN">مدیر مدرسه</option>
                      <option value="VICE_PRINCIPAL">معاون مدرسه</option>
                      <option value="TEACHER">دبیر و معلم</option>
                      <option value="COUNSELOR">مشاور تحصیلی</option>
                      <option value="STUDENT">دانش‌آموز</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                      وضعیت کاربر:
                    </label>
                    <select
                      value={userStatusFilter}
                      onChange={(e) => {
                        setUserStatusFilter(e.target.value);
                        setUserPage(1);
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    >
                      <option value="ALL">همه وضعیت‌ها</option>
                      <option value="ACTIVE">فقط کاربران فعال</option>
                      <option value="INACTIVE">فقط کاربران غیرفعال</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-600 dark:text-slate-400 font-medium mb-1">
                      مدرسه منتسب:
                    </label>
                    <select
                      value={userSchoolFilter}
                      onChange={(e) => {
                        setUserSchoolFilter(e.target.value);
                        setUserPage(1);
                      }}
                      className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                    >
                      <option value="ALL">همه مدارس</option>
                      {schools.map((sch) => (
                        <option key={sch.id} value={sch.id}>
                          {sch.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              }
            />
          </div>

          <div className="overflow-x-auto">
            {filteredUsers.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title={
                    userSearch ||
                    userRoleFilter !== 'ALL' ||
                    userStatusFilter !== 'ALL' ||
                    userSchoolFilter !== 'ALL'
                      ? 'کاربری با معیارهای جستجوی جاری یافت نشد'
                      : 'هنوز کاربری در سامانه ثبت نشده است'
                  }
                  description={
                    userSearch ||
                    userRoleFilter !== 'ALL' ||
                    userStatusFilter !== 'ALL' ||
                    userSchoolFilter !== 'ALL'
                      ? 'لطفاً عبارت جستجو را اصلاح کرده یا فیلترهای اعمال‌شده را بازنشانی کنید.'
                      : 'برای ایجاد کاربر جدید، از دکمه «تعریف کاربر جدید» استفاده کنید.'
                  }
                  action={
                    userSearch ||
                    userRoleFilter !== 'ALL' ||
                    userStatusFilter !== 'ALL' ||
                    userSchoolFilter !== 'ALL' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setUserSearch('');
                          setUserRoleFilter('ALL');
                          setUserStatusFilter('ALL');
                          setUserSchoolFilter('ALL');
                          setUserPage(1);
                        }}
                      >
                        پاک کردن فیلترها
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <table className="w-full text-right text-xs min-w-[640px]">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                  <tr>
                    <th className="p-3.5">نام و نام‌خانوادگی</th>
                    <th className="p-3.5">نام کاربری</th>
                    <th className="p-3.5">نقش سیستمی</th>
                    <th className="p-3.5">مدرسه منتسب</th>
                    <th className="p-3.5">تلفن / ایمیل</th>
                    <th className="p-3.5">وضعیت</th>
                    <th className="p-3.5 text-center">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-800">
                        {u.firstName} {u.lastName}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">@{u.username}</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700 text-[11px]">
                          {translateRole(u.role)}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-600">
                        {u.school?.name || (u.role === 'SUPER_ADMIN' ? 'مدیریت کل' : '—')}
                      </td>
                      <td className="p-3.5 text-slate-500 font-mono" dir="ltr">
                        {u.phone || u.email || '—'}
                      </td>
                      <td className="p-3.5">
                        <StatusBadge
                          status={u.isActive ? 'ACTIVE' : 'INACTIVE'}
                          label={u.isActive ? 'فعال' : 'غیرفعال'}
                        />
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedUserDetail(u);
                              setIsUserDrawerOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                            title="مشاهده جزئیات کامل کاربر"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEditUser(u)}
                            className="p-1.5 text-slate-500 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition"
                            title="ویرایش مشخصات کاربر"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          {u.role !== 'SUPER_ADMIN' && (
                            <button
                              onClick={() => handleToggleActiveUser(u)}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition ${
                                u.isActive
                                  ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                              }`}
                              title="تغییر وضعیت فعال/غیرفعال"
                            >
                              {u.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Users Pagination */}
          <div className="p-4 border-t border-slate-100">
            <Pagination
              currentPage={userPage}
              totalPages={userTotalPages}
              onPageChange={setUserPage}
              limit={userLimit}
              onLimitChange={(l) => {
                setUserLimit(l);
                setUserPage(1);
              }}
              totalItems={filteredUsers.length}
            />
          </div>
        </div>
      )}

      {/* View: Tasks */}
      {(activeTab === 'tasks' || activeTab === 'overview') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-base">تسک‌ها و اقدامات جاری در مدارس</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              نظارت بر جریان کارها، تسک‌های معوق و اقدامات کادر اجرایی و آموزشی
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">عنوان تسک</th>
                  <th className="p-3.5">مدرسه</th>
                  <th className="p-3.5">ایجادکننده</th>
                  <th className="p-3.5">محول‌شده به</th>
                  <th className="p-3.5">اولویت</th>
                  <th className="p-3.5">وضعیت</th>
                  <th className="p-3.5">مهلت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((t) => {
                  const statusInfo = translateTaskStatus(t.status);
                  const prioInfo = translatePriority(t.priority);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-bold text-slate-800">{t.title}</td>
                      <td className="p-3.5 text-slate-600">{t.school?.name || '—'}</td>
                      <td className="p-3.5 text-slate-600">
                        {t.creator ? `${t.creator.firstName} ${t.creator.lastName}` : '—'}
                      </td>
                      <td className="p-3.5 text-slate-600">
                        {t.assignee ? `${t.assignee.firstName} ${t.assignee.lastName}` : '—'}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${prioInfo.bg} ${prioInfo.textCol}`}
                        >
                          {prioInfo.text}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusInfo.bg} ${statusInfo.textCol}`}
                        >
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

      {/* Audit Logs Management Tab */}
      {activeTab === 'audit-logs' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-slate-800 text-base flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-indigo-600" />
                <span>لاگ‌های امنیتی و رویدادهای سیستمی (Audit Trail)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                ثبت کلیه وقایع هویتی، تغییرات داده‌ای، تخصیص‌های سازمانی و رخدادهای امنیتی در بستر پایگاه‌داده
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchAuditLogs(auditPagination.page)}
                disabled={auditLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${auditLoading ? 'animate-spin' : ''}`} />
                <span>بروزرسانی</span>
              </button>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-600 text-[11px]">فیلتر عملیات:</span>
              <select
                value={auditFilterAction}
                onChange={(e) => setAuditFilterAction(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-brand-500 focus:outline-none"
              >
                <option value="">همه عملیات‌ها</option>
                <option value="LOGIN">ورود به سیستم (LOGIN)</option>
                <option value="LOGOUT">خروج از سیستم (LOGOUT)</option>
                <option value="CREATE">ایجاد داده (CREATE)</option>
                <option value="UPDATE">ویرایش داده (UPDATE)</option>
                <option value="DELETE">حذف داده (DELETE)</option>
                <option value="ASSIGN">تخصیص / ثبت‌نام (ASSIGN)</option>
                <option value="SUBMIT">ارسال پاسخ (SUBMIT)</option>
                <option value="GRADE">تصحیح و نمره‌دهی (GRADE)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-600 text-[11px]">فیلتر منبع:</span>
              <select
                value={auditFilterResource}
                onChange={(e) => setAuditFilterResource(e.target.value)}
                className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl text-xs focus:ring-1 focus:ring-brand-500 focus:outline-none"
              >
                <option value="">همه منابع</option>
                <option value="AUTH">احراز هویت (AUTH)</option>
                <option value="USER">کاربران (USER)</option>
                <option value="SCHOOL">مدارس (SCHOOL)</option>
                <option value="CLASS">کلاس‌های درس (CLASS)</option>
                <option value="COURSE">عناوین درسی (COURSE)</option>
                <option value="ENROLLMENT">ثبت‌نام کلاسی (ENROLLMENT)</option>
                <option value="TEACHER_ASSIGNMENT">تخصیص دبیر (TEACHER_ASSIGNMENT)</option>
                <option value="EXAM">آزمون‌ها (EXAM)</option>
                <option value="TASK">تسک‌ها (TASK)</option>
              </select>
            </div>

            <div className="mr-auto text-[11px] text-slate-500">
              مجموع وقایع ثبت‌شده: <strong className="text-slate-800 font-mono">{auditPagination.total}</strong> مورد
            </div>
          </div>

          {/* Audit Logs Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">زمان ثبت</th>
                  <th className="p-3.5">کاربر عامل</th>
                  <th className="p-3.5">مدرسه</th>
                  <th className="p-3.5">نوع عملیات</th>
                  <th className="p-3.5">منبع هدف</th>
                  <th className="p-3.5">وضعیت</th>
                  <th className="p-3.5">جزئیات / متادیتا</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLoading ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-600" />
                      در حال دریافت لاگ‌های امنیتی...
                    </td>
                  </tr>
                ) : auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      هیچ رخدادی با فیلترهای انتخابی یافت نشد.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 font-mono text-slate-500 text-[11px]">
                        {formatDate(log.createdAt)}
                      </td>
                      <td className="p-3.5 font-medium text-slate-800">
                        {log.actorUser ? (
                          <div>
                            <div>{log.actorUser.firstName} {log.actorUser.lastName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">@{log.actorUser.username}</div>
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">سیستم / عمومی</span>
                        )}
                      </td>
                      <td className="p-3.5 text-slate-600 text-[11px]">
                        {log.school?.name || 'مرکزی'}
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded font-mono font-bold text-[10px] bg-indigo-50 text-indigo-700">
                          {log.action}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded font-mono font-medium text-[10px] bg-slate-100 text-slate-700">
                          {log.resource}
                        </span>
                      </td>
                      <td className="p-3.5">
                        {log.success ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            موفق
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                            ناموفق
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-[11px] font-mono text-slate-500 max-w-xs truncate">
                        {log.reason || (log.metadata ? JSON.stringify(log.metadata) : '—')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {auditPagination.totalPages > 1 && (
            <div className="p-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                صفحه {auditPagination.page} از {auditPagination.totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => fetchAuditLogs(auditPagination.page - 1)}
                  disabled={auditPagination.page <= 1}
                  className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-bold disabled:opacity-40 hover:bg-slate-50 transition flex items-center gap-1"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>قبلی</span>
                </button>
                <button
                  onClick={() => fetchAuditLogs(auditPagination.page + 1)}
                  disabled={auditPagination.page >= auditPagination.totalPages}
                  className="px-3 py-1 bg-white border border-slate-200 rounded-lg font-bold disabled:opacity-40 hover:bg-slate-50 transition flex items-center gap-1"
                >
                  <span>بعدی</span>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Exams Management */}
      {activeTab === 'exams' && (
        <ExamManagementView userRole="SUPER_ADMIN" />
      )}

      {/* Super Admin Unified Calendar (Phase 10) */}
      {activeTab === 'calendar' && (
        <CalendarView />
      )}

      {/* Super Admin Management Intelligence Dashboard (Phase 9.5) */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Hero Banner with Filters */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 shadow-md border border-slate-700/60 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20 shrink-0">
                <TrendingUp className="w-6 h-6 text-indigo-300" />
              </div>
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <span>میز هوش مدیریتی و نظارت کلان سامانه (Management Intelligence)</span>
                  <span className="px-2 py-0.5 bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 rounded-full text-[10px] font-mono">
                    Phase 9.5 Engine
                  </span>
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  پایش کلان عملیاتی، تجمیع چندمستأجری شاخص‌های آموزشی، پایش ظرفیت مدارس و سلامت جریان تحصیلی
                </p>
              </div>
            </div>

            {/* Filter Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* School Filter */}
              <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/15 text-xs">
                <Building2 className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                <select
                  value={mgmtSchoolFilter}
                  onChange={(e) => setMgmtSchoolFilter(e.target.value)}
                  className="bg-transparent text-white border-none text-xs focus:outline-none cursor-pointer"
                >
                  <option value="ALL" className="bg-slate-900 text-white">همه مدارس (سراسری)</option>
                  {schools.map((sch) => (
                    <option key={sch.id} value={sch.id} className="bg-slate-900 text-white">
                      {sch.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Time Range Filter */}
              <div className="flex items-center gap-1.5 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/15 text-xs">
                <Filter className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                <select
                  value={mgmtTimeRange}
                  onChange={(e) => setMgmtTimeRange(e.target.value)}
                  className="bg-transparent text-white border-none text-xs focus:outline-none cursor-pointer"
                >
                  <option value="all_time" className="bg-slate-900 text-white">تمام دوران (All-Time)</option>
                  <option value="today" className="bg-slate-900 text-white">امروز (Today)</option>
                  <option value="this_week" className="bg-slate-900 text-white">هفته جاری (This Week)</option>
                  <option value="this_month" className="bg-slate-900 text-white">ماه جاری (This Month)</option>
                </select>
              </div>

              {/* Refresh Button */}
              <button
                onClick={() => fetchManagementData()}
                disabled={mgmtLoading}
                className="p-2 bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white rounded-xl border border-white/15 transition"
                title="تازه‌سازی شاخص‌ها"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${mgmtLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* System Overview KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <StatsCard
              title="واحدهای آموزشی"
              value={mgmtData?.kpis?.schools?.total ?? schools.length}
              subtitle={`${mgmtData?.kpis?.schools?.active ?? 0} فعال / ${mgmtData?.kpis?.schools?.inactive ?? 0} غیرفعال`}
              icon={<Building2 className="w-5 h-5" />}
              color="purple"
            />
            <StatsCard
              title="کل دانش‌آموزان"
              value={mgmtData?.kpis?.users?.totalStudents ?? stats?.totalStudents ?? 0}
              subtitle="جامعه آماری فعال"
              icon={<GraduationCap className="w-5 h-5" />}
              color="emerald"
            />
            <StatsCard
              title="دبیران پلتفرم"
              value={mgmtData?.kpis?.users?.totalTeachers ?? stats?.totalTeachers ?? 0}
              subtitle="کادر تدریس سراسری"
              icon={<Briefcase className="w-5 h-5" />}
              color="blue"
            />
            <StatsCard
              title="مشاوران تحصیلی"
              value={mgmtData?.kpis?.users?.totalCounselors ?? stats?.totalCounselors ?? 0}
              subtitle="هدایت تحصیلی"
              icon={<Users className="w-5 h-5" />}
              color="amber"
            />
            <StatsCard
              title="شعب کلاسی فعال"
              value={mgmtData?.kpis?.academic?.totalClasses ?? 0}
              subtitle={`${mgmtData?.kpis?.academic?.totalCourses ?? 0} عنوان درسی`}
              icon={<BarChart3 className="w-5 h-5" />}
              color="indigo"
            />
            <StatsCard
              title="ساعات مطالعه کل"
              value={`${mgmtData?.kpis?.counseling?.totalStudyHours ?? 0}h`}
              subtitle={`${mgmtData?.kpis?.counseling?.totalWorkReports ?? 0} گزارش کار`}
              icon={<Clock className="w-5 h-5" />}
              color="rose"
            />
          </div>

          {/* Educational Performance & Evaluation KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
              <span className="text-xs text-slate-500 block font-medium">معدل ارزیابی‌های سراسری</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-brand-600 font-mono">
                  {mgmtData?.kpis?.education?.averageExamScore !== null && mgmtData?.kpis?.education?.averageExamScore !== undefined
                    ? mgmtData.kpis.education.averageExamScore
                    : 'بدون آزمون'}
                </span>
                <span className="text-[11px] text-slate-400">از ۲۰ نمره</span>
              </div>
              <span className="text-[10px] text-slate-400 block pt-1 border-t border-slate-100">
                {mgmtData?.kpis?.education?.totalExamAttempts ?? 0} پاسخ ارزیابی
              </span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
              <span className="text-xs text-slate-500 block font-medium">نرخ قبولی در آزمون‌ها</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-emerald-600 font-mono">
                  {mgmtData?.kpis?.education?.passRate !== null && mgmtData?.kpis?.education?.passRate !== undefined && mgmtData.kpis.education.passRate !== 'N/A'
                    ? `${mgmtData.kpis.education.passRate}%`
                    : 'N/A'}
                </span>
                <span className="text-[11px] text-slate-400">نمره بالای ۱۰</span>
              </div>
              <span className="text-[10px] text-slate-400 block pt-1 border-t border-slate-100">
                {mgmtData?.kpis?.education?.totalExams ?? 0} آزمون تعریف‌شده
              </span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
              <span className="text-xs text-slate-500 block font-medium">مشارکت تکالیف درسی</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-indigo-600 font-mono">
                  {mgmtData?.kpis?.education?.totalSubmissions ?? 0}
                </span>
                <span className="text-[11px] text-slate-400">پاسخ دریافتی</span>
              </div>
              <span className="text-[10px] text-slate-400 block pt-1 border-t border-slate-100">
                از {mgmtData?.kpis?.education?.totalAssignments ?? 0} تکلیف معلمان
              </span>
            </div>

            <div className="p-4 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-1">
              <span className="text-xs text-slate-500 block font-medium">تحقق برنامه‌های مطالعاتی</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-black text-purple-600 font-mono">
                  {mgmtData?.kpis?.counseling?.studyPlanCompletionRate !== null && mgmtData?.kpis?.counseling?.studyPlanCompletionRate !== undefined && mgmtData.kpis.counseling.studyPlanCompletionRate !== 'N/A'
                    ? `${mgmtData.kpis.counseling.studyPlanCompletionRate}%`
                    : 'N/A'}
                </span>
                <span className="text-[11px] text-slate-400">نرخ تکمیل</span>
              </div>
              <span className="text-[10px] text-slate-400 block pt-1 border-t border-slate-100">
                {mgmtData?.kpis?.counseling?.activeStudyPlans ?? 0} برنامه فعال مشاوران
              </span>
            </div>
          </div>

          {/* Distribution Charts & Breakdowns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Students by School Distribution */}
            <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-brand-600" />
                  <span>توزیع دانش‌آموزان در مدارس (Students by School)</span>
                </h4>
                <span className="text-[10px] text-slate-400 font-mono">۱۰ مدرسه برتر</span>
              </div>

              <div className="space-y-3">
                {mgmtData?.charts?.studentsBySchool?.map((s: any) => {
                  const maxCount = Math.max(1, ...mgmtData.charts.studentsBySchool.map((x: any) => x.studentCount));
                  const percent = Math.round((s.studentCount / maxCount) * 100);
                  return (
                    <div key={s.schoolId} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between font-medium">
                        <span className="text-slate-700 truncate">{s.schoolName}</span>
                        <span className="text-brand-600 font-bold font-mono">{s.studentCount} دانش‌آموز</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-brand-500 to-indigo-500 rounded-full transition-all duration-500"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                {(!mgmtData?.charts?.studentsBySchool || mgmtData.charts.studentsBySchool.length === 0) && (
                  <p className="text-center text-slate-400 text-xs py-4">داده‌ای برای نمایش توزیع مدارس موجود نیست</p>
                )}
              </div>
            </div>

            {/* Students by Class Distribution */}
            <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span>تراکم جمعیت در شعب کلاسی (Students by Class)</span>
                </h4>
                <span className="text-[10px] text-slate-400 font-mono">۱۰ کلاس پرجمعیت</span>
              </div>

              <div className="space-y-3">
                {mgmtData?.charts?.studentsByClass?.map((c: any) => {
                  const maxCount = Math.max(1, ...mgmtData.charts.studentsByClass.map((x: any) => x.studentCount));
                  const percent = Math.round((c.studentCount / maxCount) * 100);
                  return (
                    <div key={c.classId} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between font-medium">
                        <span className="text-slate-700 truncate">
                          {c.className} {c.schoolName ? `(${c.schoolName})` : ''} - پایه {c.gradeLevel}
                        </span>
                        <span className="text-indigo-600 font-bold font-mono">{c.studentCount} نفر</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-500"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                {(!mgmtData?.charts?.studentsByClass || mgmtData.charts.studentsByClass.length === 0) && (
                  <p className="text-center text-slate-400 text-xs py-4">کلاسی برای نمایش توزیع جمعیت ثبت نشده است</p>
                )}
              </div>
            </div>
          </div>

          {/* Workflow Status Breakdowns (Assignments & Exams) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Assignment Status Breakdown */}
            <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
                <BookOpen className="w-4 h-4 text-brand-600" />
                <span>تفکیک وضعیت پاسخ‌های تکالیف درسی (Assignment Status Breakdown)</span>
              </h4>

              <div className="grid grid-cols-3 gap-3 text-center text-xs">
                <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100">
                  <span className="text-[11px] text-blue-700 font-medium block">ارسال شده (SUBMITTED)</span>
                  <span className="text-lg font-black text-blue-800 font-mono block mt-1">
                    {mgmtData?.charts?.assignmentStatusDistribution?.SUBMITTED ?? 0}
                  </span>
                </div>
                <div className="p-3 bg-purple-50/60 rounded-xl border border-purple-100">
                  <span className="text-[11px] text-purple-700 font-medium block">بررسی شده (REVIEWED)</span>
                  <span className="text-lg font-black text-purple-800 font-mono block mt-1">
                    {mgmtData?.charts?.assignmentStatusDistribution?.REVIEWED ?? 0}
                  </span>
                </div>
                <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100">
                  <span className="text-[11px] text-emerald-700 font-medium block">نمره‌دهی شده (GRADED)</span>
                  <span className="text-lg font-black text-emerald-800 font-mono block mt-1">
                    {mgmtData?.charts?.assignmentStatusDistribution?.GRADED ?? 0}
                  </span>
                </div>
                <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-100">
                  <span className="text-[11px] text-rose-700 font-medium block">با تاخیر (LATE)</span>
                  <span className="text-lg font-black text-rose-800 font-mono block mt-1">
                    {mgmtData?.charts?.assignmentStatusDistribution?.LATE ?? 0}
                  </span>
                </div>
                <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-100">
                  <span className="text-[11px] text-amber-700 font-medium block">در انتظار (PENDING)</span>
                  <span className="text-lg font-black text-amber-800 font-mono block mt-1">
                    {mgmtData?.charts?.assignmentStatusDistribution?.PENDING ?? 0}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[11px] text-slate-600 font-medium block">مرجوع شده (RETURNED)</span>
                  <span className="text-lg font-black text-slate-700 font-mono block mt-1">
                    {mgmtData?.charts?.assignmentStatusDistribution?.RETURNED ?? 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Exam Status Breakdown */}
            <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
              <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2 border-b border-slate-100 pb-3">
                <FileCheck className="w-4 h-4 text-emerald-600" />
                <span>وضعیت چرخه حیات آزمون‌های سامانه (Exam Lifecycle)</span>
              </h4>

              <div className="grid grid-cols-2 gap-3 text-center text-xs">
                <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100">
                  <span className="text-[11px] text-indigo-700 font-medium block">برنامه‌ریزی‌شده (SCHEDULED)</span>
                  <span className="text-lg font-black text-indigo-800 font-mono block mt-1">
                    {mgmtData?.charts?.examStatusDistribution?.SCHEDULED ?? 0}
                  </span>
                </div>
                <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-100">
                  <span className="text-[11px] text-amber-700 font-medium block">در حال برگزاری (ACTIVE)</span>
                  <span className="text-lg font-black text-amber-800 font-mono block mt-1">
                    {mgmtData?.charts?.examStatusDistribution?.ACTIVE ?? 0}
                  </span>
                </div>
                <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-100">
                  <span className="text-[11px] text-emerald-700 font-medium block">برگزار شده (COMPLETED)</span>
                  <span className="text-lg font-black text-emerald-800 font-mono block mt-1">
                    {mgmtData?.charts?.examStatusDistribution?.COMPLETED ?? 0}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-[11px] text-slate-600 font-medium block">پیش‌نویس (DRAFT)</span>
                  <span className="text-lg font-black text-slate-700 font-mono block mt-1">
                    {mgmtData?.charts?.examStatusDistribution?.DRAFT ?? 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create School Modal */}
      <Modal
        isOpen={isSchoolModalOpen}
        onClose={() => setIsSchoolModalOpen(false)}
        title="ثبت مدرسه جدید و تعیین ظرفیت‌ها"
      >
        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
            {formError}
          </div>
        )}
        <form onSubmit={handleCreateSchool} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">نام مدرسه</label>
            <input
              type="text"
              required
              value={newSchool.name}
              onChange={(e) => setNewSchool({ ...newSchool, name: e.target.value })}
              placeholder="مثال: دبیرستان نمونه دولتی رشد"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">کد یکتای مدرسه</label>
            <input
              type="text"
              dir="ltr"
              required
              value={newSchool.code}
              onChange={(e) => setNewSchool({ ...newSchool, code: e.target.value })}
              placeholder="ROSHD-303"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left focus:ring-1 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">حداکثر دانش‌آموز</label>
              <input
                type="number"
                min="1"
                value={newSchool.maxStudents}
                onChange={(e) =>
                  setNewSchool({ ...newSchool, maxStudents: parseInt(e.target.value) || 100 })
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">حداکثر معلم</label>
              <input
                type="number"
                min="1"
                value={newSchool.maxTeachers}
                onChange={(e) =>
                  setNewSchool({ ...newSchool, maxTeachers: parseInt(e.target.value) || 20 })
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">حداکثر مشاور</label>
              <input
                type="number"
                min="1"
                value={newSchool.maxCounselors}
                onChange={(e) =>
                  setNewSchool({ ...newSchool, maxCounselors: parseInt(e.target.value) || 10 })
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">حداکثر معاون</label>
              <input
                type="number"
                min="1"
                value={newSchool.maxVicePrincipals}
                onChange={(e) =>
                  setNewSchool({ ...newSchool, maxVicePrincipals: parseInt(e.target.value) || 2 })
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block font-bold text-slate-700 mb-1">حداکثر کل کاربران</label>
              <input
                type="number"
                min="1"
                value={newSchool.maxUsers}
                onChange={(e) =>
                  setNewSchool({ ...newSchool, maxUsers: parseInt(e.target.value) || 150 })
                }
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">آدرس مدرسه</label>
            <input
              type="text"
              value={newSchool.address}
              onChange={(e) => setNewSchool({ ...newSchool, address: e.target.value })}
              placeholder="تهران، منطقه ۳..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-1 focus:ring-brand-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition"
          >
            ایجاد و ثبت در دیتابیس
          </button>
        </form>
      </Modal>

      {/* Create User Modal */}
      <Modal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        title="تعریف کاربر جدید در سامانه (انحصاری SUPER_ADMIN)"
      >
        {formError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
            {formError}
          </div>
        )}
        <form onSubmit={handleCreateUser} className="space-y-3.5 text-xs">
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
                dir="ltr"
                required
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">کلمه عبور</label>
              <input
                type="password"
                dir="ltr"
                required
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">نقش کاربری</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value as Role })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="STUDENT">دانش‌آموز</option>
                <option value="TEACHER">دبیر / معلم</option>
                <option value="COUNSELOR">مشاور تحصیلی</option>
                <option value="SCHOOL_ADMIN">مدیر مدرسه</option>
                <option value="VICE_PRINCIPAL">معاون مدرسه</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">انتساب به مدرسه</label>
              <select
                value={newUser.schoolId}
                onChange={(e) => setNewUser({ ...newUser, schoolId: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {newUser.role === 'STUDENT' && (
            <div className="grid grid-cols-2 gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
              <div>
                <label className="block font-bold text-slate-700 mb-1">پایه تحصیلی</label>
                <input
                  type="text"
                  value={newUser.gradeLevel}
                  onChange={(e) => setNewUser({ ...newUser, gradeLevel: e.target.value })}
                  placeholder="دهم / یازدهم / دوازدهم"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">رشته تحصیلی</label>
                <input
                  type="text"
                  value={newUser.major}
                  onChange={(e) => setNewUser({ ...newUser, major: e.target.value })}
                  placeholder="ریاضی و فیزیک / علوم تجربی"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>
          )}

          {newUser.role === 'TEACHER' && (
            <div className="grid grid-cols-2 gap-3 p-3 bg-emerald-50/50 rounded-xl border border-emerald-100">
              <div>
                <label className="block font-bold text-slate-700 mb-1">تخصص / درس</label>
                <input
                  type="text"
                  value={newUser.specialization}
                  onChange={(e) => setNewUser({ ...newUser, specialization: e.target.value })}
                  placeholder="ریاضیات و حسابان"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">کد پرسنلی</label>
                <input
                  type="text"
                  dir="ltr"
                  value={newUser.employeeCode}
                  onChange={(e) => setNewUser({ ...newUser, employeeCode: e.target.value })}
                  placeholder="T-9900"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-left font-mono"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-sm transition"
          >
            ثبت کاربر و صدور دسترسی
          </button>
        </form>
      </Modal>

      {/* Edit School Modal */}
      <Modal isOpen={isEditSchoolModalOpen} onClose={() => setIsEditSchoolModalOpen(false)} title="ویرایش اطلاعات و سقف ظرفیت مدرسه">
        {formError && <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">{formError}</div>}
        <form onSubmit={handleSaveEditSchool} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">نام مدرسه</label>
            <input
              type="text"
              required
              value={editSchool.name}
              onChange={(e) => setEditSchool({ ...editSchool, name: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">شماره تماس</label>
              <input
                type="text"
                value={editSchool.phone}
                onChange={(e) => setEditSchool({ ...editSchool, phone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">کد مدرسه (غیرقابل تغییر)</label>
              <input
                type="text"
                disabled
                value={editSchool.code}
                className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl font-mono text-left opacity-70"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">آدرس پستی</label>
            <textarea
              rows={2}
              value={editSchool.address}
              onChange={(e) => setEditSchool({ ...editSchool, address: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <span className="font-bold text-slate-800 block">تنظیم سقف ظرفیت‌های مدرسه</span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 mb-1">حداکثر دانش‌آموز</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={editSchool.maxStudents}
                  onChange={(e) => setEditSchool({ ...editSchool, maxStudents: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-mono text-left"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">حداکثر دبیر</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={editSchool.maxTeachers}
                  onChange={(e) => setEditSchool({ ...editSchool, maxTeachers: Number(e.target.value) })}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg font-mono text-left"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-slate-600 mb-1">مشاور</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={editSchool.maxCounselors}
                  onChange={(e) => setEditSchool({ ...editSchool, maxCounselors: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-mono text-left"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">معاون</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={editSchool.maxVicePrincipals}
                  onChange={(e) => setEditSchool({ ...editSchool, maxVicePrincipals: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-mono text-left"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">کل کاربران</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={editSchool.maxUsers}
                  onChange={(e) => setEditSchool({ ...editSchool, maxUsers: Number(e.target.value) })}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-mono text-left"
                />
              </div>
            </div>
          </div>

          <button type="submit" className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl shadow-sm transition">
            ذخیره تغییرات مدرسه
          </button>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal isOpen={isEditUserModalOpen} onClose={() => setIsEditUserModalOpen(false)} title="ویرایش اطلاعات کاربر">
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
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">نام خانوادگی</label>
              <input
                type="text"
                required
                value={editUser.lastName}
                onChange={(e) => setEditUser({ ...editUser, lastName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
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
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">کد ملی</label>
              <input
                type="text"
                value={editUser.nationalCode}
                onChange={(e) => setEditUser({ ...editUser, nationalCode: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">ایمیل</label>
              <input
                type="email"
                value={editUser.email}
                onChange={(e) => setEditUser({ ...editUser, email: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-left"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">مدرسه منتسب</label>
              <select
                value={editUser.schoolId}
                onChange={(e) => setEditUser({ ...editUser, schoolId: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              >
                <option value="">بدون مدرسه</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          {editUser.role === 'STUDENT' && (
            <div className="p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl grid grid-cols-2 gap-3">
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
          )}

          {(editUser.role === 'TEACHER' || editUser.role === 'COUNSELOR') && (
            <div className="p-3 bg-blue-50/50 border border-blue-100 rounded-xl grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">تخصص / گرایش</label>
                <input
                  type="text"
                  value={editUser.specialization}
                  onChange={(e) => setEditUser({ ...editUser, specialization: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl"
                />
              </div>
              {editUser.role === 'TEACHER' && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">کد پرسنلی</label>
                  <input
                    type="text"
                    value={editUser.employeeCode}
                    onChange={(e) => setEditUser({ ...editUser, employeeCode: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-mono text-left"
                  />
                </div>
              )}
            </div>
          )}

          <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm transition">
            ذخیره تغییرات کاربر
          </button>
        </form>
      </Modal>

      {/* Detail Drawer: School */}
      <DetailDrawer
        isOpen={isSchoolDrawerOpen}
        onClose={() => setIsSchoolDrawerOpen(false)}
        title={selectedSchoolDetail?.name || 'جزئیات واحد آموزشی'}
        description={`کد اختصاصی: ${selectedSchoolDetail?.code || '—'}`}
      >
        {selectedSchoolDetail && (
          <div className="space-y-4">
            <DetailItem label="نام کامل مدرسه" value={selectedSchoolDetail.name} />
            <DetailItem
              label="وضعیت فعالیت"
              value={
                <StatusBadge
                  status={selectedSchoolDetail.isActive ? 'ACTIVE' : 'INACTIVE'}
                  label={selectedSchoolDetail.isActive ? 'فعال و مجاز' : 'غیرفعال'}
                />
              }
            />
            <DetailItem label="کد اختصاصی مدرسه" value={selectedSchoolDetail.code} mono />
            <DetailItem label="آدرس فیزیکی" value={selectedSchoolDetail.address || 'ثبت نشده'} />
            <DetailItem label="شماره تماس" value={selectedSchoolDetail.phone || 'ثبت نشده'} mono />
            <DetailItem
              label="ظرفیت دانش‌آموزان"
              value={`${selectedSchoolDetail.stats?.studentCount || 0} نفر ثبت‌نام‌شده از سقف ${selectedSchoolDetail.maxStudents} نفر`}
            />
            <DetailItem
              label="ظرفیت دبیران"
              value={`${selectedSchoolDetail.stats?.teacherCount || 0} نفر جذب‌شده از سقف ${selectedSchoolDetail.maxTeachers} نفر`}
            />
            <DetailItem
              label="سقف مشاوران"
              value={`${selectedSchoolDetail.maxCounselors} نفر`}
            />
            <DetailItem
              label="سقف معاونین"
              value={`${selectedSchoolDetail.maxVicePrincipals} نفر`}
            />
            <DetailItem
              label="تعداد کل کاربران مجاز"
              value={`${selectedSchoolDetail.maxUsers} حساب کاربری`}
            />
            <DetailItem
              label="تعداد کلاس‌های فعال"
              value={`${selectedSchoolDetail.stats?.classesCount || 0} کلاس درس`}
            />
            <DetailItem
              label="تاریخ ایجاد در سامانه"
              value={formatDate(selectedSchoolDetail.createdAt)}
            />
          </div>
        )}
      </DetailDrawer>

      {/* Detail Drawer: User */}
      <DetailDrawer
        isOpen={isUserDrawerOpen}
        onClose={() => setIsUserDrawerOpen(false)}
        title={`${selectedUserDetail?.firstName || ''} ${selectedUserDetail?.lastName || ''}`}
        description={`نام کاربری: @${selectedUserDetail?.username || '—'}`}
      >
        {selectedUserDetail && (
          <div className="space-y-4">
            <DetailItem
              label="نام و نام خانوادگی"
              value={`${selectedUserDetail.firstName} ${selectedUserDetail.lastName}`}
            />
            <DetailItem label="نام کاربری" value={`@${selectedUserDetail.username}`} mono />
            <DetailItem
              label="نقش در سامانه"
              value={
                <span className="px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 font-bold text-xs">
                  {translateRole(selectedUserDetail.role)}
                </span>
              }
            />
            <DetailItem
              label="وضعیت حساب کاربری"
              value={
                <StatusBadge
                  status={selectedUserDetail.isActive ? 'ACTIVE' : 'INACTIVE'}
                  label={selectedUserDetail.isActive ? 'فعال' : 'غیرفعال'}
                />
              }
            />
            <DetailItem
              label="مدرسه منتسب"
              value={
                selectedUserDetail.school?.name ||
                (selectedUserDetail.role === 'SUPER_ADMIN' ? 'مدیریت کل کشور (سیستمی)' : 'بدون انتساب')
              }
            />
            <DetailItem label="کد ملی" value={selectedUserDetail.nationalCode || 'ثبت نشده'} mono />
            <DetailItem label="شماره تماس" value={selectedUserDetail.phone || 'ثبت نشده'} mono />
            <DetailItem label="پست الکترونیک" value={selectedUserDetail.email || 'ثبت نشده'} mono />

            {selectedUserDetail.studentProfile && (
              <>
                <DetailItem
                  label="پایه تحصیلی"
                  value={selectedUserDetail.studentProfile.gradeLevel || 'ثبت نشده'}
                />
                <DetailItem
                  label="رشته تحصیلی"
                  value={selectedUserDetail.studentProfile.major || 'ثبت نشده'}
                />
                <DetailItem
                  label="شماره دانش‌آموزی"
                  value={selectedUserDetail.studentProfile.studentNumber || 'ثبت نشده'}
                  mono
                />
              </>
            )}

            {selectedUserDetail.teacherProfile && (
              <>
                <DetailItem
                  label="تخصص دبیر"
                  value={selectedUserDetail.teacherProfile.specialization || 'ثبت نشده'}
                />
                <DetailItem
                  label="مدرک تحصیلی"
                  value={selectedUserDetail.teacherProfile.degree || 'ثبت نشده'}
                />
                <DetailItem
                  label="کد پرسنلی دبیر"
                  value={selectedUserDetail.teacherProfile.employeeCode || 'ثبت نشده'}
                  mono
                />
              </>
            )}

            {selectedUserDetail.counselorProfile && (
              <>
                <DetailItem
                  label="گرایش مشاوره"
                  value={selectedUserDetail.counselorProfile.specialization || 'ثبت نشده'}
                />
                <DetailItem
                  label="شماره اتاق مشاور"
                  value={selectedUserDetail.counselorProfile.roomNumber || 'ثبت نشده'}
                />
              </>
            )}

            <DetailItem
              label="تاریخ عضویت"
              value={formatDate(selectedUserDetail.createdAt)}
            />
          </div>
        )}
      </DetailDrawer>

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
    </div>
  );
}
