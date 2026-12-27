/**
 * A generic AVL tree: a self-balancing binary search tree.
 *
 * Same contract as {@link BinarySearchTree} — a set ordered by a
 * comparator, duplicates rejected — but every node caches its subtree
 * height and the tree rebalances with rotations whenever an insertion
 * or removal leaves a node with a balance factor outside [-1, 1]
 * (balance factor = height(left) - height(right)).
 *
 * That invariant bounds the height by ~1.44 * log2(n), so `insert`,
 * `has` and `remove` stay O(log n) even for sorted input — exactly the
 * case that degenerates the unbalanced BST into a linked list. The
 * tests insert 1..1000 in order and check the height stays logarithmic.
 *
 * Height convention matches the BST: empty tree -1, single node 0.
 */
import type { Comparator } from "./binary-search-tree.ts";

function defaultComparator<T>(a: T, b: T): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

class Node<T> {
  value: T;
  left: Node<T> | null = null;
  right: Node<T> | null = null;
  /** Height of the subtree rooted here (leaf = 0). Kept up to date on
   *  every insert/remove so balancing decisions are O(1) per node. */
  height = 0;

  constructor(value: T) {
    this.value = value;
  }
}

function heightOf<T>(node: Node<T> | null): number {
  return node === null ? -1 : node.height;
}

function refreshHeight<T>(node: Node<T>): void {
  node.height = 1 + Math.max(heightOf(node.left), heightOf(node.right));
}

/** height(left) - height(right); AVL keeps this in [-1, 1]. */
function balanceFactor<T>(node: Node<T>): number {
  return heightOf(node.left) - heightOf(node.right);
}

/**
 * Right rotation (fixes a left-heavy node):
 *
 *       y                x
 *      / \              / \
 *     x   C    --->    A   y
 *    / \                  / \
 *   A   B                B   C
 *
 * In-order sequence (A, x, B, y, C) is preserved.
 */
function rotateRight<T>(y: Node<T>): Node<T> {
  const x = y.left as Node<T>;
  const b = x.right;
  x.right = y;
  y.left = b;
  refreshHeight(y);
  refreshHeight(x);
  return x;
}

/** Left rotation: mirror image of {@link rotateRight}. */
function rotateLeft<T>(x: Node<T>): Node<T> {
  const y = x.right as Node<T>;
  const b = y.left;
  y.left = x;
  x.right = b;
  refreshHeight(x);
  refreshHeight(y);
  return y;
}

/**
 * Restores the AVL invariant at `node` after a child subtree changed.
 * The four cases: left-left and right-right need one rotation;
 * left-right and right-left first rotate the heavy child the other
 * way, then rotate `node`.
 */
function rebalance<T>(node: Node<T>): Node<T> {
  refreshHeight(node);
  const balance = balanceFactor(node);

  if (balance > 1) {
    // Left-heavy. If the left child is right-heavy it is the
    // left-right case: turn it into left-left first.
    const left = node.left as Node<T>;
    if (balanceFactor(left) < 0) node.left = rotateLeft(left);
    return rotateRight(node);
  }
  if (balance < -1) {
    const right = node.right as Node<T>;
    if (balanceFactor(right) > 0) node.right = rotateRight(right);
    return rotateLeft(node);
  }
  return node;
}

export class AvlTree<T> implements Iterable<T> {
  #root: Node<T> | null = null;
  #size = 0;
  readonly #compare: Comparator<T>;

  /**
   * Creates an empty tree, optionally seeded from an iterable (values
   * are inserted in iteration order, duplicates ignored).
   */
  constructor(values?: Iterable<T>, compare: Comparator<T> = defaultComparator) {
    this.#compare = compare;
    if (values !== undefined) {
      for (const value of values) this.insert(value);
    }
  }

  /** Number of values currently stored. */
  get size(): number {
    return this.#size;
  }

  /** Whether the tree holds no values. */
  get isEmpty(): boolean {
    return this.#size === 0;
  }

