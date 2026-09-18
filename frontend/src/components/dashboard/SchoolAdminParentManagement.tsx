'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { useToast } from '../ui/Toast';
import { Modal } from '../ui/Modal';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { EmptyState } from '../ui/EmptyState';
import { DashboardSkeleton } from '../ui/Skeleton';
import {
  Users,
  UserPlus,
  Link,
  Unlink,
  Search,
  CheckCircle2,
  XCircle,
  ToggleLeft,
  ToggleRight,
  Phone,
  GraduationCap,
  School,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { translateRelationship, formatDate } from '../../lib/utils';

export function SchoolAdminParentManagement() {
  const [parents, setParents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const toast = useToast();

  // Students list for linking
  const [students, setStudents] = useState<any[]>([]);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [selectedParentForLink, setSelectedParentForLink] = useState<any | null>(null);

  // Form states
  const [newParent, setNewParent] = useState({
    username: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: '',
    email: '',
    nationalCode: '',
    studentId: '',
    relationship: 'FATHER',
    isPrimary: true,
  });

  const [linkData, setLinkData] = useState({
    studentId: '',
    relationship: 'FATHER',
    isPrimary: false,
  });

  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const fetchParents = async () => {
    try {
      setLoading(true);
      const res: any = await api.get('/parents', { search: search || undefined, limit: 50 });
      const items = res.items || (Array.isArray(res) ? res : []);
      setParents(items);
    } catch (err: any) {
      toast.error(err.message || 'خطا در دریافت لیست اولیا');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const res: any = await api.get('/students', { limit: 100 });
      const items = res.items || (Array.isArray(res) ? res : []);
      setStudents(items);
    } catch {
      // Fallback to /users if /students is different
      try {
        const uRes: any = await api.get('/users', { role: 'STUDENT', limit: 100 });
        const uItems = uRes.items || (Array.isArray(uRes) ? uRes : []);
        setStudents(uItems);
      } catch {
        setStudents([]);
      }
    }
  };

  useEffect(() => {
    fetchParents();
    fetchStudents();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchParents();
  };

  const handleCreateParent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/parents', {
        ...newParent,
        studentId: newParent.studentId || undefined,
        email: newParent.email || undefined,
        nationalCode: newParent.nationalCode || undefined,
      });
      toast.success('حساب کاربری والد با موفقیت ایجاد شد');
      setIsCreateModalOpen(false);
      setNewParent({
        username: '',
        password: '',
        firstName: '',
        lastName: '',
        phone: '',
        email: '',
        nationalCode: '',
        studentId: '',
        relationship: 'FATHER',
        isPrimary: true,
      });
      fetchParents();
    } catch (err: any) {
      toast.error(err.message || 'خطا در ایجاد حساب والد');
    }
  };

  const handleLinkStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParentForLink) return;
    try {
      await api.post(`/parents/${selectedParentForLink.id}/link`, linkData);
      toast.success('دانش‌آموز با موفقیت به والد متصل شد');
      setIsLinkModalOpen(false);
      setSelectedParentForLink(null);
      setLinkData({ studentId: '', relationship: 'FATHER', isPrimary: false });
      fetchParents();
    } catch (err: any) {
      toast.error(err.message || 'خطا در اتصال دانش‌آموز به والد');
    }
  };

  const handleUnlink = (parentId: string, studentId: string, studentName: string) => {
    setConfirmConfig({
      isOpen: true,
      title: 'لغو اتصال دانش‌آموز',
      message: `آیا از لغو اتصال دانش‌آموز «${studentName}» از این حساب کاربری اطمینان دارید؟`,
      onConfirm: async () => {
        try {
          await api.delete(`/parents/${parentId}/link/${studentId}`);
          toast.success('ارتباط دانش‌آموز با والد با موفقیت لغو شد');
          fetchParents();
        } catch (err: any) {
          toast.error(err.message || 'خطا در لغو ارتباط والد و دانش‌آموز');
        }
      },
    });
  };

  const handleToggleStatus = async (parentId: string, currentStatus: boolean) => {
    try {
      await api.patch(`/parents/${parentId}/status`, { isActive: !currentStatus });
      toast.success(`وضعیت والد به ${!currentStatus ? 'فعال' : 'غیرفعال'} تغییر یافت`);
      setParents((prev) =>
        prev.map((p) => (p.id === parentId ? { ...p, user: { ...p.user, isActive: !currentStatus } } : p))
      );
    } catch (err: any) {
      toast.error(err.message || 'خطا در تغییر وضعیت حساب کاربری');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-600" />
            <h3 className="font-bold text-slate-800 text-base">مدیریت اولیا و ارتباط خانواده و مدرسه</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            ایجاد حساب کاربری اولیا، اتصال رسمی به دانش‌آموزان و مدیریت دسترسی‌های پرتال خانواده
          </p>
        </div>

        <div className="flex items-center gap-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
            <input
              type="text"
              placeholder="جستجوی نام، کدملی، شماره تلفن..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs w-56 sm:w-64 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </form>

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition shadow-xs shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>ثبت والد جدید</span>
          </button>
        </div>
      </div>

      {/* Parents List */}
      {loading ? (
        <DashboardSkeleton />
      ) : parents.length === 0 ? (
        <EmptyState
          icon={<Users className="w-10 h-10 text-slate-400" />}
          title="هیچ حسابی برای اولیا یافت نشد"
          description="با کلیک بر روی «ثبت والد جدید»، می‌توانید اولین حساب کاربری اولیا را ایجاد نمایید."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs min-w-[640px]">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="p-3.5 pr-4">نام و نام خانوادگی</th>
                  <th className="p-3.5">نام کاربری</th>
                  <th className="p-3.5">شماره تماس</th>
                  <th className="p-3.5">دانش‌آموزان منتسب</th>
                  <th className="p-3.5">وضعیت حساب</th>
                  <th className="p-3.5 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parents.map((p) => {
                  const isActive = p.user?.isActive ?? true;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      <td className="p-3.5 pr-4">
                        <div className="font-bold text-slate-800">
                          {p.user?.firstName} {p.user?.lastName}
                        </div>
                        {p.user?.nationalCode && (
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            کدملی: {p.user.nationalCode}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">{p.user?.username}</td>
                      <td className="p-3.5 font-mono text-slate-600 dir-ltr text-right">
                        {p.phone || p.user?.phone || '—'}
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1.5 items-center">
                          {p.children && p.children.length > 0 ? (
                            p.children.map((c: any) => (
                              <span
                                key={c.studentId}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-brand-50 border border-brand-200/60 rounded-lg text-brand-900 text-[11px] font-medium"
                              >
                                <GraduationCap className="w-3 h-3 text-brand-600" />
                                <span>{c.fullName}</span>
                                <span className="text-slate-400">({translateRelationship(c.relationship)})</span>
                                {c.isPrimary && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-brand-600" title="سرپرست اصلی" />
                                )}
                                <button
                                  onClick={() => handleUnlink(p.id, c.studentId, c.fullName)}
                                  className="text-slate-400 hover:text-rose-600 mr-1 p-0.5 transition"
                                  title="لغو اتصال این دانش‌آموز"
                                >
                                  ×
                                </button>
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-400 text-[11px]">بدون دانش‌آموز منتسب</span>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {isActive ? 'فعال' : 'غیرفعال'}
                        </span>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedParentForLink(p);
                              setIsLinkModalOpen(true);
                            }}
                            className="p-1.5 text-brand-600 hover:bg-brand-50 rounded-lg transition"
                            title="اتصال به دانش‌آموز جدید"
                          >
                            <Link className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleToggleStatus(p.id, isActive)}
                            className={`p-1.5 rounded-lg transition ${
                              isActive
                                ? 'text-slate-400 hover:text-rose-600 hover:bg-rose-50'
                                : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={isActive ? 'غیرفعال کردن حساب' : 'فعال کردن حساب'}
                          >
                            {isActive ? (
                              <ToggleRight className="w-5 h-5 text-emerald-600" />
                            ) : (
                              <ToggleLeft className="w-5 h-5 text-slate-400" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Create Parent */}
      <Modal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="ثبت حساب کاربری جدید والد">
        <form onSubmit={handleCreateParent} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">نام *</label>
              <input
                type="text"
                required
                value={newParent.firstName}
                onChange={(e) => setNewParent({ ...newParent, firstName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">نام خانوادگی *</label>
              <input
                type="text"
                required
                value={newParent.lastName}
                onChange={(e) => setNewParent({ ...newParent, lastName: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">نام کاربری *</label>
              <input
                type="text"
                required
                value={newParent.username}
                onChange={(e) => setNewParent({ ...newParent, username: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">کلمه عبور *</label>
              <input
                type="password"
                required
                value={newParent.password}
                onChange={(e) => setNewParent({ ...newParent, password: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">شماره تلفن همراه *</label>
              <input
                type="text"
                required
                placeholder="09123456789"
                value={newParent.phone}
                onChange={(e) => setNewParent({ ...newParent, phone: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">کد ملی</label>
              <input
                type="text"
                value={newParent.nationalCode}
                onChange={(e) => setNewParent({ ...newParent, nationalCode: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* Student Link Section */}
          <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3">
            <span className="font-bold text-slate-800 block">اتصال اولیه به دانش‌آموز (اختیاری)</span>
            <div>
              <label className="block text-slate-600 mb-1">انتخاب دانش‌آموز</label>
              <select
                value={newParent.studentId}
                onChange={(e) => setNewParent({ ...newParent, studentId: e.target.value })}
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">-- بدون انتساب اولیه (بعداً متصل شود) --</option>
                {students.map((st: any) => (
                  <option key={st.id} value={st.id}>
                    {st.user ? `${st.user.firstName} ${st.user.lastName}` : `${st.firstName} ${st.lastName}`}
                    {st.studentNumber ? ` (${st.studentNumber})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {newParent.studentId && (
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-slate-600 mb-1">نسبت خانوادگی</label>
                  <select
                    value={newParent.relationship}
                    onChange={(e) => setNewParent({ ...newParent, relationship: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
                  >
                    <option value="FATHER">پدر</option>
                    <option value="MOTHER">مادر</option>
                    <option value="GUARDIAN">سرپرست قانونی</option>
                    <option value="OTHER">سایر</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    id="isPrimaryCreate"
                    checked={newParent.isPrimary}
                    onChange={(e) => setNewParent({ ...newParent, isPrimary: e.target.checked })}
                    className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500"
                  />
                  <label htmlFor="isPrimaryCreate" className="text-slate-700 font-medium cursor-pointer">
                    سرپرست اصلی ارتباطات
                  </label>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl font-medium transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold transition shadow-xs"
            >
              ایجاد حساب والد
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Link Student to Parent */}
      <Modal
        isOpen={isLinkModalOpen}
        onClose={() => setIsLinkModalOpen(false)}
        title={
          selectedParentForLink
            ? `اتصال دانش‌آموز به «${selectedParentForLink.user?.firstName} ${selectedParentForLink.user?.lastName}»`
            : 'اتصال دانش‌آموز'
        }
      >
        <form onSubmit={handleLinkStudent} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">انتخاب دانش‌آموز *</label>
            <select
              required
              value={linkData.studentId}
              onChange={(e) => setLinkData({ ...linkData, studentId: e.target.value })}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">-- دانش‌آموز مورد نظر را انتخاب کنید --</option>
              {students.map((st: any) => (
                <option key={st.id} value={st.id}>
                  {st.user ? `${st.user.firstName} ${st.user.lastName}` : `${st.firstName} ${st.lastName}`}
                  {st.studentNumber ? ` (${st.studentNumber})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">نسبت با دانش‌آموز</label>
              <select
                value={linkData.relationship}
                onChange={(e) => setLinkData({ ...linkData, relationship: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="FATHER">پدر</option>
                <option value="MOTHER">مادر</option>
                <option value="GUARDIAN">سرپرست قانونی</option>
                <option value="OTHER">سایر</option>
              </select>
            </div>

            <div className="flex items-center gap-2 pt-5">
              <input
                type="checkbox"
                id="isPrimaryLink"
                checked={linkData.isPrimary}
                onChange={(e) => setLinkData({ ...linkData, isPrimary: e.target.checked })}
                className="w-4 h-4 rounded text-brand-600 focus:ring-brand-500"
              />
              <label htmlFor="isPrimaryLink" className="text-slate-700 font-medium cursor-pointer">
                سرپرست اصلی تماس
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsLinkModalOpen(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl font-medium transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-bold transition shadow-xs"
            >
              ثبت اتصال
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmConfig.isOpen}
        title={confirmConfig.title}
        message={confirmConfig.message}
        onConfirm={() => {
          confirmConfig.onConfirm();
          setConfirmConfig((prev) => ({ ...prev, isOpen: false }));
        }}
        onClose={() => setConfirmConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
