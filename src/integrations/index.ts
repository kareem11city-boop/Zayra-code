import { SocialPlatform } from '../types';
import { SocialPlatformIntegration } from './types';
import { facebookIntegration } from './facebook';
import { instagramIntegration } from './instagram';
import { tikTokIntegration } from './tiktok';
import { snapchatIntegration } from './snapchat';

export * from './types';
export * from './facebook';
export * from './instagram';
export * from './tiktok';
export * from './snapchat';

export const platformIntegrations: Record<SocialPlatform, SocialPlatformIntegration> = {
  facebook: facebookIntegration,
  instagram: instagramIntegration,
  tiktok: tikTokIntegration,
  snapchat: snapchatIntegration,
};

export function getIntegration(platform: SocialPlatform): SocialPlatformIntegration {
  return platformIntegrations[platform];
}
