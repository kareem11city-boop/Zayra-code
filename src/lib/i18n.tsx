import React, { createContext, useContext, useEffect, useState } from 'react';
import { Language } from '../types';

interface I18nContextType {
  language: Language;
  direction: 'rtl' | 'ltr';
  setLanguage: (lang: Language) => void;
  t: (key: string, fallback?: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  ar: {
    // App Brand
    'app.name': 'زايرا ستوديو',
    'app.tagline': 'استوديو التسويق الإبداعي وإدارة الصفحات بالذكاء الاصطناعي',
    'app.badge.live': 'ربط مباشر وحقيقي',

    // Primary Nav
    'nav.studio': 'استوديو التصميم والميديا',
    'nav.video_studio': 'استوديو الفيديو والتخزين',
    'nav.marketing': 'التسويق والحملات الإعلانية',
    'nav.manager': 'المدير التنفيذي الذكي',
    'nav.radar': 'رادار التعليقات والردود',
    'nav.calendar': 'جدول النشر الذكي',
    'nav.accounts': 'ربط الصفحات والتوكن',

    // Secondary Nav
    'nav.dashboard': 'لوحة القيادة الرئيسية',
    'nav.analytics': 'التحليلات اللحظية',
    'nav.notifications': 'مركز الإشعارات',
    'nav.settings': 'الإعدادات والتوكن',
    'nav.profile': 'هوية العلامة التجارية',
    'nav.admin': 'لوحة تحكم المالك',

    // Quick Actions
    'action.create_post': 'إنشاء منشور',
    'action.generate_idea': 'توليد فكرة إبداعية',
    'action.generate_caption': 'كتابة كابشن احترافي',
    'action.schedule_post': 'جدولة منشور',
    'action.analyze_content': 'تحليل الأداء',
    'action.create_campaign': 'إنشاء حملة إعلانية',
    'action.review_comments': 'مراجعة التعليقات',
    'action.scan_page': 'فحص وتحليل الصفحة',
    'action.save': 'حفظ المسودة',
    'action.copy': 'نسخ النص',
    'action.regenerate': 'إعادة التوليد',
    'action.publish_now': 'نشر فوري الآن',
    'action.edit': 'تعديل',
    'action.delete': 'حذف',
    'action.cancel': 'إلغاء',
    'action.confirm': 'تأكيد',
    'action.approve_reply': 'اعتماد وإرسال الرد',
    'action.apply_opportunity': 'توليد المحتوى المقترح',

    // Dashboard
    'dashboard.greeting': 'أهلاً بك',
    'dashboard.ai_summary_title': 'الموجز التنفيذي اليومي',
    'dashboard.metric.followers': 'إجمالي المتابعين',
    'dashboard.metric.reach': 'الوصول التراكمي',
    'dashboard.metric.engagement': 'معدل التفاعل',
    'dashboard.metric.views': 'مشاهدات الفيديو',
    'dashboard.metric.active_campaigns': 'حملات نشطة',
    'dashboard.metric.scheduled_posts': 'منشورات مجدولة',
    'dashboard.metric.unanswered_comments': 'تعليقات بانتظار الرد',
    'dashboard.metric.content_generated': 'محتوى مُنتج',
    'dashboard.overview.title': 'نظرة عامة على أداء الصفحات',
    'dashboard.insights.title': 'توصيات الذكاء الاصطناعي',
    'dashboard.insights.notice': 'الرؤى مبنية على نشاط صفحاتك الحقيقية المربوطة بالتوكن.',

    // Platforms
    'platform.facebook': 'فيسبوك',
    'platform.instagram': 'إنستغرام',
    'platform.tiktok': 'تيك توك',
    'platform.snapchat': 'سناب شات',

    // Statuses
    'status.connected': 'متصل ونشط',
    'status.not_connected': 'غير متصل',
    'status.expired': 'انتهت صلاحية الرمز',
    'status.requires_permission': 'يتطلب أذونات إضافية',
    'status.syncing': 'جاري المزامنة...',
    'status.error': 'تنبيه اتصال',
    'status.scheduled': 'مجدول',
    'status.published': 'تم النشر بنجاح',
    'status.draft': 'مسودة',

    // Sentiments
    'sentiment.positive': 'إيجابي',
    'sentiment.neutral': 'حيادي',
    'sentiment.negative': 'سلبي',
    'sentiment.question': 'استفسار',
    'sentiment.purchase_intent': 'نية حجز / شراء',
    'sentiment.complaint': 'شكوى تتطلب متابعة',
    'sentiment.spam': 'غير مرغوب',

    // Empty states
    'empty.no_accounts': 'لم يتم ربط أي صفحات تواصل بعد',
    'empty.no_accounts_cta': 'أضف توكن صفحتك الآن لبدء الإدارة الحقيقية',
    'empty.no_scheduled': 'لا يوجد محتوى مجدول حالياً',
    'empty.no_scheduled_cta': 'أنشئ أول منشور وجدوله بنقرة واحدة',
    'empty.no_comments': 'لا توجد تعليقات غير مقروءة حالياً',

    // Common
    'time.today': 'اليوم',
    'time.7days': 'آخر 7 أيام',
    'time.30days': 'آخر 30 يوماً',
    'time.90days': 'آخر 90 يوماً',
    'common.recommended_time': 'التوقيت المقترح للنشر',
    'common.confidence': 'مستوى المواءمة مع نشاط الجمهور',
  },
  en: {
    // App Brand
    'app.name': 'Zayra Studio',
    'app.tagline': 'Creative Marketing Atelier & AI Social Page Command',
    'app.badge.live': 'Live API Connected',

    // Primary Nav
    'nav.studio': 'Design & Media Studio',
    'nav.video_studio': 'AI Video & Vault',
    'nav.marketing': 'Marketing & Paid Ads',
    'nav.manager': 'Executive AI Manager',
    'nav.radar': 'Comment & Reply Radar',
    'nav.calendar': 'Smart Publishing Calendar',
    'nav.accounts': 'Pages & Token Connections',

    // Secondary Nav
    'nav.dashboard': 'Command Dashboard',
    'nav.analytics': 'Live Analytics',
    'nav.notifications': 'Notification Center',
    'nav.settings': 'Settings & Tokens',
    'nav.profile': 'Brand Identity',
    'nav.admin': 'Owner Control Console',

    // Quick Actions
    'action.create_post': 'Create Post',
    'action.generate_idea': 'Generate Creative Concept',
    'action.generate_caption': 'Write Luxury Caption',
    'action.schedule_post': 'Schedule Post',
    'action.analyze_content': 'Analyze Performance',
    'action.create_campaign': 'Create Ad Campaign',
    'action.review_comments': 'Review Comments',
    'action.scan_page': 'Scan & Analyze Page',
    'action.save': 'Save Draft',
    'action.copy': 'Copy Text',
    'action.regenerate': 'Regenerate',
    'action.publish_now': 'Publish Now',
    'action.edit': 'Edit',
    'action.delete': 'Delete',
    'action.cancel': 'Cancel',
    'action.confirm': 'Confirm',
    'action.approve_reply': 'Approve & Send Reply',
    'action.apply_opportunity': 'Generate Content',

    // Dashboard
    'dashboard.greeting': 'Welcome back',
    'dashboard.ai_summary_title': 'Daily Executive Brief',
    'dashboard.metric.followers': 'Total Followers',
    'dashboard.metric.reach': 'Cumulative Reach',
    'dashboard.metric.engagement': 'Engagement Rate',
    'dashboard.metric.views': 'Video Views',
    'dashboard.metric.active_campaigns': 'Active Campaigns',
    'dashboard.metric.scheduled_posts': 'Scheduled Posts',
    'dashboard.metric.unanswered_comments': 'Pending Comments',
    'dashboard.metric.content_generated': 'Generated Content',
    'dashboard.overview.title': 'Connected Page Performance',
    'dashboard.insights.title': 'AI Strategy Recommendations',
    'dashboard.insights.notice': 'Insights reflect live metrics from your connected social tokens.',

    // Platforms
    'platform.facebook': 'Facebook',
    'platform.instagram': 'Instagram',
    'platform.tiktok': 'TikTok',
    'platform.snapchat': 'Snapchat',

    // Statuses
    'status.connected': 'Connected & Active',
    'status.not_connected': 'Not Connected',
    'status.expired': 'Token Expired',
    'status.requires_permission': 'Requires Permissions',
    'status.syncing': 'Syncing data...',
    'status.error': 'Connection Alert',
    'status.scheduled': 'Scheduled',
    'status.published': 'Published',
    'status.draft': 'Draft',

    // Sentiments
    'sentiment.positive': 'Positive',
    'sentiment.neutral': 'Neutral',
    'sentiment.negative': 'Negative',
    'sentiment.question': 'Question / Inquiry',
    'sentiment.purchase_intent': 'Booking / Purchase Intent',
    'sentiment.complaint': 'Complaint',
    'sentiment.spam': 'Spam / Filtered',

    // Empty states
    'empty.no_accounts': 'No social pages connected yet',
    'empty.no_accounts_cta': 'Add your Page Access Token to manage real pages',
    'empty.no_scheduled': 'No content scheduled yet',
    'empty.no_scheduled_cta': 'Create and schedule your first post in seconds',
    'empty.no_comments': 'All caught up! No pending comments',

    // Common
    'time.today': 'Today',
    'time.7days': 'Last 7 Days',
    'time.30days': 'Last 30 Days',
    'time.90days': 'Last 90 Days',
    'common.recommended_time': 'Recommended Posting Window',
    'common.confidence': 'Audience activity alignment',
  },
};

const I18nContext = createContext<I18nContextType>({
  language: 'ar',
  direction: 'rtl',
  setLanguage: () => {},
  t: (key) => key,
});

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('zayra_lang') || localStorage.getItem('restoviral_lang');
    return saved === 'en' || saved === 'ar' ? saved : 'ar';
  });

  const direction = language === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    localStorage.setItem('zayra_lang', language);
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
  }, [language, direction]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: string, fallback?: string): string => {
    const langDict = translations[language] || translations.ar;
    return langDict[key] || fallback || key;
  };

  return (
    <I18nContext.Provider value={{ language, direction, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => useContext(I18nContext);
