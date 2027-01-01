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
| [`BinaryHeap<T>`](src/binary-heap.ts) | Array-backed complete binary tree (implicit links) | `push` / `pop` — O(log n); `peek` — O(1); heapify — O(n) |
| [`PriorityQueue<T>`](src/binary-heap.ts) | Thin wrapper over `BinaryHeap` | `enqueue` / `dequeue` by priority — O(log n) |
| [`Graph<T>`](src/graph.ts) | Adjacency list (`Map` of `Set`s), directed or undirected | `addEdge` / `hasEdge` — O(1); `bfs` / `dfs` / `shortestPath` — O(V + E) |
| [`WeightedGraph<T>`](src/weighted-graph.ts) | Adjacency list with edge weights, directed or undirected | `dijkstra` / `shortestPath` — O((V + E) log V) via `PriorityQueue` |
| [`UnionFind<T>`](src/union-find.ts) | Disjoint-set forest (parent pointers) | `union` / `find` / `connected` — α(n) amortized (path compression + union by size) |

All are generic and iterable (stack: top → bottom, queue: front → back,
trees: ascending order, hash table: `[key, value]` pairs in bucket order,
heap: internal heap order — extremum first, the rest not sorted,
graphs: vertices in insertion order, union-find: elements in insertion order).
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

### Why is the heap only "heap-ordered", not sorted?

A priority queue only ever needs the extremum, so the heap maintains a
weaker invariant than a search tree: each parent sorts before its children,
and nothing is promised between siblings or across branches. That is enough
to keep the minimum (by default) at the root, and it is what makes updates
cheap — `push` appends at the end of the array and bubbles up one path to
the root, `pop` moves the last element to the root and sifts it down one
path, both O(log n). The tree is implicit in the array (children of `i` at
`2i + 1` and `2i + 2`), so there are no node objects or pointers. Building
from an existing iterable uses Floyd's bottom-up heapify in O(n), faster
than inserting one by one. The tests drain 1,000 pseudo-random values in
fully sorted order (heapsort) and verify the invariant directly with
`isHeap()`. Note a binary heap is not stable: equal priorities may leave in
any order.

### Why an adjacency list for the graph?

A graph can be stored as a matrix (one cell per vertex pair) or as lists of
neighbours. The matrix costs O(V²) memory and O(V) just to enumerate one
vertex's neighbours — only worth it for dense graphs. Real graphs (road
maps, dependencies, social networks) are sparse, so `Graph` stores only the
edges that exist: a `Map` from vertex to a `Set` of neighbours, O(V + E)
memory, O(1) edge lookup, neighbour iteration in O(degree), and insertion
order preserved so traversals are deterministic. BFS and DFS are the same
search with a different frontier — this package's own `Queue` explores
level by level, its `Stack` dives down one path first (iteratively, so deep
graphs cannot overflow the call stack). Because BFS reaches vertices in
increasing distance, the parent recorded on first discovery yields a
shortest path in edges; the tests cross a 20×20 grid corner to corner in
exactly the Manhattan-optimal 38 steps.

### Why does Dijkstra need a priority queue (and non-negative weights)?

BFS finds shortest paths only because every edge costs the same, so
"first reached" means "fewest edges". With weighted edges the cheapest
route may use more edges, and the frontier has to be ordered by cost
instead of arrival: Dijkstra always expands the unsettled vertex with
the smallest tentative distance, using this package's own
`PriorityQueue`. Settling that vertex greedily is safe only when no
edge can reduce a distance later — hence weights must be finite and
non-negative, enforced by `addEdge` (negative edges need Bellman–Ford).
The queue has no decrease-key, so a better distance is simply enqueued
again and the stale entry is skipped when it pops (lazy deletion),
keeping the total at O((V + E) log V). The tests check Dijkstra against
a Bellman–Ford reference on random graphs, and against the classic trap
where the direct edge is the expensive one.

### Why is union-find almost O(1)?

Union-find maintains a partition — which elements belong together — as a
forest of parent pointers, one tree per set, the root acting as the set's
representative. Naively those trees can degenerate into chains and `find`
becomes O(n), the same trap as the unbalanced BST. Two cheap heuristics
prevent it: union by size always hangs the smaller tree under the larger
root (bounding height by O(log n)), and path compression re-points every
node visited during a `find` straight at the root, so the next lookup on
those elements is a single hop. Together the amortized cost is α(n), the
inverse Ackermann function — at most 4 for any input that fits in memory.
This is exactly the connectivity oracle Kruskal's minimum-spanning-tree
algorithm needs: sort edges by weight, keep an edge iff its endpoints are
still in different sets. `union` returning `false` *is* the cycle test, and
the tests build a minimum spanning tree that way, cross-check 200 random
unions against a naive reachability model, and merge a 1,000-element chain
into a single component.

### Why a linked list for the queue?

Removing from the front of an array (`Array.prototype.shift`) is O(n)
because every remaining element moves. A singly linked list with head and
tail pointers makes both ends O(1), at the cost of one node allocation per
element.

## Usage

```ts
import {
  Stack,
  Queue,
  BinarySearchTree,
  AvlTree,
  HashTable,
  BinaryHeap,
  PriorityQueue,
  Graph,
  WeightedGraph,
  UnionFind,
} from "./src/index.ts";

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

const heap = new BinaryHeap([5, 1, 9, 3]);
heap.peek(); // 1 — min-heap by default
heap.pop(); // 1
heap.pop(); // 3

const tasks = new PriorityQueue(
  [
    { name: "write docs", priority: 3 },
    { name: "fix outage", priority: 1 },
  ],
  (a, b) => a.priority - b.priority,
);
tasks.dequeue()?.name; // "fix outage" — priority order, not arrival order

const graph = new Graph<string>();
graph.addEdge("A", "B");
graph.addEdge("A", "C");
graph.addEdge("B", "D");
graph.addEdge("C", "D");
graph.addEdge("D", "E");
graph.bfs("A"); // ["A", "B", "C", "D", "E"] — level by level
graph.dfs("A"); // ["A", "B", "D", "C", "E"] — dives first
graph.shortestPath("A", "E"); // ["A", "B", "D", "E"]

const routes = new WeightedGraph<string>();
routes.addEdge("home", "park", 2);
routes.addEdge("park", "school", 2);
routes.addEdge("home", "school", 10); // direct, but expensive
routes.shortestPath("home", "school");
// { path: ["home", "park", "school"], distance: 4 }
routes.dijkstra("home"); // Map { "home" => 0, "park" => 2, "school" => 4 }

const sets = new UnionFind(["A", "B", "C", "D"]);
sets.union("A", "B"); // true — two sets merged
sets.union("B", "C"); // true
sets.connected("A", "C"); // true — same set, via B
sets.union("A", "C"); // false — already one set (Kruskal: would close a cycle)
sets.componentCount; // 2 — {A, B, C} and {D}
sets.components(); // [["A", "B", "C"], ["D"]]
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
- [x] Binary heap / priority queue (array-backed, O(n) heapify, invariant verified in tests)
- [x] Graph with BFS and DFS (adjacency list, directed/undirected, shortest path)
- [x] Weighted graph + Dijkstra (using this package's `PriorityQueue`, lazy deletion, verified against Bellman–Ford in tests)
- [x] Union-find (disjoint set) with path compression and union by size (Kruskal MST verified in tests)
- [ ] Trie (prefix tree)

## License

MIT
