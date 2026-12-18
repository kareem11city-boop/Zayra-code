import React from 'react';
import { useApp, AppView } from '../../context/AppContext';
import {
  LayoutDashboard,
  Sparkles,
  Clapperboard,
  MessageSquareText,
  CalendarCheck,
} from 'lucide-react';

export const MobileNav: React.FC = () => {
  const { activeView, setActiveView } = useApp();

  const navItems: Array<{ id: AppView; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'الرئيسية', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'studio', label: 'الاستوديو', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'video-studio', label: 'الفيديو', icon: <Clapperboard className="w-4 h-4" /> },
    { id: 'radar', label: 'التعليقات', icon: <MessageSquareText className="w-4 h-4" /> },
    { id: 'calendar', label: 'الجدول', icon: <CalendarCheck className="w-4 h-4" /> },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#16161A]/95 backdrop-blur-xl border-t border-black/[0.08] dark:border-[#F5F2EB]/[0.08] px-2 py-1.5 flex items-center justify-around shadow-2xl">
      {navItems.map((item) => {
        const isActive = activeView === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveView(item.id)}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition ${
              isActive ? 'text-[#C87D55] font-bold' : 'text-[#68635B] dark:text-[#A19E95]'
            }`}
          >
            <span className={`p-1 rounded-lg ${isActive ? 'bg-[#C87D55]/15' : ''}`}>
              {item.icon}
            </span>
            <span className="text-[10px] mt-0.5 whitespace-nowrap">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};