  /** Height in edges (empty -1, single node 0). O(1): cached at root. */
  get height(): number {
    return heightOf(this.#root);
  }

  /**
   * Inserts a value, rebalancing on the way back up. Returns `true`
   * when added and `false` when an equal value was already present.
   */
  insert(value: T): boolean {
    let inserted = false;
    const insertInto = (node: Node<T> | null): Node<T> => {
      if (node === null) {
        inserted = true;
        return new Node(value);
      }
      const order = this.#compare(value, node.value);
      if (order < 0) node.left = insertInto(node.left);
      else if (order > 0) node.right = insertInto(node.right);
      else return node; // duplicate: unchanged
      return rebalance(node);
    };
    this.#root = insertInto(this.#root);
    if (inserted) this.#size++;
    return inserted;
  }

  /** Whether an equal value is present in the tree. O(log n). */
  has(value: T): boolean {
    let current = this.#root;
    while (current !== null) {
      const order = this.#compare(value, current.value);
      if (order === 0) return true;
      current = order < 0 ? current.left : current.right;
    }
    return false;
  }

  /**
   * Removes a value, rebalancing on the way back up. A node with two
   * children takes its in-order successor's value, and the successor
   * node is removed from the right subtree. Returns `true` when a
   * value was removed, `false` when it was not present.
   */
  remove(value: T): boolean {
    let removed = false;
    const removeFrom = (node: Node<T> | null): Node<T> | null => {
      if (node === null) return null;
      const order = this.#compare(value, node.value);
      if (order < 0) {
        node.left = removeFrom(node.left);
      } else if (order > 0) {
        node.right = removeFrom(node.right);
      } else {
        removed = true;
        if (node.left === null) return node.right;
        if (node.right === null) return node.left;
        const successor = this.#minimumNode(node.right);
        node.value = successor.value;
        node.right = this.#removeMinimum(node.right);
      }
      return rebalance(node);
    };
    this.#root = removeFrom(this.#root);
    if (removed) this.#size--;
    return removed;
  }

  /** Smallest stored value, or `undefined` when empty. */
  min(): T | undefined {
    return this.#root === null ? undefined : this.#minimumNode(this.#root).value;
  }

  /** Largest stored value, or `undefined` when empty. */
  max(): T | undefined {
    let current = this.#root;
    if (current === null) return undefined;
    while (current.right !== null) current = current.right;
    return current.value;
  }

  /** Removes every value from the tree. */
  clear(): void {
    this.#root = null;
    this.#size = 0;
  }

  /**
   * Whether every node satisfies the AVL invariant (balance factor in
   * [-1, 1] and cached heights correct). Always true after public
   * operations; exposed so tests — and curious readers — can verify
   * the invariant directly instead of trusting it.
   */
  isBalanced(): boolean {
    const check = (node: Node<T> | null): number | null => {
      if (node === null) return -1;
      const left = check(node.left);
      const right = check(node.right);
      if (left === null || right === null) return null;
      if (Math.abs(left - right) > 1) return null;
      const height = 1 + Math.max(left, right);
      return node.height === height ? height : null;
    };
    return check(this.#root) !== null;
  }

  /** Values in ascending order (left subtree, node, right subtree). */
  inOrder(): T[] {
    const result: T[] = [];
    const walk = (node: Node<T> | null): void => {
      if (node === null) return;
      walk(node.left);
      result.push(node.value);
      walk(node.right);
    };
    walk(this.#root);
    return result;
  }

  /** Values in pre-order (node, left subtree, right subtree). Shows
   *  the actual shape rotations produced — the tests use it to pin
   *  down each rotation case. */
  preOrder(): T[] {
    const result: T[] = [];
    const walk = (node: Node<T> | null): void => {
      if (node === null) return;
      result.push(node.value);
      walk(node.left);
      walk(node.right);
    };
    walk(this.#root);
    return result;
  }

  /** Values level by level, top to bottom, left to right. */
  levelOrder(): T[] {
    const result: T[] = [];
    if (this.#root === null) return result;
    const queue: Node<T>[] = [this.#root];
    for (let head = 0; head < queue.length; head++) {
      const node = queue[head] as Node<T>;
      result.push(node.value);
      if (node.left !== null) queue.push(node.left);
      if (node.right !== null) queue.push(node.right);
    }
    return result;
  }

  /** Iterates in ascending (in-order) order, without mutating. */
  *[Symbol.iterator](): Iterator<T> {
    yield* this.inOrder();
  }

  #minimumNode(from: Node<T>): Node<T> {
    let current = from;
    while (current.left !== null) current = current.left;
    return current;
  }

  /** Returns the subtree with its smallest node detached, rebalanced. */
  #removeMinimum(node: Node<T>): Node<T> | null {
    if (node.left === null) return node.right;
    node.left = this.#removeMinimum(node.left);
    return rebalance(node);
  }
}
