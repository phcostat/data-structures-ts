/**
 * A generic binary search tree (BST), implemented from scratch.
 *
 * Ordering is defined by a comparator: `compare(a, b)` must return a
 * negative number when `a` sorts before `b`, zero when they are equal,
 * and a positive number when `a` sorts after `b`. The default comparator
 * uses the `<` / `>` operators, which works for numbers and strings.
 *
 * The tree is a *set*: inserting a value that is already present is a
 * no-op (and reports `false`), so every stored value is unique under the
 * comparator.
 *
 * This is the classic unbalanced BST: `insert`, `has` and `remove` cost
 * O(h), where h is the height. With random insertion order h stays close
 * to log2(n); inserting already-sorted values degenerates the tree into a
 * linked list (h = n). A self-balancing variant (AVL / red-black) is the
 * natural follow-up — see the README roadmap.
 */
export type Comparator<T> = (a: T, b: T) => number;

function defaultComparator<T>(a: T, b: T): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

class Node<T> {
  readonly value: T;
  left: Node<T> | null = null;
  right: Node<T> | null = null;

  constructor(value: T) {
    this.value = value;
  }
}

export class BinarySearchTree<T> implements Iterable<T> {
  #root: Node<T> | null = null;
  #size = 0;
  readonly #compare: Comparator<T>;

  /**
   * Creates an empty tree, optionally seeded from an iterable (values are
   * inserted in iteration order, duplicates ignored).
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

  /**
   * Height of the tree: the number of edges on the longest root-to-leaf
   * path. An empty tree has height -1 and a single node has height 0,
   * which keeps `height === floor(log2(size))` true for a perfect tree.
   */
  get height(): number {
    const measure = (node: Node<T> | null): number =>
      node === null ? -1 : 1 + Math.max(measure(node.left), measure(node.right));
    return measure(this.#root);
  }

  /**
   * Inserts a value. Returns `true` when the value was added and `false`
   * when an equal value was already present (the tree is left unchanged).
   */
  insert(value: T): boolean {
    if (this.#root === null) {
      this.#root = new Node(value);
      this.#size = 1;
      return true;
    }
    let current = this.#root;
    for (;;) {
      const order = this.#compare(value, current.value);
      if (order === 0) return false;
      const next = order < 0 ? current.left : current.right;
      if (next === null) {
        if (order < 0) current.left = new Node(value);
        else current.right = new Node(value);
        this.#size++;
        return true;
      }
      current = next;
    }
  }

  /** Whether an equal value is present in the tree. */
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
   * Removes a value. Returns `true` when a value was removed and `false`
   * when it was not present.
   *
   * Removal covers the three classic cases: a leaf is simply detached, a
   * node with one child is replaced by that child, and a node with two
   * children takes the value of its in-order successor (the smallest
   * value in its right subtree), which is then removed from that subtree.
   */
  remove(value: T): boolean {
    const removeFrom = (node: Node<T> | null): Node<T> | null => {
      if (node === null) return null;
      const order = this.#compare(value, node.value);
      if (order < 0) {
        node.left = removeFrom(node.left);
        return node;
      }
      if (order > 0) {
        node.right = removeFrom(node.right);
        return node;
      }
      // Found the node to remove.
      if (node.left === null) return node.right;
      if (node.right === null) return node.left;
      const successor = this.#minimumNode(node.right);
      const replacement = new Node(successor.value);
      replacement.left = node.left;
      replacement.right = this.#removeMinimum(node.right);
      return replacement;
    };

    if (!this.has(value)) return false;
    this.#root = removeFrom(this.#root);
    this.#size--;
    return true;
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

  /** Values in pre-order (node, left subtree, right subtree). */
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

  /** Values in post-order (left subtree, right subtree, node). */
  postOrder(): T[] {
    const result: T[] = [];
    const walk = (node: Node<T> | null): void => {
      if (node === null) return;
      walk(node.left);
      walk(node.right);
      result.push(node.value);
    };
    walk(this.#root);
    return result;
  }

  /** Values level by level, top to bottom, left to right (breadth-first). */
  levelOrder(): T[] {
    const result: T[] = [];
    if (this.#root === null) return result;
    const queue: Node<T>[] = [this.#root];
    // Index-based dequeue keeps this O(n) instead of Array.shift's O(n^2).
    for (let head = 0; head < queue.length; head++) {
      const node = queue[head] as Node<T>;
      result.push(node.value);
      if (node.left !== null) queue.push(node.left);
      if (node.right !== null) queue.push(node.right);
    }
    return result;
  }

  /** Iterates in ascending (in-order) order, without mutating the tree. */
  *[Symbol.iterator](): Iterator<T> {
    yield* this.inOrder();
  }

  #minimumNode(from: Node<T>): Node<T> {
    let current = from;
    while (current.left !== null) current = current.left;
    return current;
  }

  /** Returns the subtree with its smallest node detached. */
  #removeMinimum(node: Node<T>): Node<T> | null {
    if (node.left === null) return node.right;
    node.left = this.#removeMinimum(node.left);
    return node;
  }
}
