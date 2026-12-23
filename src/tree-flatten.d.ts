type Children<T, K extends PropertyKey> = K extends keyof T
  ? NonNullable<T[K]> extends readonly (infer Child)[]
    ? Child
    : never
  : never;

// Distribute over different node shapes and stop at recursive interfaces.
type FlatNode<T, K extends PropertyKey, Seen = never> = T extends object
  ? Omit<T, K> | (T extends Seen ? never : FlatNode<Children<T, K>, K, Seen | T>)
  : never;

/** Select children from each original node. Shallow copies retain all enumerable own properties. */
declare function flattenTree<T extends object>(
  root: T,
  getChildren: (node: T) => readonly T[] | null | undefined
): T[];

/** Return shallow copies in depth-first pre-order, omitting the child key. */
declare function flattenTree<T extends object, K extends PropertyKey = 'undefined'>(
  root: T,
  key?: K
): FlatNode<T, K>[];

export = flattenTree;
