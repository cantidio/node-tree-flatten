import flatten from 'tree-flatten';
import legacy from 'tree-flatten/build/index.js';

const key = Symbol('branches');
const tree = {
  kind: 'root',
  [key]: [{ kind: 'branch', [key]: [{ kind: 'leaf', value: 42 }] }],
} as const;
const nodes = flatten(tree, key);
const kinds: ('root' | 'branch' | 'leaf')[] = nodes.map((node) => node.kind);
if (kinds.join() !== 'root,branch,leaf' || flatten !== legacy)
  throw new Error('Incorrect ESM result');
for (const node of nodes) {
  if (node.kind === 'leaf') {
    const value: 42 = node.value;
    if (value !== 42) throw new Error('Incorrect leaf');
  }
  // @ts-expect-error The symbol property has been removed.
  node[key];
}
