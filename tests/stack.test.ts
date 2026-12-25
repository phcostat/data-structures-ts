import { test } from "node:test";
import assert from "node:assert/strict";
import { Stack } from "../src/stack.ts";

test("new stack is empty", () => {
  const stack = new Stack<number>();
  assert.equal(stack.size, 0);
  assert.equal(stack.isEmpty, true);
  assert.equal(stack.peek(), undefined);
  assert.equal(stack.pop(), undefined);
});

test("pop returns elements in LIFO order", () => {
  const stack = new Stack<string>();
  stack.push("a");
  stack.push("b");
  stack.push("c");
  assert.equal(stack.size, 3);
  assert.equal(stack.peek(), "c");
  assert.equal(stack.pop(), "c");
  assert.equal(stack.pop(), "b");
  assert.equal(stack.size, 1);
  assert.equal(stack.pop(), "a");
  assert.equal(stack.isEmpty, true);
});

test("iteration goes from top to bottom without mutating", () => {
  const stack = new Stack<number>();
  for (const n of [1, 2, 3]) stack.push(n);
  assert.deepEqual([...stack], [3, 2, 1]);
  assert.equal(stack.size, 3);
});

test("clear empties the stack and it stays usable", () => {
  const stack = new Stack<number>();
  stack.push(1);
  stack.push(2);
  stack.clear();
  assert.equal(stack.isEmpty, true);
  stack.push(3);
  assert.equal(stack.pop(), 3);
});
