/**
 * A generic hash table with separate chaining.
 *
 * Each bucket holds a small array of entries whose keys hash to the same
 * slot, so collisions degrade a lookup to a short linear scan of one bucket
 * instead of failing. When the load factor (size / capacity) passes 0.75 the
 * table doubles its capacity and rehashes every entry, which keeps the
 * expected bucket length bounded and `get`/`set`/`delete` at expected O(1).
 *
 * Keys are compared with `Object.is`. The default hash handles strings
 * (FNV-1a), numbers, booleans, `null` and `undefined`; pass a custom
 * `hashFn` for other key types. A custom hash must be deterministic and give
 * equal keys the same hash, or lookups will miss entries that are present.
 */

interface Entry<K, V> {
  key: K;
  value: V;
}

export interface HashTableOptions<K> {
  /** Starting number of buckets (rounded up to a power of two, min 4). */
  initialCapacity?: number;
  /** Custom hash function; must return a 32-bit integer. */
  hashFn?: (key: K) => number;
}

const MAX_LOAD_FACTOR = 0.75;

/** FNV-1a over UTF-16 code units — small, fast, and well distributed. */
function hashString(value: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash | 0;
}

/** Integer mix (Knuth multiplicative) so sequential keys spread out. */
function hashNumber(value: number): number {
  if (!Number.isFinite(value)) return hashString(String(value));
  // Fold the fractional part in so 1.5 and 2.5 do not collide trivially.
  const int = Math.floor(value);
  const frac = Math.round((value - int) * 1e9);
  return (Math.imul(int | 0, 2654435761) ^ Math.imul(frac, 40503)) | 0;
}

function defaultHash<K>(key: K): number {
  switch (typeof key) {
    case "string":
      return hashString(key);
    case "number":
      return hashNumber(key);
    case "boolean":
      return key ? 1231 : 1237;
    case "bigint":
      return hashString(key.toString());
    case "undefined":
      return 0x2545f491;
    default:
      if (key === null) return 0x27d4eb2f;
      throw new TypeError(
        "HashTable: no default hash for this key type; pass options.hashFn",
      );
  }
}

function nextPowerOfTwo(n: number): number {
  let capacity = 4;
  while (capacity < n) capacity *= 2;
  return capacity;
}

export class HashTable<K, V> implements Iterable<readonly [K, V]> {
  #buckets: Entry<K, V>[][];
  #size = 0;
  readonly #hashFn: (key: K) => number;

  constructor(
    entries?: Iterable<readonly [K, V]>,
    options: HashTableOptions<K> = {},
  ) {
    this.#hashFn = options.hashFn ?? defaultHash;
    this.#buckets = Array.from(
      { length: nextPowerOfTwo(options.initialCapacity ?? 16) },
      () => [],
    );
    if (entries) {
      for (const [key, value] of entries) this.set(key, value);
    }
  }

  /** Number of entries currently stored. */
  get size(): number {
    return this.#size;
  }

  /** Whether the table holds no entries. */
  get isEmpty(): boolean {
    return this.#size === 0;
  }

  /** Number of buckets; doubles whenever the load factor passes 0.75. */
  get capacity(): number {
    return this.#buckets.length;
  }

  /** size / capacity — the trigger for rehashing. */
  get loadFactor(): number {
    return this.#size / this.#buckets.length;
  }

  #bucketFor(key: K): Entry<K, V>[] {
    // Capacity is a power of two, so masking replaces the modulo.
    const index = this.#hashFn(key) & (this.#buckets.length - 1);
    return this.#buckets[index] as Entry<K, V>[];
  }

  /**
   * Inserts or replaces the value for `key`.
   * Returns `true` when a new key was added, `false` on replacement.
   */
  set(key: K, value: V): boolean {
    const bucket = this.#bucketFor(key);
    for (const entry of bucket) {
      if (Object.is(entry.key, key)) {
        entry.value = value;
        return false;
      }
    }
    bucket.push({ key, value });
    this.#size++;
    if (this.loadFactor > MAX_LOAD_FACTOR) this.#rehash(this.capacity * 2);
    return true;
  }

  /** Returns the value for `key`, or `undefined` when absent. */
  get(key: K): V | undefined {
    for (const entry of this.#bucketFor(key)) {
      if (Object.is(entry.key, key)) return entry.value;
    }
    return undefined;
  }

  /** Whether `key` is present (distinguishes a stored `undefined`). */
  has(key: K): boolean {
    return this.#bucketFor(key).some((entry) => Object.is(entry.key, key));
  }

  /** Removes `key`; returns `true` when an entry was actually removed. */
  delete(key: K): boolean {
    const bucket = this.#bucketFor(key);
    const index = bucket.findIndex((entry) => Object.is(entry.key, key));
    if (index === -1) return false;
    bucket.splice(index, 1);
    this.#size--;
    return true;
  }

  /** Removes every entry, keeping the current capacity. */
  clear(): void {
    for (const bucket of this.#buckets) bucket.length = 0;
    this.#size = 0;
  }

  /** Longest bucket chain — 0 or 1 means no collisions at all. */
  get maxChainLength(): number {
    let max = 0;
    for (const bucket of this.#buckets) {
      if (bucket.length > max) max = bucket.length;
    }
    return max;
  }

  #rehash(newCapacity: number): void {
    const old = this.#buckets;
    this.#buckets = Array.from({ length: newCapacity }, () => []);
    for (const bucket of old) {
      for (const entry of bucket) this.#bucketFor(entry.key).push(entry);
    }
  }

  /** Iterates `[key, value]` pairs in bucket order (not insertion order). */
  *[Symbol.iterator](): Iterator<readonly [K, V]> {
    for (const bucket of this.#buckets) {
      for (const entry of bucket) yield [entry.key, entry.value] as const;
    }
  }

  *keys(): Iterator<K> {
    for (const [key] of this) yield key;
  }

  *values(): Iterator<V> {
    for (const [, value] of this) yield value;
  }

  *entries(): Iterator<readonly [K, V]> {
    yield* this;
  }
}
