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

// Batch small trees so timer overhead is negligible. Use each result.
function measure(flatten, tree, iterations, count) {
  let visited = 0;
  const start = performance.now();
  for (let i = 0; i < iterations; i++) visited += flatten(tree, 'children').length;
  const elapsed = performance.now() - start;
  assert.equal(visited, count * iterations);
  return (1000 * elapsed) / iterations;
}

function median(times) {
  return times.sort((a, b) => a - b)[Math.floor(times.length / 2)];
}

console.log(process.version, process.platform, process.arch, '— median microseconds per traversal');
const leaf = { id: 1 };
const empty = { id: 1, children: [] };
for (const [shape, tree, iterations] of [
  ['leaf', leaf, 100000],
  ['empty array', empty, 50000],
  ['one child', { id: 0, children: [leaf] }, 25000],
  ['one empty child', { id: 0, children: [empty] }, 25000],
  ['small', { id: 0, children: [leaf, { id: 2, children: [{ id: 3 }] }] }, 10000],
  ['deep', chain(500), 30],
  ['wide', { id: -1, children: Array.from({ length: 10000 }, (_, id) => ({ id })) }, 1],
  ['balanced', balanced(13), 3],
]) {
  const expected = original(tree, 'children');
  assert.deepEqual(current(tree, 'children'), expected);
  const before = [];
  const after = [];
  // Warm up both implementations, then alternate which one runs first.
  for (let round = -5; round < 15; round++) {
    if (round % 2 === 0) before.push(measure(original, tree, iterations, expected.length));
    after.push(measure(current, tree, iterations, expected.length));
    if (round % 2 !== 0) before.push(measure(original, tree, iterations, expected.length));
  }
  const baseline = median(before.slice(5));
  const candidate = median(after.slice(5));
  console.log(
    shape,
    expected.length,
    'nodes: 1.0.0',
    baseline.toFixed(3),
    'current',
    candidate.toFixed(3),
    'ratio',
    (candidate / baseline).toFixed(3)
  );
  if (process.argv.includes('--check') && candidate > baseline * 1.1) {
    console.error('Performance regression over 10%:', shape);
    process.exitCode = 1;
  }
}
