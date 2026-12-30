import { test } from "node:test";
import assert from "node:assert/strict";
import { Graph } from "../src/graph.ts";

/**
 * The example graph used by the traversal tests:
 *
 *     A — B
 *     |   |
 *     C — D — E        F (isolated)
 *
 * Edges are added in reading order, so neighbour lists are:
 * A:[B,C]  B:[A,D]  C:[A,D]  D:[B,C,E]  E:[D]
 */
function exampleGraph(): Graph<string> {
  const graph = new Graph<string>();
  graph.addEdge("A", "B");
  graph.addEdge("A", "C");
  graph.addEdge("B", "D");
  graph.addEdge("C", "D");
  graph.addEdge("D", "E");
  graph.addVertex("F");
  return graph;
}

test("new graph is empty; addVertex reports duplicates", () => {
  const graph = new Graph<string>();
  assert.equal(graph.isEmpty, true);
  assert.equal(graph.vertexCount, 0);
  assert.equal(graph.edgeCount, 0);
  assert.equal(graph.directed, false);
  assert.equal(graph.addVertex("A"), true);
  assert.equal(graph.addVertex("A"), false);
  assert.equal(graph.hasVertex("A"), true);
  assert.equal(graph.hasVertex("B"), false);
  assert.deepEqual([...graph], ["A"]);
});

test("undirected addEdge creates endpoints, mirrors the edge, counts once", () => {
  const graph = new Graph<string>();
  assert.equal(graph.addEdge("A", "B"), true);
  assert.equal(graph.vertexCount, 2); // endpoints created implicitly
  assert.equal(graph.edgeCount, 1); // not 2, despite two stored directions
  assert.equal(graph.hasEdge("A", "B"), true);
  assert.equal(graph.hasEdge("B", "A"), true);
  assert.equal(graph.addEdge("B", "A"), false); // same undirected edge
  assert.equal(graph.edgeCount, 1);
  assert.deepEqual(graph.neighbors("A"), ["B"]);
  assert.deepEqual(graph.neighbors("B"), ["A"]);
});

test("directed graph keeps edges one-way", () => {
  const graph = new Graph<string>({ directed: true });
  assert.equal(graph.directed, true);
  graph.addEdge("A", "B");
  graph.addEdge("B", "A"); // a distinct edge when directed
  assert.equal(graph.edgeCount, 2);
  assert.equal(graph.hasEdge("A", "B"), true);
  assert.deepEqual(graph.neighbors("A"), ["B"]);
  assert.equal(graph.removeEdge("A", "B"), true);
  assert.equal(graph.hasEdge("B", "A"), true); // reverse survives
  assert.equal(graph.edgeCount, 1);
});

test("self-loops are allowed and count as one edge", () => {
  const graph = new Graph<string>();
  assert.equal(graph.addEdge("A", "A"), true);
  assert.equal(graph.addEdge("A", "A"), false);
  assert.equal(graph.edgeCount, 1);
  assert.deepEqual(graph.neighbors("A"), ["A"]);
  assert.deepEqual(graph.bfs("A"), ["A"]); // loop does not revisit
  assert.equal(graph.removeVertex("A"), true);
  assert.equal(graph.edgeCount, 0);
});

test("neighbors returns a copy and throws for unknown vertices", () => {
  const graph = exampleGraph();
  const neighbours = graph.neighbors("D");
  assert.deepEqual(neighbours, ["B", "C", "E"]); // insertion order
  neighbours.push("Z");
  assert.deepEqual(graph.neighbors("D"), ["B", "C", "E"]); // not aliased
  assert.throws(() => graph.neighbors("Z"), RangeError);
  assert.throws(() => graph.bfs("Z"), RangeError);
  assert.throws(() => graph.dfs("Z"), RangeError);
  assert.throws(() => graph.shortestPath("A", "Z"), RangeError);
});

