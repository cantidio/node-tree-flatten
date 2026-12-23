# tree-flatten

[![npm version](https://img.shields.io/npm/v/tree-flatten)](https://www.npmjs.com/package/tree-flatten)
[![Monthly npm downloads](https://img.shields.io/npm/dm/tree-flatten)](https://api.npmjs.org/downloads/point/last-month/tree-flatten)

Turn a nested object into an array of shallow copies in depth-first order.
Use it to list folders, index a menu or render a tree as rows. Choose a child
property or supply a callback to select which branches to visit.

No runtime dependencies. Includes TypeScript declarations.

## Install

```sh
npm install tree-flatten
```

Import from `tree-flatten` in both CommonJS and ES modules. If you used a
`tree-flatten/build/...` path in 1.0.0, switch to the package name in 1.1.0.

## Quick start with CommonJS

```js
const flatten = require('tree-flatten');

const tree = {
  name: 'docs',
  children: [
    { name: 'guide', children: [{ name: 'install' }] },
    { name: 'api' },
  ],
};

const rows = flatten(tree, 'children');
// [
//   { name: 'docs' },
//   { name: 'guide' },
//   { name: 'install' },
//   { name: 'api' }
// ]
```

## Selecting children with a callback

Pass a function to skip entire subtrees or read different child properties
on different nodes. This ES module example skips the hidden folder and its
contents. The same callback works with CommonJS.

```mjs
import flatten from 'tree-flatten';

const menu = {
  id: 'home',
  items: [
    { id: 'docs' },
    { id: 'drafts', hidden: true, items: [{ id: 'preview' }] },
  ],
};

const rows = flatten(menu, node => node.items?.filter(item => !item.hidden));
rows.map(row => row.id); // ['home', 'docs']
rows[0].items === menu.items; // true
```

## TypeScript

Give the root a recursive type with optional child properties when leaves
omit them.

```ts
import flatten from 'tree-flatten';

interface Folder {
  name: string;
  children?: readonly Folder[];
}

const root: Folder = { name: 'docs', children: [{ name: 'api' }] };
const rows = flatten(root, 'children'); // Omit<Folder, 'children'>[]
const folders = flatten(root, node => node.children); // Folder[]
const names: string[] = folders.map(folder => folder.name);
// ['docs', 'api']
```

If `Entry` is a union of folders and files, TypeScript can narrow a root
initialized as a folder to just the folder type. Use `flatten<Entry>(root, getChildren)`
so the callback and returned rows use the full union.

For TypeScript in CommonJS mode, use `import flatten = require('tree-flatten')`.

## API

### `flatten(root, key)`

Pass a single root object and a string, symbol or numeric key for its child
arrays. Each shallow copy omits that key. For compatibility with 1.0.0,
omitting `key` selects the property named `"undefined"`.

### `flatten(root, getChildren)`

`getChildren(node)` runs synchronously once per visit, including the root
and leaves. It receives the original node. Return an array in the order
you want to visit its children, or `[]`, `null` or `undefined` to stop that
branch. Other return values throw `TypeError`. Callback errors propagate.

Each copy keeps **all own enumerable properties**, including the original
child arrays. Filtering changes which rows appear in the result and leaves
those arrays intact. Treat the input as read-only in your callback.

### Traversal and copying

- The returned array starts with the root. Each child and its descendants
  appear before the next sibling, in array order.
- Every occurrence gets a new object. The library leaves the input untouched
  and copies own enumerable properties shallowly. Nested values keep their
  original references, so changing one through a row can affect the input.
- Missing, empty or null child lists end a branch. Sparse array holes are
  skipped. Shared subtrees appear once per occurrence.
- A cycle through child arrays throws `RangeError`. A null or undefined node
  throws `TypeError`. Use arrays for children. A nonempty string or an
  array-like object without a callable `map` can throw `TypeError`.

For ordinary child arrays the traversal uses an explicit stack. With native
`Set`, it takes linear time in the number of array slots visited and properties
copied, plus any callback work. Auxiliary storage is proportional to tree
depth, excluding the output and arrays returned by the callback. The regression
suite includes a chain of 50,000 nodes.

## Development

Tested on Node.js 22, 24 and 26 LTS. The package retains the original runtime
compatibility policy with no declared minimum. Use a current LTS for development.

```sh
npm ci
npm run lint
npm test
npm run coverage
npm run test:package
npm run test:performance
```

The package loads `src/tree-flatten.js` directly, with types in
`src/tree-flatten.d.ts`. No compilation is required. The package test installs
the local tarball and runs the examples above.

The performance test compares eight tree shapes with the published 1.0.0
package. It reports the median of 15 samples after five warm-ups and fails
if a median exceeds the baseline by more than 10%. Use `npm run benchmark`
for timings alone.

## License

[MIT](https://github.com/cantidio/node-tree-flatten/blob/master/LICENSE) © 2016 Cantidio Fontes
