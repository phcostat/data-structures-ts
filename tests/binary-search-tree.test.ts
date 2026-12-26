import { test } from "node:test";
import assert from "node:assert/strict";
import { BinarySearchTree } from "../src/binary-search-tree.ts";

test("new tree is empty", () => {
  const tree = new BinarySearchTree<number>();
  assert.equal(tree.size, 0);
  assert.equal(tree.isEmpty, true);
  assert.equal(tree.height, -1);
  assert.equal(tree.min(), undefined);
  assert.equal(tree.max(), undefined);
  assert.equal(tree.has(1), false);
  assert.equal(tree.remove(1), false);
  assert.deepEqual(tree.inOrder(), []);
  assert.deepEqual(tree.levelOrder(), []);
});

test("insert stores values and rejects duplicates", () => {
  const tree = new BinarySearchTree<number>();
  assert.equal(tree.insert(8), true);
  assert.equal(tree.insert(3), true);
  assert.equal(tree.insert(10), true);
  assert.equal(tree.insert(3), false);
  assert.equal(tree.size, 3);
  assert.equal(tree.has(3), true);
  assert.equal(tree.has(4), false);
});

test("in-order traversal and iteration yield ascending order", () => {
  const tree = new BinarySearchTree([8, 3, 10, 1, 6, 14, 4, 7, 13]);
  const sorted = [1, 3, 4, 6, 7, 8, 10, 13, 14];
  assert.deepEqual(tree.inOrder(), sorted);
  assert.deepEqual([...tree], sorted);
  assert.equal(tree.size, 9);
});

test("pre-order, post-order and level-order follow the tree shape", () => {
  //        8
  //      /   \
  //     3     10
  //    / \      \
  //   1   6      14
  //      / \    /
  //     4   7  13
  const tree = new BinarySearchTree([8, 3, 10, 1, 6, 14, 4, 7, 13]);
  assert.deepEqual(tree.preOrder(), [8, 3, 1, 6, 4, 7, 10, 14, 13]);
  assert.deepEqual(tree.postOrder(), [1, 4, 7, 6, 3, 13, 14, 10, 8]);
  assert.deepEqual(tree.levelOrder(), [8, 3, 10, 1, 6, 14, 4, 7, 13]);
  assert.equal(tree.height, 3);
  assert.equal(tree.min(), 1);
  assert.equal(tree.max(), 14);
});

test("remove handles a leaf, a one-child node and a two-child node", () => {
  const tree = new BinarySearchTree([8, 3, 10, 1, 6, 14, 4, 7, 13]);

  assert.equal(tree.remove(1), true); // leaf
  assert.deepEqual(tree.inOrder(), [3, 4, 6, 7, 8, 10, 13, 14]);

  assert.equal(tree.remove(10), true); // one child (14)
  assert.deepEqual(tree.inOrder(), [3, 4, 6, 7, 8, 13, 14]);

  assert.equal(tree.remove(3), true); // two children, successor is 4
  assert.deepEqual(tree.inOrder(), [4, 6, 7, 8, 13, 14]);
  assert.equal(tree.size, 6);

  assert.equal(tree.remove(99), false); // absent
  assert.equal(tree.size, 6);
});

test("removing the root keeps the remaining values ordered", () => {
  const tree = new BinarySearchTree([8, 3, 10, 1, 6, 14]);
  assert.equal(tree.remove(8), true);
  assert.deepEqual(tree.inOrder(), [1, 3, 6, 10, 14]);
  assert.equal(tree.has(8), false);
  assert.equal(tree.min(), 1);
  assert.equal(tree.max(), 14);
});

test("sorted insertion degenerates into a linked list", () => {
  const tree = new BinarySearchTree([1, 2, 3, 4, 5]);
  assert.equal(tree.height, 4);
  assert.deepEqual(tree.inOrder(), [1, 2, 3, 4, 5]);
});

test("custom comparator orders objects by a key", () => {
  interface Student {
    name: string;
    grade: number;
  }
  const tree = new BinarySearchTree<Student>(undefined, (a, b) => a.grade - b.grade);
  tree.insert({ name: "Ana", grade: 9 });
  tree.insert({ name: "Beto", grade: 7 });
  tree.insert({ name: "Cida", grade: 10 });
  assert.equal(tree.insert({ name: "Duda", grade: 9 }), false);
  assert.deepEqual(
    tree.inOrder().map((s) => s.name),
    ["Beto", "Ana", "Cida"],
  );
  assert.equal(tree.min()?.name, "Beto");
  assert.equal(tree.max()?.name, "Cida");
});

test("clear empties the tree and it stays usable", () => {
  const tree = new BinarySearchTree([2, 1, 3]);
  tree.clear();
  assert.equal(tree.isEmpty, true);
  assert.equal(tree.height, -1);
  tree.insert(5);
  assert.deepEqual(tree.inOrder(), [5]);
});
