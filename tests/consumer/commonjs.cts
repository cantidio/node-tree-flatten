import flatten = require('tree-flatten');
import legacy = require('tree-flatten/build/tree-flatten');

interface Tree {
  id: number;
  kids?: readonly Tree[] | null;
}

const root: Tree = { id: 1, kids: [{ id: 2, kids: null }] };
const nodes = flatten(root, 'kids');
const ids: number[] = nodes.map((node) => node.id);
if (ids.join() !== '1,2' || legacy !== flatten) throw new Error('Incorrect CommonJS result');
// @ts-expect-error The child property has been removed.
nodes[0].kids;
// @ts-expect-error The output preserves the id type.
const _wrong: string = nodes[0].id;

const _leaf: { name: string }[] = flatten({ name: 'leaf' }, 'children');
const unchanged = flatten({ kids: [root] });
unchanged[0].kids[0].id;
