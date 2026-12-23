'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const flatten = require('..');

test('selects children from original nodes once per visit and prunes whole subtrees', () => {
  const hidden = { hidden: true, children: [{ id: 'unreachable' }] };
  const leaf = Object.freeze({ id: 'leaf' });
  const branch = Object.freeze({ id: 'branch', items: Object.freeze([leaf]) });
  const last = { id: 'last', children: null };
  const root = Object.freeze({ id: 'root', children: Object.freeze([hidden, branch, last]) });
  const visited = [];
  const rows = flatten(root, (node) => {
    visited.push(node);
    const children = node.items ?? node.children;
    return children?.filter((child) => !child.hidden);
  });

  const expected = [root, branch, leaf, last];
  assert.deepEqual(rows, expected);
  assert.equal(visited.length, expected.length);
  for (const [i, node] of expected.entries()) {
    assert.equal(visited[i], node);
    assert.notEqual(rows[i], node);
  }
  assert.equal(rows[0].children, root.children);
  assert.equal(rows[1].items, branch.items);
});

test('retains all own enumerable properties and accepts empty or nullish child lists', () => {
  const marker = Symbol('metadata');
  const node = Object.create({ inherited: true });
  node.undefined = [1];
  node.children = [{ id: 2 }];
  node[marker] = { id: 3 };
  Object.defineProperty(node, 'hidden', { value: true });
  for (const children of [undefined, null, []]) {
    const [row] = flatten(node, () => children);
    assert.deepEqual(row, { undefined: [1], children: [{ id: 2 }], [marker]: { id: 3 } });
    assert.equal(row[marker], node[marker]);
  }
});

test('supports external child lists, sparse arrays and repeated subtrees', () => {
  const root = { id: 1 };
  const shared = { id: 2 };
  const leaf = { id: 3 };
  const children = new Array(3);
  children[0] = shared;
  children[2] = shared;
  const edges = new Map([
    [root, children],
    [shared, [leaf]],
  ]);
  const rows = flatten(root, (node) => edges.get(node));
  assert.deepEqual(rows, [root, shared, leaf, shared, leaf]);
  assert.notEqual(rows[1], rows[3]);
  assert.notEqual(rows[2], rows[4]);
});

test('propagates selector exceptions and rejects invalid results', () => {
  const failure = new Error('cannot load children');
  assert.throws(
    () =>
      flatten({}, () => {
        throw failure;
      }),
    (error) => error === failure
  );
  for (const invalid of ['text', false, { length: 1 }, Promise.resolve([])]) {
    assert.throws(() => flatten({}, () => invalid), TypeError);
  }
  assert.throws(() => flatten(null, () => []), TypeError);
  assert.throws(() => flatten({}, () => [null]), TypeError);
});

test('detects cycles through selected children and ignores unselected back edges', () => {
  const root = { id: 1 };
  const child = { id: 2, parent: root };
  root.children = [child];
  assert.deepEqual(
    flatten(root, (node) => node.children),
    [root, child]
  );
  assert.throws(() => flatten(root, (node) => node.children ?? [node.parent]), RangeError);
  let calls = 0;
  function self(node) {
    calls++;
    return [node];
  }
  assert.throws(() => flatten(root, self), RangeError);
  assert.equal(calls, 1);
});

test('traverses 50000 selected levels without recursion', () => {
  const rows = flatten({ id: 0 }, (node) => (node.id < 49999 ? [{ id: node.id + 1 }] : null));
  assert.equal(rows.length, 50000);
  assert.equal(rows[49999].id, 49999);
});
