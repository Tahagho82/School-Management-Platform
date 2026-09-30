'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import { useToast } from '../ui/Toast';
import {
  ChatRequest,
  ChatSessionSummary,
  ChatMessage,
  ChatTarget,
} from '../../types';
import {
  MessageSquare,
  Send,
  UserCheck,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronLeft,
  X,
  User,
  GraduationCap,
  Sparkles,
  Search,
  Check,
  CheckCheck,
  ArrowRight,
  AlertCircle,
  PlusCircle,
  ArrowLeftRight,
} from 'lucide-react';
import { translateRole, formatDate } from '../../lib/utils';

interface ChatConsultationModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultActiveSessionId?: string | null;
}

export function ChatConsultationModal({
  isOpen,
  onClose,
  defaultActiveSessionId,
}: ChatConsultationModalProps) {
  const { user, role } = useAuth();
  const { success, error } = useToast();

  const isStaff = role === 'COUNSELOR' || role === 'TEACHER';
  const isStudentOrParent = role === 'STUDENT' || role === 'PARENT';

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [activeTab, setActiveTab] = useState<'sessions' | 'requests' | 'new'>(
    isStudentOrParent ? 'sessions' : 'requests'
  );

  // Sidebar dock position: 'left' or 'right'
  const [dockSide, setDockSide] = useState<'left' | 'right'>('left');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('dana_chat_dock_side');
      if (saved === 'left' || saved === 'right') {
        setDockSide(saved);
      }
    }
  }, []);

  const toggleDockSide = () => {
    const next = dockSide === 'left' ? 'right' : 'left';
    setDockSide(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('dana_chat_dock_side', next);
    }
  };

  // Sessions and Active Chat Room
  const [sessions, setSessions] = useState<ChatSessionSummary[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(defaultActiveSessionId || null);
  const [activeSessionMessages, setActiveSessionMessages] = useState<ChatMessage[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  // Requests
  const [requests, setRequests] = useState<ChatRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [respondingRequestId, setRespondingRequestId] = useState<string | null>(null);

  // New Request Form
  const [targets, setTargets] = useState<ChatTarget[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState('');
  const [requestSubject, setRequestSubject] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeSessionId) {
      scrollToBottom();
    }
  }, [activeSessionMessages, activeSessionId]);

  // Lock body scroll and handle Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Fetch initial data on open
  useEffect(() => {
    if (!isOpen) return;
    loadSessions();
    loadRequests();
    if (isStudentOrParent) {
      loadTargets();
    }
    if (defaultActiveSessionId) {
      setActiveSessionId(defaultActiveSessionId);
      setActiveTab('sessions');
    }
  }, [isOpen, defaultActiveSessionId]);

  // Polling for active session messages
  useEffect(() => {
    if (!isOpen || !activeSessionId) return;

    loadSessionMessages(activeSessionId);
    const interval = setInterval(() => {
      loadSessionMessages(activeSessionId, false);
    }, 3500);

    return () => clearInterval(interval);
  }, [isOpen, activeSessionId]);

  // Polling for requests and sessions count
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      loadRequests(false);
      loadSessions(false);
    }, 10000);

    return () => clearInterval(interval);
  }, [isOpen]);

  const loadTargets = async () => {
    try {
      const res: any = await api.get('/chat/targets');
      const list = Array.isArray(res) ? res : res.data || [];
      setTargets(list);
      if (list.length > 0 && !selectedTargetId) {
        setSelectedTargetId(list[0].id);
      }
    } catch (err) {
      console.error('Failed to load chat targets', err);
    }
  };

  const loadSessions = async (showLoading = true) => {
    try {
      const res: any = await api.get('/chat/sessions');
      const list = Array.isArray(res) ? res : res.data || [];
      setSessions(list);
    } catch (err) {
      console.error('Failed to load chat sessions', err);
    }
  };

  const loadRequests = async (showLoading = true) => {
    if (showLoading) setLoadingRequests(true);
    try {
      const res: any = await api.get('/chat/requests');
      const list = Array.isArray(res) ? res : res.data || [];
      setRequests(list);
    } catch (err) {
      console.error('Failed to load chat requests', err);
    } finally {
      if (showLoading) setLoadingRequests(false);
    }
  };

  const loadSessionMessages = async (sessionId: string, showIndicator = true) => {
    try {
      const res: any = await api.get(`/chat/sessions/${sessionId}/messages`);
      const list = Array.isArray(res) ? res : res.data || [];
      setActiveSessionMessages(list);
    } catch (err) {
      console.error('Failed to load session messages', err);
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!activeSessionId || !messageInput.trim() || sendingMessage) return;

    const content = messageInput.trim();
    setMessageInput('');
    setSendingMessage(true);

    // Optimistic message
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg: ChatMessage = {
      id: tempId,
      sessionId: activeSessionId,
      senderId: user?.id || '',
      content,
      isRead: false,
      createdAt: new Date().toISOString(),
      sender: {
        id: user?.id || '',
        firstName: user?.firstName || '',
        lastName: user?.lastName || '',
        role: role as any,
      },
    };
    setActiveSessionMessages((prev) => [...prev, optimisticMsg]);

    try {
      const res: any = await api.post(`/chat/sessions/${activeSessionId}/messages`, {
        content,
      });
      // Replace optimistic message
      setActiveSessionMessages((prev) =>
        prev.map((m) => (m.id === tempId ? res : m))
      );
      loadSessions(false);
    } catch (err: any) {
      error(err.message || 'خطا در ارسال پیام');
      // Rollback
      setActiveSessionMessages((prev) => prev.filter((m) => m.id !== tempId));
    } finally {
      setSendingMessage(false);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTargetId || !requestSubject.trim()) {
      error('لطفاً مخاطب و موضوع گفتگو را وارد کنید');
      return;
    }

    setSubmittingRequest(true);
    try {
      await api.post('/chat/requests', {
        receiverId: selectedTargetId,
        subject: requestSubject.trim(),
        message: requestMessage.trim() || undefined,
      });
      success('درخواست گفتگوی شما با موفقیت ارسال شد و پس از تایید مخاطب، گفتگو آغاز خواهد شد.');
      setRequestSubject('');
      setRequestMessage('');
      setActiveTab('requests');
      loadRequests();
    } catch (err: any) {
      error(err.message || 'خطا در ثبت درخواست گفتگو');
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleRespondRequest = async (
    requestId: string,
    status: 'ACCEPTED' | 'REJECTED',
    note?: string
  ) => {
    setRespondingRequestId(requestId);
    try {
      const res: any = await api.patch(`/chat/requests/${requestId}/respond`, {
        status,
        responseNote: note,
      });

      if (status === 'ACCEPTED') {
        success('درخواست گفتگو پذیرفته شد و اتاق گفتگوی مستقیم فعال گردید.');
        await loadSessions(false);
        await loadRequests(false);
        if (res?.session?.id) {
          setActiveSessionId(res.session.id);
          setActiveTab('sessions');
        }
      } else {
        success('درخواست گفتگو رد شد.');
        loadRequests();
      }
    } catch (err: any) {
      error(err.message || 'خطا در پاسخ به درخواست');
    } finally {
      setRespondingRequestId(null);
    }
  };

  const currentSession = sessions.find((s) => s.id === activeSessionId);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-[99999] overflow-hidden" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity cursor-pointer animate-fade-in z-[99999]"
        aria-hidden="true"
      />

      {/* Slide-over Sidebar Drawer */}
      <aside
        className={`fixed inset-y-0 ${
          dockSide === 'left' ? 'left-0 border-r shadow-2xl' : 'right-0 border-l shadow-2xl'
        } w-full sm:w-[480px] md:w-[540px] lg:w-[600px] max-w-full bg-white flex flex-col h-screen h-[100dvh] z-[100000] border-slate-200 overflow-hidden transition-all duration-300`}
      >
        {/* Header Bar */}
        <div className="px-4 py-3.5 border-b border-slate-200/80 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center text-brand-300 font-bold border border-white/20 shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-white truncate">سامانه گفتگوی مستقیم</h3>
                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shrink-0">
                  چت رسمی
                </span>
              </div>
              <p className="text-[10px] text-indigo-200/80 truncate mt-0.5">
                مشاوره و ارتباط مستقیم میان دانش‌آموز، اولیا، مشاور و دبیران
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={toggleDockSide}
              className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer text-xs flex items-center gap-1"
              title={dockSide === 'left' ? 'انتقال سایدبار به سمت راست' : 'انتقال سایدبار به سمت چپ'}
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span className="text-[10px] hidden sm:inline">{dockSide === 'left' ? 'انتقال به راست' : 'انتقال به چپ'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
              title="بستن سایدبار"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Workspace Body */}
        <div className="flex flex-1 min-h-0 h-full overflow-hidden w-full">
          {/* Active Chat Room View */}
          {activeSessionId && currentSession ? (
            <div className="flex-1 flex flex-col bg-slate-50 min-w-0 min-h-0 h-full overflow-hidden w-full">
              {/* Chat Room Top Ribbon */}
              <div className="p-3 sm:p-3.5 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shadow-xs shrink-0 w-full">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveSessionId(null)}
                    className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition cursor-pointer shrink-0"
                    title="بازگشت به لیست گفتگوها"
                  >
                    <ArrowRight className="w-5 h-5" />
                  </button>
                  <div className="w-9 h-9 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 font-bold shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-xs truncate">
                        {currentSession.otherParticipant.firstName}{' '}
                        {currentSession.otherParticipant.lastName}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md font-medium shrink-0">
                        {translateRole(currentSession.otherParticipant.role)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      موضوع گفتگو: {currentSession.title}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-[11px] text-emerald-700 font-medium hidden sm:inline">اتاق گفتگوی فعال</span>
                </div>
              </div>

              {/* Messages Scroll Area */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 p-3 sm:p-4 space-y-3 w-full">
                {activeSessionMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                    <MessageSquare className="w-12 h-12 text-slate-300 mb-2" />
                    <p className="font-bold text-xs text-slate-600">هنوز پیامی در این گفتگو ارسال نشده است</p>
                    <p className="text-[11px] text-slate-400 mt-1">اولین پیام را بنویسید و ارسال کنید.</p>
                  </div>
                ) : (
                  activeSessionMessages.map((msg) => {
                    const isMe = msg.senderId === user?.id;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMe ? 'items-start' : 'items-end'}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-2.5 text-xs shadow-xs leading-relaxed break-words [overflow-wrap:anywhere] ${
                            isMe
                              ? 'bg-brand-600 text-white rounded-tr-none'
                              : 'bg-white border border-slate-200/80 text-slate-800 rounded-tl-none'
                          }`}
                        >
                          {!isMe && (
                            <div className="text-[10px] font-bold text-brand-600 mb-1">
                              {msg.sender?.firstName} {msg.sender?.lastName}
                            </div>
                          )}
                          <p className="whitespace-pre-wrap select-text break-words [overflow-wrap:anywhere]">{msg.content}</p>
                          <div
                            className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${
                              isMe ? 'text-indigo-200' : 'text-slate-400'
                            }`}
                          >
                            <span>
                              {new Date(msg.createdAt).toLocaleTimeString('fa-IR', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {isMe && (
                              <span>
                                {msg.isRead ? (
                                  <CheckCheck className="w-3.5 h-3.5 text-cyan-300" />
                                ) : (
                                  <Check className="w-3.5 h-3.5 opacity-70" />
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Bar */}
              <form
                onSubmit={handleSendMessage}
                className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0 w-full"
              >
                <input
                  type="text"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  placeholder="پیام خود را بنویسید... (Enter برای ارسال)"
                  disabled={sendingMessage}
                  className="flex-1 min-w-0 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
                <button
                  type="submit"
                  disabled={!messageInput.trim() || sendingMessage}
                  className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>ارسال</span>
                </button>
              </form>
            </div>
          ) : (
            // Tabs View (Sessions / Requests / New Request)
            <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full overflow-hidden w-full bg-slate-50/50">
              {/* Sub-tabs Header */}
              <div className="p-3 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 w-full overflow-x-auto">
                <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setActiveTab('sessions')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                      activeTab === 'sessions'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>گفتگوهای من</span>
                    {sessions.length > 0 && (
                      <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 text-[10px] flex items-center justify-center font-bold">
                        {sessions.length}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('requests')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                      activeTab === 'requests'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>درخواست‌های گفتگو</span>
                    {requests.filter((r) => r.status === 'PENDING').length > 0 && (
                      <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[10px] flex items-center justify-center font-bold animate-pulse">
                        {requests.filter((r) => r.status === 'PENDING').length}
                      </span>
                    )}
                  </button>

                  {isStudentOrParent && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('new')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                        activeTab === 'new'
                          ? 'bg-brand-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>ثبت درخواست جدید</span>
                    </button>
                  )}
                </div>

                {isStudentOrParent && activeTab !== 'new' && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('new')}
                    className="px-3 py-1.5 bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-brand-600" />
                    <span>درخواست گفتگو با مشاور یا دبیر</span>
                  </button>
                )}
              </div>

              {/* Tab 1: Sessions List */}
              {activeTab === 'sessions' && (
                <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 p-3 sm:p-4 space-y-3 w-full">
                  {sessions.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
                      <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
                        <MessageSquare className="w-7 h-7" />
                      </div>
                      <h4 className="font-bold text-slate-700 text-sm">هیچ گفتگوی فعالی وجود ندارد</h4>
                      <p className="text-xs text-slate-500 mt-1 max-w-sm">
                        {isStudentOrParent
                          ? 'برای آغاز گفتگو، ابتدا از دکمه «ثبت درخواست جدید» یک درخواست برای مشاور یا دبیر خود ارسال کنید.'
                          : 'هنگامی که یک درخواست گفتگو را تایید نمایید، اتاق گفتگوی مستقیم در این بخش نمایش داده خواهد شد.'}
                      </p>
                    </div>
                  ) : (
                    sessions.map((sess) => (
                      <div
                        key={sess.id}
                        onClick={() => setActiveSessionId(sess.id)}
                        className="p-3.5 sm:p-4 bg-white hover:bg-slate-50/90 border border-slate-200/80 rounded-2xl shadow-xs transition flex items-center justify-between gap-4 cursor-pointer group"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 font-bold shrink-0 group-hover:scale-105 transition">
                            <User className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 text-xs truncate">
                                {sess.otherParticipant.firstName} {sess.otherParticipant.lastName}
                              </span>
                              <span className="text-[10px] px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full font-medium shrink-0">
                                {translateRole(sess.otherParticipant.role)}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-slate-700 mt-0.5 truncate">
                              {sess.title}
                            </div>
                            {sess.lastMessage && (
                              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                {sess.lastMessage.content}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="text-[10px] text-slate-400">
                            {formatDate(sess.lastMessageAt)}
                          </span>
                          <span className="px-2.5 py-1 bg-brand-600 text-white text-[11px] font-bold rounded-lg group-hover:bg-brand-700 transition">
                            ورود به چت ←
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Tab 2: Requests List */}
              {activeTab === 'requests' && (
                <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 p-3 sm:p-4 space-y-3 w-full">
                  {loadingRequests ? (
                    <div className="h-full flex items-center justify-center text-xs text-slate-500">
                      در حال بارگذاری درخواست‌ها...
                    </div>
                  ) : requests.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
                      <Clock className="w-12 h-12 text-slate-300 mb-2" />
                      <h4 className="font-bold text-slate-700 text-sm">هیچ درخواستی ثبت نشده است</h4>
                      <p className="text-xs text-slate-500 mt-1">
                        {isStaff
                          ? 'در حال حاضر درخواست گفتگوی جدیدی از طرف دانش‌آموزان یا اولیا برای شما ارسال نشده است.'
                          : 'شما تاکنون درخواست گفتگویی ثبت نکرده‌اید.'}
                      </p>
                    </div>
                  ) : (
                    requests.map((req) => {
                      const isPending = req.status === 'PENDING';
                      const isAccepted = req.status === 'ACCEPTED';
                      const isRejected = req.status === 'REJECTED';

                      return (
                        <div
                          key={req.id}
                          className="p-4 bg-white border border-slate-200/80 rounded-2xl shadow-xs space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold shrink-0">
                                {isStaff ? <GraduationCap className="w-4 h-4" /> : <User className="w-4 h-4" />}
                              </div>
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 text-xs block truncate">
                                  {isStaff
                                    ? `درخواست از: ${req.sender?.firstName} ${req.sender?.lastName} (${translateRole(req.sender?.role)})`
                                    : `درخواست به: ${req.receiver?.firstName} ${req.receiver?.lastName} (${translateRole(req.receiver?.role)})`}
                                </span>
                                <div className="text-[10px] text-slate-400">
                                  ثبت در: {formatDate(req.createdAt)}
                                </div>
                              </div>
                            </div>

                            {/* Status Badge */}
                            <div className="shrink-0">
                              {isPending && (
                                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  ⏳ در انتظار بررسی و پاسخ
                                </span>
                              )}
                              {isAccepted && (
                                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  ✓ پذیرفته‌شده
                                </span>
                              )}
                              {isRejected && (
                                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  ✕ رد شده
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 text-xs">
                            <div className="font-bold text-slate-800 mb-1 break-words">
                              موضوع: {req.subject}
                            </div>
                            {req.message && (
                              <p className="text-slate-600 text-[11px] leading-relaxed break-words [overflow-wrap:anywhere]">
                                {req.message}
                              </p>
                            )}
                            {req.responseNote && (
                              <div className="mt-2 pt-2 border-t border-slate-200/60 text-slate-600 text-[11px] break-words">
                                <span className="font-bold text-slate-700">توضیح پاسخ: </span>
                                {req.responseNote}
                              </div>
                            )}
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center justify-end gap-2 pt-1 flex-wrap">
                            {isStaff && isPending && (
                              <>
                                <button
                                  type="button"
                                  disabled={respondingRequestId === req.id}
                                  onClick={() => handleRespondRequest(req.id, 'REJECTED')}
                                  className="px-3.5 py-1.5 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-bold transition cursor-pointer shrink-0"
                                >
                                  رد درخواست
                                </button>
                                <button
                                  type="button"
                                  disabled={respondingRequestId === req.id}
                                  onClick={() => handleRespondRequest(req.id, 'ACCEPTED')}
                                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs flex items-center gap-1.5 shrink-0"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>قبول و بازگشایی چت</span>
                                </button>
                              </>
                            )}

                            {isAccepted && req.chatSession?.id && (
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveSessionId(req.chatSession!.id);
                                  setActiveTab('sessions');
                                }}
                                className="px-4 py-1.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs flex items-center gap-1.5 shrink-0"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>ورود به اتاق گفتگو</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Tab 3: New Chat Request Form */}
              {activeTab === 'new' && isStudentOrParent && (
                <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 p-4 sm:p-5 w-full">
                  <div className="max-w-xl mx-auto bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                    <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-100">
                      <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold">
                        <Sparkles className="w-5 h-5 text-brand-600" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">ارسال درخواست گفتگوی جدید</h4>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          پس از ارسال، اعلان برای مشاور یا دبیر ارسال شده و پس از تایید، چت مستقیم فعال می‌شود.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleCreateRequest} className="space-y-4 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          انتخاب مشاور تحصیلی یا دبیر مربوطه
                        </label>
                        <select
                          value={selectedTargetId}
                          onChange={(e) => setSelectedTargetId(e.target.value)}
                          required
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
                        >
                          {targets.length === 0 ? (
                            <option value="">در حال بارگذاری لیست اساتید و مشاوران...</option>
                          ) : (
                            targets.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.role === 'COUNSELOR' ? '⭐ مشاور تحصیلی: ' : '📘 دبیر: '}
                                {t.fullName} ({t.specialization})
                              </option>
                            ))
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">موضوع گفتگو</label>
                        <input
                          type="text"
                          required
                          value={requestSubject}
                          onChange={(e) => setRequestSubject(e.target.value)}
                          placeholder="مثال: مشاوره افت تراز در آزمون آزمایشی / رفع اشکال درس ریاضی"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1">
                          توضیحات اولیه یا پیام آغازین (اختیاری)
                        </label>
                        <textarea
                          rows={4}
                          value={requestMessage}
                          onChange={(e) => setRequestMessage(e.target.value)}
                          placeholder="لطفاً شرح مختصری از درخواست، پرسش یا نکته مورد نظر خود را بنویسید..."
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-brand-500"
                        />
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setActiveTab('requests')}
                          className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-medium hover:bg-slate-50 transition cursor-pointer"
                        >
                          انصراف
                        </button>
                        <button
                          type="submit"
                          disabled={submittingRequest}
                          className="px-5 py-2 bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white rounded-xl font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{submittingRequest ? 'در حال ارسال...' : 'ارسال درخواست به مخاطب'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>,
    document.body
  );
}
