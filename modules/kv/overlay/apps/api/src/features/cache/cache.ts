export function createCache(binding: KVNamespace) {
  const key = (name: string) => `starter-cache:${name}`;
  return {
    read: (name: string) => binding.get(key(name)),
    write(name: string, value: string, ttl = 300) {
      if (!Number.isInteger(ttl) || ttl < 60 || ttl > 86_400)
        throw new RangeError("TTL must be 60–86400 seconds.");
      return binding.put(key(name), value, { expirationTtl: ttl });
    },
    invalidate: (name: string) => binding.delete(key(name)),
  };
}
