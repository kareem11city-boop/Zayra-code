import { SocialPlatform, ConnectionStatus, ContentItem, CommentMessage } from '../types';

export interface SocialAccountProfile {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  category?: string;
  verified?: boolean;
}

export interface PlatformInsightMetric {
  reach: number;
  impressions: number;
  profileViews: number;
  engagementRate: number;
  topAudienceCity: string;
  peakHour: string;
}

export interface SocialPlatformIntegration {
  platform: SocialPlatform;
  getAuthUrl: (redirectUri: string) => string;
  connect: (authCode?: string) => Promise<{ success: boolean; account: any; error?: string }>;
  disconnect: (accountId: string) => Promise<{ success: boolean }>;
  refreshToken: (accountId: string) => Promise<{ success: boolean; newExpiry?: string }>;
  getProfile: (accountId: string) => Promise<SocialAccountProfile>;
  getPages?: (accountId: string) => Promise<Array<{ id: string; name: string; category: string }>>;
  getPosts: (accountId: string) => Promise<ContentItem[]>;
  getComments: (accountId: string) => Promise<CommentMessage[]>;
  getInsights: (accountId: string, period?: string) => Promise<PlatformInsightMetric>;
  publishPost: (accountId: string, post: Partial<ContentItem>) => Promise<{ success: boolean; publishedId?: string; error?: string }>;
  schedulePost: (accountId: string, post: Partial<ContentItem>, scheduledTime: string) => Promise<{ success: boolean; scheduleId?: string }>;
}
