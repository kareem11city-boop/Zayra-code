import { db } from './index.ts';
import { users, pages, posts, auditLogs, aiUsageLogs, mediaAssets } from './schema.ts';
import { eq, desc, and } from 'drizzle-orm';

export const MAX_USER_STORAGE_BYTES = 1024 * 1024 * 1024; // 1 GB strict cap per user

export async function getOrCreateUser(data: {
  uid: string;
  email: string;
  displayName?: string;
  restaurantName?: string;
}) {
  try {
    const isOwnerEmail = data.email.toLowerCase() === 'karim.omar.dev@gmail.com';
    const result = await db
      .insert(users)
      .values({
        uid: data.uid,
        email: data.email,
        displayName: data.displayName || data.email.split('@')[0],
        restaurantName: data.restaurantName || 'علامتي التجارية',
        role: isOwnerEmail ? 'admin' : 'owner',
        isAdmin: isOwnerEmail,
        plan: isOwnerEmail ? 'enterprise' : 'starter',
        status: 'active',
        aiQuotaMonthly: isOwnerEmail ? 5000 : 50,
        lastActiveAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: data.email,
          lastActiveAt: new Date(),
          ...(data.displayName ? { displayName: data.displayName } : {}),
          ...(data.restaurantName ? { restaurantName: data.restaurantName } : {}),
          ...(isOwnerEmail ? { isAdmin: true, role: 'admin', plan: 'enterprise', aiQuotaMonthly: 5000 } : {}),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Failed to get or create user in Cloud SQL:', error);
    throw new Error('Database operation failed', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const records = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return records[0] || null;
  } catch (error) {
    console.error('Failed to fetch user by UID:', error);
    throw new Error('Database query failed', { cause: error });
  }
}

export async function getAllUsers() {
  try {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  } catch (error) {
    console.error('Failed to list all users:', error);
    throw new Error('Database query failed', { cause: error });
  }
}

export async function updateUserRole(uid: string, role: string, isAdmin: boolean) {
  try {
    const updated = await db
      .update(users)
      .set({ role, isAdmin })
      .where(eq(users.uid, uid))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Failed to update user role:', error);
    throw new Error('Database update failed', { cause: error });
  }
}

export async function updateUserAdminControls(
  uid: string,
  updates: {
    plan?: string;
    status?: string;
    role?: string;
    isAdmin?: boolean;
    aiQuotaMonthly?: number;
  }
) {
  try {
    const planQuotas: Record<string, number> = {
      starter: 50,
      pro: 500,
      enterprise: 5000,
    };

    const setPayload: Record<string, any> = {};
    if (updates.plan !== undefined) {
      setPayload.plan = updates.plan;
      setPayload.aiQuotaMonthly = updates.aiQuotaMonthly ?? planQuotas[updates.plan] ?? 50;
    } else if (updates.aiQuotaMonthly !== undefined) {
      setPayload.aiQuotaMonthly = updates.aiQuotaMonthly;
    }
    if (updates.status !== undefined) setPayload.status = updates.status;
    if (updates.role !== undefined) setPayload.role = updates.role;
    if (updates.isAdmin !== undefined) setPayload.isAdmin = updates.isAdmin;

    const updated = await db
      .update(users)
      .set(setPayload)
      .where(eq(users.uid, uid))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Failed to update user admin controls:', error);
    throw new Error('Database update failed', { cause: error });
  }
}

export async function getUserPages(userUid: string) {
  try {
    return await db.select().from(pages).where(eq(pages.userUid, userUid));
  } catch (error) {
    console.error('Failed to fetch pages for user:', error);
    throw new Error('Database query failed', { cause: error });
  }
}

export async function saveUserPage(data: {
  userUid: string;
  platform: string;
  pageId: string;
  pageName: string;
  category?: string;
  accessToken: string;
  tokenStatus?: string;
  tokenExpiresAt?: Date | null;
  followersCount?: number;
  fanCount?: number;
}) {
  try {
    const existing = await db
      .select()
      .from(pages)
      .where(eq(pages.userUid, data.userUid));

    const matching = existing.find((p) => p.platform === data.platform && p.pageId === data.pageId);
    const defaultExpiry = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000); // 60 days default Meta long-lived token estimate

    if (matching) {
      const updated = await db
        .update(pages)
        .set({
          pageName: data.pageName,
          category: data.category || matching.category,
          accessToken: data.accessToken,
          tokenStatus: data.tokenStatus || 'valid',
          tokenExpiresAt: data.tokenExpiresAt !== undefined ? data.tokenExpiresAt : (matching.tokenExpiresAt || defaultExpiry),
          lastCheckedAt: new Date(),
          followersCount: data.followersCount ?? matching.followersCount,
          fanCount: data.fanCount ?? matching.fanCount,
          updatedAt: new Date(),
        })
        .where(eq(pages.id, matching.id))
        .returning();
      return updated[0];
    } else {
      const inserted = await db
        .insert(pages)
        .values({
          userUid: data.userUid,
          platform: data.platform,
          pageId: data.pageId,
          pageName: data.pageName,
          category: data.category || 'Hospitality & Retail',
          accessToken: data.accessToken,
          tokenStatus: data.tokenStatus || 'valid',
          tokenExpiresAt: data.tokenExpiresAt !== undefined ? data.tokenExpiresAt : defaultExpiry,
          lastCheckedAt: new Date(),
          followersCount: data.followersCount || 0,
          fanCount: data.fanCount || 0,
          isActive: true,
        })
        .returning();
      return inserted[0];
    }
  } catch (error) {
    console.error('Failed to save page:', error);
    throw new Error('Database operation failed', { cause: error });
  }
}

export async function updatePageTokenHealth(
  pageDbId: number,
  tokenStatus: string,
  tokenExpiresAt?: Date | null
) {
  try {
    const updated = await db
      .update(pages)
      .set({
        tokenStatus,
        ...(tokenExpiresAt !== undefined ? { tokenExpiresAt } : {}),
        lastCheckedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(pages.id, pageDbId))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Failed to update page token health:', error);
    throw new Error('Database update failed', { cause: error });
  }
}

export async function getUserPosts(userUid: string) {
  try {
    return await db.select().from(posts).where(eq(posts.userUid, userUid)).orderBy(desc(posts.createdAt));
  } catch (error) {
    console.error('Failed to fetch posts:', error);
    throw new Error('Database query failed', { cause: error });
  }
}

export async function savePost(data: {
  userUid: string;
  pageId?: string;
  platform: string;
  caption: string;
  imageUrl?: string;
  status: string;
  scheduledFor?: Date;
  publishedAt?: Date;
  metaPostId?: string;
}) {
  try {
    const res = await db.insert(posts).values(data).returning();
    return res[0];
  } catch (error) {
    console.error('Failed to save post:', error);
    throw new Error('Database insert failed', { cause: error });
  }
}

export async function recordAiUsage(data: {
  userUid?: string;
  feature: string;
  model?: string;
  creditsUsed?: number;
  tokensEstimated?: number;
}) {
  if (!data.userUid) return null;
  try {
    // Ensure user exists before recording FK usage
    const existing = await db.select({ uid: users.uid }).from(users).where(eq(users.uid, data.userUid)).limit(1);
    if (!existing.length) return null;

    await db
      .update(users)
      .set({ lastActiveAt: new Date() })
      .where(eq(users.uid, data.userUid));

    const res = await db
      .insert(aiUsageLogs)
      .values({
        userUid: data.userUid,
        feature: data.feature,
        model: data.model || 'gemini-4-hydrogen',
        creditsUsed: data.creditsUsed || 1,
        tokensEstimated: data.tokensEstimated || 850,
      })
      .returning();
    return res[0];
  } catch (error) {
    console.error('Failed to record AI usage:', error);
    return null;
  }
}

export async function recordAudit(data: {
  userUid?: string;
  userEmail?: string;
  action: string;
  details?: string;
}) {
  try {
    const res = await db.insert(auditLogs).values(data).returning();
    return res[0];
  } catch (error) {
    console.error('Failed to write audit log:', error);
    return null;
  }
}

export async function getAuditLogs() {
  try {
    return await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(80);
  } catch (error) {
    console.error('Failed to get audit logs:', error);
    throw new Error('Database query failed', { cause: error });
  }
}

export async function getOwnerConsoleMetrics() {
  try {
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt));
    const allPages = await db.select().from(pages).orderBy(desc(pages.updatedAt));
    const allPosts = await db.select().from(posts).orderBy(desc(posts.createdAt));
    const allUsage = await db.select().from(aiUsageLogs).orderBy(desc(aiUsageLogs.createdAt));
    const allMedia = await db.select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt));
    const recentAudits = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);

    const userStats = allUsers.map((u) => {
      const userPages = allPages.filter((p) => p.userUid === u.uid);
      const userPosts = allPosts.filter((p) => p.userUid === u.uid);
      const userUsage = allUsage.filter((l) => l.userUid === u.uid);
      const userMedia = allMedia.filter((m) => m.userUid === u.uid);
      const totalAiCredits = userUsage.reduce((acc, item) => acc + (item.creditsUsed || 1), 0);
      const totalTokens = userUsage.reduce((acc, item) => acc + (item.tokensEstimated || 0), 0);
      const storageUsedBytes = userMedia.reduce((acc, item) => acc + Number(item.sizeBytes || 0), 0);
      const storageQuotaBytes = Math.min(Number(u.storageQuotaBytes || MAX_USER_STORAGE_BYTES), MAX_USER_STORAGE_BYTES);

      // Compute token health summary
      const expiredPagesCount = userPages.filter((p) => p.tokenStatus === 'expired').length;
      const expiringPagesCount = userPages.filter((p) => p.tokenStatus === 'expiring_soon').length;

      return {
        ...u,
        pagesCount: userPages.length,
        postsCount: userPosts.length,
        publishedPostsCount: userPosts.filter((p) => p.status === 'published').length,
        aiCallsCount: userUsage.length,
        totalAiCredits,
        totalTokens,
        quotaPercent: u.aiQuotaMonthly > 0 ? Math.min(100, Math.round((totalAiCredits / u.aiQuotaMonthly) * 100)) : 0,
        expiredPagesCount,
        expiringPagesCount,
        storageUsedBytes,
        storageQuotaBytes,
        videosCount: userMedia.length,
        pages: userPages.map((p) => ({
          id: p.id,
          platform: p.platform,
          pageId: p.pageId,
          pageName: p.pageName,
          category: p.category,
          tokenStatus: p.tokenStatus,
          tokenExpiresAt: p.tokenExpiresAt,
          lastCheckedAt: p.lastCheckedAt,
          followersCount: p.followersCount,
          fanCount: p.fanCount,
          tokenMasked: p.accessToken ? `${p.accessToken.slice(0, 8)}••••••••${p.accessToken.slice(-4)}` : '—',
        })),
      };
    });

    // Top Consumers ranking
    const topConsumers = [...userStats].sort((a, b) => {
      if (b.totalAiCredits !== a.totalAiCredits) return b.totalAiCredits - a.totalAiCredits;
      return b.postsCount - a.postsCount;
    });

    const totalAiCreditsAll = allUsage.reduce((acc, l) => acc + (l.creditsUsed || 1), 0);
    const totalTokensAll = allUsage.reduce((acc, l) => acc + (l.tokensEstimated || 0), 0);
    const totalStorageUsedBytesAll = allMedia.reduce((acc, m) => acc + Number(m.sizeBytes || 0), 0);

    return {
      summary: {
        totalUsers: allUsers.length,
        activeUsers: allUsers.filter((u) => u.status === 'active').length,
        suspendedUsers: allUsers.filter((u) => u.status === 'suspended').length,
        totalConnectedPages: allPages.length,
        validTokens: allPages.filter((p) => p.tokenStatus === 'valid').length,
        expiringTokens: allPages.filter((p) => p.tokenStatus === 'expiring_soon').length,
        expiredTokens: allPages.filter((p) => p.tokenStatus === 'expired').length,
        totalPosts: allPosts.length,
        totalAiCalls: allUsage.length,
        totalAiCredits: totalAiCreditsAll,
        totalTokens: totalTokensAll,
        totalStorageUsedBytes: totalStorageUsedBytesAll,
        totalVideosCount: allMedia.length,
      },
      users: userStats,
      topConsumers,
      pages: allPages.map((p) => {
        const owner = allUsers.find((u) => u.uid === p.userUid);
        return {
          id: p.id,
          userUid: p.userUid,
          ownerEmail: owner?.email || '—',
          ownerName: owner?.displayName || owner?.restaurantName || '—',
          platform: p.platform,
          pageId: p.pageId,
          pageName: p.pageName,
          tokenStatus: p.tokenStatus,
          tokenExpiresAt: p.tokenExpiresAt,
          lastCheckedAt: p.lastCheckedAt,
          followersCount: p.followersCount,
          fanCount: p.fanCount,
          tokenMasked: p.accessToken ? `${p.accessToken.slice(0, 8)}••••••••${p.accessToken.slice(-4)}` : '—',
        };
      }),
      auditLogs: recentAudits,
    };
  } catch (error) {
    console.error('Failed to build owner console metrics:', error);
    throw new Error('Database query failed', { cause: error });
  }
}

