import flatten from 'tree-flatten';

const key = Symbol('branches');
const tree = {
  kind: 'root',
  [key]: [{ kind: 'branch', [key]: [{ kind: 'leaf', value: 42 }] }],
} as const;
const nodes = flatten(tree, key);
const kinds: ('root' | 'branch' | 'leaf')[] = nodes.map((node) => node.kind);
if (kinds.join() !== 'root,branch,leaf') throw new Error('Incorrect ESM result');
for (const node of nodes) {
  if (node.kind === 'leaf') {
    const value: 42 = node.value;
    if (value !== 42) throw new Error('Incorrect leaf');
  }
  // @ts-expect-error The symbol property has been removed.
  node[key];
}

type Entry = { kind: 'folder'; entries: readonly Entry[] } | { kind: 'file'; name: string };
const selected = flatten<Entry>(
  { kind: 'folder', entries: [{ kind: 'file', name: 'notes' }] },
  (node) => (node.kind === 'folder' ? node.entries : null)
);
if (selected[1].kind !== 'file' || selected[1].name !== 'notes') throw new Error('Incorrect file');
