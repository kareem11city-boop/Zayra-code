import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import { SocialPlatform, PostFormat } from '../../types';
import zayraShowcaseImg from '../../assets/images/zayra_brand_showcase_1797478761310.jpg';
import {
  X,
  Sparkles,
  CalendarCheck,
  Send,
  Save,
} from 'lucide-react';

export const CreatePostModal: React.FC = () => {
  const {
    isCreatePostModalOpen,
    closeCreatePostModal,
    activeBrand,
    addContentItem,
    publishPostNow,
    studioPreload,
  } = useApp();
  const { t } = useI18n();

  const [platform, setPlatform] = useState<SocialPlatform>(studioPreload?.platform || 'instagram');
  const [format, setFormat] = useState<PostFormat>(studioPreload?.format || 'instagram_reel');
  const [title, setTitle] = useState(studioPreload?.topic || '');
  const [hook, setHook] = useState('');
  const [caption, setCaption] = useState('');
  const [cta, setCta] = useState('');
  const [hashtags, setHashtags] = useState('#ZayraStudio #تسويق_رقمي #محتوى_إبداعي');
  const [imageUrl, setImageUrl] = useState(zayraShowcaseImg);

  if (!isCreatePostModalOpen) return null;

  const handleSaveDraft = () => {
    addContentItem({
      brandId: activeBrand.id,
      workspaceId: activeBrand.workspaceId,
      title,
      topic: title,
      platform,
      format,
      goal: 'تفاعل وفيرال',
      hook,
      caption,
      headline: title,
      cta,
      hashtags: hashtags.split(' ').filter(Boolean),
      keywords: activeBrand.strategy?.contentPillars?.slice(0, 2) || ['تسويق رقمي', 'محتوى إبداعي'],
      imageUrl,
      status: 'draft',
    });
    closeCreatePostModal();
  };

  const handleSchedule = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(20, 30, 0, 0);

    addContentItem({
      brandId: activeBrand.id,
      workspaceId: activeBrand.workspaceId,
      title,
      topic: title,
      platform,
      format,
      goal: 'تفاعل وفيرال',
      hook,
      caption,
      headline: title,
      cta,
      hashtags: hashtags.split(' ').filter(Boolean),
      keywords: activeBrand.strategy?.contentPillars?.slice(0, 2) || ['تسويق رقمي', 'محتوى إبداعي'],
      imageUrl,
      status: 'scheduled',
      scheduledFor: tomorrow.toISOString(),
    });
    closeCreatePostModal();
  };

  const handlePublish = async () => {
    const item = addContentItem({
      brandId: activeBrand.id,
      workspaceId: activeBrand.workspaceId,
      title,
      topic: title,
      platform,
      format,
      goal: 'تفاعل وفيرال',
      hook,
      caption,
      headline: title,
      cta,
      hashtags: hashtags.split(' ').filter(Boolean),
      keywords: activeBrand.strategy?.contentPillars?.slice(0, 2) || ['تسويق رقمي', 'محتوى إبداعي'],
      imageUrl,
      status: 'draft',
    });
    closeCreatePostModal();
    await publishPostNow(item.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="max-w-2xl w-full p-6 sm:p-8 rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl space-y-5 text-right max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 font-bold text-white text-base">
            <Sparkles className="w-5 h-5 text-amber-400" />
            <span>إنشاء وجدولة منشور جديد</span>
          </div>
          <button
            onClick={closeCreatePostModal}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Inputs */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">المنصة المستهدفة</label>
              <select
                value={platform}
                onChange={(e: any) => setPlatform(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 font-bold capitalize"
              >
                <option value="instagram">Instagram</option>
                <option value="tiktok">TikTok</option>
                <option value="facebook">Facebook</option>
                <option value="snapchat">Snapchat</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">الصيغة</label>
              <select
                value={format}
                onChange={(e: any) => setFormat(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 font-bold"
              >
                <option value="instagram_reel">ريلز فيروسي (Reel)</option>
                <option value="tiktok_video">فيديو تيك توك</option>
                <option value="instagram_post">منشور عادي</option>
                <option value="story">ستوري تفاعلي</option>
                <option value="promotional_offer">عرض أو خصم ترويجي</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">العنوان أو الموضوع</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-amber-400 mb-1.5">الهوك الأول (Scroll-Stopping Hook)</label>
            <input
              type="text"
              value={hook}
              onChange={(e) => setHook(e.target.value)}
              className="w-full px-3.5 py-2 text-xs bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-200 font-bold focus:outline-none focus:border-amber-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">الكابشن الكامل</label>
            <textarea
              rows={4}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 font-sans"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">الدعوة للإجراء (CTA)</label>
            <input
              type="text"
              value={cta}
              onChange={(e) => setCta(e.target.value)}
              className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">الهاشتاقات</label>
            <input
              type="text"
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
              className="w-full px-3.5 py-2 text-xs font-mono bg-slate-950 border border-slate-800 rounded-xl text-amber-300 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Buttons */}
        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={handleSaveDraft}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold hover:bg-slate-700 transition"
          >
            <Save className="w-4 h-4 text-slate-400" />
            <span>حفظ كمسودة</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSchedule}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-blue-300 text-xs font-bold transition"
            >
              <CalendarCheck className="w-4 h-4" />
              <span>جدولة في وقت الذروة</span>
            </button>

            <button
              onClick={handlePublish}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-extrabold hover:from-amber-400 hover:to-orange-400 transition"
            >
              <Send className="w-4 h-4" />
              <span>نشر الآن</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
