/**
 * A generic weighted graph with Dijkstra's shortest-path algorithm, backed
 * by an adjacency list: a `Map` from each vertex to a `Map` of neighbour →
 * edge weight.
 *
 * Why a separate class from `Graph`? The unweighted graph can answer
 * "fewest edges" with BFS because every edge costs the same. Once edges
 * carry different costs (distance, time, price), the cheapest route may
 * use more edges, and BFS's level order no longer means anything. Keeping
 * the two apart lets each state its invariant plainly instead of bolting
 * an optional weight onto every unweighted edge.
 *
 * Dijkstra's algorithm is BFS with a smarter frontier: instead of a FIFO
 * queue it uses this package's own `PriorityQueue`, always expanding the
 * unsettled vertex with the smallest tentative distance. That greedy
 * choice is safe only because weights are non-negative — a later detour
 * can never make an already-settled distance smaller — so negative,
 * NaN and infinite weights are rejected at insertion time. (Graphs with
 * negative edges need Bellman–Ford instead.)
 *
 * The priority queue has no decrease-key operation, so improving a
 * vertex's distance simply enqueues a new entry and leaves the stale one
 * behind ("lazy deletion"): when an entry pops whose distance is worse
 * than the best known, it is skipped. Each edge relaxation enqueues at
 * most once, giving O((V + E) log V) overall.
 *
 * Vertices are compared by identity (`Map` semantics), insertion order is
 * preserved, and the graph is undirected by default: `addEdge(a, b, w)`
 * records both directions and counts as one edge. Pass
 * `{ directed: true }` for one-way edges. Re-adding an existing edge
 * updates its weight and reports `false`.
 */

import { PriorityQueue } from "./binary-heap.ts";
import type { GraphOptions } from "./graph.ts";

export interface WeightedEdge<T> {
  vertex: T;
  weight: number;
}

export interface ShortestPath<T> {
  /** Vertices from start to goal, both included. */
  path: T[];
  /** Sum of the edge weights along `path`. */
  distance: number;
}

export class WeightedGraph<T> {
  readonly #adjacency = new Map<T, Map<T, number>>();
  readonly #directed: boolean;
  #edgeCount = 0;

  constructor(options: GraphOptions = {}) {
    this.#directed = options.directed ?? false;
  }

  get directed(): boolean {
    return this.#directed;
  }

  get vertexCount(): number {
    return this.#adjacency.size;
  }

  /** Undirected edges count once, even though stored in both directions. */
  get edgeCount(): number {
    return this.#edgeCount;
  }

  get isEmpty(): boolean {
    return this.#adjacency.size === 0;
  }

  /** Adds an isolated vertex. Returns false if it was already present. */
  addVertex(vertex: T): boolean {
    if (this.#adjacency.has(vertex)) return false;
    this.#adjacency.set(vertex, new Map());
    return true;
  }

  hasVertex(vertex: T): boolean {
    return this.#adjacency.has(vertex);
  }

  /**
   * Adds the edge `from → to` with the given weight, creating either
   * endpoint if missing. In an undirected graph the reverse direction is
   * recorded with the same weight. Re-adding an existing edge updates
   * its weight. Returns true only when the edge is new.
   *
   * Throws `RangeError` for a negative, NaN or infinite weight:
   * Dijkstra's correctness depends on non-negative finite costs.
   */
  addEdge(from: T, to: T, weight: number): boolean {
    if (!Number.isFinite(weight) || weight < 0) {
      throw new RangeError(
        `edge weight must be a finite number >= 0, got ${weight}`,
      );
    }
    this.addVertex(from);
    this.addVertex(to);
    const neighbours = this.#adjacency.get(from) as Map<T, number>;
    const isNew = !neighbours.has(to);
    neighbours.set(to, weight);
    if (!this.#directed && from !== to) {
      (this.#adjacency.get(to) as Map<T, number>).set(from, weight);
    }
    if (isNew) this.#edgeCount++;
    return isNew;
  }

  hasEdge(from: T, to: T): boolean {
    return this.#adjacency.get(from)?.has(to) ?? false;
  }

  /** Weight of the edge `from → to`, or `undefined` if there is none. */
  weight(from: T, to: T): number | undefined {
    return this.#adjacency.get(from)?.get(to);
  }

  /**
   * Outgoing edges of `vertex` in insertion order, as fresh objects, so
   * mutating them cannot corrupt the graph. Throws for an unknown
   * vertex — an empty list would look like an isolated vertex.
   */
  neighbors(vertex: T): WeightedEdge<T>[] {
    return [...this.#require(vertex)].map(([neighbour, weight]) => ({
      vertex: neighbour,
      weight,
    }));
  }

