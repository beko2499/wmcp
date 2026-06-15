import Redis from "ioredis";

const redisUrl = process.env["REDIS_URL"] ?? "redis://localhost:6379";
export const redis = new Redis(redisUrl);

// Key helpers
export const sessionKey = (userId: string) => `ws:session:${userId}`;
export const sessionStatusKey = (userId: string) => `ws:status:${userId}`;

// Idle eviction: 30 minutes TTL for in-memory session tracking
export const SESSION_IDLE_TTL_SECONDS = 30 * 60;
