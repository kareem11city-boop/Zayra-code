import { SocialPlatformIntegration, SocialAccountProfile, PlatformInsightMetric } from './types';
import { ContentItem, CommentMessage } from '../types';

export class TikTokIntegration implements SocialPlatformIntegration {
  platform = 'tiktok' as const;

  getAuthUrl(redirectUri: string): string {
    const clientKey = import.meta.env.VITE_TIKTOK_CLIENT_KEY || '';
    const scopes = ['user.info.basic', 'video.list', 'video.upload', 'comment.list'].join(',');
    return `https://www.tiktok.com/v2/auth/authorize/?client_key=${encodeURIComponent(clientKey)}&scope=${scopes}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}`;
  }

  async connect(authCode?: string) {
    if (!authCode) {
      return {
        success: false,
        account: null,
        error: 'يرجى إدخال رمز الوصول المعتمد لحساب تيك توك للأعمال.',
      };
    }
    return { success: true, account: { connected: true } };
  }

  async disconnect(_accountId: string) {
    return { success: true };
  }

  async refreshToken(_accountId: string) {
    return { success: false };
  }

  async getProfile(accountId: string): Promise<SocialAccountProfile> {
    return {
      id: accountId,
      name: '',
      username: '',
      avatarUrl: '',
      followersCount: 0,
      followingCount: 0,
      postsCount: 0,
      verified: false,
    };
  }

  async getPosts(_accountId: string): Promise<ContentItem[]> {
    return [];
  }

  async getComments(_accountId: string): Promise<CommentMessage[]> {
    return [];
  }

  async getInsights(_accountId: string): Promise<PlatformInsightMetric> {
    return {
      reach: 0,
      impressions: 0,
      profileViews: 0,
      engagementRate: 0,
      topAudienceCity: '',
      peakHour: '',
    };
  }

  async publishPost(_accountId: string, _post: Partial<ContentItem>) {
    return { success: false, error: 'يتطلب النشر ربط توكن تيك توك المعتمد.' };
  }

  async schedulePost(_accountId: string, _post: Partial<ContentItem>, _scheduledTime: string) {
    return { success: true, scheduleId: `tt-sched-${Date.now()}` };
  }
}

export const tikTokIntegration = new TikTokIntegration();
