import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import {
  ContentItem,
  SocialPlatform,
} from '../../types';
import { AISchedulingService } from '../../services/aiService';
import zayraShowcaseImg from '../../assets/images/zayra_brand_showcase_1797478761310.jpg';
import {
  CalendarCheck,
  Sparkles,
  Clock,
  Plus,
  Send,
  Trash2,
  Copy,
  Edit2,
  Eye,
  ChevronLeft,
  ChevronRight,
  Info,
  Calendar as CalendarIcon,
  CheckCircle2,
} from 'lucide-react';

export const SmartCalendar: React.FC = () => {
  const {
    contentItems,
    deleteContentItem,
    publishPostNow,
    addContentItem,
    openCreatePostModal,
    addToast,
  } = useApp();
  const { t, direction } = useI18n();

  const [calendarView, setCalendarView] = useState<'month' | 'week' | 'day'>('week');
  const [selectedPostForPreview, setSelectedPostForPreview] = useState<ContentItem | null>(null);

  // Recommended posting windows from AI analysis
  const recommendedTimes: Record<SocialPlatform, { time: string; confidence: number; label: string }> = {
    instagram: { time: '8:45 PM', confidence: 94, label: 'ذروة تفاعل الجمهور المسائية واستكشاف المنتجات' },
    tiktok: { time: '10:15 PM', confidence: 91, label: 'ذروة مشاهدة الفيديوهات الفيروسية القصيرة' },
    facebook: { time: '1:30 PM', confidence: 86, label: 'استراحة منتصف اليوم وتصفح الأعمال والخدمات' },
    snapchat: { time: '6:00 PM', confidence: 88, label: 'وقت تخطيط المشتريات والأنشطة المسائية' },
  };

  const scheduledItems = contentItems.filter(
    (item) => item.status === 'scheduled' || item.status === 'published'
  );

  const daysOfWeek = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  const handleDuplicatePost = (post: ContentItem) => {
    addContentItem({
      brandId: post.brandId,
      workspaceId: post.workspaceId,
      title: `${post.title} (نسخة مكررة)`,
      topic: post.topic,
      platform: post.platform,
      format: post.format,
      goal: post.goal,
      hook: post.hook,
      caption: post.caption,
      headline: post.headline,
      cta: post.cta,
      hashtags: post.hashtags,
      keywords: post.keywords,
      imageUrl: post.imageUrl,
      status: 'scheduled',
      scheduledFor: new Date(Date.now() + 86400000 * 2).toISOString(),
    });
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-400 uppercase tracking-wider">
            <CalendarCheck className="w-4 h-4" />
            <span>AI Automated Publishing & Scheduling</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">{t('nav.calendar')}</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            توزيع وجدولة المنشورات تلقائياً في الساعات الأكثر تفاعلاً لكل منصة مع مؤشرات الدقة التقديرية.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Switcher */}
          <div className="flex items-center p-1 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-bold">
            {(['month', 'week', 'day'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setCalendarView(v)}
                className={`px-3 py-1.5 rounded-xl capitalize transition ${
                  calendarView === v ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {v === 'month' ? 'الشهر' : v === 'week' ? 'الأسبوع' : 'اليوم'}
              </button>
            ))}
          </div>

          <button
            onClick={() => openCreatePostModal()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-extrabold shadow-md shadow-amber-500/20 hover:from-amber-400 hover:to-orange-400 transition"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>جدولة منشور جديد</span>
          </button>
        </div>
      </div>

      {/* AI Recommended Posting Window Bar */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-500/10 via-purple-500/10 to-amber-500/10 border border-blue-500/20 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-white flex items-center gap-1.5">
              <span>{t('common.recommended_time')}:</span>
              <span className="text-amber-400 font-black">الخميس والجمعة بين 8:30 و 9:45 مساءً</span>
            </div>
            <div className="text-slate-400 text-[11px] mt-0.5">
              {t('common.confidence')}: <span className="text-emerald-400 font-bold">94%</span> (بناءً على 140,000 ظهور سابق)
            </div>
          </div>
        </div>

        <div className="text-[11px] text-slate-400 italic">
          * توصيات تقديرية مستخلصة من خوارزميات النشاط التاريخي، ولا تعد نتائج مؤكدة مسبقاً.
        </div>
      </div>

      {/* Recommended Platform Windows Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(Object.keys(recommendedTimes) as SocialPlatform[]).map((p) => {
          const item = recommendedTimes[p];
          return (
            <div key={p} className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800 text-right space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white uppercase">{p}</span>
                <span className="text-[10px] text-emerald-400 font-bold">{item.confidence}% دقة</span>
              </div>
              <div className="text-lg font-black text-amber-400 font-mono">{item.time}</div>
              <p className="text-[10px] text-slate-400 line-clamp-1">{item.label}</p>
            </div>
          );
        })}
      </div>

      {/* Scheduled Items List View */}
      <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 font-bold text-white text-base">
            <CalendarIcon className="w-5 h-5 text-amber-400" />
            <h2>قائمة المحتوى المجدول والمنشور مؤخراً ({scheduledItems.length})</h2>
          </div>
        </div>

        {scheduledItems.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <CalendarCheck className="w-12 h-12 text-slate-600 mx-auto" />
            <p className="text-sm text-slate-400">{t('empty.no_scheduled')}</p>
            <button
              onClick={() => openCreatePostModal()}
              className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400"
            >
              {t('empty.no_scheduled_cta')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {scheduledItems.map((post) => {
              const isPublished = post.status === 'published';
              return (
                <div
                  key={post.id}
                  className="p-4 rounded-2xl bg-slate-950 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between gap-3 group"
                >
                  <div className="space-y-2.5">
                    {/* Top Platform & Status */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                        <span>{post.platform}</span>
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          isPublished
                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                            : 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                        }`}
                      >
                        {isPublished ? 'تم النشر' : 'مجدول تلقائياً'}
                      </span>
                    </div>

                    {/* Post Visual thumbnail & Hook */}
                    {post.imageUrl && (
                      <div className="aspect-video w-full rounded-xl overflow-hidden bg-slate-900 relative">
                        <img src={post.imageUrl} alt="" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-2.5">
                          <span className="text-xs font-bold text-white line-clamp-1">{post.title}</span>
                        </div>
                      </div>
                    )}

                    <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">
                      {post.hook || post.caption}
                    </p>

                    <div className="flex items-center gap-2 text-[11px] text-slate-400 bg-slate-900/80 p-2 rounded-xl">
                      <Clock className="w-3.5 h-3.5 text-blue-400" />
                      <span>{isPublished ? `نُشر: ${post.publishedAt?.split('T')[0]}` : `موعد النشر: ${post.scheduledFor ? new Date(post.scheduledFor).toLocaleString('ar-SA') : 'الليلة 8:30 PM'}`}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setSelectedPostForPreview(post)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                        title="معاينة المنشور"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDuplicatePost(post)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                        title="تكرار المنشور"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteContentItem(post.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800 transition"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {!isPublished && (
                      <button
                        onClick={() => publishPostNow(post.id)}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-bold transition"
                      >
                        <Send className="w-3 h-3" />
                        <span>نشر فوري الآن</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Post Preview Modal */}
      {selectedPostForPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="max-w-lg w-full p-6 rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl space-y-4 text-right">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="font-bold text-white text-base">معاينة تفاصيل المنشور</span>
              <button
                onClick={() => setSelectedPostForPreview(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-950">
                <img
                  src={selectedPostForPreview.imageUrl || zayraShowcaseImg}
                  alt={selectedPostForPreview.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div>
                <div className="font-bold text-amber-400 text-sm">{selectedPostForPreview.title}</div>
                <div className="text-xs text-amber-300 font-bold mt-1">{selectedPostForPreview.hook}</div>
                <p className="text-xs text-slate-300 whitespace-pre-wrap mt-2 leading-relaxed">
                  {selectedPostForPreview.caption}
                </p>
                <div className="text-xs text-amber-400 font-bold mt-2">{selectedPostForPreview.cta}</div>
                <div className="text-[11px] text-slate-500 font-mono mt-1">
                  {selectedPostForPreview.hashtags.join(' ')}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end">
              <button
                onClick={() => setSelectedPostForPreview(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold hover:bg-slate-700"
              >
                إغلاق المعاينة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
