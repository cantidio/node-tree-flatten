'use strict';

const assert = require('node:assert/strict');
const { describe, test } = require('node:test');

function regressionTests(flatten) {
  test('returns a fresh plain object for a single node', () => {
    const root = { id: 1 };
    const result = flatten(root, 'children');
    assert.deepEqual(result, [{ id: 1 }]);
    assert.notEqual(result[0], root);
  });

  test('visits parents before descendants and siblings from left to right', () => {
    const tree = {
      name: 'root-1',
      children: [
        { name: 'root-1-1' },
        { name: 'root-1-2', children: [{ name: 'root-1-2-1' }] },
        { name: 'root-1-3', children: [] },
      ],
    };
    assert.deepEqual(flatten(tree, 'children'), [
      { name: 'root-1' },
      { name: 'root-1-1' },
      { name: 'root-1-2' },
      { name: 'root-1-2-1' },
      { name: 'root-1-3' },
    ]);
  });

  test('copies shallowly without changing frozen input or unrelated properties', () => {
    const metadata = Object.freeze({ children: [1, 2] });
    const leaf = Object.freeze({ metadata });
    const root = Object.freeze({ children: metadata, items: Object.freeze([leaf]) });
    const result = flatten(root, 'items');
    assert.deepEqual(result, [{ children: metadata }, { metadata }]);
    assert.equal(result[0].children, metadata);
    assert.equal(result[1].metadata, metadata);
    assert.notEqual(result[1], leaf);
    assert.equal(root.items[0], leaf);
  });

  test('copies a shared subtree once per occurrence', () => {
    const shared = { id: 2, children: [{ id: 3 }] };
    const result = flatten({ id: 1, children: [shared, shared] }, 'children');
    assert.deepEqual(
      result.map((node) => node.id),
      [1, 2, 3, 2, 3]
    );
    assert.notEqual(result[1], result[3]);
    assert.notEqual(result[2], result[4]);
  });

  test('supports arbitrary property keys and copies unrelated symbols', () => {
    const other = Symbol('metadata');
    for (const key of ['a.b', '', 'constructor', 0, Symbol('branches')]) {
      assert.deepEqual(flatten({ [other]: 1, [key]: [{ id: 2, [key]: [] }] }, key), [
        { [other]: 1 },
        { id: 2 },
      ]);
    }
  });

  test('preserves observable child reads and key coercions', () => {
    let reads = 0;
    let coercions = 0;
    const root = {
      get children() {
        reads++;
        return [{ id: 1 }];
      },
    };
    const key = {
      toString() {
        coercions++;
        return 'children';
      },
    };
    assert.deepEqual(flatten(root, key), [{}, { id: 1 }]);
    assert.equal(reads, 4);
    assert.equal(coercions, 6);
  });

  test('reads inherited children but only copies own enumerable properties', () => {
    assert.throws(() => flatten({}, 'constructor'), TypeError);
    const root = Object.create({ inherited: 1, children: [{ id: 2 }] });
    Object.defineProperty(root, 'hidden', { value: true });
    root.id = 1;
    assert.deepEqual(flatten(root, 'children'), [{ id: 1 }, { id: 2 }]);
  });

  test('an omitted key means the property named "undefined"', () => {
    const children = [{ id: 1 }];
    assert.deepEqual(flatten({ children }), [{ children }]);
    assert.deepEqual(flatten({ undefined: children }), [{}, { id: 1 }]);
  });

  test('ignores holes and snapshots array length before visiting siblings', () => {
    const children = new Array(4);
    children[1] = {
      get id() {
        children.push({ id: 3 });
        return 1;
      },
    };
    children[3] = { id: 2 };
    assert.deepEqual(flatten({ children }, 'children'), [{}, { id: 1 }, { id: 2 }]);
  });

  test('skips empty, falsy and non-list values without positive length', () => {
    for (const children of [[], null, undefined, false, 0, '', {}, { length: -1 }]) {
      assert.deepEqual(flatten({ id: 1, children }, 'children'), [{ id: 1 }]);
    }
  });

  test('rejects nullish nodes and nonempty children without map', () => {
    for (const root of [
      null,
      undefined,
      { children: [null] },
      { children: 'abc' },
      { children: { length: 1 } },
    ]) {
      assert.throws(() => flatten(root, 'children'), TypeError);
    }
  });

  test('copies boxed primitive properties', () => {
    assert.deepEqual(flatten({ k: [1, false, 'hi'] }, 'k'), [{}, {}, {}, { 0: 'h', 1: 'i' }]);
  });

  test('respects custom map methods on collections', () => {
    const items = { length: 1, map: (visit) => [visit({ id: 2 })] };
    assert.deepEqual(flatten({ id: 1, items }, 'items'), [{ id: 1 }, { id: 2 }]);
    const custom = [{ id: 3 }];
    custom.map = items.map;
    assert.deepEqual(flatten({ items: custom }, 'items'), [{}, { id: 2 }]);
    assert.deepEqual(flatten({ items: new Uint8Array([1]) }, 'items'), [{}, 0]);
  });

  test('throws RangeError on an ancestor cycle', () => {
    const root = {};
    root.k = [{ k: [root] }];
    assert.throws(() => flatten(root, 'k'), RangeError);
  });

  test('handles a chain within the original recursion limit', () => {
    let root = { id: 99 };
    for (let id = 98; id >= 0; id--) root = { id, k: [root] };
    assert.deepEqual(
      flatten(root, 'k'),
      Array.from({ length: 100 }, (_, id) => ({ id }))
    );
  });

  test('keeps all siblings in a wide tree', () => {
    const children = Array.from({ length: 1000 }, (_, id) => ({ id }));
    assert.deepEqual(flatten({ children }, 'children'), [{}, ...children]);
  });

  test('preserves pre-order across a balanced tree', () => {
    const branch = (id) => ({ id, k: [{ id: id + 1 }, { id: id + 2 }] });
    const tree = { id: 0, k: [branch(1), branch(4)] };
    assert.deepEqual(
      flatten(tree, 'k').map((node) => node.id),
      [0, 1, 2, 3, 4, 5, 6]
    );
  });
}

