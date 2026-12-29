import { test } from "node:test";
import assert from "node:assert/strict";
import { BinaryHeap, PriorityQueue } from "../src/binary-heap.ts";

/** Deterministic pseudo-random numbers (LCG) so tests never flake. */
function randomNumbers(count: number, seed = 42): number[] {
  let state = seed;
  return Array.from({ length: count }, () => {
    state = (Math.imul(state, 1103515245) + 12345) | 0;
    return (state >>> 0) % 100_000;
  });
}

function drain<T>(heap: BinaryHeap<T>): T[] {
  const out: T[] = [];
  for (let value = heap.pop(); value !== undefined; value = heap.pop()) {
    out.push(value);
  }
  return out;
}

test("new heap is empty; peek/pop return undefined", () => {
  const heap = new BinaryHeap<number>();
  assert.equal(heap.size, 0);
  assert.equal(heap.isEmpty, true);
  assert.equal(heap.peek(), undefined);
  assert.equal(heap.pop(), undefined);
  assert.equal(heap.isHeap(), true);
  assert.deepEqual([...heap], []);
});

test("min-heap pops in ascending order (heapsort)", () => {
  const heap = new BinaryHeap<number>();
  for (const value of [5, 1, 9, 3, 7, 3, 8]) heap.push(value);
  assert.equal(heap.size, 7);
  assert.equal(heap.peek(), 1);
  assert.equal(heap.isHeap(), true);
  assert.deepEqual(drain(heap), [1, 3, 3, 5, 7, 8, 9]);
  assert.equal(heap.isEmpty, true);
});

test("constructor heapifies an iterable; input is copied, not aliased", () => {
  const input = [9, 4, 7, 1, 8, 2];
  const heap = new BinaryHeap(input);
  assert.equal(heap.isHeap(), true);
  input.push(0); // mutating the source must not reach into the heap
  assert.equal(heap.size, 6);
  assert.equal(heap.peek(), 1);
  assert.deepEqual(drain(heap), [1, 2, 4, 7, 8, 9]);
});

test("max-heap via inverted comparator", () => {
  const heap = new BinaryHeap([5, 1, 9, 3], (a, b) => b - a);
  assert.equal(heap.peek(), 9);
  heap.push(10);
  assert.deepEqual(drain(heap), [10, 9, 5, 3, 1]);
});

test("interleaved push/pop keeps the invariant and the minimum on top", () => {
  const heap = new BinaryHeap<number>();
  heap.push(4);
  heap.push(2);
  assert.equal(heap.pop(), 2);
  heap.push(1);
  heap.push(3);
  assert.equal(heap.peek(), 1);
  assert.equal(heap.isHeap(), true);
  assert.deepEqual(drain(heap), [1, 3, 4]);
});

test("strings use the default comparator; duplicates are kept", () => {
  const heap = new BinaryHeap(["pear", "apple", "pear", "banana"]);
  assert.deepEqual(drain(heap), ["apple", "banana", "pear", "pear"]);
});

test("1,000 pseudo-random values drain fully sorted, invariant held throughout", () => {
  const values = randomNumbers(1000);
  const heap = new BinaryHeap<number>();
  for (const value of values) heap.push(value);
  assert.equal(heap.isHeap(), true);
  const expected = [...values].sort((a, b) => a - b);
  const drained: number[] = [];
  while (!heap.isEmpty) {
    drained.push(heap.pop() as number);
    if (drained.length % 100 === 0) assert.equal(heap.isHeap(), true);
  }
  assert.deepEqual(drained, expected);
});

test("heapify of 1,000 values matches one-by-one insertion order of pops", () => {
  const values = randomNumbers(1000, 7);
  const heapified = new BinaryHeap(values);
  assert.equal(heapified.isHeap(), true);
  assert.deepEqual(drain(heapified), [...values].sort((a, b) => a - b));
});

test("iteration is heap order: extremum first, heap not consumed", () => {
  const heap = new BinaryHeap([5, 1, 9, 3]);
  const seen = [...heap];
  assert.equal(seen[0], 1);
  assert.deepEqual(new Set(seen), new Set([1, 3, 5, 9]));
  assert.equal(heap.size, 4); // iterating does not drain
  heap.clear();
  assert.equal(heap.isEmpty, true);
  assert.equal(heap.pop(), undefined);
});

test("priority queue dequeues by priority field, not arrival order", () => {
  interface Task {
    name: string;
    priority: number; // lower = more urgent
  }
  const queue = new PriorityQueue<Task>(undefined, (a, b) => a.priority - b.priority);
  queue.enqueue({ name: "write docs", priority: 3 });
  queue.enqueue({ name: "fix outage", priority: 1 });
  queue.enqueue({ name: "review PR", priority: 2 });
  assert.equal(queue.size, 3);
  assert.equal(queue.peek()?.name, "fix outage");
  assert.deepEqual(
    [queue.dequeue()?.name, queue.dequeue()?.name, queue.dequeue()?.name],
    ["fix outage", "review PR", "write docs"],
  );
  assert.equal(queue.dequeue(), undefined);
  assert.equal(queue.isEmpty, true);
});
