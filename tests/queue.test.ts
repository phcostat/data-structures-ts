import { test } from "node:test";
import assert from "node:assert/strict";
import { Queue } from "../src/queue.ts";

test("new queue is empty", () => {
  const queue = new Queue<number>();
  assert.equal(queue.size, 0);
  assert.equal(queue.isEmpty, true);
  assert.equal(queue.peek(), undefined);
  assert.equal(queue.dequeue(), undefined);
});

test("dequeue returns elements in FIFO order", () => {
  const queue = new Queue<string>();
  queue.enqueue("a");
  queue.enqueue("b");
  queue.enqueue("c");
  assert.equal(queue.size, 3);
  assert.equal(queue.peek(), "a");
  assert.equal(queue.dequeue(), "a");
  assert.equal(queue.dequeue(), "b");
  assert.equal(queue.size, 1);
  assert.equal(queue.dequeue(), "c");
  assert.equal(queue.isEmpty, true);
});

test("queue stays consistent after draining and refilling", () => {
  const queue = new Queue<number>();
  queue.enqueue(1);
  assert.equal(queue.dequeue(), 1);
  // Tail pointer must reset when the last element leaves.
  queue.enqueue(2);
  queue.enqueue(3);
  assert.deepEqual([...queue], [2, 3]);
  assert.equal(queue.dequeue(), 2);
  assert.equal(queue.dequeue(), 3);
  assert.equal(queue.dequeue(), undefined);
});

test("iteration goes from front to back without mutating", () => {
  const queue = new Queue<number>();
  for (const n of [1, 2, 3]) queue.enqueue(n);
  assert.deepEqual([...queue], [1, 2, 3]);
  assert.equal(queue.size, 3);
});

test("clear empties the queue and it stays usable", () => {
  const queue = new Queue<number>();
  queue.enqueue(1);
  queue.enqueue(2);
  queue.clear();
  assert.equal(queue.isEmpty, true);
  queue.enqueue(3);
  assert.equal(queue.dequeue(), 3);
});
