import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import {
  OwnerOverviewData,
  OwnerUserMetric,
  OwnerPageMetric,
  UserPlan,
  UserAccountStatus,
} from '../../types';
import {
  ShieldAlert,
  ShieldCheck,
  Users,
  Key,
  Zap,
  FileText,
  Terminal,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Eye,
  X,
  Ban,
  Check,
  TrendingUp,
  Layers,
  Clock,
  Activity,
} from 'lucide-react';

interface InspectedUserDetails {
  user: {
    uid: string;
    email: string;
    displayName: string;
    restaurantName: string;
    plan: UserPlan;
    status: UserAccountStatus;
    aiQuotaMonthly: number;
    role: string;
    isAdmin: boolean;
    createdAt: string;
    lastActiveAt: string;
  };
  pages: Array<{
    id: number;
    platform: string;
    pageId: string;
    pageName: string;
    category?: string;
    tokenStatus: string;
    tokenExpiresAt?: string | null;
    lastCheckedAt?: string | null;
    followersCount: number;
    tokenMasked: string;
  }>;
  posts: Array<{
    id: number;
    platform: string;
    title: string;
    status: string;
    createdAt: string;
  }>;
  aiUsage: Array<{
    id: number;
    feature: string;
    model: string;
    creditsUsed: number;
    tokensEstimated: number;
    createdAt: string;
  }>;
  auditLogs: Array<{
    id: number;
    action: string;
    details?: string | null;
    createdAt: string;
  }>;
}

const PLAN_QUOTA_DEFAULTS: Record<UserPlan, number> = {
  starter: 50,
  pro: 500,
  enterprise: 5000,
};

