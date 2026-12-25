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

Both are generic, iterable (stack: top → bottom, queue: front → back), and
return `undefined` instead of throwing when read while empty.

### Why a linked list for the queue?

Removing from the front of an array (`Array.prototype.shift`) is O(n)
because every remaining element moves. A singly linked list with head and
tail pointers makes both ends O(1), at the cost of one node allocation per
element.

## Usage

```ts
import { Stack, Queue } from "./src/index.ts";

const stack = new Stack<number>();
stack.push(1);
stack.push(2);
stack.pop(); // 2

const queue = new Queue<string>();
queue.enqueue("first");
queue.enqueue("second");
queue.dequeue(); // "first"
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
- [ ] Binary search tree (insert, search, traversals, removal)
- [ ] Hash table with separate chaining
- [ ] Binary heap / priority queue
- [ ] Graph with BFS and DFS

## License

MIT
