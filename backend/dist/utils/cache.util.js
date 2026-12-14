"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCache = getCache;
exports.setCache = setCache;
exports.deleteCacheByPrefix = deleteCacheByPrefix;
exports.buildUserScansCacheKey = buildUserScansCacheKey;
exports.buildUserSquadsCacheKey = buildUserSquadsCacheKey;
exports.buildSquadFeedCacheKey = buildSquadFeedCacheKey;
exports.invalidateUserCache = invalidateUserCache;
exports.invalidateSquadCache = invalidateSquadCache;
exports.invalidateAllSquadFeedsCache = invalidateAllSquadFeedsCache;
const node_cache_1 = __importDefault(require("node-cache"));
const cache = new node_cache_1.default({
    stdTTL: 90,
    checkperiod: 30,
    useClones: false,
});
function getCache(key) {
    return cache.get(key);
}
function setCache(key, value, ttlSeconds) {
    if (ttlSeconds !== undefined) {
        cache.set(key, value, ttlSeconds);
        return;
    }
    cache.set(key, value);
}
function deleteCacheByPrefix(prefix) {
    const keys = cache.keys().filter((key) => key.startsWith(prefix));
    if (keys.length > 0) {
        cache.del(keys);
    }
}
function buildUserScansCacheKey(userId, date, page = 1, limit = 20) {
    return `scans:${userId}:${date || 'all'}:${page}:${limit}`;
}
function buildUserSquadsCacheKey(userId) {
    return `squads:user:${userId}`;
}
function buildSquadFeedCacheKey(squadId, date, viewerUserId) {
    return `squad:feed:${squadId}:${date}:${viewerUserId}`;
}
function invalidateUserCache(userId) {
    deleteCacheByPrefix(`scans:${userId}:`);
    cache.del(buildUserSquadsCacheKey(userId));
}
function invalidateSquadCache(squadId) {
    deleteCacheByPrefix(`squad:feed:${squadId}:`);
}
function invalidateAllSquadFeedsCache() {
    deleteCacheByPrefix('squad:feed:');
}
