import NodeCache from 'node-cache';

const cache = new NodeCache({
  stdTTL: 90,
  checkperiod: 30,
  useClones: false,
});

export function getCache<T>(key: string): T | undefined {
  return cache.get<T>(key);
}

export function setCache<T>(key: string, value: T, ttlSeconds?: number): void {
  if (ttlSeconds !== undefined) {
    cache.set(key, value, ttlSeconds);
    return;
  }
  cache.set(key, value);
}

export function deleteCacheByPrefix(prefix: string): void {
  const keys = cache.keys().filter((key) => key.startsWith(prefix));
  if (keys.length > 0) {
    cache.del(keys);
  }
}

export function buildUserScansCacheKey(
  userId: string,
  date?: string | null,
  page = 1,
  limit = 20
): string {
  return `scans:${userId}:${date || 'all'}:${page}:${limit}`;
}

export function buildUserSquadsCacheKey(userId: string): string {
  return `squads:user:${userId}`;
}

export function buildSquadFeedCacheKey(
  squadId: string,
  date: string,
  viewerUserId: string
): string {
  return `squad:feed:${squadId}:${date}:${viewerUserId}`;
}

export function invalidateUserCache(userId: string): void {
  deleteCacheByPrefix(`scans:${userId}:`);
  cache.del(buildUserSquadsCacheKey(userId));
}

export function invalidateSquadCache(squadId: string): void {
  deleteCacheByPrefix(`squad:feed:${squadId}:`);
}

export function invalidateAllSquadFeedsCache(): void {
  deleteCacheByPrefix('squad:feed:');
}
