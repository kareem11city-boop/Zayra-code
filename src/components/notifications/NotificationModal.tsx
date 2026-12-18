import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import {
  Bell,
  CheckCheck,
  MessageSquare,
  Sparkles,
  Share2,
  Megaphone,
  CalendarCheck,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

export const NotificationModal: React.FC = () => {
  const {
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setActiveView,
  } = useApp();
  const { t, direction } = useI18n();

  const getIcon = (type: string) => {
    switch (type) {
      case 'comment':
        return <MessageSquare className="w-4 h-4 text-emerald-400" />;
      case 'ai_opportunity':
        return <Sparkles className="w-4 h-4 text-purple-400" />;
      case 'post_published':
        return <Share2 className="w-4 h-4 text-blue-400" />;
      case 'campaign_update':
        return <Megaphone className="w-4 h-4 text-amber-400" />;
      default:
        return <Bell className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
            <Bell className="w-4 h-4" />
            <span>Real-Time Notification Center</span>
          </div>
          <h1 className="text-2xl font-black text-white">{t('nav.notifications')}</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            متابعة فورية للتعليقات الشرائية، توصيات الذكاء الاصطناعي، وتحديثات النشر والحملات.
          </p>
        </div>

        <button
          onClick={markAllNotificationsRead}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 transition"
        >
          <CheckCheck className="w-4 h-4 text-amber-400" />
          <span>تحديد الكل كمقروء</span>
        </button>
      </div>

      {/* Notifications List */}
      <div className="max-w-3xl space-y-3">
        {notifications.map((item) => (
          <div
            key={item.id}
            onClick={() => {
              markNotificationRead(item.id);
              if (item.targetView) setActiveView(item.targetView);
            }}
            className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
              !item.read
                ? 'bg-amber-500/5 border-amber-500/30'
                : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 shrink-0 mt-0.5">
              {getIcon(item.type)}
            </div>

            <div className="flex-1 space-y-1 text-right">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${!item.read ? 'text-amber-300' : 'text-white'}`}>
                  {item.title}
                </span>
                <span className="text-[10px] text-slate-500">{item.timestamp}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{item.message}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
