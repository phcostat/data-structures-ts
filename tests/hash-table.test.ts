import { test } from "node:test";
import assert from "node:assert/strict";
import { HashTable } from "../src/hash-table.ts";

test("new table is empty", () => {
  const table = new HashTable<string, number>();
  assert.equal(table.size, 0);
  assert.equal(table.isEmpty, true);
  assert.equal(table.get("missing"), undefined);
  assert.equal(table.has("missing"), false);
  assert.equal(table.delete("missing"), false);
  assert.equal(table.maxChainLength, 0);
  assert.deepEqual([...table], []);
});

test("set/get/has/delete round-trip, replacement reports false", () => {
  const table = new HashTable<string, number>();
  assert.equal(table.set("a", 1), true);
  assert.equal(table.set("b", 2), true);
  assert.equal(table.set("a", 10), false); // replace, size unchanged
  assert.equal(table.size, 2);
  assert.equal(table.get("a"), 10);
  assert.equal(table.has("b"), true);
  assert.equal(table.delete("a"), true);
  assert.equal(table.delete("a"), false);
  assert.equal(table.get("a"), undefined);
  assert.equal(table.size, 1);
});

test("stored undefined is distinguishable from a missing key", () => {
  const table = new HashTable<string, number | undefined>();
  table.set("present", undefined);
  assert.equal(table.has("present"), true);
  assert.equal(table.get("present"), undefined);
  assert.equal(table.has("absent"), false);
});

test("collisions chain in one bucket and stay correct", () => {
  // Constant hash forces every key into the same bucket.
  const table = new HashTable<number, string>(undefined, {
    hashFn: () => 0,
  });
  for (let i = 0; i < 50; i++) table.set(i, `v${i}`);
  assert.equal(table.size, 50);
  assert.equal(table.maxChainLength, 50);
  for (let i = 0; i < 50; i++) assert.equal(table.get(i), `v${i}`);
  assert.equal(table.set(25, "updated"), false);
  assert.equal(table.get(25), "updated");
  assert.equal(table.delete(25), true);
  assert.equal(table.has(25), false);
  assert.equal(table.size, 49);
});

test("rehashing past load factor 0.75 preserves every entry", () => {
  const table = new HashTable<number, number>(undefined, {
    initialCapacity: 4,
  });
  assert.equal(table.capacity, 4);
  for (let i = 0; i < 1000; i++) table.set(i, i * i);
  assert.equal(table.size, 1000);
  assert.ok(table.capacity >= 2048, `capacity ${table.capacity}`);
  assert.ok(table.loadFactor <= 0.75, `load factor ${table.loadFactor}`);
  for (let i = 0; i < 1000; i++) assert.equal(table.get(i), i * i);
  // Sequential integer keys spread out instead of piling into few buckets.
  assert.ok(
    table.maxChainLength <= 8,
    `max chain ${table.maxChainLength} should stay short`,
  );
});

test("string keys: many inserts, lookups and deletions", () => {
  const table = new HashTable<string, number>();
  const words = Array.from({ length: 500 }, (_, i) => `key-${i}`);
  words.forEach((word, i) => table.set(word, i));
  words.forEach((word, i) => assert.equal(table.get(word), i));
  for (let i = 0; i < words.length; i += 2) {
    assert.equal(table.delete(words[i] as string), true);
  }
  assert.equal(table.size, 250);
  for (let i = 1; i < words.length; i += 2) {
    assert.equal(table.get(words[i] as string), i);
  }
});

test("constructor entries, iteration, keys/values and clear", () => {
  const table = new HashTable<string, number>([
    ["x", 1],
    ["y", 2],
    ["x", 3], // later entry wins, like Map
  ]);
  assert.equal(table.size, 2);
  assert.equal(table.get("x"), 3);
  assert.deepEqual(new Map(table), new Map([["x", 3], ["y", 2]]));
  assert.deepEqual(new Set(table.keys()), new Set(["x", "y"]));
  assert.deepEqual(new Set(table.values()), new Set([3, 2]));
  assert.deepEqual(new Map(table.entries()), new Map(table));
  table.clear();
  assert.equal(table.isEmpty, true);
  assert.equal(table.has("x"), false);
});

test("number, boolean and null keys work with the default hash", () => {
  const table = new HashTable<number | boolean | null, string>();
  table.set(1.5, "one-half");
  table.set(2.5, "two-half");
  table.set(true, "yes");
  table.set(false, "no");
  table.set(null, "nil");
  assert.equal(table.get(1.5), "one-half");
  assert.equal(table.get(2.5), "two-half");
  assert.equal(table.get(true), "yes");
  assert.equal(table.get(false), "no");
  assert.equal(table.get(null), "nil");
  assert.equal(table.size, 5);
});

test("object keys need a custom hash; without one it throws clearly", () => {
  interface Point {
    x: number;
    y: number;
  }
  const byCoords = new HashTable<Point, string>(undefined, {
    hashFn: (p) => (p.x * 31 + p.y) | 0,
  });
  const origin = { x: 0, y: 0 };
  byCoords.set(origin, "origin");
  assert.equal(byCoords.get(origin), "origin");
  // Equal coordinates but a different object: Object.is says not the same key.
  assert.equal(byCoords.has({ x: 0, y: 0 }), false);

  const noHash = new HashTable<Point, string>();
  assert.throws(() => noHash.set(origin, "origin"), /hashFn/);
});
