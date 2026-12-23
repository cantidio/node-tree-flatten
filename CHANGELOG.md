# Changelog

## Unreleased

- Added TypeScript declarations for the package and both existing CommonJS entry files.
- Replaced recursive traversal of ordinary child arrays with an explicit stack.
  Deep trees no longer exhaust the JavaScript call stack.
- Removed repeated concatenation of partial results for ordinary arrays.
- Preserved depth-first order, shallow copies, shared subtrees, CommonJS paths
  and ES module default imports. Cycles still throw `RangeError`, now with a
  descriptive message.
- Replaced the legacy build and test tools with native Node tests, packed
  consumer checks and benchmarks against npm 1.0.0.

## 1.0.0 (2016-03-25)

- Published the CommonJS package with the corrected entry point.
