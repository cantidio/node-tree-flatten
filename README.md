# tree-flatten

[![npm version](https://img.shields.io/npm/v/tree-flatten)](https://www.npmjs.com/package/tree-flatten)
[![Monthly npm downloads](https://img.shields.io/npm/dm/tree-flatten)](https://api.npmjs.org/downloads/point/last-month/tree-flatten)

Turn a nested object into an array of shallow copies in depth-first order.
Use it to list folders, index a menu or render a tree as rows. You choose
the child property. The original tree stays intact.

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

## ES modules

```mjs
import flatten from 'tree-flatten';

const rows = flatten({ id: 1, items: [{ id: 2 }] }, 'items');
// [{ id: 1 }, { id: 2 }]
```

## TypeScript

```ts
import flatten from 'tree-flatten';

interface Folder {
  name: string;
  children?: readonly Folder[];
}

const root: Folder = { name: 'docs', children: [{ name: 'api' }] };
const rows = flatten(root, 'children');
const names: string[] = rows.map(row => row.name);
// ['docs', 'api']
```

For TypeScript in CommonJS mode, use `import flatten = require('tree-flatten')`.

## API

### `flatten(root, key)`

Pass a single root object and the property key for its child arrays.
Strings, symbols and numeric keys work. For compatibility with 1.0.0,
omitting `key` selects the property named `"undefined"`.

- The returned array starts with the root. Each child and its descendants
  appear before the next sibling, in array order.
- Every occurrence gets a new object with the node's own enumerable
  properties, except `key`. Other nested values keep their original references.
  Changing a nested value through a row can therefore affect the input.
- Missing, empty or null child lists end a branch. Sparse array holes are
  skipped. Shared subtrees appear once per occurrence.
- A cycle through child arrays throws `RangeError`. A null or undefined node
  throws `TypeError`. Use arrays for children. A nonempty string or an
  array-like object without a callable `map` can throw `TypeError`.

For ordinary child arrays the traversal uses an explicit stack. With native
`Set`, it takes linear time in the number of array slots visited and properties
copied, with auxiliary storage proportional to tree depth. The regression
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
