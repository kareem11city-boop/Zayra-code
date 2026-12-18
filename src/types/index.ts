export type Language = 'ar' | 'en';
export type Theme = 'dark' | 'light';

export type WorkspaceRole = 'owner' | 'admin' | 'editor' | 'viewer';

export type UserPlan = 'starter' | 'pro' | 'enterprise';
export type UserAccountStatus = 'active' | 'suspended';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  role: WorkspaceRole;
  isAdmin?: boolean;
  companyName?: string;
  plan?: UserPlan;
  status?: UserAccountStatus;
  aiQuotaMonthly?: number;
  lastActiveAt?: string;
  createdAt: string;
}

export interface PlatformTokenEntry {
  accessToken: string;
  pageId: string;
  pageName?: string;
  category?: string;
  lastVerified: string | null;
  status: 'unconfigured' | 'valid' | 'expiring_soon' | 'expired';
  expiresAt?: string | null;
}

export interface PlatformTokensConfig {
  facebook: PlatformTokenEntry;
  instagram: PlatformTokenEntry;
  tiktok: PlatformTokenEntry;
  snapchat: PlatformTokenEntry;
  updatedAt?: string;
  isLiveVerified?: boolean;
}

export interface OwnerPageMetric {
  id: number;
  userUid?: string;
  ownerEmail?: string;
  ownerName?: string;
  platform: string;
  pageId: string;
  pageName: string;
  category?: string;
  tokenStatus: 'valid' | 'expiring_soon' | 'expired' | string;
  tokenExpiresAt?: string | null;
  lastCheckedAt?: string | null;
  followersCount: number;
  fanCount: number;
  tokenMasked: string;
}

export interface OwnerUserMetric {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  restaurantName: string;
  role: string;
  isAdmin: boolean;
  plan: UserPlan;
  status: UserAccountStatus;
  aiQuotaMonthly: number;
  lastActiveAt: string;
  createdAt: string;
  pagesCount: number;
  postsCount: number;
  publishedPostsCount: number;
  aiCallsCount: number;
  totalAiCredits: number;
  totalTokens: number;
  quotaPercent: number;
  expiredPagesCount: number;
  expiringPagesCount: number;
  storageUsedBytes?: number;
  storageQuotaBytes?: number;
  videosCount?: number;
  pages: OwnerPageMetric[];
}

export interface OwnerAuditItem {
  id: number;
  userUid?: string | null;
  userEmail?: string | null;
  action: string;
  details?: string | null;
  createdAt: string;
}

export interface OwnerOverviewData {
  summary: {
    totalUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    totalConnectedPages: number;
    validTokens: number;
    expiringTokens: number;
    expiredTokens: number;
    totalPosts: number;
    totalAiCalls: number;
    totalAiCredits: number;
    totalTokens: number;
    totalStorageUsedBytes?: number;
    totalVideosCount?: number;
  };
  users: OwnerUserMetric[];
  topConsumers: OwnerUserMetric[];
  pages: OwnerPageMetric[];
  auditLogs: OwnerAuditItem[];
}

export interface AdminStats {
  totalUsers: number;
  activeWorkspaces: number;
  totalTokensConfigured: number;
  totalLivePosts: number;
  totalAiGenerations: number;
  apiSuccessRate: number;
  monthlyRecurringRevenue: number;
}

export interface SystemAuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  category: 'auth' | 'token' | 'publish' | 'ai' | 'billing';
  details: string;
  timestamp: string;
  status: 'success' | 'warning' | 'error';
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  brandsCount: number;
  plan: 'pro' | 'enterprise';
  createdAt: string;
}

export type BusinessType =
  | 'ecommerce_retail'
  | 'real_estate_decor'
  | 'medical_beauty'
  | 'tech_professional'
  | 'content_creator'
  | 'hospitality_food'
  | 'restaurant'
  | 'cafe'
  | 'food_truck'
  | 'bakery'
  | 'freelancer'
  | 'online_store'
  | 'local_business'
  | 'marketing_agency'
  | 'other';

export type BrandVoiceTone =
  | 'professional'
  | 'friendly'
  | 'funny'
  | 'bold'
  | 'luxury'
  | 'casual'
  | 'educational'
  | 'energetic'
  | 'emotional'
  | 'custom';

export interface BrandProfile {
  brandSummary: string;
  audienceSummary: string;
  brandPersonality: string[];
  toneOfVoice: string;
  formalityLevel: 'informal' | 'neutral' | 'formal';
  emojiUsage: 'abundant' | 'moderate' | 'minimal' | 'none';
  contentPillars: string[];
  suggestedContentFormats: string[];
  recommendedPostingStrategy: {
    bestTimes: string[];
    frequencyPerWeek: number;
    recommendedPlatforms: SocialPlatform[];
  };
  suggestedHooks: string[];
  suggestedCtaStyle: string[];
  competitivePositioning: string;
  contentOpportunities: string[];
  updatedAt: string;
}

