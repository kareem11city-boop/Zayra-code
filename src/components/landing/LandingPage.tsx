import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import { ZayraLogo } from '../common/ZayraLogo';
import heroStudioImg from '../../assets/images/zayra_hero_studio_1797478758244.jpg';
import showcaseImg from '../../assets/images/zayra_brand_showcase_1797478761310.jpg';
import socialReelImg from '../../assets/images/zayra_social_reel_1797478759470.jpg';
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  TrendingUp,
  MessageSquareText,
  CalendarCheck,
  Share2,
  Key,
  Globe,
  Sun,
  Moon,
  ChevronDown,
  Check,
  ShieldCheck,
  Layers,
} from 'lucide-react';

interface LandingPageProps {
  onEnterApp: () => void;
  onOpenTokenGuide: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterApp, onOpenTokenGuide }) => {
  const { theme, toggleTheme, isAuthenticated } = useApp();
  const { language, setLanguage, direction } = useI18n();

  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [weeklyPosts, setWeeklyPosts] = useState<number>(6);
  const [branchesCount, setBranchesCount] = useState<number>(1);

  const estimatedHoursSaved = Math.round(weeklyPosts * branchesCount * 3.5);
  const estimatedMarketingSavings = Math.round(branchesCount * 920);

  const features = [
    {
      icon: <Sparkles className="w-5 h-5 text-[#C87D55]" />,
      code: '01',
      title: 'استوديو التصميم وصناعة المحتوى',
      desc: 'توليد نصوص تسويقية فاخرة، هوكات أول 3 ثوانٍ، وتوجيهات بصرية متكاملة تناسب هوية علامتك التجارية.',
    },
    {
      icon: <Key className="w-5 h-5 text-[#C87D55]" />,
      code: '02',
      title: 'ربط مباشر عبر توكن الصفحة الرسمي',
      desc: 'دليل تفاعلي خطوة بخطوة لاستخراج Page Access Token والتحقق الفوري من صلاحيته عبر Meta Graph API.',
    },
    {
      icon: <MessageSquareText className="w-5 h-5 text-[#C87D55]" />,
      code: '03',
      title: 'رادار التعليقات والرد الذكي',
      desc: 'تحليل نبرة الرسائل وتصنيف استفسارات الأسعار والحجوزات، مع اقتراح ردود فورية قبل الاعتماد.',
    },
    {
      icon: <CalendarCheck className="w-5 h-5 text-[#C87D55]" />,
      code: '04',
      title: 'جدول النشر التلقائي الذكي',
      desc: 'تنظيم حملاتك الأسبوعية وجدولة المنشورات في ساعات ذروة تفاعل جمهورك عبر كافة المنصات.',
    },
    {
      icon: <TrendingUp className="w-5 h-5 text-[#C87D55]" />,
      code: '05',
      title: 'المدير التنفيذي وفرص النمو',
      desc: 'استشاري تسويق ذكي يقترح حملات ومحتوى متجدداً مبنياً على مجال عملك وأهدافك.',
    },
    {
      icon: <Share2 className="w-5 h-5 text-[#C87D55]" />,
      code: '06',
      title: 'حملات إعلانية مدفوعة موجهة',
      desc: 'تصميم هيكل الحملات الإعلانية على إنستغرام وتيك توك وفيسبوك مع توزيع الميزانية والاختبارات.',
    },
  ];

  const pricingPlans = [
    {
      name: 'باقة الانطلاق · Starter',
      price: '$49',
      period: '/شهرياً',
      desc: 'للعلامات الناشئة والمشاريع الفردية',
      features: [
        'ربط حسابين رسميين بالتوكن الحي',
        '50 رصيد توليد محتوى ذكي شهرياً',
        'دليل استخراج توكن الصفحات والتحقق المباشر',
        'جدول النشر الذكي وإدارة المسودات',
      ],
      popular: false,
      cta: 'ابدأ الآن',
    },
    {
      name: 'باقة الاستوديو · Pro',
      price: '$99',
      period: '/شهرياً',
      desc: 'الخيار القياسي للعلامات التجارية المتوسعة والوكالات',
      features: [
        'ربط غير محدود للصفحات (Meta, TikTok, Snap)',
        '500 رصيد توليد محتوى وحملات شهرياً',
        'المدير التنفيذي الذكي ورادار التعليقات',
        'تقارير أداء لحظية ومزامنة سحابية',
      ],
      popular: true,
      cta: 'انطلق مع باقة الاستوديو',
    },
    {
      name: 'باقة المجموعات · Enterprise',
      price: '$199',
      period: '/شهرياً',
      desc: 'للمجموعات التجارية والوكالات متعددة الفروع',
      features: [
        '5,000 رصيد ذكاء اصطناعي شهرياً',
        'إدارة متعددة الفروع والمساحات',
        'صلاحيات فرق العمل والتحكم المركزي',
        'أولوية المزامنة والدعم المباشر',
      ],
      popular: false,
      cta: 'ابدأ حساب الأعمال',
    },
  ];

  const faqs = [
    {
      q: 'كيف أبدأ بإدارة صفحتي الحقيقية على Zayra Studio؟',
      a: 'سجّل حسابك بالبريد الإلكتروني أو بحساب Google، ثم أدخل اسم علامتك التجارية واتبع الخطوات الإرشادية للحصول على Page Access Token ولصقه لتبدأ الإدارة والنشر فوراً.',
    },
    {
      q: 'هل توجد بيانات تجريبية أو وهمية داخل لوحة التحكم؟',
      a: 'لا على الإطلاق. كل الأرقام والمنشورات والصفحات داخل حسابك تعكس فقط صفحاتك المربوطة فعلياً بالتوكن والمحتوى الذي تنشئه بنفسك.',
    },
    {
      q: 'هل يدعم الاستوديو المحتوى العربي والإنجليزي؟',
      a: 'نعم، يدعم Zayra Studio صياغة المحتوى باللهجات العربية الراقية والفصحى المعاصرة وكذلك الإنجليزية مع واجهة كاملة ثنائية الاتجاه (RTL / LTR).',
    },
    {
      q: 'كيف يتم تأمين توكنات الصفحات؟',
      a: 'تُحفظ التوكنات في قاعدة بيانات Cloud SQL معزولة لكل حساب، وتُفحص صلاحيتها عبر نقاط التحقق الرسمية قبل أي عملية نشر.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#0E0E10] text-[#171614] dark:text-[#F5F2EB] selection:bg-[#C87D55] selection:text-[#0E0E10] overflow-x-hidden transition-colors">
      {/* Top Navbar */}
      <nav className="sticky top-0 z-50 bg-[#FAF8F4]/90 dark:bg-[#0E0E10]/85 backdrop-blur-xl border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <ZayraLogo variant="full" size="md" />

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-7 text-xs font-semibold text-[#68635B] dark:text-[#A19E95]">
            <a href="#features" className="hover:text-[#C87D55] transition whitespace-nowrap">
              القدرات الإبداعية
            </a>
            <button
              onClick={onOpenTokenGuide}
              className="hover:text-[#C87D55] transition flex items-center gap-1.5 whitespace-nowrap text-[#C87D55] font-bold"
            >
              <Key className="w-3.5 h-3.5" />
              <span>دليل التوكن</span>
            </button>
            <a href="#calculator" className="hover:text-[#C87D55] transition whitespace-nowrap">
              حاسبة التوفير
            </a>
            <a href="#pricing" className="hover:text-[#C87D55] transition whitespace-nowrap">
              الباقات
            </a>
            <a href="#faq" className="hover:text-[#C87D55] transition whitespace-nowrap">
              الأسئلة الشائعة
            </a>
          </div>

          {/* Action Cluster */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
              className="px-3 py-2 rounded-xl bg-black/[0.04] dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-xs font-bold flex items-center gap-1.5 hover:border-[#C87D55]/50 transition whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[#C87D55]" />
              <span className="hidden sm:inline">{language === 'ar' ? 'EN' : 'عربي'}</span>
            </button>

            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl bg-black/[0.04] dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 transition shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#C87D55]" />
              ) : (
                <Moon className="w-4 h-4 text-[#68635B]" />
              )}
            </button>

            <button
              onClick={onEnterApp}
              className="flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] font-extrabold text-xs sm:text-sm transition shadow-lg shadow-[#C87D55]/20 active:scale-95 whitespace-nowrap shrink-0"
            >
              <span>{isAuthenticated ? 'فتح الاستوديو' : 'دخول / إنشاء حساب'}</span>
              {direction === 'rtl' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-14 pb-20 px-4 sm:px-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Editorial Copy */}
          <div className="lg:col-span-6 space-y-6 text-right">
            <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C87D55]">
              ZAYRA STUDIO · CREATIVE SOCIAL ATELIER
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.2rem] font-black leading-[1.15] tracking-tight text-[#171614] dark:text-[#F5F2EB]">
              <span className="text-[#C87D55]">زايرا ستوديو</span> — استوديو إبداعي ذكي لأصحاب المشاريع والوكالات
            </h1>

            <p className="text-sm sm:text-base text-[#68635B] dark:text-[#A19E95] leading-relaxed max-w-xl">
              منصة شاملة لمختلف القطاعات والأعمال: سجّل حسابك، اربط صفحاتك الرسمية بالتوكن الحقيقي، ودع محرك الذكاء الاصطناعي يتكيّف تلقائياً مع مجال مشروعك لصناعة المحتوى وإدارة الحملات.
            </p>

            {/* Quick Workflow Rail */}
            <div className="grid grid-cols-3 gap-3 pt-1 border-y border-black/[0.08] dark:border-[#F5F2EB]/[0.08] py-4 text-xs">
              <div>
                <div className="font-mono-num text-[#C87D55] font-bold text-sm">01</div>
                <div className="font-bold mt-0.5">تسجيل الحساب</div>
                <div className="text-[11px] text-[#68635B] dark:text-[#A19E95]">بالبريد أو Google</div>
              </div>
              <div>
                <div className="font-mono-num text-[#C87D55] font-bold text-sm">02</div>
                <div className="font-bold mt-0.5">ربط التوكن</div>
                <div className="text-[11px] text-[#68635B] dark:text-[#A19E95]">خطوة بخطوة مع الفحص</div>
              </div>
              <div>
                <div className="font-mono-num text-[#C87D55] font-bold text-sm">03</div>
                <div className="font-bold mt-0.5">إدارة حية</div>
                <div className="text-[11px] text-[#68635B] dark:text-[#A19E95]">محتوى ونشر فوري</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <button
                onClick={onEnterApp}
                className="px-7 py-3.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] font-black text-sm shadow-xl shadow-[#C87D55]/20 transition active:scale-95 flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <span>ابدأ مجاناً وأدِر صفحتك</span>
                {direction === 'rtl' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
              </button>

              <button
                onClick={onOpenTokenGuide}
                className="px-6 py-3.5 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.12] hover:border-[#C87D55]/60 font-bold text-sm transition flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Key className="w-4 h-4 text-[#C87D55]" />
                <span>دليل استخراج التوكن</span>
              </button>
            </div>
          </div>

          {/* Bespoke Editorial Visual Composition */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-3xl overflow-hidden border border-black/[0.08] dark:border-[#F5F2EB]/[0.1] bg-[#16161A] shadow-2xl">
              <div className="relative aspect-[16/10] overflow-hidden">
                <img
                  src={heroStudioImg}
                  alt="Zayra Studio Creative Workspace"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E10] via-[#0E0E10]/20 to-transparent" />
                <div className="absolute bottom-4 right-5 left-5 flex items-end justify-between gap-4">
                  <div className="text-right">
                    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#D99B72]">
                      LIVE GRAPH CONNECTION
                    </div>
                    <div className="text-sm sm:text-base font-bold text-[#F5F2EB] mt-0.5">
                      مزامنة مباشرة مع صفحات فيسبوك وإنستغرام وتيك توك
                    </div>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-[#C87D55] shrink-0">
                    Graph v20.0
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl overflow-hidden border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] bg-white dark:bg-[#16161A]">
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={showcaseImg}
                    alt="Zayra Studio Multi-Industry Brand Showcase"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3.5 text-right">
                  <div className="text-xs font-bold">توجيه بصري فاخر</div>
                  <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-0.5">
                    توليد نصوص وإخراج متناسق مع هوية علامتك
                  </div>
                </div>
              </div>

              <div className="rounded-2xl overflow-hidden border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] bg-white dark:bg-[#16161A]">
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={socialReelImg}
                    alt="Signature Content Creation"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3.5 text-right">
                  <div className="text-xs font-bold">تحليل وأتمتة متكاملة</div>
                  <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] mt-0.5">
                    جدولة تلقائية ورادار للردود الفورية
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported Sectors Grid */}
      <section className="py-16 px-4 sm:px-8 max-w-7xl mx-auto space-y-8 border-t border-black/[0.07] dark:border-[#F5F2EB]/[0.08]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-right">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87D55]">
              ADAPTIVE INDUSTRY ENGINE
            </div>
            <h2 className="text-2xl sm:text-3xl font-black mt-1">
              ذكاء اصطناعي يتكيّف تلقائياً مع مجال مشروعك
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95] max-w-md">
            بمجرد اختيار نشاطك التجاري أثناء التسجيل، يخصّص زايرا ستوديو الهوكات، خطط المحتوى، واستراتيجيات الحملات الإعلانية لقطاعك تلقائياً.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-right">
          {[
            { code: '01', title: 'المتاجر الإلكترونية والبيع بالتجزئة', desc: 'إطلاق المنتجات، مراجعات العملاء، وزيادة التحويلات والمبيعات المباشرة.' },
            { code: '02', title: 'العقارات والمقاولات والديكور', desc: 'استعراض المشاريع والوحدات، كسب ثقة المستثمرين، وتوليد عملاء جادين.' },
            { code: '03', title: 'العيادات والخدمات الطبية والتجميل', desc: 'محتوى توعوي راقٍ، قصص نجاح الحالات، وزيادة الحجوزات الموثوقة.' },
            { code: '04', title: 'الشركات التقنية والخدمات المهنية', desc: 'بناء السلطة الفكرية، شرح الحلول، وجذب عملاء الشركات B2B.' },
            { code: '05', title: 'صناع المحتوى والعلامات الشخصية', desc: 'أفكار ريلز عالية الانتشار، تنمية الجمهور، وبناء هوية شخصية متماسكة.' },
            { code: '06', title: 'المطاعم والمقاهي والضيافة', desc: 'إبراز التجربة، تغطية المواسم والعروض، وتنشيط الزيارات والطلبات.' },
          ].map((sector) => (
            <div
              key={sector.code}
              className="p-5 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] flex items-start gap-3.5"
            >
              <span className="font-mono-num text-xs font-black text-[#C87D55] pt-0.5 shrink-0">{sector.code}</span>
              <div>
                <h3 className="text-sm font-bold">{sector.title}</h3>
                <p className="text-xs text-[#68635B] dark:text-[#A19E95] mt-1 leading-relaxed">{sector.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Capabilities Grid */}
      <section id="features" className="py-18 px-4 sm:px-8 max-w-7xl mx-auto space-y-10 border-t border-black/[0.07] dark:border-[#F5F2EB]/[0.08]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-right">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87D55]">
              ARCHITECTURE · CAPABILITIES
            </div>
            <h2 className="text-2xl sm:text-4xl font-black mt-1">
              منظومة إبداعية كاملة لإدارة حضورك الرقمي
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95] max-w-md">
            كل أداة في زايرا ستوديو مصممة لتعمل على بيانات صفحتك الحقيقية فقط بدون قوالب مكررة.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((feat) => (
            <div
              key={feat.code}
              className="p-6 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 transition space-y-3 text-right"
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#FAF8F4] dark:bg-[#1E1E24] border border-black/[0.06] dark:border-[#F5F2EB]/[0.08] flex items-center justify-center">
                  {feat.icon}
                </div>
                <span className="font-mono-num text-xs font-bold text-[#68635B] dark:text-[#A19E95]">
                  {feat.code}
                </span>
              </div>
              <h3 className="text-base font-bold">{feat.title}</h3>
              <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95] leading-relaxed">
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ROI & Time Savings Calculator */}
      <section id="calculator" className="py-16 px-4 sm:px-8 max-w-5xl mx-auto">
        <div className="p-7 sm:p-10 rounded-3xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.09] space-y-7 text-right">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87D55]">
              EFFICIENCY CALCULATOR
            </div>
            <h2 className="text-2xl sm:text-3xl font-black mt-1">
              احسب الوقت والتكلفة التي توفرها مع Zayra Studio
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-[#68635B] dark:text-[#A19E95] mb-2">
                عدد المنشورات أسبوعياً:{' '}
                <span className="font-mono-num text-[#C87D55] font-extrabold text-base">{weeklyPosts}</span>
              </label>
              <input
                type="range"
                min="2"
                max="14"
                value={weeklyPosts}
                onChange={(e) => setWeeklyPosts(Number(e.target.value))}
                className="w-full accent-[#C87D55] h-2 bg-black/10 dark:bg-[#0E0E10] rounded-lg cursor-pointer"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#68635B] dark:text-[#A19E95] mb-2">
                عدد الصفحات أو الفروع:{' '}
                <span className="font-mono-num text-[#C87D55] font-extrabold text-base">{branchesCount}</span>
              </label>
              <input
                type="range"
                min="1"
                max="10"
                value={branchesCount}
                onChange={(e) => setBranchesCount(Number(e.target.value))}
                className="w-full accent-[#C87D55] h-2 bg-black/10 dark:bg-[#0E0E10] rounded-lg cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
            <div className="p-5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.07]">
              <div className="text-xs text-[#68635B] dark:text-[#A19E95]">ساعات العمل الموفرة شهرياً</div>
              <div className="font-mono-num text-3xl font-black text-[#C87D55] mt-1">
                +{estimatedHoursSaved} ساعة
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.06] dark:border-[#F5F2EB]/[0.07]">
              <div className="text-xs text-[#68635B] dark:text-[#A19E95]">الوفر التقديري من تكلفة الإدارة الشهرية</div>
              <div className="font-mono-num text-3xl font-black text-[#171614] dark:text-[#F5F2EB] mt-1">
                ${estimatedMarketingSavings}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-18 px-4 sm:px-8 max-w-7xl mx-auto space-y-10">
        <div className="text-center space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87D55]">
            SUBSCRIPTION TIERS
          </div>
          <h2 className="text-3xl sm:text-4xl font-black">باقات مرنة لحجم علامتك التجارية</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pricingPlans.map((plan, i) => (
            <div
              key={i}
              className={`p-7 rounded-3xl border flex flex-col justify-between gap-6 text-right ${
                plan.popular
                  ? 'bg-white dark:bg-[#16161A] border-[#C87D55] copper-glow'
                  : 'bg-white dark:bg-[#16161A] border-black/[0.08] dark:border-[#F5F2EB]/[0.08]'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold">{plan.name}</h3>
                  {plan.popular && (
                    <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#C87D55]">
                      RECOMMENDED
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#68635B] dark:text-[#A19E95]">{plan.desc}</p>

                <div className="flex items-baseline gap-1.5 pt-1">
                  <span className="font-mono-num text-4xl font-black">{plan.price}</span>
                  <span className="text-xs text-[#68635B] dark:text-[#A19E95]">{plan.period}</span>
                </div>

                <ul className="space-y-2.5 text-xs pt-4 border-t border-black/[0.08] dark:border-[#F5F2EB]/[0.08]">
                  {plan.features.map((f, idx) => (
                    <li key={idx} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#C87D55] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={onEnterApp}
                className={`w-full py-3 rounded-xl text-xs font-extrabold transition active:scale-95 ${
                  plan.popular
                    ? 'bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10]'
                    : 'bg-black/[0.06] dark:bg-[#1E1E24] hover:border-[#C87D55]/50 border border-transparent'
                }`}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 px-4 sm:px-8 max-w-4xl mx-auto space-y-6 text-right">
        <div className="text-center space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87D55]">FAQ</div>
          <h2 className="text-2xl sm:text-3xl font-black">الأسئلة الشائعة حول Zayra Studio</h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08]"
            >
              <button
                onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
                className="w-full flex items-center justify-between text-right font-bold text-sm gap-4"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-[#C87D55] shrink-0 transition ${activeFaq === idx ? 'rotate-180' : ''}`}
                />
              </button>
              {activeFaq === idx && (
                <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95] mt-3 pt-3 border-t border-black/[0.06] dark:border-[#F5F2EB]/[0.08] leading-relaxed">
                  {faq.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 px-4 sm:px-8 max-w-5xl mx-auto text-center">
        <div className="p-8 sm:p-12 rounded-3xl bg-[#16161A] border border-[#C87D55]/35 text-[#F5F2EB] space-y-5">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#C87D55]">
            <ShieldCheck className="w-4 h-4" />
            <span>PRODUCTION WORKSPACE READY</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black">جاهز لربط صفحتك وإدارة علامتك باحترافية؟</h2>
          <p className="text-xs sm:text-sm text-[#A19E95] max-w-xl mx-auto">
            أنشئ حسابك الآن، أضف معلومات صفحتك وتوكن الربط في خطوات بسيطة، وابدأ النشر والتحليل الحقيقي.
          </p>
          <button
            onClick={onEnterApp}
            className="px-8 py-3.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] font-black text-sm transition active:scale-95"
          >
            تسجيل الدخول أو إنشاء حساب جديد
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-black/[0.08] dark:border-[#F5F2EB]/[0.08] py-8 px-4 sm:px-8 text-center text-xs text-[#68635B] dark:text-[#A19E95] space-y-3">
        <div className="flex flex-wrap items-center justify-center gap-4">
          <button onClick={onOpenTokenGuide} className="hover:text-[#C87D55] transition">
            دليل استخراج التوكن
          </button>
          <span>·</span>
          <button onClick={onEnterApp} className="hover:text-[#C87D55] transition">
            دخول المنصة
          </button>
          <span>·</span>
          <span>Zayra Studio Creative Marketing</span>
        </div>
        <p>© 2026 Zayra Studio. جميع الحقوق محفوظة.</p>
      </footer>
    </div>
  );
};
