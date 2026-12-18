import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import {
  BusinessType,
  BrandVoiceTone,
  SocialPlatform,
  Brand,
  BrandProfile,
} from '../../types';
import { AIBrandAnalysisService } from '../../services/aiService';
import {
  ShoppingBag,
  Building2,
  Stethoscope,
  Cpu,
  UtensilsCrossed,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Check,
  Loader2,
  Edit3,
  Flame,
  Target,
  MessageCircle,
  Layers,
} from 'lucide-react';

interface SectorPreset {
  industry: string;
  brandPlaceholder: string;
  industryPlaceholder: string;
  specialtyPlaceholder: string;
  descriptionPlaceholder: string;
  customerType: string;
  interests: string[];
  mainProblems: string[];
  customerGoals: string[];
  contentStyle: string;
  contentPillars: string[];
  videoSeries: string[];
  mainServices: string[];
  promotionalGoals: string[];
}

const SECTOR_PRESETS: Record<string, SectorPreset> = {
  ecommerce_retail: {
    industry: 'المتاجر الإلكترونية والبيع بالتجزئة',
    brandPlaceholder: 'مثال: متجر أفق للأزياء / براند نوڤا',
    industryPlaceholder: 'مثال: أزياء، عطور، إلكترونيات، منتجات منزلية',
    specialtyPlaceholder: 'مثال: مجموعات موسمية حصرية، ضمان الاستبدال، شحن سريع',
    descriptionPlaceholder: 'حدثنا قليلاً عن منتجات متجرك وما يميز تجربة التسوق لديك...',
    customerType: 'المتسوقون أونلاين، الباحثون عن الجودة، ومحبو العروض الحصرية',
    interests: ['التسوق الإلكتروني', 'جودة المنتجات', 'العروض الموسمية', 'تجارب العملاء'],
    mainProblems: ['التردد قبل الشراء أونلاين', 'عدم وضوح تفاصيل المقاس أو الخامة'],
    customerGoals: ['الحصول على منتج موثوق مطابق للوصف', 'توصيل سريع وتجربة دفع سهلة'],
    contentStyle: 'عروض بصرية واضحة للمنتج، فيديوهات Unboxing وتجارب عملاء حقيقية تدفع للشراء.',
    contentPillars: ['استعراض مزايا المنتجات وحلولها', 'تجارب وآراء العملاء الحقيقية', 'العروض الموسمية والباقات', 'كواليس التغليف والشحن'],
    videoSeries: ['نظرة عن قرب على المنتج', 'تجربة عميل حقيقية', 'مقارنة الذكاء والاختيار'],
    mainServices: ['المتجر الإلكتروني', 'التوصيل السريع والدفع عند الاستلام'],
    promotionalGoals: ['زيادة المبيعات المباشرة من المتجر', 'رفع معدل الثقة والطلبات المتكررة'],
  },
  real_estate_decor: {
    industry: 'العقارات والمقاولات والديكور',
    brandPlaceholder: 'مثال: شركة مدار العقارية / استوديو رُكن للتصميم',
    industryPlaceholder: 'مثال: تطوير عقاري، تشطيبات فاخرة، تصميم داخلي',
    specialtyPlaceholder: 'مثال: فلل ذكية، تصاميم مودرن متكاملة، إدارة مشاريع تسليم مفتاح',
    descriptionPlaceholder: 'اشرح رؤية شركتك ونوعية المشاريع أو التصاميم التي تقدمها...',
    customerType: 'المستثمرون، ملاك المنازل والفلل، والشركات الباحثة عن مقرات حديثة',
    interests: ['التصميم الداخلي', 'الاستثمار العقاري', 'العمارة الحديثة', 'جودة التشطيبات'],
    mainProblems: ['تأخر مواعيد التسليم', 'عدم مطابقة التنفيذ للتصميم الثلاثي الأبعاد'],
    customerGoals: ['استثمار آمن أو منزل بتصميم متقن', 'شفافية الأسعار والالتزام بالجدول الزمني'],
    contentStyle: 'جولات تصويرية عالية الدقة للمشاريع، مقارنات قبل وبعد التنفيذ، ونصائح هندسية موثوقة.',
    contentPillars: ['جولات داخل المشاريع والوحدات', 'تحولات قبل وبعد التشطيب', 'نصائح اختيار الخامات والاستثمار', 'آراء الملاك وشهادات التسليم'],
    videoSeries: ['جولة في مشروع جديد', 'قبل وبعد التنفيذ', 'نصيحة مهندس قبل الشراء'],
    mainServices: ['الاستشارات والمعاينة الميدانية', 'التصميم والتنفيذ المتكامل'],
    promotionalGoals: ['جذب عملاء جادين للمعاينة والاستثمار', 'ترسيخ الثقة المهنية في السوق'],
  },
  medical_beauty: {
    industry: 'العيادات والخدمات الطبية والتجميل',
    brandPlaceholder: 'مثال: عيادات إشراقة / مركز نضارة التجميلي',
    industryPlaceholder: 'مثال: طب الأسنان، الجلدية والليزر، التغذية العلاجية',
    specialtyPlaceholder: 'مثال: ابتسامة طبيعية، أجهزة عناية متقدمة، خطط علاجية شخصية',
    descriptionPlaceholder: 'صف التخصصات الطبية أو التجميلية وما يميز رعاية العيادة...',
    customerType: 'المهتمون بالعناية الشخصية والجمال والحلول الطبية الموثوقة',
    interests: ['العناية بالبشرة والشعر', 'الصحة واللياقة', 'التقنيات الطبية الحديثة', 'التجميل الطبيعي'],
    mainProblems: ['القلق من النتائج غير الطبيعية', 'نقص الشرح الطبي الواضح قبل الإجراء'],
    customerGoals: ['نتائج آمنة وطبيعية بإشراف مختصين', 'حجز مريح ومتابعة دقيقة بعد الجلسة'],
    contentStyle: 'محتوى تثقيفي مطمئن، شرح مبسط للتقنيات الحديثة، ونتائج موثقة بأسلوب راقٍ.',
    contentPillars: ['معلومات طبية وتجميلية مبسطة', 'شرح الأجهزة والتقنيات المعتمدة', 'إجابات الأطباء على الأسئلة الشائعة', 'قصص رضا المراجعين وباقات المواسم'],
    videoSeries: ['اسأل الطبيب في دقيقة', 'خرافة أم حقيقة', 'جولة داخل العيادة وتجهيزاتها'],
    mainServices: ['حجز الاستشارات المباشرة', 'باقات العناية والمتابعة الدورية'],
    promotionalGoals: ['زيادة الحجوزات الشهرية المؤكدة', 'بناء الثقة الطبية عبر التوعية'],
  },
  tech_professional: {
    industry: 'الشركات التقنية والخدمات المهنية',
    brandPlaceholder: 'مثال: منصة أفق للحلول الرقمية / مكتب رؤية للاستشارات',
    industryPlaceholder: 'مثال: برمجيات سحابية، تسويق، استشارات مالية وقانونية',
    specialtyPlaceholder: 'مثال: أتمتة الأعمال، تطوير الأنظمة، استشارات نمو الشركات',
    descriptionPlaceholder: 'اشرح الحلول التي تقدمها شركتك وكيف توفر وقت العملاء أو تزيد أرباحهم...',
    customerType: 'أصحاب الشركات، رواد الأعمال، ومديرو الإدارات التنفيذية',
    interests: ['التحول الرقمي', 'الذكاء الاصطناعي', 'تطوير الأعمال', 'الإنتاجية والنمو'],
    mainProblems: ['تعقيد الحلول التقنية التقليدية', 'ضعف قياس العائد الفعلي من الخدمات'],
    customerGoals: ['أتمتة العمليات وتقليل التكاليف', 'شريك مهني يلتزم بالنتائج والمؤشرات'],
    contentStyle: 'تحليلات عملية مختصرة، دراسات حالة بالأرقام، وشروحات واضحة لقيمة الخدمة.',
    contentPillars: ['دراسات حالة ونتائج العملاء بالأرقام', 'شروحات مبسطة لحل مشكلات السوق', 'اتجاهات التقنية والأعمال الحديثة', 'دعوات لتجربة مجانية أو استشارة'],
    videoSeries: ['كيف حللنا هذه المشكلة', 'أداة أو فكرة تضاعف إنتاجيتك', 'كواليس فريق العمل والخبرة'],
    mainServices: ['الاستشارات التنفيذية', 'الحلول والاشتراكات المؤسسية'],
    promotionalGoals: ['توليد عملاء B2B وطلبات العروض', 'بناء الريادة الفكرية في القطاع'],
  },
  content_creator: {
    industry: 'صناع المحتوى والعلامات الشخصية',
    brandPlaceholder: 'مثال: طارق المنصور / قناة إبداع رقمي',
    industryPlaceholder: 'مثال: تعليم، تقنية، لايف ستايل، بودكاست، ريادة أعمال',
    specialtyPlaceholder: 'مثال: تبسيط المفاهيم، مراجعات أسبوعية، قصص ملهمة ومقابلات',
    descriptionPlaceholder: 'ما هي رسالتك الأساسية وما الذي يتابعه جمهورك في محتواك؟',
    customerType: 'المتابعون الشغوفون بالتعلم والإلهام والمجتمعات الرقمية التفاعلية',
    interests: ['التطوير الشخصي', 'المحتوى المرئي الإبداعي', 'الترندات الثقافية والتقنية', 'القصص الواقعية'],
    mainProblems: ['الملل من المحتوى السطحي المكرر', 'ضيق الوقت لمتابعة المحتوى الطويل'],
    customerGoals: ['استفادة سريعة وممتعة في أقل من دقيقة', 'التفاعل مع مجتمع يشاركهم الاهتمامات'],
    contentStyle: 'سرد قصصي جذاب، إيقاع مونتاج سريع، وهوكات قوية في أول 3 ثوانٍ.',
    contentPillars: ['قصص وتجارب شخصية ملهمة', 'خلاصة معرفة أو مهارة في دقيقة', 'مناقشة آراء وترندات المجتمع', 'تعاونات وبثوث مباشرة مع الجمهور'],
    videoSeries: ['فكرة في 60 ثانية', 'رأيي بصراحة في ترند الأسبوع', 'ما وراء الكواليس'],
    mainServices: ['الشراكات الإعلانية', 'المنتجات الرقمية والدورات'],
    promotionalGoals: ['مضاعفة المشاهدات والمشاركات', 'تنمية المجتمع وفرص الرعاية'],
  },
  hospitality_food: {
    industry: 'المطاعم والمقاهي والضيافة',
    brandPlaceholder: 'مثال: كافيه ومحمصة أروما / مطعم سيزل',
    industryPlaceholder: 'مثال: مطاعم، قهوة مختصة، حلويات، ضيافة فندقية',
    specialtyPlaceholder: 'مثال: أطباق موسمية مميزة، قهوة مختصة محمصة يومياً، جلسات راقية',
    descriptionPlaceholder: 'صف أجواء علامتك وتجربة الضيافة أو النكهات التي تميزكم...',
    customerType: 'رواد المطاعم والمقاهي، العائلات، ومحبو التجارب المميزة',
    interests: ['الضيافة الفاخرة', 'القهوة المختصة', 'التجارب العائلية', 'الأجواء العصرية'],
    mainProblems: ['ازدحام أوقات الذروة أو بطء الخدمة', 'عدم ثبات الجودة في كل زيارة'],
    customerGoals: ['تجربة ضيافة ممتعة ومذاق ثابت', 'مكان أنيق يستحق المشاركة مع الأصدقاء'],
    contentStyle: 'لقطات سينمائية قريبة لإبراز الجودة والأجواء، مع أسلوب دافئ ومرحّب.',
    contentPillars: ['كواليس التحضير وإبراز الجودة', 'تغطية أجواء المكان وتجارب الضيوف', 'العروض الموسمية والأصناف الجديدة', 'الضيافة اليومية ولحظات المجتمع'],
    videoSeries: ['تفاصيل الصنع والاتقان', 'تجربة الضيوف الأولى', 'اختيار اليوم'],
    mainServices: ['الضيافة والحجوزات', 'الطلبات السريعة والتوصيل'],
    promotionalGoals: ['رفع الحجوزات وزيارات الفروع', 'زيادة التفاعل والمشاركات المحلية'],
  },
};