export interface Brand {
  id: string;
  workspaceId: string;
  name: string;
  businessType: BusinessType;
  industry: string;
  specialty: string;
  location: string;
  website?: string;
  description: string;
  targetAudience: {
    ageRange: string;
    genderPreference: string;
    location: string;
    interests: string[];
    customerType: string;
    mainProblems: string[];
    customerGoals: string[];
  };
  brandVoice: {
    primaryTone: BrandVoiceTone;
    secondaryTone?: string;
    customToneDescription?: string;
    language: Language;
    emojiUsage: 'abundant' | 'moderate' | 'minimal' | 'none';
    formalityLevel: 'informal' | 'neutral' | 'formal';
    contentStyle: string;
  };
  strategy: {
    videoSeries: string[];
    contentPillars: string[];
    mainProducts: string[];
    mainServices: string[];
    promotionalGoals: string[];
    contentFrequency: string;
    preferredPlatforms: SocialPlatform[];
  };
  profile?: BrandProfile;
  createdAt: string;
}

export type SocialPlatform = 'facebook' | 'instagram' | 'tiktok' | 'snapchat';

export type ConnectionStatus =
  | 'connected'
  | 'not_connected'
  | 'expired'
  | 'requires_permission'
  | 'syncing'
  | 'error';

export interface SocialAccount {
  id: string;
  brandId: string;
  platform: SocialPlatform;
  accountName: string;
  handle: string;
  avatarUrl: string;
  status: ConnectionStatus;
  lastSyncAt: string;
  followerCount: number;
  followingCount?: number;
  postCount?: number;
  pageId?: string;
  permissions: string[];
  isDemo?: boolean;
  engagementRate?: number;
}

export type PostFormat =
  | 'instagram_post'
  | 'instagram_reel'
  | 'story'
  | 'facebook_post'
  | 'facebook_reel'
  | 'tiktok_video'
  | 'snapchat_content'
  | 'promotional_post'
  | 'educational_post'
  | 'engagement_post'
  | 'product_showcase'
  | 'promotional_offer'
  | 'restaurant_offer'
  | 'ugc_concept';

export type PostStatus = 'draft' | 'scheduled' | 'published' | 'failed';

export interface PostMetrics {
  reach: number;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  saves?: number;
  videoViews?: number;
  engagementRate: number;
}

