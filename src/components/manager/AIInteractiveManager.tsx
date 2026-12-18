import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import { TodayOpportunity } from '../../types';
import {
  Bot,
  Sparkles,
  Flame,
  TrendingUp,
  AlertCircle,
  Clock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Bookmark,
  CalendarCheck,
  RefreshCw,
  Compass,
  Lightbulb,
  Layers,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';

export const AIInteractiveManager: React.FC = () => {
  const {
    activeBrand,
    opportunities,
    applyOpportunity,
    dismissOpportunity,
    refreshOpportunities,
    addToast,
    setActiveView,
    openCreatePostModal,
  } = useApp();
  const { t, direction } = useI18n();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshOpportunities();
    setIsRefreshing(false);
  };

  const filteredOpportunities = opportunities.filter((o) => {
    if (o.status === 'dismissed') return false;
    if (filterCategory === 'all') return true;
    return o.category === filterCategory;
  });

  const weeklyStrategyPillars = [
    { day: 'الإثنين', action: `كواليس العمل وجودة التنفيذ في ${activeBrand.name || 'مشروعك'}`, format: 'تيك توك أو ريلز سريع', peakTime: '1:30 PM' },
    { day: 'الأربعاء', action: 'إبراز الميزة التنافسية أو شرح منتج/خدمة أساسية', format: 'كاروسيل إنستغرام تعليمي', peakTime: '12:45 PM' },
    { day: 'الخميس', action: 'قصة نجاح عميل أو مقارنة قبل وبعد التطوير', format: 'إنستغرام ريلز عالي التحويل', peakTime: '8:45 PM' },
    { day: 'الجمعة', action: 'الإجابة على الأسئلة الشائعة وكسر تردد الشراء', format: 'ستوريات تفاعلية واستفتاء', peakTime: '4:00 PM' },
    { day: 'السبت', action: 'العرض الأسبوعي الحصري مع دعوة واضحة للطلب', format: 'سناب شات وإنستغرام وفيسبوك', peakTime: '9:30 PM' },
  ];

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-purple-400 uppercase tracking-wider">
            <Bot className="w-4 h-4" />
            <span>Autonomous Social Command Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">{t('nav.manager')}</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            غرفة التحكم الذاتي لاكتشاف الفرص الفيروسية اليومية، إعادة تدوير أفضل المنشورات، واقتناص الترندات الرائجة في مجالك.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-700 transition"
        >
          <RefreshCw className={`w-4 h-4 text-purple-400 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>تحديث رادار الفرص</span>
        </button>
      </div>

      {/* Today's Opportunities Radar Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-white font-black text-lg">
              <Flame className="w-5 h-5 text-amber-400" />
              <h2>فرص اليوم الفيروسية (Today's Opportunities)</h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              اقتراحات محتوى تم توليدها بالذكاء الاصطناعي بناءً على سلوك جمهورك وحجم البحث اللحظي.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs font-semibold overflow-x-auto">
            {[
              { id: 'all', label: 'كافة الفرص' },
              { id: 'trend', label: 'ترند رائج 🔥' },
              { id: 'customer_demand', label: 'طلب زبائن 💬' },
              { id: 'repurpose', label: 'إعادة تدوير 🔄' },
              { id: 'engagement', label: 'تنشيط تفاعل 🚀' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterCategory(f.id)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                  filterCategory === f.id
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Opportunities Feed Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredOpportunities.map((opp) => {
            const isUrgent = opp.priority === 'urgent';
            const isHigh = opp.priority === 'high';
            return (
              <div
                key={opp.id}
                className={`p-6 rounded-3xl border transition shadow-xl flex flex-col justify-between gap-4 ${
                  isUrgent
                    ? 'bg-gradient-to-br from-amber-500/10 via-slate-900 to-slate-900 border-amber-500/40'
                    : 'bg-slate-900/90 border-slate-800'
                }`}
              >
                <div className="space-y-3">
                  {/* Badge & Impact */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${
                        isUrgent
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                          : isHigh
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                          : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {isUrgent ? 'أولوية عاجلة (فرصة اليوم)' : isHigh ? 'أولوية مرتفعة' : 'أولوية متوسطة'}
                    </span>

                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>تأثير متوقع {opp.impactScore}%</span>
                    </div>
                  </div>

                  {/* Title & Reason */}
                  <div>
                    <h3 className="text-base font-black text-white leading-snug">{opp.title}</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{opp.reason}</p>
                  </div>

                  {/* Suggested Action Box */}
                  <div className="p-3 rounded-2xl bg-slate-950/80 border border-slate-800/80 text-xs space-y-1">
                    <div className="font-bold text-slate-300 flex items-center gap-1.5">
                      <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
                      <span>الإجراء المقترح:</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">{opp.suggestedAction}</p>
                    <div className="text-[10px] text-amber-400 font-medium pt-1">
                      المنصة: <span className="capitalize">{opp.platform}</span> • الصيغة: {opp.contentFormat}
                    </div>
                  </div>
                </div>

                {/* Actions Buttons */}
                <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-800/60">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => dismissOpportunity(opp.id)}
                      className="p-2 rounded-xl text-slate-500 hover:text-slate-300 hover:bg-slate-800 transition"
                      title="تجاهل واستبعاد"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        addToast({
                          type: 'info',
                          title: 'تم حفظ الفرصة للمفضلة',
                          message: opp.title,
                        });
                      }}
                      className="p-2 rounded-xl text-slate-500 hover:text-amber-400 hover:bg-slate-800 transition"
                      title="حفظ لاحقاً"
                    >
                      <Bookmark className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    onClick={() => applyOpportunity(opp)}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-black shadow-md shadow-amber-500/20 transition active:scale-95"
                  >
                    <span>توليد المحتوى الآن</span>
                    {direction === 'rtl' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Weekly Content Strategy Roadmap */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 text-white font-bold text-base">
            <Compass className="w-5 h-5 text-purple-400" />
            <h2>خارطة طريق المحتوى الأسبوعي المقترحة (AI Weekly Strategy)</h2>
          </div>
          <span className="text-xs text-slate-400">بناءً على خوارزمية سلوك الجمهور المستهدف</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {weeklyStrategyPillars.map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-amber-400">
                  <span>{item.day}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{item.peakTime}</span>
                </div>
                <div className="text-xs font-bold text-white mt-2 leading-snug">{item.action}</div>
                <div className="text-[11px] text-slate-400 mt-1">{item.format}</div>
              </div>

              <button
                onClick={() => {
                  openCreatePostModal();
                }}
                className="w-full mt-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold transition text-center"
              >
                جدولة هذا اليوم
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
