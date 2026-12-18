import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import {
  Search,
  Bell,
  Moon,
  Sun,
  Globe,
  Plus,
  ScanEye,
  Menu,
  CheckCircle2,
  Database,
  LogOut,
  User as UserIcon,
  ChevronDown,
  Key,
  ShieldAlert,
  Compass,
} from 'lucide-react';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu }) => {
  const {
    user,
    logout,
    activeBrand,
    brands,
    updateBrand,
    unreadNotificationsCount,
    theme,
    toggleTheme,
    openCreatePostModal,
    openScanPageModal,
    openTokenGuide,
    openLandingPage,
    setActiveView,
    addToast,
  } = useApp();
  const { language, setLanguage, t } = useI18n();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isBrandSelectorOpen, setIsBrandSelectorOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      addToast({
        type: 'info',
        title: 'البحث السريع',
        message: `جاري البحث عن "${searchQuery}" داخل محتوى صفحاتك.`,
      });
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 lg:px-6 bg-[#FAF8F4]/90 dark:bg-[#0E0E10]/85 backdrop-blur-xl border-b border-black/[0.08] dark:border-[#F5F2EB]/[0.08] gap-3">
      {/* Start Zone: Mobile Menu + Brand Switcher + Search */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/5 transition shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative">
          <button
            onClick={() => setIsBrandSelectorOpen(!isBrandSelectorOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 transition text-xs whitespace-nowrap"
          >
            <div className="w-2 h-2 rounded-full bg-[#C87D55] shrink-0" />
            <span className="font-bold max-w-[130px] sm:max-w-[190px] truncate">{activeBrand.name}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[#68635B] dark:text-[#A19E95] shrink-0" />
          </button>

          {isBrandSelectorOpen && (
            <div className="absolute top-11 right-0 sm:right-auto sm:left-0 w-64 p-2 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] shadow-2xl z-50 space-y-1">
              <div className="px-2 py-1 text-[10px] font-bold text-[#68635B] dark:text-[#A19E95] uppercase tracking-wider">
                العلامات التجارية
              </div>
              {brands.map((b) => (
                <button
                  key={b.id}
                  onClick={() => {
                    updateBrand(b);
                    setIsBrandSelectorOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-2 rounded-lg text-xs transition text-right ${
                    b.id === activeBrand.id
                      ? 'bg-[#C87D55]/15 text-[#C87D55] font-bold'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <span className="truncate">{b.name}</span>
                  {b.id === activeBrand.id && <CheckCircle2 className="w-4 h-4 text-[#C87D55] shrink-0" />}
                </button>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleSearch} className="hidden xl:flex items-center relative">
          <Search className="w-3.5 h-3.5 text-[#68635B] dark:text-[#A19E95] absolute right-3 pointer-events-none" />
          <input
            type="text"
            placeholder="ابحث في منشوراتك..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-56 pr-9 pl-3 py-1.5 text-xs bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] rounded-xl placeholder-[#68635B] dark:placeholder-[#A19E95] focus:outline-none focus:border-[#C87D55]"
          />
        </form>
      </div>

      {/* End Zone: Clean Utility Controls + Primary Action */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={openTokenGuide}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 text-[#C87D55] text-xs font-bold transition whitespace-nowrap shrink-0"
        >
          <Key className="w-3.5 h-3.5" />
          <span>دليل التوكن</span>
        </button>

        <button
          onClick={openScanPageModal}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 text-xs font-bold transition whitespace-nowrap shrink-0"
        >
          <ScanEye className="w-3.5 h-3.5 text-[#C87D55]" />
          <span>{t('action.scan_page')}</span>
        </button>

        <button
          onClick={() => openCreatePostModal()}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#C87D55] hover:bg-[#D99B72] text-[#0E0E10] text-xs font-extrabold transition active:scale-95 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{t('action.create_post')}</span>
        </button>

        <button
          onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
          className="p-2 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 text-xs font-bold flex items-center gap-1 transition whitespace-nowrap shrink-0"
        >
          <Globe className="w-3.5 h-3.5 text-[#C87D55]" />
          <span className="hidden sm:inline">{language === 'ar' ? 'EN' : 'عربي'}</span>
        </button>

        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 transition shrink-0"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-[#C87D55]" /> : <Moon className="w-4 h-4 text-[#68635B]" />}
        </button>

        <button
          onClick={() => setActiveView('notifications')}
          className="relative p-2 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 transition shrink-0"
        >
          <Bell className="w-4 h-4" />
          {unreadNotificationsCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C87D55]" />
          )}
        </button>

        <div className="relative">
          <button
            onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
            className="flex items-center p-0.5 rounded-full border border-black/[0.12] dark:border-[#F5F2EB]/[0.15] hover:border-[#C87D55] transition shrink-0"
          >
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#1E1E24] flex items-center justify-center text-[#F5F2EB] font-bold text-xs">
                {user?.name?.[0] || 'Z'}
              </div>
            )}
          </button>

          {isProfileMenuOpen && (
            <div className="absolute top-12 left-0 sm:left-auto sm:right-0 w-64 p-2 rounded-2xl bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] shadow-2xl z-50 space-y-1 text-right">
              <div className="p-2.5 border-b border-black/[0.07] dark:border-[#F5F2EB]/[0.07]">
                <div className="font-bold text-xs truncate">{user?.name}</div>
                <div className="text-[11px] text-[#68635B] dark:text-[#A19E95] truncate">{user?.email}</div>
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#C87D55] mt-1">
                  {user?.plan?.toUpperCase() || 'STARTER'} {user?.isAdmin ? '· OWNER ADMIN' : ''}
                </div>
              </div>

              {user?.isAdmin && (
                <button
                  onClick={() => {
                    setActiveView('admin');
                    setIsProfileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[#C87D55] bg-[#C87D55]/12 hover:bg-[#C87D55]/20 transition"
                >
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>لوحة تحكم المالك (Console)</span>
                </button>
              )}

              <button
                onClick={() => {
                  setActiveView('profile');
                  setIsProfileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs hover:bg-black/5 dark:hover:bg-white/5 transition"
              >
                <UserIcon className="w-4 h-4 text-[#68635B] dark:text-[#A19E95]" />
                <span>هوية العلامة التجارية</span>
              </button>

              <button
                onClick={() => {
                  setActiveView('settings');
                  setIsProfileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs hover:bg-black/5 dark:hover:bg-white/5 transition"
              >
                <Database className="w-4 h-4 text-[#68635B] dark:text-[#A19E95]" />
                <span>الإعدادات وإضافة التوكن</span>
              </button>

              <button
                onClick={() => {
                  openLandingPage();
                  setIsProfileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs hover:bg-black/5 dark:hover:bg-white/5 transition"
              >
                <Compass className="w-4 h-4 text-[#68635B] dark:text-[#A19E95]" />
                <span>عرض الصفحة الرئيسية</span>
              </button>

              <div className="pt-1 border-t border-black/[0.07] dark:border-[#F5F2EB]/[0.07]">
                <button
                  onClick={() => {
                    setIsProfileMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-red-500 hover:bg-red-500/10 transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>تسجيل الخروج</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
