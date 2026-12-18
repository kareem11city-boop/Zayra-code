import React, { useState } from 'react';
import { useApp, AppView } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import { ZayraLogo } from '../common/ZayraLogo';
import {
  Sparkles,
  Megaphone,
  Bot,
  MessageSquareText,
  CalendarCheck,
  Share2,
  LayoutDashboard,
  BarChart3,
  Bell,
  Settings,
  User,
  ChevronDown,
  Building2,
  ChevronLeft,
  ChevronRight,
  Plus,
  ShieldAlert,
  Key,
  Compass,
  Clapperboard,
} from 'lucide-react';

interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isMobileOpen = false, onCloseMobile }) => {
  const {
    user,
    activeView,
    setActiveView,
    activeWorkspace,
    workspaces,
    setActiveWorkspace,
    unreadNotificationsCount,
    createWorkspace,
    openLandingPage,
    openTokenGuide,
  } = useApp();
  const { t, direction } = useI18n();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isWorkspaceMenuOpen, setIsWorkspaceMenuOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);

  const primaryNavItems: Array<{ id: AppView; labelKey: string; icon: React.ReactNode }> = [
    { id: 'dashboard', labelKey: 'nav.dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'accounts', labelKey: 'nav.accounts', icon: <Share2 className="w-4 h-4" /> },
    { id: 'studio', labelKey: 'nav.studio', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'video-studio', labelKey: 'nav.video_studio', icon: <Clapperboard className="w-4 h-4" /> },
    { id: 'calendar', labelKey: 'nav.calendar', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'marketing', labelKey: 'nav.marketing', icon: <Megaphone className="w-4 h-4" /> },
    { id: 'manager', labelKey: 'nav.manager', icon: <Bot className="w-4 h-4" /> },
    { id: 'radar', labelKey: 'nav.radar', icon: <MessageSquareText className="w-4 h-4" /> },
  ];

  const secondaryNavItems: Array<{
    id: AppView;
    labelKey: string;
    icon: React.ReactNode;
    badgeCount?: number;
  }> = [
    { id: 'analytics', labelKey: 'nav.analytics', icon: <BarChart3 className="w-4 h-4" /> },
    {
      id: 'notifications',
      labelKey: 'nav.notifications',
      icon: <Bell className="w-4 h-4" />,
      badgeCount: unreadNotificationsCount,
    },
    { id: 'settings', labelKey: 'nav.settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'profile', labelKey: 'nav.profile', icon: <User className="w-4 h-4" /> },
    ...(user?.isAdmin
      ? [
          {
            id: 'admin' as AppView,
            labelKey: 'nav.admin',
            icon: <ShieldAlert className="w-4 h-4 text-[#C87D55]" />,
          },
        ]
      : []),
  ];

  const handleNavClick = (viewId: AppView) => {
    setActiveView(viewId);
    if (onCloseMobile) onCloseMobile();
  };

  const handleAddWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    if (newWorkspaceName.trim()) {
      createWorkspace(newWorkspaceName.trim());
      setNewWorkspaceName('');
      setIsCreatingWorkspace(false);
      setIsWorkspaceMenuOpen(false);
    }
  };

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 z-50 flex flex-col transition-all duration-300 border-black/[0.08] dark:border-[#F5F2EB]/[0.08] bg-white dark:bg-[#16161A]
          ${direction === 'rtl' ? 'right-0 border-l' : 'left-0 border-r'}
          ${isCollapsed ? 'w-20' : 'w-72'}
          ${isMobileOpen ? 'translate-x-0' : direction === 'rtl' ? 'translate-x-full lg:translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between p-4 border-b border-black/[0.07] dark:border-[#F5F2EB]/[0.07]">
          <ZayraLogo variant={isCollapsed ? 'mark' : 'full'} size="md" />

          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex items-center justify-center w-7 h-7 rounded-lg text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB] hover:bg-black/5 dark:hover:bg-white/5 transition shrink-0"
            title={isCollapsed ? 'توسيع القائمة' : 'طي القائمة'}
          >
            {isCollapsed ? (
              direction === 'rtl' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
            ) : (
              direction === 'rtl' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Workspace Switcher */}
        {!isCollapsed && (
          <div className="relative px-3 pt-3">
            <button
              onClick={() => setIsWorkspaceMenuOpen(!isWorkspaceMenuOpen)}
              className="w-full flex items-center justify-between p-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.08] dark:border-[#F5F2EB]/[0.08] hover:border-[#C87D55]/50 transition text-right"
            >
              <div className="flex items-center gap-2.5 truncate">
                <div className="w-7 h-7 rounded-lg bg-[#C87D55]/15 text-[#C87D55] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="truncate text-right">
                  <div className="text-xs font-bold truncate">{activeWorkspace.name}</div>
                  <div className="text-[10px] text-[#C87D55] font-semibold uppercase tracking-wider">
                    {(user?.plan || activeWorkspace.plan).toUpperCase()}
                  </div>
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-[#68635B] dark:text-[#A19E95] shrink-0" />
            </button>

            {isWorkspaceMenuOpen && (
              <div className="absolute top-14 left-3 right-3 z-50 p-2 rounded-xl bg-white dark:bg-[#16161A] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] shadow-2xl space-y-1">
                <div className="px-2 py-1 text-[10px] font-bold text-[#68635B] dark:text-[#A19E95] uppercase tracking-wider">
                  مساحات العمل
                </div>
                {workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    onClick={() => {
                      setActiveWorkspace(ws);
                      setIsWorkspaceMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition ${
                      ws.id === activeWorkspace.id
                        ? 'bg-[#C87D55]/15 text-[#C87D55] font-bold'
                        : 'hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <span className="truncate">{ws.name}</span>
                    <span className="text-[10px] text-[#68635B] dark:text-[#A19E95] uppercase">{ws.plan}</span>
                  </button>
                ))}

                <div className="pt-2 border-t border-black/[0.07] dark:border-[#F5F2EB]/[0.07]">
                  {isCreatingWorkspace ? (
                    <form onSubmit={handleAddWorkspace} className="space-y-2 p-1">
                      <input
                        type="text"
                        placeholder="اسم مساحة العمل..."
                        value={newWorkspaceName}
                        onChange={(e) => setNewWorkspaceName(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F4] dark:bg-[#0E0E10] border border-black/[0.1] dark:border-[#F5F2EB]/[0.1] rounded-lg focus:outline-none focus:border-[#C87D55]"
                        autoFocus
                      />
                      <div className="flex gap-1.5">
                        <button
                          type="submit"
                          className="flex-1 py-1 text-xs bg-[#C87D55] text-[#0E0E10] rounded-lg font-bold"
                        >
                          إضافة
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsCreatingWorkspace(false)}
                          className="px-2 py-1 text-xs text-[#68635B] dark:text-[#A19E95]"
                        >
                          إلغاء
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      onClick={() => setIsCreatingWorkspace(true)}
                      className="w-full flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#68635B] dark:text-[#A19E95] hover:text-[#C87D55] transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>مساحة عمل جديدة</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Navigation Lists */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div>
            {!isCollapsed && (
              <div className="px-2.5 mb-2 text-[10px] font-bold tracking-[0.18em] text-[#68635B] dark:text-[#A19E95] uppercase">
                الإدارة والاستوديو
              </div>
            )}
            <nav className="space-y-1">
              {primaryNavItems.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#C87D55]/15 text-[#C87D55] border border-[#C87D55]/30 font-bold'
                        : 'text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB] hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
                    }`}
                    title={isCollapsed ? t(item.labelKey) : undefined}
                  >
                    <div className="flex items-center gap-3 truncate">
                      <span className={isActive ? 'text-[#C87D55]' : ''}>{item.icon}</span>
                      {!isCollapsed && <span className="truncate">{t(item.labelKey)}</span>}
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          <div>
            {!isCollapsed && (
              <div className="px-2.5 mb-2 text-[10px] font-bold tracking-[0.18em] text-[#68635B] dark:text-[#A19E95] uppercase">
                الحساب والرقابة
              </div>
            )}
            <nav className="space-y-1">
              {secondaryNavItems.map((item) => {
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                      isActive
                        ? 'bg-[#C87D55]/15 text-[#C87D55] border border-[#C87D55]/30 font-bold'
                        : 'text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB] hover:bg-black/[0.04] dark:hover:bg-white/[0.04]'
                    }`}
                    title={isCollapsed ? t(item.labelKey) : undefined}
                  >
                    <div className="flex items-center gap-3 truncate">
                      <span className={isActive ? 'text-[#C87D55]' : ''}>{item.icon}</span>
                      {!isCollapsed && <span className="truncate">{t(item.labelKey)}</span>}
                    </div>

                    {!isCollapsed && item.badgeCount !== undefined && item.badgeCount > 0 && (
                      <span className="font-mono-num px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-[#C87D55] text-[#0E0E10]">
                        {item.badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div>
            {!isCollapsed && (
              <div className="px-2.5 mb-2 text-[10px] font-bold tracking-[0.18em] text-[#68635B] dark:text-[#A19E95] uppercase">
                الأدلة
              </div>
            )}
            <div className="space-y-1">
              <button
                onClick={openTokenGuide}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-[#C87D55] bg-[#C87D55]/10 hover:bg-[#C87D55]/15 border border-[#C87D55]/25 transition"
              >
                <Key className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span>دليل استخراج التوكن</span>}
              </button>

              <button
                onClick={openLandingPage}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#68635B] dark:text-[#A19E95] hover:text-[#171614] dark:hover:text-[#F5F2EB] hover:bg-black/[0.04] dark:hover:bg-white/[0.04] transition"
              >
                <Compass className="w-4 h-4 shrink-0" />
                {!isCollapsed && <span>الصفحة الرئيسية</span>}
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
