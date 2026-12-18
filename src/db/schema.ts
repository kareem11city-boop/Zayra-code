import { pgTable, serial, text, timestamp, integer, boolean, bigint } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Users table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  restaurantName: text('restaurant_name'),
  role: text('role').default('owner').notNull(), // 'owner' | 'admin' | 'editor' | 'viewer'
  isAdmin: boolean('is_admin').default(false).notNull(),
  plan: text('plan').default('starter').notNull(), // 'starter' | 'pro' | 'enterprise'
  status: text('status').default('active').notNull(), // 'active' | 'suspended'
  aiQuotaMonthly: integer('ai_quota_monthly').default(50).notNull(),
  storageQuotaBytes: bigint('storage_quota_bytes', { mode: 'number' }).default(1073741824).notNull(), // 1 GB strict cap per user
  lastActiveAt: timestamp('last_active_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Connected Social Pages table (Facebook, Instagram, TikTok, Snapchat)
export const pages = pgTable('pages', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  platform: text('platform').notNull(), // 'facebook' | 'instagram' | 'tiktok' | 'snapchat'
  pageId: text('page_id').notNull(),
  pageName: text('page_name').notNull(),
  category: text('category'),
  accessToken: text('access_token').notNull(),
  tokenStatus: text('token_status').default('valid').notNull(), // 'valid' | 'expiring_soon' | 'expired'
  tokenExpiresAt: timestamp('token_expires_at'),
  lastCheckedAt: timestamp('last_checked_at').defaultNow().notNull(),
  followersCount: integer('followers_count').default(0).notNull(),
  fanCount: integer('fan_count').default(0).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Posts / Content table
export const posts = pgTable('posts', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  pageId: text('page_id'),
  platform: text('platform').notNull(),
  caption: text('caption').notNull(),
  imageUrl: text('image_url'),
  status: text('status').default('draft').notNull(), // 'draft' | 'scheduled' | 'published'
  scheduledFor: timestamp('scheduled_for'),
  publishedAt: timestamp('published_at'),
  metaPostId: text('meta_post_id'),
  likesCount: integer('likes_count').default(0),
  commentsCount: integer('comments_count').default(0),
  sharesCount: integer('shares_count').default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// User Media Vault table (strict 1 GB total per user)
export const mediaAssets = pgTable('media_assets', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  fileName: text('file_name').notNull(),
  storedKey: text('stored_key').notNull().unique(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull(),
  durationSec: integer('duration_sec').default(0).notNull(),
  width: integer('width').default(0).notNull(),
  height: integer('height').default(0).notNull(),
  aspectRatio: text('aspect_ratio').default('9:16').notNull(),
  category: text('category').default('uploaded').notNull(), // 'generated' | 'edited' | 'uploaded'
  thumbnailDataUrl: text('thumbnail_data_url'),
  aiPrompt: text('ai_prompt'),
  editConfigJson: text('edit_config_json'),
  parentAssetId: integer('parent_asset_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// AI Usage Metering table (for Owner Control Console ranking & quota tracking)
export const aiUsageLogs = pgTable('ai_usage_logs', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').notNull().references(() => users.uid, { onDelete: 'cascade' }),
  feature: text('feature').notNull(), // 'content_generate' | 'brand_analysis' | 'page_scan' | 'campaign_strategy' | 'consultant_chat' | 'reply_suggest' | 'opportunities' | 'video_storyboard' | 'video_edit_plan'
  model: text('model').default('gemini-4-hydrogen').notNull(),
  creditsUsed: integer('credits_used').default(1).notNull(),
  tokensEstimated: integer('tokens_estimated').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Audit / Activity Log table
export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid'),
  userEmail: text('user_email'),
  action: text('action').notNull(),
  details: text('details'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  pages: many(pages),
  posts: many(posts),
  mediaAssets: many(mediaAssets),
  aiUsageLogs: many(aiUsageLogs),
}));

export const pagesRelations = relations(pages, ({ one }) => ({
  owner: one(users, {
    fields: [pages.userUid],
    references: [users.uid],
  }),
}));

export const postsRelations = relations(posts, ({ one }) => ({
  owner: one(users, {
    fields: [posts.userUid],
    references: [users.uid],
  }),
}));

export const mediaAssetsRelations = relations(mediaAssets, ({ one }) => ({
  owner: one(users, {
    fields: [mediaAssets.userUid],
    references: [users.uid],
  }),
}));

export const aiUsageLogsRelations = relations(aiUsageLogs, ({ one }) => ({
  owner: one(users, {
    fields: [aiUsageLogs.userUid],
    references: [users.uid],
  }),
}));
