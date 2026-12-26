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

All three are generic and iterable (stack: top → bottom, queue: front → back,
tree: ascending order). Stack and queue return `undefined` instead of throwing
when read while empty; the tree is a set, so inserting a duplicate is a no-op
that reports `false`.

### Why an unbalanced BST first?

The classic BST makes the ordering invariant easy to see: everything in the
left subtree sorts before the node, everything in the right subtree after it,
so an in-order traversal yields ascending order. The trade-off is height:
operations cost O(h), and inserting already-sorted values degenerates the
tree into a linked list (h = n) — the tests demonstrate this explicitly.
Self-balancing variants (AVL, red-black) exist precisely to bound h by
O(log n), and are the planned follow-up.

### Why a linked list for the queue?

Removing from the front of an array (`Array.prototype.shift`) is O(n)
because every remaining element moves. A singly linked list with head and
tail pointers makes both ends O(1), at the cost of one node allocation per
element.

## Usage

```ts
import { Stack, Queue, BinarySearchTree } from "./src/index.ts";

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
- [ ] Self-balancing tree (AVL)
- [ ] Hash table with separate chaining
- [ ] Binary heap / priority queue
- [ ] Graph with BFS and DFS

## License

MIT
