/**
 * A generic graph backed by an adjacency list: a `Map` from each vertex to
 * the `Set` of its neighbours.
 *
 * Why not an adjacency matrix? A matrix costs O(V²) memory and O(V) just to
 * list one vertex's neighbours, which only pays off for dense graphs. Most
 * graphs worth modelling (road maps, dependency trees, social networks) are
 * sparse — each vertex touches a handful of others — so storing only the
 * edges that exist keeps memory at O(V + E) and makes neighbour iteration
 * cost O(degree). The `Set` per vertex makes "is there an edge a → b?" an
 * O(1) lookup and silently deduplicates parallel edges.
 *
 * Vertices are compared by identity (`Map`/`Set` semantics): strings and
 * numbers work by value, objects by reference. Insertion order is preserved
 * for both vertices and neighbours, so traversals are deterministic — BFS
 * and DFS visit neighbours in the order their edges were added.
 *
 * Undirected by default: `addEdge(a, b)` records both directions and counts
 * as one edge. Pass `{ directed: true }` for one-way edges. Self-loops
 * (`addEdge(a, a)`) are allowed and count as one edge either way.
 *
 * Traversals reuse this package's own `Queue` (BFS) and `Stack` (DFS) —
 * the only difference between the two searches is the frontier discipline:
 * a queue explores level by level, a stack dives down one path first. That
 * is also why BFS finds shortest paths in unweighted graphs: the first
 * time it reaches a vertex, it has used the fewest possible edges.
 */

import { Queue } from "./queue.ts";
import { Stack } from "./stack.ts";

export interface GraphOptions {
  /** One-way edges when true; symmetric edges when false (default). */
  directed?: boolean;
}

export class Graph<T> {
  readonly #adjacency = new Map<T, Set<T>>();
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
    this.#adjacency.set(vertex, new Set());
    return true;
  }

  hasVertex(vertex: T): boolean {
    return this.#adjacency.has(vertex);
  }

  /**
   * Adds the edge `from → to`, creating either endpoint if missing.
   * In an undirected graph the reverse direction is recorded too.
   * Returns false if the edge already existed (no parallel edges).
   */
  addEdge(from: T, to: T): boolean {
    this.addVertex(from);
    this.addVertex(to);
    const neighbours = this.#adjacency.get(from) as Set<T>;
    if (neighbours.has(to)) return false;
    neighbours.add(to);
    if (!this.#directed && from !== to) {
      (this.#adjacency.get(to) as Set<T>).add(from);
    }
    this.#edgeCount++;
    return true;
  }

  hasEdge(from: T, to: T): boolean {
    return this.#adjacency.get(from)?.has(to) ?? false;
  }

  /**
   * Neighbours of `vertex` in edge-insertion order. Returns a copy, so
   * mutating it cannot corrupt the graph. Throws for an unknown vertex —
   * an empty list would be indistinguishable from an isolated vertex.
   */
  neighbors(vertex: T): T[] {
    return [...this.#require(vertex)];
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
   * O(V + degree) because incoming edges live in other vertices' sets.
   * Returns false if the vertex was not present.
   */
  removeVertex(vertex: T): boolean {
    const neighbours = this.#adjacency.get(vertex);
    if (neighbours === undefined) return false;
    // Outgoing edges are counted once each here. In an undirected graph
    // every incident edge appears in this set, so the cleanup loop below
    // must not subtract them again; in a directed graph incoming edges
    // are separate and are subtracted as they are found.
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
   * Breadth-first order from `start`: nearest vertices first, level by
   * level. Only the reachable component is returned. O(V + E) over it.
   * Vertices are marked when enqueued, not when dequeued — otherwise a
   * vertex reachable from two parents in the same level would be queued
   * (and visited) twice.
   */
  bfs(start: T): T[] {
    this.#require(start);
    const visited = new Set<T>([start]);
    const order: T[] = [];
    const frontier = new Queue<T>();
    frontier.enqueue(start);
    for (let vertex = frontier.dequeue(); vertex !== undefined; vertex = frontier.dequeue()) {
      order.push(vertex);
      for (const neighbour of this.#adjacency.get(vertex) as Set<T>) {
        if (!visited.has(neighbour)) {
          visited.add(neighbour);
          frontier.enqueue(neighbour);
        }
      }
    }
    return order;
  }

  /**
   * Depth-first pre-order from `start`, matching the recursive definition:
   * neighbours are explored in insertion order, each subtree fully before
   * the next sibling. Iterative with an explicit stack (neighbours pushed
   * in reverse so the first one pops first), so deep graphs cannot
   * overflow the call stack. Only the reachable component is returned.
   */
  dfs(start: T): T[] {
    this.#require(start);
    const visited = new Set<T>();
    const order: T[] = [];
    const frontier = new Stack<T>();
    frontier.push(start);
    for (let vertex = frontier.pop(); vertex !== undefined; vertex = frontier.pop()) {
      if (visited.has(vertex)) continue;
      visited.add(vertex);
      order.push(vertex);
      const neighbours = [...(this.#adjacency.get(vertex) as Set<T>)];
      for (let i = neighbours.length - 1; i >= 0; i--) {
        frontier.push(neighbours[i] as T);
      }
    }
    return order;
  }

  /**
   * A shortest path (fewest edges) from `start` to `goal`, endpoints
   * included, or `undefined` when `goal` is unreachable. BFS explores in
   * increasing distance, so the parent recorded on first discovery lies
   * on a shortest path; walking parents back from the goal rebuilds it.
   */
  shortestPath(start: T, goal: T): T[] | undefined {
    this.#require(start);
    this.#require(goal);
    if (start === goal) return [start];
    const parent = new Map<T, T>([[start, start]]);
    const frontier = new Queue<T>();
    frontier.enqueue(start);
    for (let vertex = frontier.dequeue(); vertex !== undefined; vertex = frontier.dequeue()) {
      for (const neighbour of this.#adjacency.get(vertex) as Set<T>) {
        if (parent.has(neighbour)) continue;
        parent.set(neighbour, vertex);
        if (neighbour === goal) {
          const path: T[] = [goal];
          for (let step = vertex; step !== start; step = parent.get(step) as T) {
            path.push(step);
          }
          path.push(start);
          return path.reverse();
        }
        frontier.enqueue(neighbour);
      }
    }
    return undefined;
  }

  #require(vertex: T): Set<T> {
    const neighbours = this.#adjacency.get(vertex);
    if (neighbours === undefined) {
      throw new RangeError(`unknown vertex: ${String(vertex)}`);
    }
    return neighbours;
  }
}
