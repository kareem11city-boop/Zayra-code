import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { I18nProvider, useI18n } from './lib/i18n';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { MobileNav } from './components/layout/MobileNav';
import { LoginView } from './components/auth/LoginView';
import { LandingPage } from './components/landing/LandingPage';
import { AdminPanelView } from './components/admin/AdminPanelView';
import { TokenGuideModal } from './components/guide/TokenGuideModal';
import { OnboardingWizard } from './components/onboarding/OnboardingWizard';
import { DashboardView } from './components/dashboard/DashboardView';
import { DesignMediaStudio } from './components/studio/DesignMediaStudio';
import { VideoStudioHub } from './components/video/VideoStudioHub';
import { MarketingCampaigns } from './components/marketing/MarketingCampaigns';
import { AIInteractiveManager } from './components/manager/AIInteractiveManager';
import { CommentRadar } from './components/radar/CommentRadar';
import { SmartCalendar } from './components/calendar/SmartCalendar';
import { SocialAccounts } from './components/accounts/SocialAccounts';
import { AnalyticsView } from './components/analytics/AnalyticsView';
import { SettingsView } from './components/settings/SettingsView';
import { ProfileView } from './components/profile/ProfileView';
import { NotificationModal } from './components/notifications/NotificationModal';
import { CreatePostModal } from './components/modals/CreatePostModal';
import { ScanPageModal } from './components/modals/ScanPageModal';
import { ToastContainer } from './components/common/ToastContainer';

const MainShell: React.FC = () => {
  const {
    isAuthenticated,
    isOnboardingCompleted,
    activeView,
    isLandingPageOpen,
    closeLandingPage,
    isTokenGuideOpen,
    closeTokenGuide,
    openTokenGuide,
  } = useApp();
  const { direction } = useI18n();

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  if (isLandingPageOpen) {
    return (
      <>
        <LandingPage
          onEnterApp={closeLandingPage}
          onOpenTokenGuide={openTokenGuide}
        />
        <TokenGuideModal
          isOpen={isTokenGuideOpen}
          onClose={closeTokenGuide}
        />
        <ToastContainer />
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <LoginView />
        <TokenGuideModal
          isOpen={isTokenGuideOpen}
          onClose={closeTokenGuide}
        />
        <ToastContainer />
      </>
    );
  }

  if (!isOnboardingCompleted) {
    return <OnboardingWizard />;
  }

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView />;
      case 'studio':
        return <DesignMediaStudio />;
      case 'video-studio':
        return <VideoStudioHub />;
      case 'marketing':
        return <MarketingCampaigns />;
      case 'manager':
        return <AIInteractiveManager />;
      case 'radar':
        return <CommentRadar />;
      case 'calendar':
        return <SmartCalendar />;
      case 'accounts':
        return <SocialAccounts />;
      case 'analytics':
        return <AnalyticsView />;
      case 'notifications':
        return <NotificationModal />;
      case 'settings':
        return <SettingsView />;
      case 'profile':
        return <ProfileView />;
      case 'admin':
        return <AdminPanelView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] dark:bg-[#0E0E10] text-[#171614] dark:text-[#F5F2EB] flex flex-col antialiased selection:bg-[#C87D55] selection:text-[#0E0E10] transition-colors">
      <Sidebar
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div
        className={`flex-1 flex flex-col transition-all duration-300 min-h-screen pb-16 lg:pb-0 ${
          direction === 'rtl' ? 'lg:pr-72' : 'lg:pl-72'
        }`}
      >
        <TopBar onOpenMobileMenu={() => setIsMobileMenuOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {renderView()}
        </main>
      </div>

      <MobileNav />

      <CreatePostModal />
      <ScanPageModal />
      <TokenGuideModal
        isOpen={isTokenGuideOpen}
        onClose={closeTokenGuide}
      />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <I18nProvider>
      <AppProvider>
        <MainShell />
      </AppProvider>
    </I18nProvider>
  );
}
