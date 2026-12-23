import flatten = require('tree-flatten');

interface Tree {
  id: number;
  kids?: readonly Tree[] | null;
}

const root: Tree = { id: 1, kids: [{ id: 2, kids: null }] };
const nodes = flatten(root, 'kids');
const ids: number[] = nodes.map((node) => node.id);
if (ids.join() !== '1,2') throw new Error('Incorrect CommonJS result');
// @ts-expect-error The child property has been removed.
nodes[0].kids;
// @ts-expect-error The output preserves the id type.
const _wrong: string = nodes[0].id;

const _leaf: { name: string }[] = flatten({ name: 'leaf' }, 'children');
const unchanged = flatten({ kids: [root] });
unchanged[0].kids[0].id;

const selected = flatten(root, (node) => node.kids);
const firstChild: Tree | undefined = selected[0].kids?.[0];
if (firstChild !== root.kids?.[0] || selected.length !== 2) throw new Error('Incorrect selection');

// @ts-expect-error Selectors must return an array or a nullish value.
const _invalid = () => flatten(root, (node) => node.id);
// @ts-expect-error The selector receives a Tree.
const _missing = () => flatten(root, (node) => node.missing);
