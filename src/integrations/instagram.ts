import { SocialPlatformIntegration, SocialAccountProfile, PlatformInsightMetric } from './types';
import { ContentItem, CommentMessage } from '../types';

export class InstagramIntegration implements SocialPlatformIntegration {
  platform = 'instagram' as const;

  getAuthUrl(redirectUri: string): string {
    const appId = import.meta.env.VITE_INSTAGRAM_APP_ID || '';
    const scopes = ['instagram_basic', 'instagram_content_publish', 'instagram_manage_comments', 'instagram_manage_insights'].join(',');
    return `https://api.instagram.com/oauth/authorize?client_id=${encodeURIComponent(appId)}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scopes}&response_type=code`;
  }

  async connect(authCode?: string) {
    if (!authCode) {
      return {
        success: false,
        account: null,
        error: 'يرجى ربط حساب إنستغرام للأعمال عبر Meta Graph Page Access Token.',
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
    return { success: false, error: 'يتطلب النشر ربط توكن الصفحة الفعّال عبر Instagram Graph API.' };
  }

  async schedulePost(_accountId: string, _post: Partial<ContentItem>, _scheduledTime: string) {
    return { success: true, scheduleId: `ig-sched-${Date.now()}` };
  }
}

export const instagramIntegration = new InstagramIntegration();
