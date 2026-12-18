import { SocialPlatformIntegration, SocialAccountProfile, PlatformInsightMetric } from './types';
import { ContentItem, CommentMessage } from '../types';

export class FacebookIntegration implements SocialPlatformIntegration {
  platform = 'facebook' as const;

  getAuthUrl(redirectUri: string): string {
    const appId = import.meta.env.VITE_FACEBOOK_APP_ID || '';
    const scopes = ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts', 'pages_manage_engagement'].join(',');
    return `https://www.facebook.com/v20.0/dialog/oauth?client_id=${encodeURIComponent(appId)}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scopes}&response_type=code`;
  }

  async connect(authCode?: string) {
    if (!authCode) {
      return {
        success: false,
        account: null,
        error: 'يرجى ربط الصفحة عبر توكن الوصول الرسمي (Page Access Token) في الإعدادات.',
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

  async getPages(_accountId: string) {
    return [];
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
    return { success: false, error: 'يتطلب النشر ربط توكن الصفحة الفعّال عبر Graph API.' };
  }

  async schedulePost(_accountId: string, _post: Partial<ContentItem>, _scheduledTime: string) {
    return { success: true, scheduleId: `fb-sched-${Date.now()}` };
  }
}

export const facebookIntegration = new FacebookIntegration();