describe('npm 1.0.0', () => regressionTests(require('tree-flatten-v1')));
describe('working tree', () => regressionTests(require('..')));

test('legacy runtimes without Object.assign or Set copy own properties and detect cycles', () => {
  const { readFileSync } = require('node:fs');
  const { createContext, runInContext } = require('node:vm');
  const filename = require.resolve('../build/tree-flatten');
  const context = createContext({ module: {}, Set: undefined });
  runInContext('Object.assign = undefined', context);
  runInContext(readFileSync(filename, 'utf8'), context, { filename });
  const root = Object.create({ inherited: 1 });
  root.k = runInContext('[{ id: 2 }]', context);
  assert.deepEqual(structuredClone(context.module.exports(root, 'k')), [{}, { id: 2 }]);
  root.k.push(root);
  assert.throws(() => context.module.exports(root, 'k'), { name: 'RangeError' });
});

test('visits 50000 levels without exhausting the call stack', () => {
  const flatten = require('..');
  let root = { id: 49999 };
  for (let id = 49998; id >= 0; id--) root = { id, children: [root] };
  const result = flatten(root, 'children');
  assert.equal(result.length, 50000);
  for (const [id, node] of result.entries()) {
    assert.equal(node.id, id);
    assert.equal('children' in node, false);
  }
});

test('arrays from a different realm also use iterative traversal', () => {
  const { runInNewContext } = require('node:vm');
  const root = runInNewContext(
    'let tree = {}; for (let i = 0; i < 10000; i++) tree = { k: [tree] }; tree'
  );
  assert.equal(require('..')(root, 'k').length, 10001);
});
