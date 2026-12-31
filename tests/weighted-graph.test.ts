import { test } from "node:test";
import assert from "node:assert/strict";
import { WeightedGraph } from "../src/weighted-graph.ts";

/**
 * The classic Dijkstra example where the direct edge is a trap:
 *
 *        4       1
 *   A ------> B -----> D
 *   |         ^        ^
 * 1 |         | 2      | 5
 *   v         |        |
 *   C --------+        |
 *   +------------------+
 *              8 (C -> D)
 *
 * Cheapest A -> D is A-C-B-D (1 + 2 + 1 = 4), not the two-edge A-B-D (9)
 * and not A-C-D (9). E is isolated.
 */
function exampleGraph(): WeightedGraph<string> {
  const graph = new WeightedGraph<string>({ directed: true });
  graph.addEdge("A", "B", 4);
  graph.addEdge("A", "C", 1);
  graph.addEdge("C", "B", 2);
  graph.addEdge("B", "D", 1);
  graph.addEdge("C", "D", 8);
  graph.addVertex("E");
  return graph;
}

test("new graph is empty; addVertex reports duplicates", () => {
  const graph = new WeightedGraph<string>();
  assert.equal(graph.isEmpty, true);
  assert.equal(graph.vertexCount, 0);
  assert.equal(graph.edgeCount, 0);
  assert.equal(graph.directed, false);
  assert.equal(graph.addVertex("A"), true);
  assert.equal(graph.addVertex("A"), false);
  assert.deepEqual([...graph], ["A"]);
});

test("undirected addEdge mirrors the weight and counts once; re-adding updates", () => {
  const graph = new WeightedGraph<string>();
  assert.equal(graph.addEdge("A", "B", 3), true);
  assert.equal(graph.vertexCount, 2);
  assert.equal(graph.edgeCount, 1);
  assert.equal(graph.weight("A", "B"), 3);
  assert.equal(graph.weight("B", "A"), 3);
  assert.equal(graph.addEdge("B", "A", 7), false); // same edge, new weight
  assert.equal(graph.edgeCount, 1);
  assert.equal(graph.weight("A", "B"), 7);
  assert.equal(graph.weight("A", "C"), undefined);
  assert.deepEqual(graph.neighbors("A"), [{ vertex: "B", weight: 7 }]);
});

test("directed edges stay one-way, including their weights", () => {
  const graph = exampleGraph();
  assert.equal(graph.directed, true);
  assert.equal(graph.hasEdge("A", "C"), true);
  assert.equal(graph.hasEdge("C", "A"), false);
  assert.equal(graph.edgeCount, 5);
  graph.addEdge("C", "A", 10); // a distinct edge when directed
  assert.equal(graph.edgeCount, 6);
  assert.equal(graph.weight("C", "A"), 10);
});

test("negative, NaN and infinite weights are rejected", () => {
  const graph = new WeightedGraph<string>();
  assert.throws(() => graph.addEdge("A", "B", -1), RangeError);
  assert.throws(() => graph.addEdge("A", "B", Number.NaN), RangeError);
  assert.throws(() => graph.addEdge("A", "B", Infinity), RangeError);
  assert.equal(graph.vertexCount, 0); // nothing was created on failure
  graph.addEdge("A", "B", 0); // zero is allowed
  assert.equal(graph.weight("A", "B"), 0);
});

test("neighbors returns copies and throws for unknown vertices", () => {
  const graph = exampleGraph();
  const edges = graph.neighbors("A");
  assert.deepEqual(edges, [
    { vertex: "B", weight: 4 },
    { vertex: "C", weight: 1 },
  ]);
  (edges[0] as { weight: number }).weight = 999;
  assert.equal(graph.weight("A", "B"), 4); // graph unaffected
  assert.throws(() => graph.neighbors("Z"), RangeError);
  assert.throws(() => graph.dijkstra("Z"), RangeError);
  assert.throws(() => graph.shortestPath("A", "Z"), RangeError);
});

test("removeEdge and removeVertex keep counts and weights consistent", () => {
  const graph = exampleGraph();
  assert.equal(graph.removeEdge("C", "D"), true);
  assert.equal(graph.removeEdge("C", "D"), false);
  assert.equal(graph.edgeCount, 4);
  assert.equal(graph.removeVertex("B"), true); // drops A->B, C->B, B->D
  assert.equal(graph.edgeCount, 1);
  assert.equal(graph.hasVertex("B"), false);
  assert.equal(graph.removeVertex("B"), false);
  graph.clear();
  assert.equal(graph.isEmpty, true);
  assert.equal(graph.edgeCount, 0);
});