test("removeEdge and removeVertex keep counts and adjacency consistent", () => {
  const graph = exampleGraph();
  assert.equal(graph.edgeCount, 5);
  assert.equal(graph.removeEdge("A", "E"), false); // never existed
  assert.equal(graph.removeEdge("D", "E"), true);
  assert.equal(graph.hasEdge("E", "D"), false); // both directions gone
  assert.equal(graph.edgeCount, 4);
  // Removing D must also clean the references to it in B and C.
  assert.equal(graph.removeVertex("D"), true);
  assert.equal(graph.removeVertex("D"), false);
  assert.equal(graph.vertexCount, 5);
  assert.equal(graph.edgeCount, 2); // A—B and A—C remain
  assert.deepEqual(graph.neighbors("B"), ["A"]);
  assert.deepEqual(graph.neighbors("C"), ["A"]);
  assert.equal(graph.hasVertex("D"), false);
});

test("removeVertex in a directed graph also drops incoming edges", () => {
  const graph = new Graph<string>({ directed: true });
  graph.addEdge("A", "B");
  graph.addEdge("C", "B");
  graph.addEdge("B", "D");
  assert.equal(graph.edgeCount, 3);
  assert.equal(graph.removeVertex("B"), true);
  assert.equal(graph.edgeCount, 0); // incoming and outgoing all gone
  assert.deepEqual(graph.neighbors("A"), []);
  assert.deepEqual(graph.neighbors("C"), []);
});

test("BFS visits level by level and only the reachable component", () => {
  const graph = exampleGraph();
  // A, then its neighbours B/C, then D (reached via B), then E. F is
  // isolated and must not appear.
  assert.deepEqual(graph.bfs("A"), ["A", "B", "C", "D", "E"]);
  assert.deepEqual(graph.bfs("F"), ["F"]);
  assert.deepEqual(graph.bfs("E"), ["E", "D", "B", "C", "A"]);
});

test("DFS dives first, matching recursive pre-order", () => {
  const graph = exampleGraph();
  // From A dive into B, then D, then C (D's neighbours in order),
  // backtrack, then E — unlike BFS, C comes after D.
  assert.deepEqual(graph.dfs("A"), ["A", "B", "D", "C", "E"]);
  assert.deepEqual(graph.dfs("F"), ["F"]);
});

test("shortestPath returns fewest edges, or undefined when unreachable", () => {
  const graph = exampleGraph();
  assert.deepEqual(graph.shortestPath("A", "E"), ["A", "B", "D", "E"]);
  assert.deepEqual(graph.shortestPath("A", "A"), ["A"]);
  assert.equal(graph.shortestPath("A", "F"), undefined);
  // Directed: reachability follows arrow direction.
  const directed = new Graph<string>({ directed: true });
  directed.addEdge("A", "B");
  directed.addEdge("B", "C");
  assert.deepEqual(directed.shortestPath("A", "C"), ["A", "B", "C"]);
  assert.equal(directed.shortestPath("C", "A"), undefined);
});

test("vertices iterate in insertion order; clear resets everything", () => {
  const graph = exampleGraph();
  assert.deepEqual([...graph], ["A", "B", "C", "D", "E", "F"]);
  graph.clear();
  assert.equal(graph.isEmpty, true);
  assert.equal(graph.vertexCount, 0);
  assert.equal(graph.edgeCount, 0);
  assert.deepEqual([...graph], []);
});

test("grid graph: BFS shortest path crosses a 20x20 grid in 38 steps", () => {
  const graph = new Graph<string>();
  const id = (row: number, col: number) => `${row},${col}`;
  for (let row = 0; row < 20; row++) {
    for (let col = 0; col < 20; col++) {
      if (row + 1 < 20) graph.addEdge(id(row, col), id(row + 1, col));
      if (col + 1 < 20) graph.addEdge(id(row, col), id(row, col + 1));
    }
  }
  assert.equal(graph.vertexCount, 400);
  const path = graph.shortestPath(id(0, 0), id(19, 19));
  assert.ok(path !== undefined);
  // Manhattan distance is 19 + 19 moves, so 39 vertices including ends —
  // and every consecutive pair must really be an edge.
  assert.equal(path.length, 39);
  assert.equal(path[0], id(0, 0));
  assert.equal(path[path.length - 1], id(19, 19));
  for (let i = 1; i < path.length; i++) {
    assert.equal(graph.hasEdge(path[i - 1] as string, path[i] as string), true);
  }
  assert.equal(graph.bfs(id(0, 0)).length, 400); // whole grid reachable
  assert.equal(graph.dfs(id(0, 0)).length, 400);
});
