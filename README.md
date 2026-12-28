# Data Structures in TypeScript

Classic data structures implemented from scratch in TypeScript — no runtime
dependencies, every structure covered by tests, with the reasoning behind
each implementation choice documented. Built as a study project for
algorithms and data structures coursework at ICMC-USP.

## Structures

| Structure | Implementation | Key operations |
| --- | --- | --- |
| [`Stack<T>`](src/stack.ts) | Dynamic array | `push` / `pop` / `peek` — amortized O(1) |
| [`Queue<T>`](src/queue.ts) | Singly linked list (head + tail) | `enqueue` / `dequeue` / `peek` — O(1) |
| [`BinarySearchTree<T>`](src/binary-search-tree.ts) | Unbalanced BST with custom comparator | `insert` / `has` / `remove` — O(h); traversals — O(n) |
| [`AvlTree<T>`](src/avl-tree.ts) | Self-balancing BST (rotations, cached heights) | `insert` / `has` / `remove` — O(log n) guaranteed |
| [`HashTable<K, V>`](src/hash-table.ts) | Separate chaining, rehash at load factor 0.75 | `set` / `get` / `has` / `delete` — expected O(1) |

All five are generic and iterable (stack: top → bottom, queue: front → back,
trees: ascending order, hash table: `[key, value]` pairs in bucket order).
Stack and queue return `undefined` instead of throwing when read while empty;
both trees are sets, so inserting a duplicate is a no-op that reports `false`;
`HashTable.set` likewise reports whether the key was new or replaced.

### Why an unbalanced BST first?

The classic BST makes the ordering invariant easy to see: everything in the
left subtree sorts before the node, everything in the right subtree after it,
so an in-order traversal yields ascending order. The trade-off is height:
operations cost O(h), and inserting already-sorted values degenerates the
tree into a linked list (h = n) — the tests demonstrate this explicitly.
Self-balancing variants exist precisely to bound h by O(log n) — that is
what `AvlTree` adds: each node caches its subtree height, and rotations
(single for left-left/right-right, double for left-right/right-left)
restore the invariant |height(left) − height(right)| ≤ 1 after every
insert and remove. The tests insert 1..1000 in sorted order: the plain
BST degenerates to height 999, the AVL tree stays at height ≤ 13, and
`isBalanced()` verifies the invariant directly.

### Why separate chaining for the hash table?

A hash function maps each key to a bucket index; two different keys can land
in the same bucket (a collision), and chaining keeps both in a small list
attached to that bucket instead of evicting either. Lookup cost is then the
length of one chain, so the table watches its load factor (entries / buckets)
and doubles its capacity — rehashing every entry — whenever it passes 0.75,
which keeps expected chain lengths short and operations at expected O(1).
The tests force the worst case with a constant hash function (every key in
one chain, still correct) and check that 1,000 sequential integer keys spread
out with short chains after rehashing. Strings are hashed with FNV-1a and
integers with a multiplicative mix; other key types take a custom `hashFn`.

### Why a linked list for the queue?

Removing from the front of an array (`Array.prototype.shift`) is O(n)
because every remaining element moves. A singly linked list with head and
tail pointers makes both ends O(1), at the cost of one node allocation per
element.

## Usage

```ts
import { Stack, Queue, BinarySearchTree, AvlTree, HashTable } from "./src/index.ts";

const stack = new Stack<number>();
stack.push(1);
stack.push(2);
stack.pop(); // 2

const queue = new Queue<string>();
queue.enqueue("first");
queue.enqueue("second");
queue.dequeue(); // "first"

const tree = new BinarySearchTree([8, 3, 10, 1, 6]);
tree.has(6); // true
tree.inOrder(); // [1, 3, 6, 8, 10]
tree.remove(3);
tree.inOrder(); // [1, 6, 8, 10]

const avl = new AvlTree([10, 20, 30, 40, 50]); // sorted input, still balanced
avl.height; // 2 — rotations keep it logarithmic
avl.isBalanced(); // true

const table = new HashTable<string, number>();
table.set("answer", 42);
table.get("answer"); // 42
table.has("missing"); // false
table.delete("answer"); // true
```

## Running the tests

Requires Node.js 22 or newer (TypeScript sources run directly through
Node's built-in type stripping — no build step, no dependencies to install):

```bash
npm test
```

## Roadmap

- [x] Stack
- [x] Queue
- [x] Binary search tree (insert, search, traversals, removal)
- [x] Self-balancing tree (AVL rotations, balance invariant verified in tests)
- [x] Hash table with separate chaining (rehash at load factor 0.75, custom hash support)
- [ ] Binary heap / priority queue
- [ ] Graph with BFS and DFS

## License

MIT
