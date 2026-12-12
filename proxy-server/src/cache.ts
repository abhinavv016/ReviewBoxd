export interface CacheEntry<T> {
    value: T;
    expiresAt: number;
    createdAt: number;
}

export interface CacheStats {
    size: number;
    maxEntries: number;
    hits: number;
    misses: number;
    inflightCoalesced: number;
    invalidations: number;
}

export const CACHE_TTL = {
    SEARCH: 10 * 60 * 1000, // 10 minutes
    UPCOMING: 60 * 60 * 1000, // 1 hour
    DISCOVER: 60 * 60 * 1000, // 1 hour
    POPULAR: 6 * 60 * 60 * 1000, // 6 hours
    POSTERS: 6 * 60 * 60 * 1000, // 6 hours
    SIMILAR: 12 * 60 * 60 * 1000, // 12 hours
    RECOMMENDATIONS: 12 * 60 * 60 * 1000, // 12 hours
    DETAILS: 24 * 60 * 60 * 1000, // 24 hours
    CREDITS: 24 * 60 * 60 * 1000, // 24 hours
    SEASON: 24 * 60 * 60 * 1000, // 24 hours
    GENRES: 24 * 60 * 60 * 1000, // 24 hours
} as const;

export function buildCacheKey(
    namespace: string,
    params?: Record<string, string | number | boolean | null | undefined>
): string {
    if (!params) return namespace;
    const parts = Object.keys(params)
        .sort()
        .reduce<string[]>((acc, key) => {
            const val = params[key];
            if (val === undefined || val === null || val === "") return acc;
            const normalized = typeof val === "string" ? val.trim().toLowerCase() : String(val);
            acc.push(`${key}=${normalized}`);
            return acc;
        }, []);
    return parts.length > 0 ? `${namespace}:${parts.join("&")}` : namespace;
}

export class TtlCache {
    private readonly store = new Map<string, CacheEntry<unknown>>();
    private readonly inflight = new Map<string, Promise<unknown>>();
    private readonly maxEntries: number;

    private hits = 0;
    private misses = 0;
    private inflightCoalesced = 0;
    private invalidations = 0;

    constructor(maxEntries = 500) {
        this.maxEntries = maxEntries;
    }

    async getOrSet<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
        const now = Date.now();
        const existing = this.store.get(key);
        if (existing && existing.expiresAt > now) {
            this.hits += 1;
            // Refresh insertion order for simple LRU behavior
            this.store.delete(key);
            this.store.set(key, existing);
            return existing.value as T;
        }

        if (existing && existing.expiresAt <= now) {
            this.store.delete(key);
        }

        const pending = this.inflight.get(key);
        if (pending) {
            this.inflightCoalesced += 1;
            return pending as Promise<T>;
        }

        this.misses += 1;

        const promise = loader()
            .then((value) => {
                if (this.store.size >= this.maxEntries) {
                    const oldestKey = this.store.keys().next().value;
                    if (oldestKey) this.store.delete(oldestKey);
                }
                const ts = Date.now();
                this.store.set(key, {
                    value,
                    createdAt: ts,
                    expiresAt: ts + ttlMs,
                });
                return value;
            })
            .finally(() => {
                this.inflight.delete(key);
            });

        this.inflight.set(key, promise);
        return promise;
    }

    invalidate(key: string): boolean {
        const deleted = this.store.delete(key);
        if (deleted) this.invalidations += 1;
        return deleted;
    }

    invalidateByPrefix(prefix: string): number {
        let count = 0;
        for (const key of this.store.keys()) {
            if (key.startsWith(prefix)) {
                this.store.delete(key);
                count += 1;
            }
        }
        this.invalidations += count;
        return count;
    }

    clear(): number {
        const count = this.store.size;
        this.store.clear();
        this.invalidations += count;
        return count;
    }

    getStats(): CacheStats {
        return {
            size: this.store.size,
            maxEntries: this.maxEntries,
            hits: this.hits,
            misses: this.misses,
            inflightCoalesced: this.inflightCoalesced,
            invalidations: this.invalidations,
        };
    }
}
