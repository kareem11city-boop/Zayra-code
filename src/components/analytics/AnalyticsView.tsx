import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import { SocialPlatform } from '../../types';
import { AIAnalyticsService } from '../../services/aiService';
import zayraShowcaseImg from '../../assets/images/zayra_brand_showcase_1797478761310.jpg';
import {
  BarChart3,
  Sparkles,
  Flame,
  Lightbulb,
  Link as LinkIcon,
  PenTool,
} from 'lucide-react';

export const AnalyticsView: React.FC = () => {
  const { contentItems, socialAccounts, setActiveView } = useApp();
  const { t } = useI18n();

  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [timeFilter, setTimeFilter] = useState<'7d' | '30d' | '90d'>('30d');

  const filteredAccounts = useMemo(
    () =>
      platformFilter === 'all'
        ? socialAccounts
        : socialAccounts.filter((acc) => acc.platform === platformFilter),
    [socialAccounts, platformFilter]
  );

  const filteredContent = useMemo(
    () =>
      platformFilter === 'all'
        ? contentItems
        : contentItems.filter((item) => item.platform === platformFilter),
    [contentItems, platformFilter]
  );

  const totalFollowers = useMemo(
    () => filteredAccounts.reduce((sum, acc) => sum + (acc.followerCount || 0), 0),
    [filteredAccounts]
  );

  const totalReach = useMemo(
    () => filteredContent.reduce((sum, item) => sum + (item.metrics?.reach || 0), 0),
    [filteredContent]
  );

  const totalImpressions = useMemo(
    () => filteredContent.reduce((sum, item) => sum + (item.metrics?.impressions || 0), 0),
    [filteredContent]
  );

  const totalVideoViews = useMemo(
    () => filteredContent.reduce((sum, item) => sum + (item.metrics?.videoViews || 0), 0),
    [filteredContent]
  );

  const totalShares = useMemo(
    () => filteredContent.reduce((sum, item) => sum + (item.metrics?.shares || 0), 0),
    [filteredContent]
  );

  const avgEngagementRate = useMemo(() => {
    const rates = filteredAccounts
      .map((a) => a.engagementRate || 0)
      .filter((r) => r > 0);
    if (rates.length === 0) return 0;
    return Number((rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(1));
  }, [filteredAccounts]);

  const publishedCount = useMemo(
    () => filteredContent.filter((c) => c.status === 'published').length,
    [filteredContent]
  );

  const topPosts = useMemo(() => {
    return filteredContent
      .filter((item) => item.status === 'published' || Boolean(item.metrics))
      .slice(0, 6)
      .map((item) => {
        const reach = item.metrics?.reach || 0;
        const engagementRate = item.metrics?.engagementRate || 0;
        const shares = item.metrics?.shares || 0;
        const analysis = AIAnalyticsService.analyzePerformancePattern({ reach, engagementRate, shares });
        return {
          id: item.id,
          title: item.title,
          platform: item.platform,
          views: item.metrics?.videoViews || reach,
          likes: item.metrics?.likes || 0,
          shares,
          imageUrl: item.imageUrl || zayraShowcaseImg,
          whyItWorked: analysis.whyItWorked,
          howToRecreate: analysis.howToRecreate,
        };
      });
  }, [filteredContent]);

  const hasAnyRealData = socialAccounts.length > 0 || contentItems.length > 0;

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-[#C87D55] uppercase tracking-wider">
            <BarChart3 className="w-4 h-4" />
            <span>Zayra Analytics · Live Performance</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">{t('nav.analytics')}</h1>
          <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95]">
            قراءة مباشرة لأداء صفحاتك المتصلة ومنشوراتك المنشورة دون أي بيانات تقديرية وهمية.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center gap-2">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55] font-bold"
          >
            <option value="all">كافة المنصات</option>
            <option value="instagram">Instagram</option>
            <option value="tiktok">TikTok</option>
            <option value="facebook">Facebook</option>
            <option value="snapchat">Snapchat</option>
          </select>

          <div className="flex items-center p-1 bg-[#FAF8F4] dark:bg-[#0E0E10] rounded-xl border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-xs font-semibold">
            {(['7d', '30d', '90d'] as const).map((tRange) => (
              <button
                key={tRange}
                onClick={() => setTimeFilter(tRange)}
                className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${
                  timeFilter === tRange
                    ? 'bg-[#C87D55] text-[#0E0E10] font-bold'
                    : 'text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB]'
                }`}
              >
                {tRange === '7d' ? '7 أيام' : tRange === '30d' ? '30 يوم' : '90 يوم'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {!hasAnyRealData ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-[#16161A] border border-dashed border-black/[0.12] dark:border-[#F5F2EB]/[0.12] text-center space-y-4">
          <BarChart3 className="w-12 h-12 text-[#C87D55] mx-auto" />
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-black">لا توجد بيانات أداء مسجلة بعد</h2>
            <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95] leading-relaxed">
              قم بربط صفحتك الرسمية أولاً أو أنشئ وانشر أول منشور في الاستوديو لتبدأ الإحصائيات الفعلية بالظهور هنا.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveView('accounts')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-xs font-black transition"
            >
              <LinkIcon className="w-4 h-4" />
              <span>ربط صفحة تواصل اجتماعي</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('studio')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black/[0.06] dark:bg-[#1E1E24] text-xs font-bold transition"
            >
              <PenTool className="w-4 h-4 text-[#C87D55]" />
              <span>فتح استوديو المحتوى</span>
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Metrics Highlights Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
              <div className="text-[11px] text-[#68635B] dark:text-[#A19E95]">إجمالي المتابعين</div>
              <div className="text-xl font-black font-mono-num mt-1">{totalFollowers.toLocaleString()}</div>
              <div className="text-[10px] text-[#68635B] dark:text-[#A19E95] mt-0.5">من الصفحات المربوطة</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
              <div className="text-[11px] text-[#68635B] dark:text-[#A19E95]">الوصول المسجل</div>
              <div className="text-xl font-black font-mono-num mt-1">{totalReach.toLocaleString()}</div>
              <div className="text-[10px] text-[#68635B] dark:text-[#A19E95] mt-0.5">إجمالي المنشورات</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
              <div className="text-[11px] text-[#68635B] dark:text-[#A19E95]">مرات الظهور</div>
              <div className="text-xl font-black font-mono-num mt-1">{totalImpressions.toLocaleString()}</div>
              <div className="text-[10px] text-[#68635B] dark:text-[#A19E95] mt-0.5">خلال {timeFilter}</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
              <div className="text-[11px] text-[#68635B] dark:text-[#A19E95]">معدل التفاعل</div>
              <div className="text-xl font-black font-mono-num text-[#C87D55] mt-1">{avgEngagementRate}%</div>
              <div className="text-[10px] text-[#68635B] dark:text-[#A19E95] mt-0.5">متوسط الحسابات</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
              <div className="text-[11px] text-[#68635B] dark:text-[#A19E95]">مشاهدات الفيديو</div>
              <div className="text-xl font-black font-mono-num mt-1">{totalVideoViews.toLocaleString()}</div>
              <div className="text-[10px] text-[#68635B] dark:text-[#A19E95] mt-0.5">مجموع المشاهدات</div>
            </div>
            <div className="p-4 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
              <div className="text-[11px] text-[#68635B] dark:text-[#A19E95]">المنشورات المنشورة</div>
              <div className="text-xl font-black font-mono-num text-emerald-500 mt-1">{publishedCount}</div>
              <div className="text-[10px] text-[#68635B] dark:text-[#A19E95] mt-0.5">{totalShares} مشاركة</div>
            </div>
          </div>

          {/* Connected Platforms Breakdown */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] shadow-sm space-y-4">
            <h2 className="text-base font-bold">ملخص الحسابات المربوطة ({filteredAccounts.length})</h2>
            {filteredAccounts.length === 0 ? (
              <p className="text-xs text-[#68635B] dark:text-[#A19E95]">
                لا توجد حسابات مربوطة ضمن هذا التصنيف حالياً.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="p-4 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm capitalize">{acc.platform}</span>
                      <span className="text-[10px] font-bold text-emerald-500">{acc.status}</span>
                    </div>
                    <div className="text-xs font-bold truncate">{acc.accountName}</div>
                    <div className="text-xs text-[#68635B] dark:text-[#A19E95] flex justify-between">
                      <span>المتابعون:</span>
                      <span className="font-bold font-mono-num">{(acc.followerCount || 0).toLocaleString()}</span>
                    </div>
                    <div className="text-xs text-[#68635B] dark:text-[#A19E95] flex justify-between">
                      <span>معدل التفاعل:</span>
                      <span className="font-bold font-mono-num text-[#C87D55]">{acc.engagementRate || 0}%</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top Performing Content */}
          <div className="p-6 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] pb-3">
              <div className="flex items-center gap-2 font-black text-base">
                <Flame className="w-5 h-5 text-[#C87D55]" />
                <h2>أفضل المنشورات المنشورة ({topPosts.length})</h2>
              </div>
              <span className="text-xs text-[#68635B] dark:text-[#A19E95]">تحليل تلقائي للمحتوى الفعلي</span>
            </div>

            {topPosts.length === 0 ? (
              <p className="text-xs text-[#68635B] dark:text-[#A19E95] py-4 text-center">
                لم يتم نشر أي منشورات بعد لعرض تحليل الأداء الخاص بها.
              </p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {topPosts.map((post) => (
                  <div
                    key={post.id}
                    className="p-5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-24 h-24 rounded-xl overflow-hidden bg-black/10 dark:bg-white/5 shrink-0">
                          <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover" />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#C87D55]/15 text-[#C87D55] uppercase inline-block">
                            {post.platform}
                          </span>
                          <h3 className="font-bold text-sm leading-snug">{post.title}</h3>
                          <div className="text-xs text-[#68635B] dark:text-[#A19E95] font-mono-num flex items-center gap-3 pt-1">
                            <span>مشاهدة {post.views.toLocaleString()}</span>
                            <span>إعجاب {post.likes.toLocaleString()}</span>
                            <span>مشاركة {post.shares.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#C87D55]/10 border border-[#C87D55]/25 text-xs space-y-1">
                        <div className="font-bold text-[#C87D55] flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>ملاحظة الأداء</span>
                        </div>
                        <p className="leading-relaxed">{post.whyItWorked}</p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-black/[0.03] dark:bg-[#16161A] border border-black/[0.06] dark:border-[#F5F2EB]/[0.06] text-xs space-y-1">
                        <div className="font-bold flex items-center gap-1.5">
                          <Lightbulb className="w-3.5 h-3.5 text-[#C87D55]" />
                          <span>التوصية القادمة</span>
                        </div>
                        <p className="text-[#68635B] dark:text-[#A19E95] leading-relaxed">{post.howToRecreate}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
