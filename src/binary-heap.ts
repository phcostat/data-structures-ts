/**
 * A generic binary heap — the array-backed complete binary tree behind
 * every priority queue.
 *
 * The heap invariant is weaker than a search tree's: a parent only has to
 * sort before its children, so the extremum (minimum by default) sits at
 * the root while the rest of the array is merely "heap-ordered", not
 * sorted. That weaker invariant is exactly what makes `push` and `pop`
 * O(log n): inserting appends at the end and bubbles up, removing the root
 * moves the last element to the top and sifts it down, and each step
 * travels one tree level. Building from an existing iterable uses Floyd's
 * bottom-up heapify — sifting down from the last parent — which is O(n),
 * faster than n insertions at O(n log n).
 *
 * The tree is stored implicitly in an array: the children of index `i`
 * live at `2i + 1` and `2i + 2`, its parent at `(i - 1) >> 1`. No node
 * objects, no pointers.
 *
 * Ordering follows the comparator convention used by the trees in this
 * package: `compare(a, b) < 0` means `a` leaves the heap before `b`.
 * The default comparator gives a min-heap for numbers and strings; pass
 * `(a, b) => b - a` for a max-heap, or compare by a priority field to use
 * the heap as a priority queue. Equal elements may leave in any order —
 * a binary heap is not stable.
 */

import type { Comparator } from "./binary-search-tree.ts";

function defaultComparator<T>(a: T, b: T): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export class BinaryHeap<T> {
  readonly #items: T[] = [];
  readonly #compare: Comparator<T>;

  /**
   * Builds a heap from `values` in O(n) via bottom-up heapify.
   * The iterable is copied; later changes to it do not affect the heap.
   */
  constructor(values?: Iterable<T>, compare: Comparator<T> = defaultComparator) {
    this.#compare = compare;
    if (values !== undefined) {
      for (const value of values) this.#items.push(value);
      // Last parent is at (n >> 1) - 1; leaves already satisfy the invariant.
      for (let i = (this.#items.length >> 1) - 1; i >= 0; i--) {
        this.#siftDown(i);
      }
    }
  }

  get size(): number {
    return this.#items.length;
  }

  get isEmpty(): boolean {
    return this.#items.length === 0;
  }

  /** The element that would leave next, without removing it. O(1). */
  peek(): T | undefined {
    return this.#items[0];
  }

  /** Inserts `value` and restores the invariant by bubbling up. O(log n). */
  push(value: T): void {
    this.#items.push(value);
    this.#bubbleUp(this.#items.length - 1);
  }

  /**
   * Removes and returns the extremum, or `undefined` when empty. The last
   * element takes the root's place and sifts down. O(log n).
   */
  pop(): T | undefined {
    const items = this.#items;
    if (items.length === 0) return undefined;
    const top = items[0] as T;
    const last = items.pop() as T;
    if (items.length > 0) {
      items[0] = last;
      this.#siftDown(0);
    }
    return top;
  }

  clear(): void {
    this.#items.length = 0;
  }

  /**
   * Verifies the heap invariant directly: every parent must sort before
   * (or equal to) both children. O(n); mainly useful in tests.
   */
  isHeap(): boolean {
    const items = this.#items;
    for (let i = 1; i < items.length; i++) {
      const parent = items[(i - 1) >> 1] as T;
      if (this.#compare(parent, items[i] as T) > 0) return false;
    }
    return true;
  }

  /**
   * Iterates in internal array (heap) order — the extremum first, but the
   * remaining order is not sorted. Drain with `pop()` for sorted order;
   * note that draining empties the heap.
   */
  *[Symbol.iterator](): IterableIterator<T> {
    yield* this.#items;
  }

  #bubbleUp(index: number): void {
    const items = this.#items;
    const value = items[index] as T;
    let i = index;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.#compare(value, items[parent] as T) >= 0) break;
      items[i] = items[parent] as T;
      i = parent;
    }
    items[i] = value;
  }

  #siftDown(index: number): void {
    const items = this.#items;
    const value = items[index] as T;
    const n = items.length;
    let i = index;
    for (;;) {
      const left = 2 * i + 1;
      if (left >= n) break;
      const right = left + 1;
      // Descend towards the child that sorts first.
      const child =
        right < n && this.#compare(items[right] as T, items[left] as T) < 0
          ? right
          : left;
      if (this.#compare(value, items[child] as T) <= 0) break;
      items[i] = items[child] as T;
      i = child;
    }
    items[i] = value;
  }
}

/**
 * A priority queue: elements leave in priority order, not arrival order.
 * A thin, intention-revealing wrapper over {@link BinaryHeap} — `enqueue`
 * and `dequeue` are O(log n), `peek` is O(1). Lower priority numbers leave
 * first by default; pass a comparator to invert or to order by any rule.
 */
export class PriorityQueue<T> {
  readonly #heap: BinaryHeap<T>;

  constructor(values?: Iterable<T>, compare: Comparator<T> = defaultComparator) {
    this.#heap = new BinaryHeap(values, compare);
  }

  get size(): number {
    return this.#heap.size;
  }

  get isEmpty(): boolean {
    return this.#heap.isEmpty;
  }

  enqueue(value: T): void {
    this.#heap.push(value);
  }

  dequeue(): T | undefined {
    return this.#heap.pop();
  }

  peek(): T | undefined {
    return this.#heap.peek();
  }

  clear(): void {
    this.#heap.clear();
  }

  /** Heap order (highest priority first, rest unsorted) — see BinaryHeap. */
  [Symbol.iterator](): IterableIterator<T> {
    return this.#heap[Symbol.iterator]();
  }
}