export async function getUserDetailsForOwner(uid: string) {
  try {
    const userRecord = await getUserByUid(uid);
    if (!userRecord) return null;

    const userPages = await db.select().from(pages).where(eq(pages.userUid, uid));
    const userPosts = await db.select().from(posts).where(eq(posts.userUid, uid)).orderBy(desc(posts.createdAt)).limit(25);
    const userAiUsage = await db.select().from(aiUsageLogs).where(eq(aiUsageLogs.userUid, uid)).orderBy(desc(aiUsageLogs.createdAt)).limit(50);
    const userAudits = await db.select().from(auditLogs).where(eq(auditLogs.userUid, uid)).orderBy(desc(auditLogs.createdAt)).limit(50);

    return {
      user: userRecord,
      pages: userPages.map((p) => ({
        ...p,
        accessToken: undefined,
        tokenMasked: p.accessToken ? `${p.accessToken.slice(0, 8)}••••••••${p.accessToken.slice(-4)}` : '—',
      })),
      posts: userPosts,
      aiUsage: userAiUsage,
      auditLogs: userAudits,
    };
  } catch (error) {
    console.error('Failed to get user details for owner:', error);
    throw new Error('Database query failed', { cause: error });
  }
}

// ==========================================
// MEDIA VAULT (1 GB STRICT QUOTA PER USER)
// ==========================================

