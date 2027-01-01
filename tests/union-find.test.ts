import { test } from "node:test";
import assert from "node:assert/strict";
import { UnionFind } from "../src/union-find.ts";

test("new structure is empty; constructor adds singletons, duplicates ignored", () => {
  const uf = new UnionFind<string>();
  assert.equal(uf.isEmpty, true);
  assert.equal(uf.size, 0);
  assert.equal(uf.componentCount, 0);

  const seeded = new UnionFind(["A", "B", "A", "C"]);
  assert.equal(seeded.size, 3);
  assert.equal(seeded.componentCount, 3);
  assert.deepEqual([...seeded], ["A", "B", "C"]);
  assert.equal(seeded.add("B"), false);
  assert.equal(seeded.add("D"), true);
  assert.equal(seeded.componentCount, 4);
});

test("unknown elements: find/componentSize are undefined, connected is false", () => {
  const uf = new UnionFind(["A"]);
  assert.equal(uf.find("missing"), undefined);
  assert.equal(uf.componentSize("missing"), undefined);
  assert.equal(uf.connected("A", "missing"), false);
  assert.equal(uf.connected("missing", "missing"), false);
  assert.equal(uf.has("missing"), false);
});

test("union merges sets and reports whether anything merged", () => {
  const uf = new UnionFind(["A", "B", "C", "D"]);
  assert.equal(uf.union("A", "B"), true);
  assert.equal(uf.componentCount, 3);
  assert.equal(uf.connected("A", "B"), true);
  assert.equal(uf.connected("A", "C"), false);
  assert.equal(uf.union("B", "A"), false); // already one set
  assert.equal(uf.union("A", "A"), false); // self-union is a no-op
  assert.equal(uf.componentCount, 3);
  assert.equal(uf.componentSize("A"), 2);
  assert.equal(uf.componentSize("C"), 1);
});

test("union adds missing elements, like Graph.addEdge creates endpoints", () => {
  const uf = new UnionFind<string>();
  assert.equal(uf.union("X", "Y"), true);
  assert.equal(uf.size, 2);
  assert.equal(uf.componentCount, 1);
  assert.equal(uf.union("Y", "Z"), true);
  assert.equal(uf.connected("X", "Z"), true);
  assert.equal(uf.componentSize("X"), 3);
});

test("components() returns the partition in insertion order", () => {
  const uf = new UnionFind(["A", "B", "C", "D", "E"]);
  uf.union("B", "D");
  uf.union("A", "C");
  uf.union("C", "E");
  assert.deepEqual(uf.components(), [
    ["A", "C", "E"],
    ["B", "D"],
  ]);
});

test("objects are compared by identity, not by shape", () => {
  const a = { id: 1 };
  const b = { id: 1 };
  const uf = new UnionFind([a, b]);
  assert.equal(uf.componentCount, 2);
  assert.equal(uf.connected(a, b), false);
  uf.union(a, b);
  assert.equal(uf.connected(a, b), true);
});

test("Kruskal: union returning false is exactly 'edge closes a cycle'", () => {
  // Undirected weighted graph; the minimum spanning tree is
  // A-C (1), C-B (2), B-D (1) for a total of 4 — the same trap as the
  // Dijkstra example: A-B (4) and C-D (8) must be rejected as cycles.
  const edges: Array<[string, string, number]> = [
    ["A", "B", 4],
    ["A", "C", 1],
    ["C", "B", 2],
    ["B", "D", 1],
    ["C", "D", 8],
  ];
  const uf = new UnionFind(["A", "B", "C", "D"]);
  const tree: Array<[string, string, number]> = [];
  for (const edge of [...edges].sort((x, y) => x[2] - y[2])) {
    if (uf.union(edge[0], edge[1])) tree.push(edge);
  }
  assert.deepEqual(tree, [
    ["A", "C", 1],
    ["B", "D", 1],
    ["C", "B", 2],
  ]);
  assert.equal(
    tree.reduce((sum, [, , weight]) => sum + weight, 0),
    4,
  );
  assert.equal(uf.componentCount, 1); // spanning: one component left
});

test("random unions agree with a naive connectivity model", () => {
  // Deterministic pseudo-random sequence (LCG) so the test is stable.
  let state = 42;
  const rand = (bound: number): number => {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    return state % bound;
  };
  const n = 60;
  const uf = new UnionFind(Array.from({ length: n }, (_, i) => i));
  const adjacency = new Map<number, Set<number>>(
    Array.from({ length: n }, (_, i) => [i, new Set<number>()]),
  );
  const reachable = (from: number, to: number): boolean => {
    const seen = new Set([from]);
    const queue = [from];
    while (queue.length > 0) {
      const node = queue.pop() as number;
      if (node === to) return true;
      for (const next of adjacency.get(node) as Set<number>) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    return false;
  };

  for (let step = 0; step < 200; step += 1) {
    const a = rand(n);
    const b = rand(n);
    const merged = uf.union(a, b);
    assert.equal(merged, !reachable(a, b));
    adjacency.get(a)?.add(b);
    adjacency.get(b)?.add(a);
  }
  for (let a = 0; a < n; a += 1) {
    for (let b = 0; b < n; b += 1) {
      assert.equal(uf.connected(a, b), reachable(a, b));
    }
  }
  const componentTotal = uf
    .components()
    .reduce((sum, group) => sum + group.length, 0);
  assert.equal(componentTotal, n);
});

test("1,000-element chain merges into one component of size 1,000", () => {
  const uf = new UnionFind<number>();
  for (let i = 0; i < 999; i += 1) {
    assert.equal(uf.union(i, i + 1), true);
  }
  assert.equal(uf.size, 1000);
  assert.equal(uf.componentCount, 1);
  assert.equal(uf.componentSize(0), 1000);
  assert.equal(uf.connected(0, 999), true);
  assert.equal(uf.union(0, 999), false); // already connected end to end
  // Every element now resolves to the same representative.
  const root = uf.find(0);
  for (let i = 1; i < 1000; i += 1) assert.equal(uf.find(i), root);
});
