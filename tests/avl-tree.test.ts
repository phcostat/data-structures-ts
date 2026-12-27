import { test } from "node:test";
import assert from "node:assert/strict";
import { AvlTree } from "../src/avl-tree.ts";
import { BinarySearchTree } from "../src/binary-search-tree.ts";

test("new tree is empty", () => {
  const tree = new AvlTree<number>();
  assert.equal(tree.size, 0);
  assert.equal(tree.isEmpty, true);
  assert.equal(tree.height, -1);
  assert.equal(tree.min(), undefined);
  assert.equal(tree.max(), undefined);
  assert.equal(tree.has(1), false);
  assert.equal(tree.remove(1), false);
  assert.equal(tree.isBalanced(), true);
  assert.deepEqual(tree.inOrder(), []);
  assert.deepEqual(tree.levelOrder(), []);
});

test("insert stores values and rejects duplicates", () => {
  const tree = new AvlTree<number>();
  assert.equal(tree.insert(8), true);
  assert.equal(tree.insert(3), true);
  assert.equal(tree.insert(10), true);
  assert.equal(tree.insert(3), false);
  assert.equal(tree.size, 3);
  assert.equal(tree.has(3), true);
  assert.equal(tree.has(4), false);
  assert.deepEqual([...tree], [3, 8, 10]);
});

test("each rotation case produces the balanced shape", () => {
  // Left-left: 30, 20, 10 -> right rotation, 20 becomes root.
  assert.deepEqual(new AvlTree([30, 20, 10]).preOrder(), [20, 10, 30]);
  // Right-right: 10, 20, 30 -> left rotation.
  assert.deepEqual(new AvlTree([10, 20, 30]).preOrder(), [20, 10, 30]);
  // Left-right: 30, 10, 20 -> rotate left child, then right.
  assert.deepEqual(new AvlTree([30, 10, 20]).preOrder(), [20, 10, 30]);
  // Right-left: 10, 30, 20 -> rotate right child, then left.
  assert.deepEqual(new AvlTree([10, 30, 20]).preOrder(), [20, 10, 30]);
});

test("sorted input stays logarithmic, unlike the unbalanced BST", () => {
  const values = Array.from({ length: 1000 }, (_, i) => i + 1);

  const avl = new AvlTree(values);
  // An AVL tree of height h holds at least Fib-like minimum nodes;
  // 1000 nodes force height <= 13 (height 14 needs >= 1596 nodes).
  assert.ok(avl.height <= 13, `height ${avl.height} should be <= 13`);
  assert.equal(avl.isBalanced(), true);
  assert.deepEqual(avl.inOrder(), values);
  assert.equal(avl.min(), 1);
  assert.equal(avl.max(), 1000);

  // The same input degenerates the plain BST into a linked list.
  const bst = new BinarySearchTree(values);
  assert.equal(bst.height, 999);
});

test("descending input also stays balanced", () => {
  const values = Array.from({ length: 255 }, (_, i) => 255 - i);
  const tree = new AvlTree(values);
  assert.equal(tree.height, 7); // 255 nodes fill a perfect tree of height 7
  assert.equal(tree.isBalanced(), true);
  assert.deepEqual(tree.inOrder(), [...values].reverse());
});

test("remove keeps the tree balanced and ordered", () => {
  const tree = new AvlTree(Array.from({ length: 100 }, (_, i) => i + 1));

  // Remove every even value, then check the invariant still holds.
  for (let value = 2; value <= 100; value += 2) {
    assert.equal(tree.remove(value), true);
  }
  assert.equal(tree.size, 50);
  assert.equal(tree.isBalanced(), true);
  assert.deepEqual(
    tree.inOrder(),
    Array.from({ length: 50 }, (_, i) => 2 * i + 1),
  );
  assert.equal(tree.remove(2), false); // already gone

  // Drain the rest in ascending order; balance must hold throughout.
  for (let value = 1; value <= 99; value += 2) {
    assert.equal(tree.remove(value), true);
    assert.equal(tree.isBalanced(), true);
  }
  assert.equal(tree.isEmpty, true);
  assert.equal(tree.height, -1);
});

test("remove of a two-child root uses the in-order successor", () => {
  const tree = new AvlTree([20, 10, 30, 5, 15, 25, 35]);
  assert.equal(tree.remove(20), true);
  assert.deepEqual(tree.inOrder(), [5, 10, 15, 25, 30, 35]);
  assert.equal(tree.isBalanced(), true);
  assert.equal(tree.has(20), false);
});

test("custom comparator orders objects by a key", () => {
  interface Student {
    name: string;
    score: number;
  }
  const byScore = (a: Student, b: Student) => a.score - b.score;
  const tree = new AvlTree<Student>(
    [
      { name: "ana", score: 7 },
      { name: "bia", score: 9 },
      { name: "caio", score: 5 },
      { name: "duda", score: 8 },
    ],
    byScore,
  );
  assert.deepEqual(
    tree.inOrder().map((s) => s.name),
    ["caio", "ana", "duda", "bia"],
  );
  assert.equal(tree.min()?.name, "caio");
  assert.equal(tree.max()?.name, "bia");
  assert.equal(tree.has({ name: "anyone", score: 9 }), true);
  assert.equal(tree.isBalanced(), true);
});

test("clear empties the tree and it can be reused", () => {
  const tree = new AvlTree([3, 1, 2]);
  tree.clear();
  assert.equal(tree.size, 0);
  assert.equal(tree.height, -1);
  assert.deepEqual(tree.inOrder(), []);
  assert.equal(tree.insert(42), true);
  assert.deepEqual([...tree], [42]);
});