export async function getUserStorageStats(userUid: string) {
  try {
    const assets = await db
      .select({
        sizeBytes: mediaAssets.sizeBytes,
        category: mediaAssets.category,
      })
      .from(mediaAssets)
      .where(eq(mediaAssets.userUid, userUid));

    const userRow = await db
      .select({ storageQuotaBytes: users.storageQuotaBytes })
      .from(users)
      .where(eq(users.uid, userUid))
      .limit(1);

    const quotaBytes = Math.min(
      Number(userRow[0]?.storageQuotaBytes || MAX_USER_STORAGE_BYTES),
      MAX_USER_STORAGE_BYTES
    );

    let usedBytes = 0;
    const byCategory = { generated: 0, edited: 0, uploaded: 0 };

    for (const a of assets) {
      const sz = Number(a.sizeBytes || 0);
      usedBytes += sz;
      if (a.category === 'generated') byCategory.generated += sz;
      else if (a.category === 'edited') byCategory.edited += sz;
      else byCategory.uploaded += sz;
    }

    const remainingBytes = Math.max(0, quotaBytes - usedBytes);
    const percentUsed = quotaBytes > 0 ? Math.min(100, Number(((usedBytes / quotaBytes) * 100).toFixed(2))) : 0;

    return {
      usedBytes,
      quotaBytes,
      remainingBytes,
      percentUsed,
      fileCount: assets.length,
      byCategory,
    };
  } catch (error) {
    console.error('Failed to compute user storage stats:', error);
    throw new Error('Database query failed', { cause: error });
  }
}

