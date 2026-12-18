import React from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import {
  User,
  Sparkles,
  Flame,
  Target,
  MessageCircle,
  Layers,
  MapPin,
  Globe,
  Share2,
  Edit,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';

export const ProfileView: React.FC = () => {
  const { activeBrand, user, socialAccounts, setActiveView } = useApp();
  const { t } = useI18n();

  const profile = activeBrand.profile;

  return (
    <div className="space-y-6 pb-16">
      {/* Brand Hero Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-slate-950 font-black text-2xl shadow-lg shadow-amber-500/25">
              <Flame className="w-9 h-9 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-white">{activeBrand.name}</h1>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold text-xs border border-emerald-500/30">
                  نشط ومعتمد
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-1">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>{activeBrand.location}</span>
                </span>
                {activeBrand.website && (
                  <span className="flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-blue-400" />
                    <span>{activeBrand.website}</span>
                  </span>
                )}
                <span>• {activeBrand.industry}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveView('settings')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
            >
              <Edit className="w-4 h-4 text-amber-400" />
              <span>تعديل الهوية</span>
            </button>
          </div>
        </div>

        {/* Brand Summary */}
        {profile && (
          <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 text-xs text-slate-200 leading-relaxed space-y-1">
            <div className="font-bold text-amber-400">ملخص الهوية المعتمدة للذكاء الاصطناعي (Brand Summary):</div>
            <p>{profile.brandSummary}</p>
          </div>
        )}
      </div>

      {/* Grid of Profile Attributes */}
      {profile && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Personality & Tone */}
          <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center gap-2 font-bold text-white text-base border-b border-slate-800 pb-3">
              <MessageCircle className="w-5 h-5 text-purple-400" />
              <h2>سمات الشخصية وصوت العلامة (Brand Personality)</h2>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-xs text-slate-400 font-semibold mb-1.5 block">السمات الأساسية:</span>
                <div className="flex flex-wrap gap-2">
                  {profile.brandPersonality.map((trait, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 rounded-xl bg-purple-500/15 text-purple-300 font-bold text-xs border border-purple-500/30"
                    >
                      {trait}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-400 font-semibold mb-1 block">نبرة الخطاب (Tone of Voice):</span>
                <p className="text-xs text-slate-300 bg-slate-950 p-3 rounded-xl border border-slate-800 leading-relaxed">
                  {profile.toneOfVoice}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">استخدام الإيموجي:</span>
                  <span className="font-bold text-amber-400 capitalize">{profile.emojiUsage}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-slate-500 block text-[10px]">مستوى الرسمية:</span>
                  <span className="font-bold text-amber-400 capitalize">{profile.formalityLevel}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Target Audience & Problems */}
          <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center gap-2 font-bold text-white text-base border-b border-slate-800 pb-3">
              <Target className="w-5 h-5 text-amber-400" />
              <h2>تحليل الجمهور المستهدف (Target Audience)</h2>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-300 bg-slate-950 p-3 rounded-xl border border-slate-800 leading-relaxed">
                {profile.audienceSummary}
              </p>

              <div>
                <span className="text-xs text-slate-400 font-semibold mb-1.5 block">اهتمامات الجمهور الأساسية:</span>
                <div className="flex flex-wrap gap-1.5">
                  {activeBrand.targetAudience.interests.map((interest, i) => (
                    <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 text-xs">
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Content Pillars */}
          <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center gap-2 font-bold text-white text-base border-b border-slate-800 pb-3">
              <Layers className="w-5 h-5 text-emerald-400" />
              <h2>ركائز المحتوى المعتمدة (Content Pillars)</h2>
            </div>

            <div className="space-y-2">
              {profile.contentPillars.map((pillar, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-md bg-emerald-500/10 text-emerald-400 font-bold flex items-center justify-center shrink-0 text-[10px]">
                    {i + 1}
                  </span>
                  <span>{pillar}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Viral Hooks Collection */}
          <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center gap-2 font-bold text-white text-base border-b border-slate-800 pb-3">
              <Flame className="w-5 h-5 text-orange-400" />
              <h2>بنك الهوكات الفيروسية المخصصة (Viral Hooks)</h2>
            </div>

            <div className="space-y-2">
              {profile.suggestedHooks.map((hook, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-amber-300 flex items-center gap-2 font-medium">
                  <span className="text-amber-400 font-bold">•</span>
                  <span>{hook}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