export interface ContentItem {
  id: string;
  brandId: string;
  workspaceId: string;
  title: string;
  topic: string;
  platform: SocialPlatform;
  format: PostFormat;
  goal: string;
  hook: string;
  caption: string;
  headline: string;
  cta: string;
  hashtags: string[];
  keywords: string[];
  visualConcept?: {
    creativeBrief: string;
    visualPrompt: string;
    layoutStyle: string;
    colorPalette: string[];
    recommendedMedia: 'photo' | 'reel_video' | 'carousel' | 'story_graphic';
  };
  imageUrl?: string;
  videoUrl?: string;
  status: PostStatus;
  scheduledFor?: string; // ISO date string
  publishedAt?: string;
  metrics?: PostMetrics;
  aiGeneratedReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdCampaign {
  id: string;
  brandId: string;
  name: string;
  objective: 'traffic' | 'leads' | 'conversions' | 'brand_awareness' | 'engagement' | 'store_visits';
  productOrService: string;
  budgetTotal: number;
  budgetDaily: number;
  currency: string;
  durationDays: number;
  startDate: string;
  endDate: string;
  platforms: SocialPlatform[];
  targetAudience: {
    ageRange: string;
    locations: string[];
    interests: string[];
    lookalikes?: string[];
  };
  status: 'draft' | 'active' | 'paused' | 'completed';
  aiStrategy: {
    summary: string;
    recommendedBudgetSplit: { platform: SocialPlatform; percentage: number; dailyAmount: number }[];
    audiences: { name: string; description: string; expectedCtr: string }[];
    creativeConcepts: { title: string; description: string; hook: string; cta: string }[];
    adCopies: { headline: string; primaryText: string; callToAction: string }[];
    abTestingIdeas: string[];
  };
  metrics?: {
    spend: number;
    impressions: number;
    clicks: number;
    ctr: number;
    cpc: number;
    conversions: number;
    roas?: number;
  };
  createdAt: string;
}

export type SentimentType =
  | 'positive'
  | 'neutral'
  | 'negative'
  | 'question'
  | 'purchase_intent'
  | 'complaint'
  | 'spam';

export type CommentPriority = 'high' | 'medium' | 'low';

export interface CommentReplySuggestion {
  id: string;
  type: 'professional' | 'friendly' | 'concise';
  text: string;
}

export interface CommentMessage {
  id: string;
  brandId: string;
  platform: SocialPlatform;
  type: 'comment' | 'message' | 'reply';
  authorName: string;
  authorHandle: string;
  authorAvatar?: string;
  postTitle?: string;
  postId?: string;
  content: string;
  timestamp: string;
  sentiment: SentimentType;
  priority: CommentPriority;
  status: 'unread' | 'replied' | 'ignored' | 'pending';
  suggestedReplies: CommentReplySuggestion[];
  sentReply?: {
    text: string;
    sentAt: string;
    type: string;
  };
}

export interface TodayOpportunity {
  id: string;
  brandId: string;
  title: string;
  reason: string;
  suggestedAction: string;
  contentFormat: PostFormat;
  platform: SocialPlatform;
  priority: 'urgent' | 'high' | 'medium';
  topic: string;
  impactScore: number;
  category: 'trend' | 'engagement' | 'repurpose' | 'customer_demand' | 'event';
  status: 'active' | 'applied' | 'dismissed';
}

export interface NotificationItem {
  id: string;
  type:
    | 'comment'
    | 'message'
    | 'post_published'
    | 'publishing_failed'
    | 'campaign_update'
    | 'ai_opportunity'
    | 'connection_alert'
    | 'schedule_reminder';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  targetView?: 'studio' | 'marketing' | 'manager' | 'radar' | 'calendar' | 'accounts' | 'analytics';
  metadata?: Record<string, any>;
}

export interface AutomationSettings {
  autoReplyEnabled: boolean;
  allowedCategories: SentimentType[];
  blockedWords: string[];
  maxDailyReplies: number;
  requireApproval: boolean;
  businessHoursOnly: boolean;
  businessHours: { start: string; end: string };
  autoPublishEnabled: boolean;
  notificationPreferences: {
    emailAlerts: boolean;
    inAppAlerts: boolean;
    campaignAlerts: boolean;
    commentAlerts: boolean;
    opportunityAlerts: boolean;
  };
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestions?: string[];
  actionLink?: {
    view: string;
    label: string;
  };
}

export interface PageScanResult {
  pageName: string;
  platform: SocialPlatform;
  businessCategory: string;
  brandIdentity: string;
  audienceInsights: string;
  contentPillars: string[];
  contentStyle: string;
  postingFrequency: string;
  bestPerformingThemes: string[];
  contentGaps: string[];
  marketingOpportunities: string[];
  recommendedStrategy: string;
  scannedAt: string;
}

export type MediaAssetCategory = 'generated' | 'edited' | 'uploaded';
export type VideoAspectRatio = '9:16' | '16:9' | '1:1' | '4:5';
export type VideoColorPreset =
  | 'none'
  | 'copper_luxury'
  | 'cinema_cool'
  | 'warm_gold'
  | 'crisp_contrast'
  | 'mono_editorial';

export interface MediaAsset {
  id: number;
  userUid: string;
  title: string;
  fileName: string;
  storedKey: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  width: number;
  height: number;
  aspectRatio: VideoAspectRatio | string;
  category: MediaAssetCategory;
  thumbnailDataUrl?: string | null;
  aiPrompt?: string | null;
  editConfigJson?: string | null;
  parentAssetId?: number | null;
  streamUrl: string;
  downloadUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface StorageQuota {
  usedBytes: number;
  quotaBytes: number;
  remainingBytes: number;
  percentUsed: number;
  fileCount: number;
  byCategory: {
    generated: number;
    edited: number;
    uploaded: number;
  };
}

export interface VideoScene {
  id: string;
  headline: string;
  subtext: string;
  narration?: string;
  badge?: string;
  durationSec: number;
  motionEffect: 'zoom_in' | 'zoom_out' | 'pan_left' | 'pan_right' | 'pulse';
  transition: 'fade' | 'slide' | 'cut';
  imageUrl?: string;
}

export interface VideoStoryboard {
  videoTitle: string;
  hook: string;
  viralCaption: string;
  hashtags: string[];
  musicMood: 'luxury_ambient' | 'energetic_pulse' | 'warm_acoustic' | 'minimal_tech' | 'none';
  visualTheme: 'luxury_dark' | 'minimal_pearl' | 'copper_editorial' | 'bold_promo' | 'clean_tech';
  colorPreset: VideoColorPreset;
  scenes: VideoScene[];
}

export interface VideoSubtitle {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface VideoEditPlan {
  summary: string;
  recommendedTrim: {
    startRatio: number;
    endRatio: number;
    reason: string;
  };
  recommendedSpeed: 0.75 | 1 | 1.25 | 1.5 | 2;
  recommendedAspectRatio: VideoAspectRatio;
  colorPreset: VideoColorPreset;
  adjustments: {
    brightness: number;
    contrast: number;
    saturation: number;
  };
  subtitles: Array<{
    startRatio: number;
    endRatio: number;
    text: string;
  }>;
  watermarkText: string;
  socialCaption: string;
  hashtags: string[];
}