  /** Removes one edge (both directions if undirected). False if absent. */
  removeEdge(from: T, to: T): boolean {
    const neighbours = this.#adjacency.get(from);
    if (neighbours === undefined || !neighbours.delete(to)) return false;
    if (!this.#directed && from !== to) {
      this.#adjacency.get(to)?.delete(from);
    }
    this.#edgeCount--;
    return true;
  }

  /**
   * Removes a vertex and every edge touching it, incoming edges included.
   * O(V + degree) because incoming edges live in other vertices' maps.
   * Returns false if the vertex was not present.
   */
  removeVertex(vertex: T): boolean {
    const neighbours = this.#adjacency.get(vertex);
    if (neighbours === undefined) return false;
    // Same accounting as Graph: outgoing edges are counted once here; in
    // an undirected graph the cleanup loop must not subtract them again,
    // in a directed graph incoming edges are separate.
    this.#edgeCount -= neighbours.size;
    for (const [other, otherNeighbours] of this.#adjacency) {
      if (other === vertex) continue;
      if (otherNeighbours.delete(vertex) && this.#directed) {
        this.#edgeCount--;
      }
    }
    this.#adjacency.delete(vertex);
    return true;
  }

  clear(): void {
    this.#adjacency.clear();
    this.#edgeCount = 0;
  }

  /** Vertices in insertion order. */
  *[Symbol.iterator](): IterableIterator<T> {
    yield* this.#adjacency.keys();
  }

  /**
   * Dijkstra distances from `start` to every vertex: the cheapest total
   * weight to reach it, or `Infinity` when unreachable. The returned
   * map covers all vertices, in insertion order. O((V + E) log V).
   */
  dijkstra(start: T): Map<T, number> {
    const { distance } = this.#run(start);
    const ordered = new Map<T, number>();
    for (const vertex of this.#adjacency.keys()) {
      ordered.set(vertex, distance.get(vertex) ?? Infinity);
    }
    return ordered;
  }

  /**
   * A cheapest path from `start` to `goal` with its total weight, or
   * `undefined` when `goal` is unreachable. Ties are broken by edge
   * insertion order, so the result is deterministic for a given graph.
   */
  shortestPath(start: T, goal: T): ShortestPath<T> | undefined {
    this.#require(start);
    this.#require(goal);
    if (start === goal) return { path: [start], distance: 0 };
    const { distance, parent } = this.#run(start, goal);
    const total = distance.get(goal);
    if (total === undefined) return undefined;
    const path: T[] = [goal];
    for (let step = goal; step !== start; ) {
      step = parent.get(step) as T;
      path.push(step);
    }
    return { path: path.reverse(), distance: total };
  }

  /**
   * The shared Dijkstra core. With `goal` set it stops as soon as the
   * goal is settled — the first time it leaves the priority queue its
   * distance is final, so the rest of the graph need not be explored.
   */
  #run(
    start: T,
    goal?: T,
  ): { distance: Map<T, number>; parent: Map<T, T> } {
    this.#require(start);
    const distance = new Map<T, number>([[start, 0]]);
    const parent = new Map<T, T>();
    const frontier = new PriorityQueue<{ vertex: T; distance: number }>(
      [{ vertex: start, distance: 0 }],
      (a, b) => a.distance - b.distance,
    );
    for (
      let entry = frontier.dequeue();
      entry !== undefined;
      entry = frontier.dequeue()
    ) {
      const { vertex, distance: settled } = entry;
      // Lazy deletion: a stale entry is worse than the best known
      // distance for this vertex, which was already settled.
      if (settled > (distance.get(vertex) as number)) continue;
      if (vertex === goal) break;
      for (const [neighbour, weight] of this.#adjacency.get(vertex) as Map<
        T,
        number
      >) {
        const candidate = settled + weight;
        if (candidate < (distance.get(neighbour) ?? Infinity)) {
          distance.set(neighbour, candidate);
          parent.set(neighbour, vertex);
          frontier.enqueue({ vertex: neighbour, distance: candidate });
        }
      }
    }
    return { distance, parent };
  }

  #require(vertex: T): Map<T, number> {
    const neighbours = this.#adjacency.get(vertex);
    if (neighbours === undefined) {
      throw new RangeError(`unknown vertex: ${String(vertex)}`);
    }
    return neighbours;
  }
}