function formatDateTime(val?: string | null): string {
  if (!val) return 'غير محدد';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getInitials(name?: string, email?: string): string {
  const source = (name || email || 'Z').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export const AdminPanelView: React.FC = () => {
  const { user, addToast } = useApp();

  const isOwner = Boolean(
    user?.isAdmin || user?.email?.toLowerCase() === 'karim.omar.dev@gmail.com'
  );

  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'tokens' | 'logs'>('overview');
  const [overview, setOverview] = useState<OwnerOverviewData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState<'all' | UserPlan>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | UserAccountStatus>('all');
  const [tokenStatusFilter, setTokenStatusFilter] = useState<'all' | 'valid' | 'expiring_soon' | 'expired'>('all');

  // Row & Inspection states
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [checkingPageId, setCheckingPageId] = useState<number | null>(null);
  const [inspectedUser, setInspectedUser] = useState<InspectedUserDetails | null>(null);
  const [isInspectLoading, setIsInspectLoading] = useState(false);

  const fetchOverview = useCallback(async () => {
    if (!user?.id || !isOwner) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/owner/overview', {
        headers: {
          'x-user-uid': user.id,
        },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر تحميل بيانات لوحة المالك من الخادم.');
      }
      setOverview({
        summary: data.summary,
        users: data.users || [],
        topConsumers: data.topConsumers || [],
        pages: data.pages || [],
        auditLogs: data.auditLogs || [],
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'تعذر الاتصال بخدمة لوحة المالك.');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, isOwner]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  const handleUpdateUserControls = async (
    targetUser: OwnerUserMetric,
    updates: { plan?: UserPlan; status?: UserAccountStatus; isAdmin?: boolean; aiQuotaMonthly?: number }
  ) => {
    if (!user?.id) return;
    setUpdatingUid(targetUser.uid);
    try {
      const res = await fetch(`/api/owner/users/${encodeURIComponent(targetUser.uid)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-user-uid': user.id,
        },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'فشل تحديث بيانات الحساب.');
      }

      addToast({
        type: 'success',
        title: 'تم تحديث الحساب بنجاح',
        message: `تم تطبيق التعديل على حساب ${targetUser.displayName || targetUser.email}.`,
      });
      await fetchOverview();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'خطأ في تحديث الحساب',
        message: err.message,
      });
    } finally {
      setUpdatingUid(null);
    }
  };

  const handleInspectUser = async (uid: string) => {
    if (!user?.id) return;
    setIsInspectLoading(true);
    try {
      const res = await fetch(`/api/owner/users/${encodeURIComponent(uid)}`, {
        headers: {
          'x-user-uid': user.id,
        },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'تعذر جلب تفاصيل المستخدم.');
      }
      setInspectedUser({
        user: data.user,
        pages: data.pages || [],
        posts: data.posts || [],
        aiUsage: data.aiUsage || [],
        auditLogs: data.auditLogs || [],
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'خطأ في عرض التفاصيل',
        message: err.message,
      });
    } finally {
      setIsInspectLoading(false);
    }
  };

  const handleCheckPageToken = async (page: OwnerPageMetric) => {
    if (!user?.id) return;
    setCheckingPageId(page.id);
    try {
      const res = await fetch(`/api/owner/pages/${page.id}/check-token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-uid': user.id,
        },
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'فشل فحص صلاحية التوكن.');
      }

      addToast({
        type: data.status === 'expired' ? 'warning' : 'success',
        title: `فحص توكن «${page.pageName}»`,
        message:
          data.status === 'valid'
            ? 'التوكن صالح ويعمل بصورة طبيعية.'
            : data.status === 'expiring_soon'
            ? 'التوكن قارب على الانتهاء ويُنصح بتجديده قريباً.'
            : data.message || 'التوكن منتهي أو مرفوض من المنصة.',
      });
      await fetchOverview();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'تعذر فحص التوكن',
        message: err.message,
      });
    } finally {
      setCheckingPageId(null);
    }
  };

  if (!isOwner) {
    return (
      <div className="max-w-xl mx-auto my-12 p-8 rounded-3xl bg-white dark:bg-[#16161A] border border-red-500/30 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-500 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-black">صلاحيات المالك مطلوبة</h2>
        <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95] leading-relaxed">
          هذه المنطقة مخصصة لمالك منصة Zayra Studio فقط لمتابعة الحسابات والاستهلاك وصحة التوكنات.
        </p>
      </div>
    );
  }

  const users = overview?.users || [];
  const topConsumers = overview?.topConsumers || [];
  const pages = overview?.pages || [];
  const auditLogs = overview?.auditLogs || [];
  const summary = overview?.summary;

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.displayName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.restaurantName?.toLowerCase().includes(q);
    const matchesPlan = planFilter === 'all' || u.plan === planFilter;
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    return matchesSearch && matchesPlan && matchesStatus;
  });

  const filteredPages = pages.filter((p) => {
    if (tokenStatusFilter === 'all') return true;
    return p.tokenStatus === tokenStatusFilter;
  });

  const renderTokenBadge = (status: string) => {
    if (status === 'valid') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>صالح</span>
        </span>
      );
    }
    if (status === 'expiring_soon') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/12 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-[11px] font-bold whitespace-nowrap">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>ينتهي قريباً</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/12 border border-red-500/30 text-red-600 dark:text-red-400 text-[11px] font-bold whitespace-nowrap">
        <XCircle className="w-3.5 h-3.5 shrink-0" />
        <span>منتهي / مرفوض</span>
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-16 text-right">
      {/* Header Banner */}
      <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87D55]">
            <ShieldCheck className="w-4 h-4" />
            <span>ZAYRA STUDIO · OWNER CONTROL CONSOLE</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            لوحة تحكم المالك ومتابعة الاستهلاك
          </h1>
          <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95]">
            متابعة حية لجميع العملاء المسجلين، ترتيب الأعلى استهلاكاً للذكاء الاصطناعي، فحص توكنات الصفحات، وسجل العمليات من Cloud SQL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={fetchOverview}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.09] dark:border-[#F5F2EB]/[0.1] hover:border-[#C87D55]/60 text-xs font-bold transition whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#C87D55] ${isLoading ? 'animate-spin' : ''}`} />
            <span>تحديث البيانات</span>
          </button>

          <div className="flex items-center gap-1 p-1 bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] rounded-2xl text-xs font-bold overflow-x-auto">
            {[
              { id: 'overview' as const, label: 'النظرة الشاملة والأعلى استهلاكاً' },
              { id: 'users' as const, label: `العملاء (${users.length})` },
              { id: 'tokens' as const, label: `التوكنات (${pages.length})` },
              { id: 'logs' as const, label: `السجل (${auditLogs.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl transition whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-[#C87D55] text-[#0E0E10] font-black'
                    : 'text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-2xl bg-red-500/12 border border-red-500/30 text-red-600 dark:text-red-300 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={fetchOverview}
            className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-bold whitespace-nowrap shrink-0"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {isLoading && !overview ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] p-5 flex flex-col justify-between"
            >
              <div className="h-3 w-24 bg-black/10 dark:bg-white/10 rounded" />
              <div className="h-7 w-16 bg-black/10 dark:bg-white/10 rounded" />
              <div className="h-2.5 w-28 bg-black/5 dark:bg-white/5 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* TAB 1: OVERVIEW & TOP CONSUMERS */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 5 Live KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="p-5 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#68635B] dark:text-[#A19E95]">
                    <span>العملاء المسجلون</span>
                    <Users className="w-4 h-4 text-[#C87D55]" />
                  </div>
                  <div className="font-mono-num text-2xl font-black">
                    {(summary?.totalUsers ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[11px] font-mono-num text-[#68635B] dark:text-[#A19E95]">
                    <span className="text-emerald-500 font-bold">{summary?.activeUsers ?? 0} نشط</span>
                    {' · '}
                    <span className="text-red-500">{summary?.suspendedUsers ?? 0} معلّق</span>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#68635B] dark:text-[#A19E95]">
                    <span>الصفحات المربوطة</span>
                    <Key className="w-4 h-4 text-[#C87D55]" />
                  </div>
                  <div className="font-mono-num text-2xl font-black">
                    {(summary?.totalConnectedPages ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[11px] font-mono-num text-[#68635B] dark:text-[#A19E95]">
                    <span className="text-emerald-500 font-bold">{summary?.validTokens ?? 0} صالحة</span>
                    {' · '}
                    <span className="text-amber-500">{summary?.expiringTokens ?? 0} قاربت</span>
                    {' · '}
                    <span className="text-red-500">{summary?.expiredTokens ?? 0} منتهية</span>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#68635B] dark:text-[#A19E95]">
                    <span>رصيد AI المستهلك</span>
                    <Zap className="w-4 h-4 text-[#C87D55]" />
                  </div>
                  <div className="font-mono-num text-2xl font-black text-[#C87D55]">
                    {(summary?.totalAiCredits ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[11px] font-mono-num text-[#68635B] dark:text-[#A19E95]">
                    {(summary?.totalAiCalls ?? 0).toLocaleString()} عملية توليد مسجلة
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#68635B] dark:text-[#A19E95]">
                    <span>التوكنات المعالجة</span>
                    <Activity className="w-4 h-4 text-[#C87D55]" />
                  </div>
                  <div className="font-mono-num text-2xl font-black">
                    {(summary?.totalTokens ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[11px] text-[#68635B] dark:text-[#A19E95]">
                    إجمالي المعالجة عبر Gemini
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-1.5 col-span-2 lg:col-span-1">
                  <div className="flex items-center justify-between text-xs text-[#68635B] dark:text-[#A19E95]">
                    <span>المنشورات والحملات</span>
                    <FileText className="w-4 h-4 text-[#C87D55]" />
                  </div>
                  <div className="font-mono-num text-2xl font-black">
                    {(summary?.totalPosts ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[11px] text-[#68635B] dark:text-[#A19E95]">
                    منشور ومسودة محفوظة سحابياً
                  </div>
                </div>
              </div>

              {/* Ranked Top Consumers Section */}
              <div className="p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-[#C87D55]" />
                    <h2 className="text-base font-black">ترتيب العملاء الأعلى استهلاكاً (Top Consumers)</h2>
                  </div>
                  <span className="text-xs text-[#68635B] dark:text-[#A19E95]">
                    مرتب تنازلياً حسب استهلاك رصيد الذكاء الاصطناعي والمنشورات
                  </span>
                </div>

                {topConsumers.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[#68635B] dark:text-[#A19E95]">
                    لا توجد حسابات مسجلة في قاعدة البيانات بعد.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-[#68635B] dark:text-[#A19E95]">
                          <th className="py-3 px-3">#</th>
                          <th className="py-3 px-3">العميل</th>
                          <th className="py-3 px-3">المشروع / العلامة</th>
                          <th className="py-3 px-3">الباقة</th>
                          <th className="py-3 px-3">الصفحات</th>
                          <th className="py-3 px-3">المنشورات</th>
                          <th className="py-3 px-3">استهلاك AI والحصة</th>
                          <th className="py-3 px-3 text-left">إجراءات سريعة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/[0.06] dark:divide-[#F5F2EB]/[0.06]">
                        {topConsumers.slice(0, 10).map((consumer, index) => {
                          const barColor =
                            consumer.quotaPercent >= 90
                              ? 'bg-red-500'
                              : consumer.quotaPercent >= 70
                              ? 'bg-amber-500'
                              : 'bg-[#C87D55]';

                          return (
                            <tr
                              key={consumer.uid}
                              className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition"
                            >
                              <td className="py-3.5 px-3 font-mono-num font-black text-[#C87D55]">
                                {String(index + 1).padStart(2, '0')}
                              </td>
                              <td className="py-3.5 px-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-xl bg-[#C87D55]/15 border border-[#C87D55]/30 text-[#C87D55] font-mono-num font-black text-[11px] flex items-center justify-center shrink-0">
                                    {getInitials(consumer.displayName, consumer.email)}
                                  </div>
                                  <div>
                                    <div className="font-bold">{consumer.displayName}</div>
                                    <div className="text-[11px] font-mono-num text-[#68635B] dark:text-[#A19E95]">
                                      {consumer.email}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-3 font-semibold">
                                {consumer.restaurantName || 'علامة تجارية'}
                              </td>
                              <td className="py-3.5 px-3 uppercase font-mono-num font-bold text-[#C87D55]">
                                {consumer.plan}
                              </td>
                              <td className="py-3.5 px-3 font-mono-num font-bold">
                                {consumer.pagesCount}
                              </td>
                              <td className="py-3.5 px-3 font-mono-num font-bold">
                                {consumer.postsCount}
                              </td>
                              <td className="py-3.5 px-3 min-w-[180px]">
                                <div className="flex items-center justify-between text-[11px] font-mono-num mb-1">
                                  <span className="font-bold">
                                    {consumer.totalAiCredits} / {consumer.aiQuotaMonthly}
                                  </span>
                                  <span className="text-[#68635B] dark:text-[#A19E95]">
                                    {consumer.quotaPercent}%
                                  </span>
                                </div>
                                <div className="h-1.5 w-full rounded bg-black/[0.08] dark:bg-white/[0.08] overflow-hidden">
                                  <div
                                    className={`h-full ${barColor} transition-all`}
                                    style={{ width: `${Math.min(100, consumer.quotaPercent)}%` }}
                                  />
                                </div>
                              </td>
                              <td className="py-3.5 px-3 text-left">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleInspectUser(consumer.uid)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.1] hover:border-[#C87D55]/60 text-[11px] font-bold transition whitespace-nowrap"
                                  >
                                    <Eye className="w-3.5 h-3.5 text-[#C87D55]" />
                                    <span>تفاصيل</span>
                                  </button>
                                  {consumer.plan !== 'enterprise' && (
                                    <button
                                      type="button"
                                      disabled={updatingUid === consumer.uid}
                                      onClick={() => {
                                        const nextPlan: UserPlan = consumer.plan === 'starter' ? 'pro' : 'enterprise';
                                        handleUpdateUserControls(consumer, {
                                          plan: nextPlan,
                                          aiQuotaMonthly: PLAN_QUOTA_DEFAULTS[nextPlan],
                                        });
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-[11px] font-extrabold transition whitespace-nowrap disabled:opacity-50"
                                    >
                                      ترقية
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: USERS MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-5">
              {/* Filter Bar */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4 h-4 text-[#68635B] dark:text-[#A19E95] absolute right-3.5 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="بحث بالاسم، البريد الإلكتروني، أو اسم المشروع / العلامة..."
                    className="w-full pr-10 pl-3.5 py-2 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={planFilter}
                    onChange={(e) => setPlanFilter(e.target.value as any)}
                    className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] font-bold focus:outline-none focus:border-[#C87D55]"
                  >
                    <option value="all">كل الباقات</option>
                    <option value="starter">Starter (50)</option>
                    <option value="pro">Pro (500)</option>
                    <option value="enterprise">Enterprise (5000)</option>
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] font-bold focus:outline-none focus:border-[#C87D55]"
                  >
                    <option value="all">كل الحالات</option>
                    <option value="active">نشط فقط</option>
                    <option value="suspended">معلّق فقط</option>
                  </select>
                </div>
              </div>

              {/* Users Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-[#68635B] dark:text-[#A19E95]">
                      <th className="py-3 px-3">العميل</th>
                      <th className="py-3 px-3">المشروع / العلامة</th>
                      <th className="py-3 px-3">الباقة والحصة</th>
                      <th className="py-3 px-3">الصفحات</th>
                      <th className="py-3 px-3">الاستهلاك</th>
                      <th className="py-3 px-3">الحالة</th>
                      <th className="py-3 px-3 text-left">التحكم</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.06] dark:divide-[#F5F2EB]/[0.06]">
                    {filteredUsers.map((u) => {
                      const isTargetBusy = updatingUid === u.uid;
                      const isSelf = u.uid === user?.id;

                      return (
                        <tr
                          key={u.uid}
                          className="hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition"
                        >
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-xl bg-[#C87D55]/15 border border-[#C87D55]/30 text-[#C87D55] font-mono-num font-black text-[11px] flex items-center justify-center shrink-0">
                                {getInitials(u.displayName, u.email)}
                              </div>
                              <div>
                                <div className="font-bold flex items-center gap-1.5">
                                  <span>{u.displayName}</span>
                                  {u.isAdmin && (
                                    <span className="text-[10px] font-mono-num uppercase text-[#C87D55]">
                                      [OWNER]
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] font-mono-num text-[#68635B] dark:text-[#A19E95]">
                                  {u.email}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 font-semibold">{u.restaurantName || '—'}</td>
                          <td className="py-3.5 px-3">
                            <select
                              disabled={isTargetBusy}
                              value={u.plan}
                              onChange={(e) => {
                                const selectedPlan = e.target.value as UserPlan;
                                handleUpdateUserControls(u, {
                                  plan: selectedPlan,
                                  aiQuotaMonthly: PLAN_QUOTA_DEFAULTS[selectedPlan],
                                });
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] font-mono-num font-bold text-xs focus:outline-none focus:border-[#C87D55] disabled:opacity-50"
                            >
                              <option value="starter">Starter (50)</option>
                              <option value="pro">Pro (500)</option>
                              <option value="enterprise">Enterprise (5000)</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-3 font-mono-num">
                            <div className="font-bold">{u.pagesCount} صفحة</div>
                            {u.expiredPagesCount > 0 && (
                              <div className="text-[10px] text-red-500 font-bold">
                                {u.expiredPagesCount} توكن منتهي
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-3 font-mono-num">
                            <div className="font-bold">
                              {u.totalAiCredits} / {u.aiQuotaMonthly}
                            </div>
                            <div className="text-[10px] text-[#68635B] dark:text-[#A19E95]">
                              {u.postsCount} منشور · {u.aiCallsCount} طلب
                            </div>
                          </td>
                          <td className="py-3.5 px-3">
                            {u.status === 'active' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold whitespace-nowrap">
                                <Check className="w-3 h-3" />
                                <span>نشط</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-500/12 border border-red-500/30 text-red-600 dark:text-red-400 text-[11px] font-bold whitespace-nowrap">
                                <Ban className="w-3 h-3" />
                                <span>معلّق</span>
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-3 text-left">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleInspectUser(u.uid)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.1] hover:border-[#C87D55]/60 text-[11px] font-bold whitespace-nowrap"
                              >
                                <Eye className="w-3.5 h-3.5 text-[#C87D55]" />
                                <span>فحص الحساب</span>
                              </button>

                              {!isSelf && (
                                <button
                                  type="button"
                                  disabled={isTargetBusy}
                                  onClick={() =>
                                    handleUpdateUserControls(u, {
                                      status: u.status === 'active' ? 'suspended' : 'active',
                                    })
                                  }
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition whitespace-nowrap disabled:opacity-50 ${
                                    u.status === 'active'
                                      ? 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400 hover:bg-red-500/20'
                                      : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
                                  }`}
                                >
                                  {u.status === 'active' ? 'تعطيل' : 'تفعيل'}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {filteredUsers.length === 0 && (
                  <div className="py-10 text-center text-xs text-[#68635B] dark:text-[#A19E95]">
                    لا توجد حسابات مطابقة لمعايير البحث والتصفية.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: TOKENS HEALTH */}
          {activeTab === 'tokens' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-4">
                <div className="flex items-center gap-2">
                  <Key className="w-5 h-5 text-[#C87D55]" />
                  <h2 className="text-base font-black">صحة وتواريخ انتهاء توكنات الصفحات المتصلة</h2>
                </div>

                <select
                  value={tokenStatusFilter}
                  onChange={(e) => setTokenStatusFilter(e.target.value as any)}
                  className="px-3 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] text-xs font-bold focus:outline-none focus:border-[#C87D55]"
                >
                  <option value="all">كل الحالات ({pages.length})</option>
                  <option value="valid">صالح ({summary?.validTokens ?? 0})</option>
                  <option value="expiring_soon">ينتهي قريباً ({summary?.expiringTokens ?? 0})</option>
                  <option value="expired">منتهي / مرفوض ({summary?.expiredTokens ?? 0})</option>
                </select>
              </div>

              {filteredPages.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#68635B] dark:text-[#A19E95]">
                  لا توجد صفحات مربوطة في هذا التصنيف حتى الآن.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredPages.map((page) => (
                    <div
                      key={page.id}
                      className="p-5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-[11px] font-mono-num uppercase font-bold text-[#C87D55]">
                            {page.platform} · ID: {page.pageId}
                          </div>
                          <h3 className="font-bold text-sm mt-0.5">{page.pageName}</h3>
                          <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-0.5">
                            المالك: {page.ownerName} (<span className="font-mono-num">{page.ownerEmail}</span>)
                          </div>
                        </div>
                        {renderTokenBadge(page.tokenStatus)}
                      </div>

                      <div className="p-2.5 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.06] dark:border-[#F5F2EB]/[0.06] font-mono-num text-[11px] text-[#68635B] dark:text-[#A19E95] truncate">
                        {page.tokenMasked}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#68635B] dark:text-[#A19E95]">
                        <div className="flex items-center gap-1.5 font-mono-num">
                          <Clock className="w-3.5 h-3.5 text-[#C87D55]" />
                          <span>
                            انتهاء الصلاحية:{' '}
                            {page.tokenExpiresAt ? formatDateTime(page.tokenExpiresAt) : 'دائم / غير محدد'}
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={checkingPageId === page.id}
                          onClick={() => handleCheckPageToken(page)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-[11px] font-extrabold transition whitespace-nowrap shrink-0 disabled:opacity-60"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${checkingPageId === page.id ? 'animate-spin' : ''}`} />
                          <span>{checkingPageId === page.id ? 'جارٍ الفحص...' : 'فحص التوكن الآن'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: AUDIT LOGS */}
          {activeTab === 'logs' && (
            <div className="p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-4">
              <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-3">
                <div className="flex items-center gap-2">
                  <Terminal className="w-5 h-5 text-[#C87D55]" />
                  <h2 className="text-base font-black">سجل العمليات الكامل (Audit Logs)</h2>
                </div>
                <span className="font-mono-num text-xs text-[#68635B] dark:text-[#A19E95]">
                  آخر {auditLogs.length} عملية
                </span>
              </div>

              {auditLogs.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#68635B] dark:text-[#A19E95]">
                  لا توجد عمليات مسجلة في السجل حتى الآن.
                </div>
              ) : (
                <div className="space-y-2">
                  {auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num font-bold text-[#C87D55]">{log.action}</span>
                          {log.userEmail && (
                            <span className="font-mono-num text-[11px] text-[#68635B] dark:text-[#A19E95]">
                              · {log.userEmail}
                            </span>
                          )}
                        </div>
                        {log.details && (
                          <p className="text-[#171614] dark:text-[#F5F2EB] text-xs">{log.details}</p>
                        )}
                      </div>
                      <span className="font-mono-num text-[11px] text-[#68635B] dark:text-[#A19E95] shrink-0">
                        {formatDateTime(log.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* User Inspection Modal / Drawer */}
      {(inspectedUser || isInspectLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="max-w-3xl w-full rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.12] shadow-2xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-6 text-right">
            <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-4">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87D55]">
                  ACCOUNT INSPECTION
                </div>
                <h3 className="text-lg font-black mt-0.5">
                  {isInspectLoading ? 'جارٍ تحميل تفاصيل الحساب...' : inspectedUser?.user.displayName}
                </h3>
                {inspectedUser && (
                  <p className="text-xs font-mono-num text-[#68635B] dark:text-[#A19E95]">
                    {inspectedUser.user.email} · {inspectedUser.user.restaurantName}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setInspectedUser(null)}
                className="p-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.1] hover:border-[#C87D55]/50 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInspectLoading ? (
              <div className="py-12 text-center text-xs text-[#68635B] dark:text-[#A19E95]">
                جاري جلب سجل الاستهلاك والصفحات والمنشورات...
              </div>
            ) : inspectedUser ? (
              <div className="space-y-6">
                {/* Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.07]">
                    <div className="text-[#68635B] dark:text-[#A19E95]">الباقة</div>
                    <div className="font-mono-num font-black uppercase text-[#C87D55] mt-1">
                      {inspectedUser.user.plan}
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.07]">
                    <div className="text-[#68635B] dark:text-[#A19E95]">الحصة الشهرية</div>
                    <div className="font-mono-num font-black mt-1">
                      {inspectedUser.user.aiQuotaMonthly} رصيد
                    </div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.07]">
                    <div className="text-[#68635B] dark:text-[#A19E95]">الصفحات المربوطة</div>
                    <div className="font-mono-num font-black mt-1">{inspectedUser.pages.length}</div>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.07]">
                    <div className="text-[#68635B] dark:text-[#A19E95]">المنشورات المحفوظة</div>
                    <div className="font-mono-num font-black mt-1">{inspectedUser.posts.length}</div>
                  </div>
                </div>

                {/* Connected Pages */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#C87D55]" />
                    <span>الصفحات المربوطة ({inspectedUser.pages.length})</span>
                  </h4>
                  {inspectedUser.pages.length === 0 ? (
                    <p className="text-xs text-[#68635B] dark:text-[#A19E95]">لم يربط هذا العميل أي صفحة بعد.</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {inspectedUser.pages.map((p) => (
                        <div
                          key={p.id}
                          className="p-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.07] dark:border-[#F5F2EB]/[0.08] flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">{p.pageName}</div>
                            <div className="font-mono-num text-[10px] text-[#68635B] dark:text-[#A19E95]">
                              {p.platform} · {p.tokenMasked}
                            </div>
                          </div>
                          {renderTokenBadge(p.tokenStatus)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Recent AI Usage */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-[#C87D55]" />
                    <span>آخر عمليات الذكاء الاصطناعي ({inspectedUser.aiUsage.length})</span>
                  </h4>
                  {inspectedUser.aiUsage.length === 0 ? (
                    <p className="text-xs text-[#68635B] dark:text-[#A19E95]">لا توجد طلبات AI مسجلة لهذا الحساب.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto">
                      {inspectedUser.aiUsage.map((item) => (
                        <div
                          key={item.id}
                          className="p-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.07] flex items-center justify-between text-xs font-mono-num"
                        >
                          <div>
                            <span className="font-bold text-[#C87D55]">{item.feature}</span>
                            <span className="text-[#68635B] dark:text-[#A19E95] mr-2">
                              ({item.creditsUsed} رصيد · ~{item.tokensEstimated} tokens)
                            </span>
                          </div>
                          <span className="text-[10px] text-[#68635B] dark:text-[#A19E95]">
                            {formatDateTime(item.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* User Audit Trail */}
                <div className="space-y-2.5">
                  <h4 className="text-xs font-bold flex items-center gap-1.5">
                    <Terminal className="w-4 h-4 text-[#C87D55]" />
                    <span>سجل نشاط الحساب ({inspectedUser.auditLogs.length})</span>
                  </h4>
                  {inspectedUser.auditLogs.length === 0 ? (
                    <p className="text-xs text-[#68635B] dark:text-[#A19E95]">لا توجد أحداث مسجلة.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {inspectedUser.auditLogs.map((log) => (
                        <div
                          key={log.id}
                          className="p-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.07] flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="truncate">{log.details || log.action}</span>
                          <span className="font-mono-num text-[10px] text-[#68635B] dark:text-[#A19E95] shrink-0">
                            {formatDateTime(log.createdAt)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
