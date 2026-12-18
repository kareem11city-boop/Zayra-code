import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import { ZayraLogo } from '../common/ZayraLogo';
import {
  Globe,
  Sun,
  Moon,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  Mail,
  Lock,
  User as UserIcon,
  Building,
  Key,
  Compass,
  Eye,
  EyeOff,
} from 'lucide-react';

export const LoginView: React.FC = () => {
  const {
    loginWithGoogle,
    loginWithEmail,
    registerWithEmail,
    resetPassword,
    openLandingPage,
    openTokenGuide,
    theme,
    toggleTheme,
  } = useApp();
  const { language, setLanguage, direction } = useI18n();

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    if (!email.trim() || !password.trim()) {
      setErrorMessage(language === 'ar' ? 'يرجى إدخال البريد الإلكتروني وكلمة المرور' : 'Please enter email and password');
      return;
    }

    if (authMode === 'register') {
      if (!name.trim()) {
        setErrorMessage(language === 'ar' ? 'يرجى إدخال اسمك الكامل' : 'Please enter your full name');
        return;
      }
      if (password.length < 6) {
        setErrorMessage(language === 'ar' ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' : 'Password must be at least 6 characters');
        return;
      }
    }

    setIsLoading(true);
    try {
      if (authMode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(name, email, password, companyName);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'تعذر إتمام المصادقة، تأكد من البيانات المدخلة.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMessage('');
    setInfoMessage('');
    if (!email.trim()) {
      setErrorMessage(language === 'ar' ? 'أدخل بريدك الإلكتروني أولاً لاستعادة كلمة المرور.' : 'Enter your email first to reset your password.');
      return;
    }
    setIsLoading(true);
    try {
      await resetPassword(email);
      setInfoMessage(
        language === 'ar'
          ? 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني.'
          : 'Password reset link sent to your email.'
      );
    } catch (err: any) {
      setErrorMessage(err.message || 'تعذر إرسال رابط استعادة كلمة المرور.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isGoogleLoading || isLoading) return;
    setErrorMessage('');
    setInfoMessage('');
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      setErrorMessage(err?.message || 'تعذر تسجيل الدخول عبر Google.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#0E0E10] text-[#171614] dark:text-[#F5F2EB] flex flex-col justify-between relative overflow-hidden transition-colors">
      {/* Header */}
      <header className="flex items-center justify-between px-4 sm:px-8 py-4 max-w-7xl mx-auto w-full z-10 border-b border-black/[0.06] dark:border-[#F5F2EB]/[0.06]">
        <button onClick={openLandingPage} className="text-right">
          <ZayraLogo variant="full" size="md" />
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={openLandingPage}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-xs font-semibold text-[#C87D55] hover:border-[#C87D55]/50 transition whitespace-nowrap shrink-0"
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">الصفحة الرئيسية</span>
          </button>

          <button
            onClick={openTokenGuide}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-xs font-semibold hover:border-[#C87D55]/50 transition whitespace-nowrap shrink-0"
          >
            <Key className="w-3.5 h-3.5 text-[#C87D55]" />
            <span className="hidden sm:inline">دليل التوكن</span>
          </button>

          <button
            onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] text-xs font-semibold hover:border-[#C87D55]/50 transition whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-[#C87D55]" />
            <span>{language === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 transition shrink-0"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-[#C87D55]" /> : <Moon className="w-4 h-4 text-[#68635B]" />}
          </button>
        </div>
      </header>

      {/* Main Auth Card */}
      <main className="flex-1 flex items-center justify-center p-4 z-10">
        <div className="max-w-md w-full bg-white dark:bg-[#16161A] border border-black/[0.09] dark:border-[#F5F2EB]/[0.1] rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="text-center space-y-2 mb-6">
            <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#C87D55]">
              ZAYRA STUDIO ACCESS
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {authMode === 'login' ? 'تسجيل الدخول' : 'إنشاء حساب جديد'}
            </h1>
            <p className="text-xs sm:text-sm text-[#68635B] dark:text-[#A19E95] leading-relaxed">
              {authMode === 'login'
                ? 'أدخل بياناتك للوصول إلى لوحة إدارة صفحاتك واستوديو المحتوى.'
                : 'أنشئ حسابك ثم أضف معلومات صفحتك وتوكن الربط لإدارتها فوراً.'}
            </p>
          </div>

          {/* Auth Mode Switcher */}
          <div className="flex p-1 bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] rounded-2xl mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setErrorMessage('');
                setInfoMessage('');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                authMode === 'login'
                  ? 'bg-[#C87D55] text-[#0E0E10]'
                  : 'text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB]'
              }`}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setErrorMessage('');
                setInfoMessage('');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition ${
                authMode === 'register'
                  ? 'bg-[#C87D55] text-[#0E0E10]'
                  : 'text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB]'
              }`}
            >
              إنشاء حساب
            </button>
          </div>

          {errorMessage && (
            <div className="p-3 mb-4 rounded-xl bg-red-500/12 border border-red-500/30 text-red-600 dark:text-red-300 text-xs font-semibold space-y-2">
              <p>{errorMessage}</p>
              {errorMessage.includes('Firebase Console') && (
                <a
                  href="https://console.firebase.google.com/project/advance-radius-pnj8s/authentication/providers"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#C87D55] underline hover:opacity-80"
                >
                  <span>فتح صفحة تفعيل Email/Password في Firebase Console</span>
                </a>
              )}
              {(errorMessage.includes('تبويب مستقل') || errorMessage.includes('Authorized domains')) && (
                <a
                  href={typeof window !== 'undefined' ? window.location.href : '/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#C87D55] underline hover:opacity-80"
                >
                  <span>فتح التطبيق في تبويب مستقل</span>
                </a>
              )}
            </div>
          )}

          {infoMessage && (
            <div className="p-3 mb-4 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
              {infoMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-3.5 text-right">
            {authMode === 'register' && (
              <>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[#68635B] dark:text-[#A19E95] flex items-center gap-1.5">
                    <UserIcon className="w-3.5 h-3.5 text-[#C87D55]" />
                    <span>الاسم الكامل</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="أدخل اسمك الكامل"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[#68635B] dark:text-[#A19E95] flex items-center gap-1.5">
                    <Building className="w-3.5 h-3.5 text-[#C87D55]" />
                    <span>اسم العلامة التجارية أو الصفحة</span>
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: متجر، شركة، عيادة، وكالة أو علامة تجارية..."
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
                  />
                </div>
              </>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#68635B] dark:text-[#A19E95] flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#C87D55]" />
                <span>البريد الإلكتروني</span>
              </label>
              <input
                type="email"
                required
                placeholder="name@brand.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-semibold text-[#68635B] dark:text-[#A19E95] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#C87D55]" />
                  <span>كلمة المرور</span>
                </label>
                {authMode === 'login' ? (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={isLoading}
                    className="text-[11px] font-semibold text-[#C87D55] hover:underline disabled:opacity-50"
                  >
                    نسيت كلمة المرور؟
                  </button>
                ) : (
                  <span className="text-[10px] text-[#68635B] dark:text-[#A19E95]">
                    6 أحرف على الأقل
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={authMode === 'register' ? 6 : undefined}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-xl focus:outline-none focus:border-[#C87D55] pl-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-2.5 text-[#68635B] dark:text-[#A19E95] hover:text-[#C87D55]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || isGoogleLoading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] font-extrabold text-xs transition shadow-lg shadow-[#C87D55]/20 active:scale-95 disabled:opacity-60"
            >
              {isLoading ? (
                <span>جارٍ المعالجة...</span>
              ) : (
                <>
                  <span>{authMode === 'login' ? 'دخول إلى المنصة' : 'إنشاء الحساب والمتابعة'}</span>
                  {direction === 'rtl' ? <ArrowLeft className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px bg-black/[0.08] dark:bg-[#F5F2EB]/[0.08]" />
            <span className="text-[10px] font-bold text-[#68635B] dark:text-[#A19E95] uppercase tracking-wider">
              أو المتابعة عبر
            </span>
            <div className="flex-1 h-px bg-black/[0.08] dark:bg-[#F5F2EB]/[0.08]" />
          </div>

          {/* Real Google Sign-In ONLY (Zero demo buttons) */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading || isLoading}
            className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl bg-[#FAF8F4] dark:bg-[#1E1E24] hover:border-[#C87D55]/60 border border-black/[0.1] dark:border-[#F5F2EB]/[0.12] font-bold text-xs transition active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>{isGoogleLoading ? 'جارٍ فتح نافذة Google...' : 'المتابعة بحساب Google'}</span>
          </button>

          {/* Guarantees */}
          <div className="mt-6 pt-4 border-t border-black/[0.08] dark:border-[#F5F2EB]/[0.08] grid grid-cols-2 gap-2 text-[10px] text-[#68635B] dark:text-[#A19E95]">
            <div className="flex items-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5 text-[#C87D55] shrink-0" />
              <span>بيانات حقيقية لصفحاتك فقط</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#C87D55] shrink-0" />
              <span>حفظ سحابي آمن في Cloud SQL</span>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="p-5 text-center text-xs text-[#68635B] dark:text-[#A19E95] space-y-1 z-10">
        <div className="flex items-center justify-center gap-4">
          <button onClick={openLandingPage} className="hover:text-[#C87D55] transition">
            الصفحة الرئيسية
          </button>
          <span>·</span>
          <button onClick={openTokenGuide} className="hover:text-[#C87D55] transition">
            دليل استخراج التوكن
          </button>
        </div>
        <p>© 2026 Zayra Studio. جميع الحقوق محفوظة.</p>
      </footer>
    </div>
  );
};
