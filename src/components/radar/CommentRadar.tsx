import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useI18n } from '../../lib/i18n';
import {
  CommentMessage,
  SentimentType,
  CommentPriority,
} from '../../types';
import { AIReplyService } from '../../services/aiService';
import {
  MessageSquareText,
  Sparkles,
  CheckCircle,
  XCircle,
  Copy,
  Send,
  Edit3,
  Sliders,
  Filter,
  ShieldAlert,
  Clock,
  ThumbsUp,
  AlertTriangle,
  HelpCircle,
  ShoppingBag,
  RefreshCw,
  Search,
} from 'lucide-react';

export const CommentRadar: React.FC = () => {
  const {
    activeBrand,
    comments,
    approveCommentReply,
    ignoreComment,
    automationSettings,
    updateAutomationSettings,
    addToast,
  } = useApp();
  const { t, direction } = useI18n();

  const [selectedCommentId, setSelectedCommentId] = useState<string>(comments[0]?.id || '');
  const [activeSentimentFilter, setActiveSentimentFilter] = useState<string>('all');
  const [isAutomationDrawerOpen, setIsAutomationDrawerOpen] = useState<boolean>(false);
  const [editedReplyText, setEditedReplyText] = useState<string>('');
  const [selectedReplyType, setSelectedReplyType] = useState<'professional' | 'friendly' | 'concise'>('friendly');
  const [isGeneratingCustomReply, setIsGeneratingCustomReply] = useState<boolean>(false);

  const selectedComment = comments.find((c) => c.id === selectedCommentId) || comments[0];

  // Set default reply text when selected comment changes
  React.useEffect(() => {
    if (selectedComment && selectedComment.suggestedReplies?.length > 0) {
      const match = selectedComment.suggestedReplies.find((r) => r.type === selectedReplyType);
      setEditedReplyText(match ? match.text : selectedComment.suggestedReplies[0].text);
    }
  }, [selectedCommentId, selectedReplyType]);

  const filteredComments = comments.filter((c) => {
    if (activeSentimentFilter === 'all') return true;
    return c.sentiment === activeSentimentFilter;
  });

  const handleApproveAndSend = () => {
    if (!selectedComment || !editedReplyText.trim()) return;
    approveCommentReply(selectedComment.id, editedReplyText.trim(), selectedReplyType);
  };

  const handleCopyReply = () => {
    if (editedReplyText) {
      navigator.clipboard.writeText(editedReplyText);
      addToast({
        type: 'success',
        title: 'تم نسخ الرد إلى الحافظة',
      });
    }
  };

  const handleRegenerateReplies = async () => {
    if (!selectedComment) return;
    setIsGeneratingCustomReply(true);
    try {
      const result = await AIReplyService.suggestReplies({
        commentText: selectedComment.content,
        brandContext: activeBrand,
        platform: selectedComment.platform,
      });

      if (result.suggestedReplies?.length > 0) {
        const match = result.suggestedReplies.find((r) => r.type === selectedReplyType);
        setEditedReplyText(match ? match.text : result.suggestedReplies[0].text);
        addToast({
          type: 'success',
          title: 'تم إعادة توليد الردود الذكية',
        });
      }
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'فشل التوليد',
        message: err.message,
      });
    } finally {
      setIsGeneratingCustomReply(false);
    }
  };

  const sentimentBadge = (sentiment: SentimentType) => {
    const config: Record<SentimentType, { label: string; color: string; icon: React.ReactNode }> = {
      positive: { label: t('sentiment.positive'), color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', icon: <ThumbsUp className="w-3 h-3" /> },
      question: { label: t('sentiment.question'), color: 'bg-blue-500/15 text-blue-400 border-blue-500/30', icon: <HelpCircle className="w-3 h-3" /> },
      purchase_intent: { label: t('sentiment.purchase_intent'), color: 'bg-amber-500/15 text-amber-400 border-amber-500/30', icon: <ShoppingBag className="w-3 h-3" /> },
      complaint: { label: t('sentiment.complaint'), color: 'bg-rose-500/15 text-rose-400 border-rose-500/30', icon: <AlertTriangle className="w-3 h-3" /> },
      neutral: { label: t('sentiment.neutral'), color: 'bg-slate-700 text-slate-300 border-slate-600', icon: null },
      negative: { label: t('sentiment.negative'), color: 'bg-red-500/15 text-red-400 border-red-500/30', icon: <AlertTriangle className="w-3 h-3" /> },
      spam: { label: t('sentiment.spam'), color: 'bg-gray-800 text-gray-400 border-gray-700', icon: <ShieldAlert className="w-3 h-3" /> },
    };
    const c = config[sentiment] || config.neutral;
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${c.color}`}>
        {c.icon}
        <span>{c.label}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
            <MessageSquareText className="w-4 h-4" />
            <span>AI Social Engagement & Comment Radar</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">{t('nav.radar')}</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            تجميع التعليقات والرسائل من إنستغرام وتيك توك وفيسبوك، تصنيف النوايا الشرائية، وتوليد ردود ذكية فورية.
          </p>
        </div>

        <button
          onClick={() => setIsAutomationDrawerOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition"
        >
          <Sliders className="w-4 h-4 text-emerald-400" />
          <span>إعدادات الأتمتة والرد التلقائي</span>
        </button>
      </div>

      {/* Main 2-Column Radar Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Aggregated Comments List (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Sentiment Filter Tabs */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-900/90 rounded-2xl border border-slate-800 text-xs font-semibold overflow-x-auto">
            {[
              { id: 'all', label: 'الكل' },
              { id: 'purchase_intent', label: 'حجوزات 🛒' },
              { id: 'question', label: 'أسئلة ❓' },
              { id: 'positive', label: 'إيجابي 🌟' },
              { id: 'complaint', label: 'شكاوى ⚠️' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setActiveSentimentFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition ${
                  activeSentimentFilter === f.id
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Comments List */}
          <div className="space-y-3">
            {filteredComments.map((comment) => {
              const isSelected = selectedComment?.id === comment.id;
              const isReplied = comment.status === 'replied';
              return (
                <div
                  key={comment.id}
                  onClick={() => setSelectedCommentId(comment.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2.5 ${
                    isSelected
                      ? 'bg-slate-800/90 border-amber-500/60 shadow-lg shadow-amber-500/5'
                      : 'bg-slate-900/80 border-slate-800/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full overflow-hidden bg-slate-800">
                        {comment.authorAvatar ? (
                          <img src={comment.authorAvatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs font-bold text-slate-300 flex items-center justify-center h-full">
                            {comment.authorName[0]}
                          </span>
                        )}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">{comment.authorName}</div>
                        <div className="text-[10px] text-slate-400">
                          {comment.platform.toUpperCase()} • {comment.timestamp}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {sentimentBadge(comment.sentiment)}
                      {isReplied && (
                        <span className="text-[10px] text-emerald-400 flex items-center gap-0.5 font-bold">
                          <CheckCircle className="w-3 h-3" />
                          <span>تم الرد</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-slate-200 line-clamp-2 leading-relaxed">
                    {comment.content}
                  </p>

                  {comment.postTitle && (
                    <div className="text-[10px] text-slate-400 truncate bg-slate-950/60 px-2 py-1 rounded-lg">
                      المنشور: {comment.postTitle}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Active Comment & Smart Reply Engine (7 Cols) */}
        <div className="lg:col-span-7 space-y-5">
          {selectedComment ? (
            <div className="p-6 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-5">
              {/* Selected Comment Details */}
              <div className="space-y-3 border-b border-slate-800 pb-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-800 border border-slate-700 flex items-center justify-center text-sm font-bold text-[#D99B72] shrink-0">
                      {selectedComment.authorAvatar ? (
                        <img
                          src={selectedComment.authorAvatar}
                          alt={selectedComment.authorName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{selectedComment.authorName?.[0] || 'Z'}</span>
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-white">{selectedComment.authorName}</div>
                      <div className="text-xs text-slate-400">
                        {selectedComment.authorHandle} • عبر منصة {selectedComment.platform.toUpperCase()}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {sentimentBadge(selectedComment.sentiment)}
                    <button
                      onClick={() => ignoreComment(selectedComment.id)}
                      className="text-xs text-slate-500 hover:text-slate-300 p-1 rounded-lg hover:bg-slate-800"
                      title="تجاهل التعليق"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-sm text-slate-100 leading-relaxed font-sans">
                  "{selectedComment.content}"
                </div>
              </div>

              {/* AI Smart Replies Generation Options */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>خيارات الرد المقترحة بصوت العلامة ({activeBrand.brandVoice.primaryTone}):</span>
                  </span>

                  <button
                    onClick={handleRegenerateReplies}
                    disabled={isGeneratingCustomReply}
                    className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isGeneratingCustomReply ? 'animate-spin' : ''}`} />
                    <span>توليد خيارات جديدة</span>
                  </button>
                </div>

                {/* 3 Reply Tone Variations */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'friendly' as const, label: 'ودود ومرح (Friendly) ❤️' },
                    { id: 'professional' as const, label: 'احترافي وفندقي 🌟' },
                    { id: 'concise' as const, label: 'موجز وسريع ⚡' },
                  ].map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setSelectedReplyType(style.id)}
                      className={`py-2 px-2.5 rounded-xl text-xs font-bold transition text-center ${
                        selectedReplyType === style.id
                          ? 'bg-amber-500 text-slate-950 shadow'
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {style.label}
                    </button>
                  ))}
                </div>

                {/* Editable Reply Box */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-slate-300">محتوى الرد المعتمد للإرسال:</label>
                    <button
                      onClick={handleCopyReply}
                      className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>نسخ النص</span>
                    </button>
                  </div>
                  <textarea
                    rows={4}
                    value={editedReplyText}
                    onChange={(e) => setEditedReplyText(e.target.value)}
                    className="w-full p-3.5 text-xs sm:text-sm bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500 leading-relaxed font-sans"
                    placeholder="يمكنك تعديل صياغة الرد هنا قبل الاعتماد..."
                  />
                </div>

                {/* Approval & Send Bar */}
                <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-800">
                  <div className="text-[11px] text-slate-400 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span>يحتاج اعتماد يدوي مسبق قبل الإرسال</span>
                  </div>

                  <button
                    onClick={handleApproveAndSend}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20 transition active:scale-95"
                  >
                    <Send className="w-4 h-4" />
                    <span>{t('action.approve_reply')}</span>
                  </button>
                </div>

                {/* Sent reply state banner if already replied */}
                {selectedComment.sentReply && (
                  <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs space-y-1">
                    <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4" />
                      <span>تم إرسال الرد ({selectedComment.sentReply.sentAt}):</span>
                    </div>
                    <p className="text-slate-300">{selectedComment.sentReply.text}</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-12 rounded-3xl bg-slate-900/60 border border-dashed border-slate-800 text-center space-y-2">
              <MessageSquareText className="w-12 h-12 text-slate-600 mx-auto" />
              <div className="font-bold text-sm text-slate-300">{t('empty.no_comments')}</div>
            </div>
          )}
        </div>
      </div>

      {/* Automation Settings Modal / Drawer */}
      {isAutomationDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="max-w-md w-full p-6 rounded-3xl bg-slate-900 border border-slate-700 shadow-2xl space-y-5 text-right">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="font-bold text-base text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" />
                <span>إعدادات الأتمتة وقواعد الرد الذكي</span>
              </div>
              <button
                onClick={() => setIsAutomationDrawerOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Toggle: Require approval */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div>
                <div className="font-bold text-xs text-white">طلب موافقة يدوية قبل الإرسال (موصى به)</div>
                <div className="text-[10px] text-slate-400 mt-0.5">يمنع إرسال أي رد دون نقرة تأكيد من المشرف</div>
              </div>
              <input
                type="checkbox"
                checked={automationSettings.requireApproval}
                onChange={(e) => updateAutomationSettings({ requireApproval: e.target.checked })}
                className="w-4 h-4 accent-amber-500"
              />
            </div>

            {/* Toggle: Business Hours only */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div>
                <div className="font-bold text-xs text-white">ساعات العمل فقط (10:00 ص - 11:30 م)</div>
                <div className="text-[10px] text-slate-400 mt-0.5">عدم إرسال إشعارات أو ردود في أوقات الراحة</div>
              </div>
              <input
                type="checkbox"
                checked={automationSettings.businessHoursOnly}
                onChange={(e) => updateAutomationSettings({ businessHoursOnly: e.target.checked })}
                className="w-4 h-4 accent-amber-500"
              />
            </div>

            {/* Daily limit */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">الحد الأقصى للردود اليومية</label>
              <input
                type="number"
                value={automationSettings.maxDailyReplies}
                onChange={(e) => updateAutomationSettings({ maxDailyReplies: Number(e.target.value) })}
                className="w-full px-3.5 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Blocked Words */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">الكلمات المحظورة وفلترة الإساءة (Spam Filter)</label>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap gap-1.5 text-[11px]">
                {automationSettings.blockedWords.map((word, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                    {word}
                  </span>
                ))}
              </div>
            </div>

            <button
              onClick={() => setIsAutomationDrawerOpen(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
            >
              حفظ وتطبيق القواعد
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
