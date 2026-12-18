export interface CacheEntry<T> {
    value: T;
    expiresAt: number;
    createdAt: number;
}

export interface NamespaceStats {
    hits: number;
    misses: number;
}

export interface CacheStats {
    size: number;
    maxEntries: number;
    hits: number;
    misses: number;
    hitRate: string;
    inflightCoalesced: number;
    expirations: number;
    evictions: number;
    invalidations: number;
    uptimeSeconds: number;
    byNamespace: Record<string, NamespaceStats>;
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
    PERSON: 24 * 60 * 60 * 1000, // 24 hours
    NETWORK: 12 * 60 * 60 * 1000, // 12 hours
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
    private readonly startedAt = Date.now();
    private readonly namespaceCounters = new Map<string, NamespaceStats>();

    private hits = 0;
    private misses = 0;
    private inflightCoalesced = 0;
    private expirations = 0;
    private evictions = 0;
    private invalidations = 0;

    constructor(maxEntries = 6000) {
        this.maxEntries = maxEntries;
    }

    private recordNamespace(key: string, type: "hit" | "miss") {
        const ns = key.split(":")[0] || "other";
        const entry = this.namespaceCounters.get(ns) || { hits: 0, misses: 0 };
        if (type === "hit") entry.hits += 1;
        else entry.misses += 1;
        this.namespaceCounters.set(ns, entry);
    }

    async getOrSet<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
        const now = Date.now();
        const existing = this.store.get(key);
        if (existing && existing.expiresAt > now) {
            this.hits += 1;
            this.recordNamespace(key, "hit");
            // Refresh insertion order for LRU behavior
            this.store.delete(key);
            this.store.set(key, existing);
            return existing.value as T;
        }

        if (existing && existing.expiresAt <= now) {
            this.store.delete(key);
            this.expirations += 1;
        }

        const pending = this.inflight.get(key);
        if (pending) {
            this.inflightCoalesced += 1;
            return pending as Promise<T>;
        }

        this.misses += 1;
        this.recordNamespace(key, "miss");

        const promise = loader()
            .then((value) => {
                if (this.store.size >= this.maxEntries) {
                    const oldestKey = this.store.keys().next().value;
                    if (oldestKey) {
                        this.store.delete(oldestKey);
                        this.evictions += 1;
                    }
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
        const total = this.hits + this.misses;
        const hitRate = total > 0 ? `${((this.hits / total) * 100).toFixed(1)}%` : "0.0%";
        const byNamespace: Record<string, NamespaceStats> = {};
        for (const [ns, counts] of this.namespaceCounters.entries()) {
            byNamespace[ns] = { ...counts };
        }

        return {
            size: this.store.size,
            maxEntries: this.maxEntries,
            hits: this.hits,
            misses: this.misses,
            hitRate,
            inflightCoalesced: this.inflightCoalesced,
            expirations: this.expirations,
            evictions: this.evictions,
            invalidations: this.invalidations,
            uptimeSeconds: Math.floor((Date.now() - this.startedAt) / 1000),
            byNamespace,
        };
    }
}
