import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import flatten from 'tree-flatten';

const require = createRequire(import.meta.url);
const commonjs = require('tree-flatten');
assert.equal(flatten, commonjs);
assert.equal(require('tree-flatten/package.json').name, 'tree-flatten');
for (const path of [
  'build',
  'build/index',
  'build/index.js',
  'build/tree-flatten',
  'build/tree-flatten.js',
]) {
  assert.equal(require(`tree-flatten/${path}`), commonjs);
}
assert.deepEqual(flatten({ id: 1, k: [{ id: 2 }] }, 'k'), [{ id: 1 }, { id: 2 }]);
