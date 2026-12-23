# Changelog

## 1.2.0 (2026-12-23)

- Added `flatten(root, getChildren)` to select or filter children per node.
  Each shallow copy keeps all own enumerable properties, including the original
  child arrays. The property-key form still removes the selected key.
- Added a TypeScript overload for callbacks. For a node of type `T`, the
  callback receives `T` and `flatten` returns `T[]`.

## 1.1.0 (2026-12-23)

- Added TypeScript declarations that infer the output rows and omit the
  selected child key.
- Moved the implementation to `src/` and removed `build/`. CommonJS and ES
  module imports from `tree-flatten` are unchanged. Replace any deep imports
  under `tree-flatten/build` with the package name.
- Switched to iterative depth-first traversal for ordinary child arrays.
  Deep trees no longer exhaust the call stack, and wide trees avoid repeated
  array concatenation. Traversal order and shallow-copy behavior are unchanged.
- Added explicit cycle detection along the current path. Cycles still throw
  `RangeError`, now with a clearer message. Shared subtrees still appear once
  per occurrence.
- Added regression tests and benchmarks against npm 1.0.0. The test suite
  also installs the npm tarball and runs JavaScript and TypeScript examples.

## 1.0.0 (2016-03-25)

- Published the CommonJS package with the corrected entry point.