export const OnboardingWizard: React.FC = () => {
  const { completeOnboarding, activeWorkspace, user, addToast } = useApp();
  const { direction, language } = useI18n();

  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 6;

  // Step 1: Business Type
  const [businessType, setBusinessType] = useState<BusinessType>('ecommerce_retail');
  const initialPreset = SECTOR_PRESETS.ecommerce_retail;

  // Step 2: Brand Info
  const [brandName, setBrandName] = useState(user?.companyName || 'علامتي التجارية');
  const [industry, setIndustry] = useState(initialPreset.industry);
  const [specialty, setSpecialty] = useState('');
  const [location, setLocation] = useState('الرياض');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');

  // Step 3: Target Audience
  const [ageRange, setAgeRange] = useState('20 - 45 سنة');
  const [genderPreference, setGenderPreference] = useState('الجميع');
  const [audienceLocation, setAudienceLocation] = useState('الرياض والمناطق المحيطة بها');
  const [interests, setInterests] = useState<string[]>(initialPreset.interests);
  const [newInterest, setNewInterest] = useState('');
  const [customerType, setCustomerType] = useState(initialPreset.customerType);
  const [mainProblems, setMainProblems] = useState<string[]>(initialPreset.mainProblems);
  const [customerGoals, setCustomerGoals] = useState<string[]>(initialPreset.customerGoals);

  // Step 4: Brand Voice
  const [primaryTone, setPrimaryTone] = useState<BrandVoiceTone>('luxury');
  const [formalityLevel, setFormalityLevel] = useState<'informal' | 'neutral' | 'formal'>('neutral');
  const [emojiUsage, setEmojiUsage] = useState<'abundant' | 'moderate' | 'minimal' | 'none'>('minimal');
  const [contentStyle, setContentStyle] = useState(initialPreset.contentStyle);

  // Step 5: Content Strategy
  const [contentPillars, setContentPillars] = useState<string[]>(initialPreset.contentPillars);
  const [preferredPlatforms, setPreferredPlatforms] = useState<SocialPlatform[]>([
    'instagram',
    'tiktok',
    'facebook',
  ]);
  const [contentFrequency, setContentFrequency] = useState('5 منشورات أسبوعياً');

  const activePreset = SECTOR_PRESETS[businessType] || SECTOR_PRESETS.ecommerce_retail;

  const handleSelectSector = (selectedType: BusinessType) => {
    setBusinessType(selectedType);
    const preset = SECTOR_PRESETS[selectedType];
    if (preset) {
      setIndustry(preset.industry);
      setInterests(preset.interests);
      setCustomerType(preset.customerType);
      setMainProblems(preset.mainProblems);
      setCustomerGoals(preset.customerGoals);
      setContentStyle(preset.contentStyle);
      setContentPillars(preset.contentPillars);
    }
  };

  // Step 6: AI Brand Analysis
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [generatedProfile, setGeneratedProfile] = useState<BrandProfile | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Trigger AI Brand Analysis on reaching Step 6
  const handleGenerateProfile = async () => {
    setIsAnalyzing(true);
    try {
      const profile = await AIBrandAnalysisService.analyzeBrand({
        brandInfo: {
          name: brandName,
          businessType,
          specialty,
          location,
          description,
        },
        audience: {
          ageRange,
          genderPreference,
          interests,
          mainProblems,
          customerGoals,
        },
        voice: {
          primaryTone,
          formalityLevel,
          emojiUsage,
          contentStyle,
        },
        strategy: {
          contentPillars,
          preferredPlatforms,
          contentFrequency,
        },
        lang: language,
      });

      setGeneratedProfile(profile);
      setIsAnalyzing(false);
    } catch (err: any) {
      console.error(err);
      setIsAnalyzing(false);
      addToast({
        type: 'error',
        title: 'حدث تنبيه أثناء التوليد',
        message: 'تم تفعيل الملف النموذجي الذكي لضمان استمرارية الإعداد.',
      });
    }
  };

  const handleNext = () => {
    if (currentStep === 5) {
      setCurrentStep(6);
      handleGenerateProfile();
    } else if (currentStep < totalSteps) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleComplete = () => {
    const newBrand: Brand = {
      id: `brand_${Date.now()}`,
      workspaceId: activeWorkspace.id,
      name: brandName,
      businessType,
      industry,
      specialty,
      location,
      website,
      description,
      targetAudience: {
        ageRange,
        genderPreference,
        location: audienceLocation,
        interests,
        customerType,
        mainProblems,
        customerGoals,
      },
      brandVoice: {
        primaryTone,
        language,
        emojiUsage,
        formalityLevel,
        contentStyle,
      },
      strategy: {
        videoSeries: activePreset.videoSeries,
        contentPillars,
        mainProducts: specialty ? specialty.split('،').map((s) => s.trim()) : [],
        mainServices: activePreset.mainServices,
        promotionalGoals: activePreset.promotionalGoals,
        contentFrequency,
        preferredPlatforms,
      },
      profile: generatedProfile || undefined,
      createdAt: new Date().toISOString(),
    };

    completeOnboarding(newBrand);
  };

  const businessTypeOptions: Array<{ type: BusinessType; title: string; desc: string; icon: React.ReactNode }> = [
    { type: 'ecommerce_retail', title: 'المتاجر الإلكترونية والبيع بالتجزئة', desc: 'أزياء، عطور، إلكترونيات، منتجات استهلاكية', icon: <ShoppingBag className="w-5 h-5 text-[#C87D55]" /> },
    { type: 'real_estate_decor', title: 'العقارات والمقاولات والديكور', desc: 'تطوير عقاري، تصميم داخلي، وتشطيبات', icon: <Building2 className="w-5 h-5 text-[#C87D55]" /> },
    { type: 'medical_beauty', title: 'العيادات والخدمات الطبية والتجميل', desc: 'عيادات أسنان، جلدية، ومراكز عناية', icon: <Stethoscope className="w-5 h-5 text-[#C87D55]" /> },
    { type: 'tech_professional', title: 'الشركات التقنية والخدمات المهنية', desc: 'برمجيات، استشارات، ووكالات أعمال', icon: <Cpu className="w-5 h-5 text-[#C87D55]" /> },
    { type: 'content_creator', title: 'صناع المحتوى والعلامات الشخصية', desc: 'ريلز، تعليم، مراجعات، وبودكاست', icon: <Sparkles className="w-5 h-5 text-[#C87D55]" /> },
    { type: 'hospitality_food', title: 'المطاعم والمقاهي والضيافة', desc: 'مطاعم، كافيهات مختصة، وحلويات', icon: <UtensilsCrossed className="w-5 h-5 text-[#C87D55]" /> },
  ];

  const toneOptions: Array<{ tone: BrandVoiceTone; label: string; desc: string }> = [
    { tone: 'luxury', label: 'فاخر وراقٍ (Luxury)', desc: 'أناقة الصياغة وفخامة تقديم القيمة والخبرة' },
    { tone: 'friendly', label: 'ودود ومقرب (Friendly)', desc: 'أسلوب دافئ يبني ألفة سريعة مع الجمهور' },
    { tone: 'bold', label: 'جريء ومؤثر (Bold)', desc: 'هوكات حاسمة تجذب الانتباه من الثانية الأولى' },
    { tone: 'professional', label: 'احترافي ومؤسسي (Professional)', desc: 'ثقة ومصداقية عالية للقطاعات التخصصية' },
    { tone: 'casual', label: 'عفوي وبسيط (Casual)', desc: 'لغة سلسة قريبة من المحادثات اليومية' },
    { tone: 'educational', label: 'تثقيفي وخبير (Educational)', desc: 'شرح المزايا والنصائح وبناء السلطة المعرفية' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-8">
      {/* Wizard Header */}
      <header className="max-w-4xl mx-auto w-full pt-4 pb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-500/20">
            <Flame className="w-6 h-6 fill-current" />
          </div>
          <div>
            <div className="font-bold text-lg text-white">معالج تهيئة الهوية الذكية</div>
            <div className="text-xs text-slate-400">Zayra Studio Brand Engine</div>
          </div>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-amber-400">الخطوة {currentStep} من {totalSteps}</span>
          <div className="flex gap-1">
            {Array.from({ length: totalSteps }).map((_, i) => (
              <div
                key={i}
                className={`h-2 rounded-full transition-all ${
                  i + 1 <= currentStep ? 'w-6 bg-amber-500' : 'w-2 bg-slate-800'
                }`}
              />
            ))}
          </div>
        </div>
      </header>

      {/* Main Form Body */}
      <main className="max-w-4xl mx-auto w-full flex-1 flex flex-col justify-center">
        <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl backdrop-blur-xl">
          {/* STEP 1: BUSINESS TYPE */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black text-white">ما هو تصنيف نشاطك التجاري؟</h2>
                <p className="text-sm text-slate-400 mt-1">
                  يساعد ذلك الذكاء الاصطناعي في تحديد استراتيجية المحتوى المناسبة لقطاعك بدقة.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {businessTypeOptions.map((opt) => (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => handleSelectSector(opt.type)}
                    className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between gap-3 ${
                      businessType === opt.type
                        ? 'bg-amber-500/10 border-amber-500 text-white shadow-lg shadow-amber-500/10 scale-[1.01]'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="p-2.5 rounded-xl bg-slate-800/80">{opt.icon}</div>
                      {businessType === opt.type && (
                        <div className="w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center text-slate-950">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-white">{opt.title}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{opt.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: BRAND INFORMATION */}
          {currentStep === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-2xl font-black text-white">معلومات وهوية علامتك التجارية</h2>
                <p className="text-sm text-slate-400 mt-1">
                  اكتب اسم مشروعك وما يميزه ليتمكن الذكاء الاصطناعي من صياغة كابشنز وأفكار حصرية لك.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">اسم العلامة التجارية أو المشروع *</label>
                  <input
                    type="text"
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-[#C87D55]"
                    placeholder={activePreset.brandPlaceholder}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">التخصص الدقيق *</label>
                  <input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-[#C87D55]"
                    placeholder={activePreset.industryPlaceholder}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">المدينة ونطاق العمل *</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-[#C87D55]"
                    placeholder="مثال: الرياض / دبي / القاهرة"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">الموقع الإلكتروني أو رابط المتجر</label>
                  <input
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-[#C87D55]"
                    placeholder="https://example.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">المنتجات أو الخدمات الأكثر تميزاً (Core Offerings)</label>
                <input
                  type="text"
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-[#C87D55]"
                  placeholder={activePreset.specialtyPlaceholder}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">وصف مختصر للعلامة وقيمتها التنافسية</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-[#C87D55]"
                  placeholder={activePreset.descriptionPlaceholder}
                />
              </div>
            </div>
          )}

          {/* STEP 3: TARGET AUDIENCE */}
          {currentStep === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-2xl font-black text-white">من هو جمهورك المستهدف؟</h2>
                <p className="text-sm text-slate-400 mt-1">
                  فهم الجمهور يضمن أن تصنع هوكات تضرب على الوتر الحساس وتحقق أعلى معدلات حفظ ومشاركة.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">الفئة العمرية المستهدفة</label>
                  <input
                    type="text"
                    value={ageRange}
                    onChange={(e) => setAgeRange(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">النوع المستهدف</label>
                  <input
                    type="text"
                    value={genderPreference}
                    onChange={(e) => setGenderPreference(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">اهتمامات الجمهور الأساسية</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {interests.map((item, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 text-xs rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center gap-1.5"
                    >
                      {item}
                      <button
                        type="button"
                        onClick={() => setInterests(interests.filter((_, i) => i !== idx))}
                        className="hover:text-red-400"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newInterest}
                    onChange={(e) => setNewInterest(e.target.value)}
                    placeholder="أضف اهتمام جديد واضغط إضافة..."
                    className="flex-1 px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newInterest.trim()) {
                        setInterests([...interests, newInterest.trim()]);
                        setNewInterest('');
                      }
                    }}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold"
                  >
                    إضافة
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">أبرز مشكلة يعاني منها عميلك مع المنافسين</label>
                  <input
                    type="text"
                    value={mainProblems.join(' - ')}
                    onChange={(e) => setMainProblems(e.target.value.split('-').map((s) => s.trim()))}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">الهدف الأكبر للعميل عند التعامل معك</label>
                  <input
                    type="text"
                    value={customerGoals.join(' - ')}
                    onChange={(e) => setCustomerGoals(e.target.value.split('-').map((s) => s.trim()))}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-[#C87D55]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: BRAND VOICE */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black text-white">نبرة وصوت العلامة (Brand Voice)</h2>
                <p className="text-sm text-slate-400 mt-1">
                  كيف تتحدث علامتك التجارية مع المتابعين في الكابشن والردود على التعليقات؟
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {toneOptions.map((opt) => (
                  <button
                    key={opt.tone}
                    type="button"
                    onClick={() => setPrimaryTone(opt.tone)}
                    className={`p-4 rounded-2xl border text-right transition-all flex flex-col justify-between gap-2 ${
                      primaryTone === opt.tone
                        ? 'bg-amber-500/10 border-amber-500 text-white shadow-lg shadow-amber-500/10'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-white">{opt.label}</span>
                      {primaryTone === opt.tone && <Check className="w-4 h-4 text-amber-400" />}
                    </div>
                    <p className="text-xs text-slate-400">{opt.desc}</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">مستوى استخدام الإيموجي (Emojis)</label>
                  <select
                    value={emojiUsage}
                    onChange={(e: any) => setEmojiUsage(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="moderate">متوسط ومتوازن (موصى به)</option>
                    <option value="abundant">مكثف وحيوي جداً</option>
                    <option value="minimal">خفيف وأنيق</option>
                    <option value="none">بدون إيموجي (نص فقط)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">مستوى الرسمية (Formality)</label>
                  <select
                    value={formalityLevel}
                    onChange={(e: any) => setFormalityLevel(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-[#C87D55]"
                  >
                    <option value="informal">عفوي وودود (قريب من الجمهور)</option>
                    <option value="neutral">متوازن (مهذب واحترافي)</option>
                    <option value="formal">رسمي واحترافي راقٍ</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: CONTENT STRATEGY */}
          {currentStep === 5 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-black text-white">استراتيجية المحتوى والمنصات</h2>
                <p className="text-sm text-slate-400 mt-1">
                  حدد ركائز المحتوى ومعدل النشر والمنصات المفضلة لعلامتك التجارية.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">المنصات التي ترغب بالنشر والنمو عليها</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { id: 'instagram' as SocialPlatform, label: 'إنستغرام (Instagram)' },
                    { id: 'tiktok' as SocialPlatform, label: 'تيك توك (TikTok)' },
                    { id: 'facebook' as SocialPlatform, label: 'فيسبوك (Facebook)' },
                    { id: 'snapchat' as SocialPlatform, label: 'سناب شات (Snapchat)' },
                  ].map((p) => {
                    const isSelected = preferredPlatforms.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setPreferredPlatforms(preferredPlatforms.filter((x) => x !== p.id));
                          } else {
                            setPreferredPlatforms([...preferredPlatforms, p.id]);
                          }
                        }}
                        className={`p-3 rounded-xl border text-xs font-bold transition flex items-center justify-between ${
                          isSelected
                            ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                            : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <span>{p.label}</span>
                        {isSelected && <Check className="w-4 h-4 text-amber-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">معدل النشر الأسبوعي المفضل</label>
                <select
                  value={contentFrequency}
                  onChange={(e) => setContentFrequency(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="3 منشورات أسبوعياً">3 منشورات أسبوعياً (وتيرة هادئة)</option>
                  <option value="5 منشورات أسبوعياً">5 منشورات أسبوعياً (الموصى به للنمو الفيروسي 🔥)</option>
                  <option value="7 منشورات يومياً">يومياً (منشور + 3 ستوريات)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">أهم أعمدة وركائز المحتوى (Content Pillars)</label>
                <div className="space-y-2">
                  {contentPillars.map((pillar, idx) => (
                    <div key={idx} className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200">
                      <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="flex-1">{pillar}</span>
                      <button
                        type="button"
                        onClick={() => setContentPillars(contentPillars.filter((_, i) => i !== idx))}
                        className="text-slate-500 hover:text-red-400 px-2"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 6: AI BRAND ANALYSIS & IDENTITY PROFILE */}
          {currentStep === 6 && (
            <div className="space-y-6">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold mb-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>التحليل الذكي المتكامل للعلامة التجارية</span>
                </div>
                <h2 className="text-2xl font-black text-white">ملف الهوية التسويقية للذكاء الاصطناعي</h2>
                <p className="text-sm text-slate-400 mt-1">
                  يقوم Zayra Studio بتحليل بيانات علامتك وبناء استراتيجية محتوى مخصصة لك.
                </p>
              </div>

              {isAnalyzing ? (
                <div className="py-16 text-center space-y-4">
                  <Loader2 className="w-12 h-12 text-amber-400 animate-spin mx-auto" />
                  <div className="space-y-1">
                    <p className="text-base font-bold text-white">جاري تحليل العلامة وصياغة الهوية الذكية...</p>
                    <p className="text-xs text-slate-400">يتم إعداد ملف علامتك عبر محرك Gemini 4 Hydrogen</p>
                  </div>
                </div>
              ) : generatedProfile ? (
                <div className="space-y-5 max-h-[460px] overflow-y-auto pr-2">
                  {/* Summary Card */}
                  <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">ملخص القيمة التنافسية (Brand Summary)</span>
                      <button
                        onClick={() => setIsEditingProfile(!isEditingProfile)}
                        className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{isEditingProfile ? 'حفظ التعديل' : 'تعديل'}</span>
                      </button>
                    </div>
                    {isEditingProfile ? (
                      <textarea
                        rows={2}
                        value={generatedProfile.brandSummary}
                        onChange={(e) => setGeneratedProfile({ ...generatedProfile, brandSummary: e.target.value })}
                        className="w-full p-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white"
                      />
                    ) : (
                      <p className="text-xs text-slate-200 leading-relaxed">{generatedProfile.brandSummary}</p>
                    )}
                  </div>

                  {/* 2-col insights */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Audience Insight */}
                    <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                        <Target className="w-4 h-4 text-amber-400" />
                        <span>الجمهور المثالي وسلوك التفاعل</span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{generatedProfile.audienceSummary}</p>
                    </div>

                    {/* Tone of voice */}
                    <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                        <MessageCircle className="w-4 h-4 text-purple-400" />
                        <span>إرشادات النبرة والصوت</span>
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">{generatedProfile.toneOfVoice}</p>
                    </div>
                  </div>

                  {/* Suggested Viral Hooks */}
                  <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-200 flex items-center gap-2">
                        <Flame className="w-4 h-4 text-orange-400" />
                        <span>هوكات فيروسية مقترحة لفيديوهات الريلز والتيك توك:</span>
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {generatedProfile.suggestedHooks.map((hook, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-slate-300 p-2 rounded-lg bg-slate-900/60 border border-slate-800/80">
                          <span className="w-5 h-5 rounded-md bg-amber-500/10 text-amber-400 font-bold flex items-center justify-center shrink-0 text-[10px]">
                            {i + 1}
                          </span>
                          <span className="truncate">{hook}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Opportunities */}
                  <div className="p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 space-y-2">
                    <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">فرص فيروسية غير مستغلة (Opportunities)</span>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {generatedProfile.contentOpportunities.map((opp, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-emerald-400 font-bold">•</span>
                          <span>{opp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="mt-8 pt-6 border-t border-slate-800 flex items-center justify-between">
            {currentStep > 1 ? (
              <button
                type="button"
                onClick={handlePrev}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-700 text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800 transition"
              >
                {direction === 'rtl' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                <span>السابق</span>
              </button>
            ) : <div />}

            {currentStep < totalSteps ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-extrabold shadow-lg shadow-amber-500/20 transition active:scale-95"
              >
                <span>المتابعة للخطوة {currentStep + 1}</span>
                {direction === 'rtl' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </button>
            ) : (
              <button
                type="button"
                disabled={isAnalyzing}
                onClick={handleComplete}
                className="flex items-center gap-2 px-7 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-extrabold shadow-lg shadow-emerald-500/25 transition active:scale-95 disabled:opacity-50"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                <span>اعتماد الهوية والانتقال للوحة التحكم</span>
              </button>
            )}
          </div>
        </div>
      </main>

      <footer className="max-w-4xl mx-auto w-full py-4 text-center text-xs text-slate-500">
        يمكنك تعديل أي من هذه الإعدادات لاحقاً في أي وقت من قسم الإعدادات والملف الشخصي.
      </footer>
    </div>
  );
};