test("dijkstra finds cheapest distances, not fewest edges", () => {
  const distances = exampleGraph().dijkstra("A");
  assert.deepEqual(
    [...distances],
    [
      ["A", 0],
      ["B", 3], // via C, cheaper than the direct edge of 4
      ["C", 1],
      ["D", 4],
      ["E", Infinity], // unreachable, still reported
    ],
  );
});

test("shortestPath reconstructs the route and its total weight", () => {
  const graph = exampleGraph();
  assert.deepEqual(graph.shortestPath("A", "D"), {
    path: ["A", "C", "B", "D"],
    distance: 4,
  });
  assert.deepEqual(graph.shortestPath("A", "A"), {
    path: ["A"],
    distance: 0,
  });
  assert.equal(graph.shortestPath("A", "E"), undefined);
  assert.equal(graph.shortestPath("D", "A"), undefined); // directed: no way back
});

test("zero-weight edges and self-loops do not confuse Dijkstra", () => {
  const graph = new WeightedGraph<string>();
  graph.addEdge("A", "A", 5); // self-loop, never useful
  graph.addEdge("A", "B", 0);
  graph.addEdge("B", "C", 0);
  graph.addEdge("A", "C", 2);
  assert.equal(graph.edgeCount, 4);
  assert.deepEqual(graph.shortestPath("A", "C"), {
    path: ["A", "B", "C"],
    distance: 0,
  });
});

test("updating a weight changes the chosen route", () => {
  const graph = exampleGraph();
  graph.addEdge("C", "B", 100); // the cheap detour disappears
  assert.deepEqual(graph.shortestPath("A", "D"), {
    path: ["A", "B", "D"],
    distance: 5,
  });
});

test("undirected shortest path can traverse edges in reverse", () => {
  const graph = new WeightedGraph<string>();
  graph.addEdge("home", "park", 2);
  graph.addEdge("park", "school", 2);
  graph.addEdge("home", "school", 10);
  assert.deepEqual(graph.shortestPath("school", "home"), {
    path: ["school", "park", "home"],
    distance: 4,
  });
});

/** Deterministic PRNG so the property test below is reproducible. */
function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

test("dijkstra agrees with Bellman-Ford on random directed graphs", () => {
  // Bellman-Ford is the slow-but-obviously-correct reference: relax every
  // edge V-1 times. If Dijkstra's greedy settling were wrong, some
  // distance here would disagree.
  const random = seededRandom(42);
  for (let trial = 0; trial < 25; trial++) {
    const n = 12;
    const graph = new WeightedGraph<number>({ directed: true });
    const edges: Array<[number, number, number]> = [];
    for (let v = 0; v < n; v++) graph.addVertex(v);
    for (let i = 0; i < 40; i++) {
      const from = Math.floor(random() * n);
      const to = Math.floor(random() * n);
      const weight = Math.floor(random() * 20);
      // Skip duplicates: re-adding would update the weight in the graph
      // but not in this reference edge list.
      if (graph.hasEdge(from, to)) continue;
      graph.addEdge(from, to, weight);
      edges.push([from, to, weight]);
    }
    const expected = new Array<number>(n).fill(Infinity);
    expected[0] = 0;
    for (let round = 0; round < n - 1; round++) {
      for (const [from, to, weight] of edges) {
        if ((expected[from] as number) + weight < (expected[to] as number)) {
          expected[to] = (expected[from] as number) + weight;
        }
      }
    }
    const actual = graph.dijkstra(0);
    for (let v = 0; v < n; v++) {
      assert.equal(actual.get(v), expected[v], `trial ${trial}, vertex ${v}`);
    }
  }
});

test("long chain with a shortcut: Dijkstra skips the expensive middle", () => {
  const graph = new WeightedGraph<number>();
  for (let i = 0; i < 1000; i++) graph.addEdge(i, i + 1, 3);
  graph.addEdge(0, 1000, 2500); // cheaper than 1000 * 3 = 3000
  assert.deepEqual(graph.shortestPath(0, 1000), {
    path: [0, 1000],
    distance: 2500,
  });
  assert.equal(graph.dijkstra(0).get(500), 1500);
});
