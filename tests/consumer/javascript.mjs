import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import flatten from 'tree-flatten';

const require = createRequire(import.meta.url);
const commonjs = require('tree-flatten');
assert.equal(flatten, commonjs);
assert.equal(require('tree-flatten/package.json').name, 'tree-flatten');
const tree = { id: 1, k: [{ id: 2 }] };
assert.deepEqual(flatten(tree, 'k'), [{ id: 1 }, { id: 2 }]);
const rows = commonjs(tree, (node) => node.k);
assert.deepEqual(rows, [tree, tree.k[0]]);
assert.equal(rows[0].k, tree.k);
