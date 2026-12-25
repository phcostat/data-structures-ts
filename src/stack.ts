/**
 * A generic last-in, first-out (LIFO) stack.
 *
 * Backed by a plain array, so `push` and `pop` are amortized O(1).
 * Iterating yields elements from top to bottom (most recent first).
 */
export class Stack<T> implements Iterable<T> {
  readonly #items: T[] = [];

  /** Number of elements currently on the stack. */
  get size(): number {
    return this.#items.length;
  }

  /** Whether the stack has no elements. */
  get isEmpty(): boolean {
    return this.#items.length === 0;
  }

  /** Pushes a value onto the top of the stack. */
  push(value: T): void {
    this.#items.push(value);
  }

  /**
   * Removes and returns the top element.
   * Returns `undefined` when the stack is empty.
   */
  pop(): T | undefined {
    return this.#items.pop();
  }

  /**
   * Returns the top element without removing it.
   * Returns `undefined` when the stack is empty.
   */
  peek(): T | undefined {
    return this.#items[this.#items.length - 1];
  }

  /** Removes every element from the stack. */
  clear(): void {
    this.#items.length = 0;
  }

  /** Iterates from top (most recently pushed) to bottom. */
  *[Symbol.iterator](): Iterator<T> {
    for (let i = this.#items.length - 1; i >= 0; i--) {
      yield this.#items[i] as T;
    }
  }
}
