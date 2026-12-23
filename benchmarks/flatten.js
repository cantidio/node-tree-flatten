'use strict';

const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const original = require('tree-flatten-v1');
const current = require('..');

function chain(count) {
  let node = { id: count - 1 };
  for (let id = count - 2; id >= 0; id--) node = { id, children: [node] };
  return node;
}

function balanced(depth, id = 0) {
  if (!depth) return { id };
  return { id, children: [balanced(depth - 1, id * 2 + 1), balanced(depth - 1, id * 2 + 2)] };
}

function measure(flatten, tree) {
  const start = performance.now();
  flatten(tree, 'children');
  return performance.now() - start;
}

function median(times) {
  return times.sort((a, b) => a - b)[Math.floor(times.length / 2)].toFixed(3);
}

console.log(process.version, process.platform, process.arch, '— median milliseconds per traversal');
for (const [shape, tree] of [
  ['deep', chain(500)],
  ['wide', { id: -1, children: Array.from({ length: 10000 }, (_, id) => ({ id })) }],
  ['balanced', balanced(13)],
]) {
  const expected = original(tree, 'children');
  assert.deepEqual(current(tree, 'children'), expected);
  for (let i = 0; i < 5; i++) {
    original(tree, 'children');
    current(tree, 'children');
  }
  const before = [];
  const after = [];
  for (let i = 0; i < 15; i++) {
    if (i % 2 === 0) before.push(measure(original, tree));
    after.push(measure(current, tree));
    if (i % 2 !== 0) before.push(measure(original, tree));
  }
  console.log(shape, expected.length, 'nodes: 1.0.0', median(before), 'current', median(after));
}
