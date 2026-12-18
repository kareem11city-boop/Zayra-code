import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import {
  Sparkles,
  TrendingUp,
  Users,
  Eye,
  MessageSquare,
  CalendarCheck,
  Megaphone,
  Flame,
  Plus,
  Zap,
  ChevronRight,
  ChevronLeft,
  ScanEye,
  BarChart3,
  Key,
} from 'lucide-react';
import { PageConnectWizard } from '../onboarding/PageConnectWizard';

export const DashboardView: React.FC = () => {
  const {
    activeBrand,
    socialAccounts,
    contentItems,
    comments,
    campaigns,
    setActiveView,
    openCreatePostModal,
    openScanPageModal,
    openTokenGuide,
    setStudioPreload,
  } = useApp();
  const { t, direction } = useI18n();

  const [activeMetricTab, setActiveMetricTab] = useState<'posts' | 'followers' | 'engagement'>('posts');

  // Strictly real calculated metrics (0 when empty — zero fake multipliers)
  const totalFollowers = socialAccounts.reduce((acc, a) => acc + (a.followerCount || 0), 0);
  const totalLikes = contentItems.reduce((acc, p) => acc + (p.metrics?.likes || 0), 0);
  const totalComments = contentItems.reduce((acc, p) => acc + (p.metrics?.comments || 0), 0);
  const totalShares = contentItems.reduce((acc, p) => acc + (p.metrics?.shares || 0), 0);
  const totalReach = contentItems.reduce((acc, p) => acc + (p.metrics?.reach || 0), 0);
  const totalViews = contentItems.reduce((acc, p) => acc + (p.metrics?.videoViews || 0), 0);
  const avgEngagement =
    contentItems.length > 0 && totalFollowers > 0
      ? Number((((totalLikes + totalComments + totalShares) / Math.max(1, totalFollowers)) * 100).toFixed(1))
      : 0;

  const activeCampaignsCount = campaigns.filter((c) => c.status === 'active').length;
  const scheduledCount = contentItems.filter((c) => c.status === 'scheduled').length;
  const publishedCount = contentItems.filter((c) => c.status === 'published').length;
  const unansweredCount = comments.filter((c) => c.status === 'unread').length;

  // Real breakdown per platform
  const platforms = ['instagram', 'facebook', 'tiktok', 'snapchat'] as const;
  const chartBars = platforms.map((p) => {
    const platFollowers = socialAccounts
      .filter((a) => a.platform === p)
      .reduce((acc, a) => acc + (a.followerCount || 0), 0);
    const platPosts = contentItems.filter((c) => c.platform === p).length;
    const platInteractions = contentItems
      .filter((c) => c.platform === p)
      .reduce((acc, c) => acc + (c.metrics?.likes || 0) + (c.metrics?.comments || 0), 0);

    const value =
      activeMetricTab === 'followers'
        ? platFollowers
        : activeMetricTab === 'engagement'
        ? platInteractions
        : platPosts;

    return {
      platform: p,
      label: t(`platform.${p}`),
      value,
    };
  });
  const maxBar = Math.max(1, ...chartBars.map((b) => b.value));

  const quickActions = [
    {
      title: t('action.create_post'),
      desc: 'صناعة منشور جديد وجدولته',
      icon: <Plus className="w-4 h-4 text-[#C87D55]" />,
      action: () => openCreatePostModal(),
    },
    {
      title: t('action.generate_idea'),
      desc: 'توليد محتوى إبداعي بالذكاء الاصطناعي',
      icon: <Sparkles className="w-4 h-4 text-[#C87D55]" />,
      action: () => {
        setStudioPreload({ topic: '' });
        setActiveView('studio');
      },
    },
    {
      title: t('action.schedule_post'),
      desc: 'عرض التقويم والجدولة الأسبوعية',
      icon: <CalendarCheck className="w-4 h-4 text-[#C87D55]" />,
      action: () => setActiveView('calendar'),
    },
    {
      title: t('action.analyze_content'),
      desc: 'مراجعة أداء الصفحات والمنشورات',
      icon: <BarChart3 className="w-4 h-4 text-[#C87D55]" />,
      action: () => setActiveView('analytics'),
    },
    {
      title: t('action.create_campaign'),
      desc: 'إعداد خطة حملة إعلانية ممولة',
      icon: <Megaphone className="w-4 h-4 text-[#C87D55]" />,
      action: () => setActiveView('marketing'),
    },
    {
      title: t('action.review_comments'),
      desc: `${unansweredCount} تعليق بانتظار المراجعة`,
      icon: <MessageSquare className="w-4 h-4 text-[#C87D55]" />,
      action: () => setActiveView('radar'),
    },
    {
      title: 'إضافة توكن صفحة',
      desc: 'ربط صفحة فيسبوك أو إنستغرام أو تيك توك',
      icon: <Key className="w-4 h-4 text-[#C87D55]" />,
      action: () => setActiveView('settings'),
    },
    {
      title: 'دليل استخراج التوكن',
      desc: 'شرح مصور خطوة بخطوة',
      icon: <Zap className="w-4 h-4 text-[#C87D55]" />,
      action: () => openTokenGuide(),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Page Connection Onboarding Wizard when user has no connected pages yet */}
      {socialAccounts.length === 0 && <PageConnectWizard />}

      {/* Executive Summary Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] shadow-xl space-y-5 text-right">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87D55] flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('dashboard.ai_summary_title')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {t('dashboard.greeting')}، {activeBrand.name}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={openScanPageModal}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#1E1E24] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 text-xs font-bold transition whitespace-nowrap"
            >
              <ScanEye className="w-4 h-4 text-[#C87D55]" />
              <span>فحص الصفحة</span>
            </button>
            <button
              onClick={() => openCreatePostModal()}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-xs font-extrabold transition whitespace-nowrap"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>إنشاء منشور</span>
            </button>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.07] text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95] leading-relaxed">
          {socialAccounts.length > 0 ? (
            <span>
              تم ربط <strong className="text-[#C87D55]">{socialAccounts.length}</strong> صفحة رسمية بحسابك، ولديك حالياً{' '}
              <strong className="text-[#171614] dark:text-[#F5F2EB]">{publishedCount}</strong> منشوراً منشوراً و{' '}
              <strong className="text-[#171614] dark:text-[#F5F2EB]">{scheduledCount}</strong> منشوراً مجدولاً.
            </span>
          ) : (
            <span>
              حسابك جاهز للعمل الحقيقي. أضف توكن صفحتك في الخطوة أعلاه أو من الإعدادات لتبدأ مزامنة المتابعين والنشر المباشر.
            </span>
          )}
        </div>
      </div>

      {/* Real Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-right">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
          <div className="flex items-center justify-between text-[#68635B] dark:text-[#A19E95] text-xs font-semibold">
            <span>{t('dashboard.metric.followers')}</span>
            <Users className="w-4 h-4 text-[#C87D55]" />
          </div>
          <div className="font-mono-num text-2xl font-black mt-2">{totalFollowers.toLocaleString()}</div>
          <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-1">
            من {socialAccounts.length} صفحة متصلة
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
          <div className="flex items-center justify-between text-[#68635B] dark:text-[#A19E95] text-xs font-semibold">
            <span>{t('dashboard.metric.reach')}</span>
            <TrendingUp className="w-4 h-4 text-[#C87D55]" />
          </div>
          <div className="font-mono-num text-2xl font-black mt-2">{totalReach.toLocaleString()}</div>
          <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-1">
            بناءً على المنشورات الحقيقية
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
          <div className="flex items-center justify-between text-[#68635B] dark:text-[#A19E95] text-xs font-semibold">
            <span>{t('dashboard.metric.engagement')}</span>
            <Flame className="w-4 h-4 text-[#C87D55]" />
          </div>
          <div className="font-mono-num text-2xl font-black mt-2">{avgEngagement}%</div>
          <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-1">
            تفاعلات حقيقية مسجلة: {(totalLikes + totalComments + totalShares).toLocaleString()}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
          <div className="flex items-center justify-between text-[#68635B] dark:text-[#A19E95] text-xs font-semibold">
            <span>{t('dashboard.metric.views')}</span>
            <Eye className="w-4 h-4 text-[#C87D55]" />
          </div>
          <div className="font-mono-num text-2xl font-black mt-2">{totalViews.toLocaleString()}</div>
          <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-1">
            حملات نشطة: {activeCampaignsCount}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
          <div className="flex items-center justify-between text-[#68635B] dark:text-[#A19E95] text-xs font-semibold">
            <span>{t('dashboard.metric.scheduled_posts')}</span>
            <CalendarCheck className="w-4 h-4 text-[#C87D55]" />
          </div>
          <div className="font-mono-num text-2xl font-black mt-2">{scheduledCount}</div>
          <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-1">في جدول النشر</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
          <div className="flex items-center justify-between text-[#68635B] dark:text-[#A19E95] text-xs font-semibold">
            <span>{t('dashboard.metric.content_generated')}</span>
            <Sparkles className="w-4 h-4 text-[#C87D55]" />
          </div>
          <div className="font-mono-num text-2xl font-black mt-2">{contentItems.length}</div>
          <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-1">منشور ومحفوظات</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
          <div className="flex items-center justify-between text-[#68635B] dark:text-[#A19E95] text-xs font-semibold">
            <span>{t('dashboard.metric.unanswered_comments')}</span>
            <MessageSquare className="w-4 h-4 text-[#C87D55]" />
          </div>
          <div className="font-mono-num text-2xl font-black mt-2">{unansweredCount}</div>
          <button
            onClick={() => setActiveView('radar')}
            className="text-[11px] text-[#C87D55] hover:underline font-bold mt-1 block"
          >
            فتح رادار التعليقات
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
          <div className="flex items-center justify-between text-[#68635B] dark:text-[#A19E95] text-xs font-semibold">
            <span>{t('dashboard.metric.active_campaigns')}</span>
            <Megaphone className="w-4 h-4 text-[#C87D55]" />
          </div>
          <div className="font-mono-num text-2xl font-black mt-2">{activeCampaignsCount}</div>
          <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-1">حملات ممولة نشطة</div>
        </div>
      </div>

      {/* Real Platform Breakdown Chart */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-5 text-right">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">{t('dashboard.overview.title')}</h2>
            <p className="text-xs text-[#68635B] dark:text-[#A19E95] mt-0.5">
              توزيع النشاط الفعلي عبر المنصات المربوطة في حسابك
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-xs font-bold">
            {[
              { id: 'posts', label: 'المنشورات' },
              { id: 'followers', label: 'المتابعون' },
              { id: 'engagement', label: 'التفاعل' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveMetricTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  activeMetricTab === tab.id
                    ? 'bg-[#C87D55] text-[#0E0E10]'
                    : 'text-[#68635B] dark:text-[#A19E95]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {socialAccounts.length === 0 && contentItems.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-2xl space-y-2">
            <BarChart3 className="w-8 h-8 text-[#C87D55] mx-auto" />
            <div className="text-sm font-bold">لا توجد بيانات نشاط بعد</div>
            <p className="text-xs text-[#68635B] dark:text-[#A19E95]">
              عند ربط صفحتك أو إنشاء منشوراتك الأولى ستظهر الإحصائيات الحقيقية هنا تلقائياً.
            </p>
          </div>
        ) : (
          <div className="h-48 w-full flex items-end gap-4 pt-6 pb-2 px-4 border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
            {chartBars.map((bar) => {
              const heightPercent = bar.value > 0 ? Math.max(12, Math.round((bar.value / maxBar) * 100)) : 4;
              return (
                <div key={bar.platform} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="font-mono-num text-xs font-bold text-[#C87D55]">
                    {bar.value.toLocaleString()}
                  </span>
                  <div
                    style={{ height: `${heightPercent}%` }}
                    className="w-full max-w-[56px] rounded-t-xl bg-gradient-to-t from-[#C87D55]/30 to-[#C87D55] transition-all"
                  />
                  <span className="text-xs font-semibold text-[#68635B] dark:text-[#A19E95]">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div>
        <div className="text-sm font-bold mb-3 px-1 text-right">الإجراءات السريعة</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {quickActions.map((qa, i) => (
            <button
              key={i}
              onClick={qa.action}
              className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/60 text-right transition flex flex-col justify-between gap-3"
            >
              <div className="flex items-center justify-between w-full">
                <span className="p-2 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.06]">
                  {qa.icon}
                </span>
                {direction === 'rtl' ? (
                  <ChevronLeft className="w-4 h-4 text-[#68635B] dark:text-[#A19E95]" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-[#68635B] dark:text-[#A19E95]" />
                )}
              </div>
              <div>
                <div className="text-xs font-bold">{qa.title}</div>
                <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-0.5 line-clamp-1">{qa.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
