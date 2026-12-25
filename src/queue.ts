interface QueueNode<T> {
  value: T;
  next: QueueNode<T> | undefined;
}

/**
 * A generic first-in, first-out (FIFO) queue.
 *
 * Backed by a singly linked list with head and tail pointers, so both
 * `enqueue` and `dequeue` are O(1) — unlike `Array.prototype.shift`,
 * which is O(n). Iterating yields elements from front to back.
 */
export class Queue<T> implements Iterable<T> {
  #head: QueueNode<T> | undefined;
  #tail: QueueNode<T> | undefined;
  #size = 0;

  /** Number of elements currently in the queue. */
  get size(): number {
    return this.#size;
  }

  /** Whether the queue has no elements. */
  get isEmpty(): boolean {
    return this.#size === 0;
  }

  /** Adds a value to the back of the queue. */
  enqueue(value: T): void {
    const node: QueueNode<T> = { value, next: undefined };
    if (this.#tail === undefined) {
      this.#head = node;
    } else {
      this.#tail.next = node;
    }
    this.#tail = node;
    this.#size++;
  }

  /**
   * Removes and returns the front element.
   * Returns `undefined` when the queue is empty.
   */
  dequeue(): T | undefined {
    const head = this.#head;
    if (head === undefined) {
      return undefined;
    }
    this.#head = head.next;
    if (this.#head === undefined) {
      this.#tail = undefined;
    }
    this.#size--;
    return head.value;
  }

  /**
   * Returns the front element without removing it.
   * Returns `undefined` when the queue is empty.
   */
  peek(): T | undefined {
    return this.#head?.value;
  }

  /** Removes every element from the queue. */
  clear(): void {
    this.#head = undefined;
    this.#tail = undefined;
    this.#size = 0;
  }

  /** Iterates from front (next to be dequeued) to back. */
  *[Symbol.iterator](): Iterator<T> {
    let node = this.#head;
    while (node !== undefined) {
      yield node.value;
      node = node.next;
    }
  }
}
