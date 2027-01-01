/**
 * A generic union-find (disjoint-set) structure: a partition of elements
 * into disjoint sets, supporting "are these two in the same set?" and
 * "merge their sets" in almost-constant amortized time.
 *
 * Each set is a tree of parent pointers whose root represents the set.
 * `find` walks to the root; `union` links one root under the other.
 * Two heuristics keep those walks short:
 *
 * - Union by size: the smaller tree always hangs under the larger one,
 *   so a tree's height stays O(log n) even before any compression.
 * - Path compression: `find` re-points every node on the walked path
 *   straight at the root, so repeated lookups on the same elements are
 *   effectively O(1).
 *
 * Together they give the famous inverse-Ackermann bound α(n) amortized
 * per operation — for any n that fits in memory, α(n) ≤ 4.
 *
 * This is the structure behind Kruskal's minimum-spanning-tree
 * algorithm (an edge joins the tree iff its endpoints are still in
 * different sets, i.e. it closes no cycle) and behind connectivity
 * questions in general: connected components, percolation, equivalence
 * classes. The tests run Kruskal on a small weighted graph using only
 * this class plus sorting.
 *
 * Elements are compared by identity (`Map` semantics) and iteration
 * yields them in insertion order. `union` adds missing elements first,
 * mirroring how `Graph.addEdge` creates its endpoints; `find` and
 * `componentSize` return `undefined` for unknown elements instead of
 * throwing, and `connected` is `false` when either side is unknown.
 */
export class UnionFind<T> {
  readonly #parent = new Map<T, T>();
  readonly #size = new Map<T, number>(); // tree size, meaningful at roots
  #componentCount = 0;

  constructor(values: Iterable<T> = []) {
    for (const value of values) this.add(value);
  }

  /** Number of elements across all sets. */
  get size(): number {
    return this.#parent.size;
  }

  /** Number of disjoint sets currently maintained. */
  get componentCount(): number {
    return this.#componentCount;
  }

  get isEmpty(): boolean {
    return this.#parent.size === 0;
  }

  /** Adds an element as its own singleton set. Returns false if present. */
  add(value: T): boolean {
    if (this.#parent.has(value)) return false;
    this.#parent.set(value, value);
    this.#size.set(value, 1);
    this.#componentCount += 1;
    return true;
  }

  has(value: T): boolean {
    return this.#parent.has(value);
  }

  /**
   * Representative (root) of the element's set, or `undefined` when the
   * element is unknown. Compresses the walked path as a side effect:
   * every node visited is re-pointed directly at the root.
   */
  find(value: T): T | undefined {
    if (!this.#parent.has(value)) return undefined;
    let root = value;
    while (this.#parent.get(root) !== root) {
      root = this.#parent.get(root) as T;
    }
    // Second pass: path compression.
    let node = value;
    while (this.#parent.get(node) !== root) {
      const next = this.#parent.get(node) as T;
      this.#parent.set(node, root);
      node = next;
    }
    return root;
  }

  /** True when both elements are known and belong to the same set. */
  connected(a: T, b: T): boolean {
    const rootA = this.find(a);
    return rootA !== undefined && rootA === this.find(b);
  }

  /**
   * Merges the sets containing `a` and `b`, adding either element first
   * if it is missing. Returns true when two different sets were merged,
   * false when they were already one set (so in Kruskal's algorithm a
   * `false` here means "this edge would close a cycle — skip it").
   */
  union(a: T, b: T): boolean {
    this.add(a);
    this.add(b);
    const rootA = this.find(a) as T;
    const rootB = this.find(b) as T;
    if (rootA === rootB) return false;
    // Union by size: smaller tree under the larger root.
    const sizeA = this.#size.get(rootA) as number;
    const sizeB = this.#size.get(rootB) as number;
    const [child, parent] = sizeA <= sizeB ? [rootA, rootB] : [rootB, rootA];
    this.#parent.set(child, parent);
    this.#size.set(parent, sizeA + sizeB);
    this.#componentCount -= 1;
    return true;
  }

  /** Size of the element's set, or `undefined` when it is unknown. */
  componentSize(value: T): number | undefined {
    const root = this.find(value);
    return root === undefined ? undefined : this.#size.get(root);
  }

  /**
   * The current partition: one array per set, elements in insertion
   * order within each set, sets ordered by their first element.
   */
  components(): T[][] {
    const byRoot = new Map<T, T[]>();
    for (const value of this.#parent.keys()) {
      const root = this.find(value) as T;
      const group = byRoot.get(root);
      if (group === undefined) byRoot.set(root, [value]);
      else group.push(value);
    }
    return [...byRoot.values()];
  }

  /** Iterates over all elements in insertion order. */
  *[Symbol.iterator](): IterableIterator<T> {
    yield* this.#parent.keys();
  }
}