export async function listUserMediaAssets(userUid: string, category?: string) {
  try {
    const rows =
      category && ['generated', 'edited', 'uploaded'].includes(category)
        ? await db
            .select()
            .from(mediaAssets)
            .where(and(eq(mediaAssets.userUid, userUid), eq(mediaAssets.category, category)))
            .orderBy(desc(mediaAssets.createdAt))
        : await db
            .select()
            .from(mediaAssets)
            .where(eq(mediaAssets.userUid, userUid))
            .orderBy(desc(mediaAssets.createdAt));

    return rows;
  } catch (error) {
    console.error('Failed to list media assets:', error);
    throw new Error('Database query failed', { cause: error });
  }
}

export async function getMediaAssetById(id: number, userUid: string) {
  try {
    const rows = await db
      .select()
      .from(mediaAssets)
      .where(and(eq(mediaAssets.id, id), eq(mediaAssets.userUid, userUid)))
      .limit(1);
    return rows[0] || null;
  } catch (error) {
    console.error('Failed to fetch media asset:', error);
    throw new Error('Database query failed', { cause: error });
  }
}

export async function createMediaAsset(data: {
  userUid: string;
  title: string;
  fileName: string;
  storedKey: string;
  mimeType: string;
  sizeBytes: number;
  durationSec?: number;
  width?: number;
  height?: number;
  aspectRatio?: string;
  category?: string;
  thumbnailDataUrl?: string | null;
  aiPrompt?: string | null;
  editConfigJson?: string | null;
  parentAssetId?: number | null;
}) {
  try {
    const res = await db
      .insert(mediaAssets)
      .values({
        userUid: data.userUid,
        title: data.title,
        fileName: data.fileName,
        storedKey: data.storedKey,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        durationSec: data.durationSec || 0,
        width: data.width || 0,
        height: data.height || 0,
        aspectRatio: data.aspectRatio || '9:16',
        category: data.category || 'uploaded',
        thumbnailDataUrl: data.thumbnailDataUrl || null,
        aiPrompt: data.aiPrompt || null,
        editConfigJson: data.editConfigJson || null,
        parentAssetId: data.parentAssetId || null,
      })
      .returning();
    return res[0];
  } catch (error) {
    console.error('Failed to insert media asset:', error);
    throw new Error('Database insert failed', { cause: error });
  }
}

export async function updateMediaAssetMeta(
  id: number,
  userUid: string,
  updates: {
    title?: string;
    thumbnailDataUrl?: string | null;
    aiPrompt?: string | null;
    editConfigJson?: string | null;
    durationSec?: number;
    width?: number;
    height?: number;
    aspectRatio?: string;
    storedKey?: string;
    sizeBytes?: number;
    mimeType?: string;
    fileName?: string;
    category?: string;
  }
) {
  try {
    const res = await db
      .update(mediaAssets)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(eq(mediaAssets.id, id), eq(mediaAssets.userUid, userUid)))
      .returning();
    return res[0] || null;
  } catch (error) {
    console.error('Failed to update media asset:', error);
    throw new Error('Database update failed', { cause: error });
  }
}

export async function deleteMediaAssetRecord(id: number, userUid: string) {
  try {
    const deleted = await db
      .delete(mediaAssets)
      .where(and(eq(mediaAssets.id, id), eq(mediaAssets.userUid, userUid)))
      .returning();
    return deleted[0] || null;
  } catch (error) {
    console.error('Failed to delete media asset:', error);
    throw new Error('Database delete failed', { cause: error });
  }
}
