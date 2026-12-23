'use strict';

// Keep the fallback shipped by Babel in 1.0.0 for older runtimes.
var assign =
  Object.assign ||
  function (target, source) {
    for (var key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        target[key] = source[key];
      }
    }
    return target;
  };

function copyNode(node, key) {
  var copy = assign({}, node);
  // Avoid deleting a missing key on leaves. Coerce non-string keys only once.
  if (typeof key !== 'string' || key in copy) delete copy[key];
  return copy;
}

// Preserve the property reads in 1.0.0, including getters.
function hasChildren(node, key) {
  return node[key] && node[key].length > 0;
}

function flattenTree(root, key) {
  if (typeof key === 'function') return flattenChildren(root, null, [], key);

  var result = [copyNode(root, key)];
  if (!hasChildren(root, key)) return result;
  return flattenChildren(root, key, result);
}

function flattenChildren(root, key, result, getChildren) {
  // Each frame links to its parent so shallow trees need no separate stack array.
  var frame = null;
  var active = null;

  function descendByKey(node) {
    var children = node[key];

    var map = children.map;
    // Cross-realm arrays inherit a different native map from their own Array.prototype.
    // Treat a different map as custom if it's an own property or the prototype isn't an array.
    var customMap =
      map !== Array.prototype.map &&
      (!Array.isArray(Object.getPrototypeOf(children)) ||
        Object.prototype.hasOwnProperty.call(children, 'map'));

    // Preserve 1.0.0's map/reduce behavior for non-arrays and custom map methods.
    // This fallback still recurses, so deep nesting can exhaust the call stack.
    if (!Array.isArray(children) || customMap) {
      result = result.concat(
        map
          .call(children, function (child) {
            return flattenTree(child, key);
          })
          .reduce(function (a, b) {
            return a.concat(b);
          }, [])
      );
      return;
    }

    checkCycle(node);
    pushChildren(node, children);
  }

  function visitSelected(node) {
    if (node === null || node === undefined) throw new TypeError('Expected a tree node');
    checkCycle(node);
    result.push(assign({}, node));
    var children = getChildren(node);
    if (children === null || children === undefined) return;
    if (!Array.isArray(children)) throw new TypeError('Expected an array of children');
    if (children.length) pushChildren(node, children);
  }

  // Reject back edges before calling the selector again on an ancestor.
  function checkCycle(node) {
    if (active) {
      if (active.has(node)) throw new RangeError('Circular tree');
      return;
    }
    var ancestor;
    for (ancestor = frame; ancestor; ancestor = ancestor.parent) {
      if (ancestor.node === node) throw new RangeError('Circular tree');
    }
  }

  function pushChildren(node, children) {
    // Only ancestors are active. Shared subtrees must be visited again.
    if (!active && frame && typeof Set === 'function') {
      active = new Set();
      active.add(root);
    }
    if (active) active.add(node);
    frame = { parent: frame, node: node, children: children, length: children.length, index: 0 };
  }

  var index, child;
  if (getChildren) visitSelected(root);
  else descendByKey(root);

  while (frame) {
    if (frame.index === frame.length) {
      if (active) active.delete(frame.node);
      frame = frame.parent;
      continue;
    }

    // Like Array#map, skip holes and ignore appends during traversal.
    index = frame.index++;
    if (!(index in frame.children)) continue;
    child = frame.children[index];
    if (getChildren) {
      visitSelected(child);
    } else {
      result.push(copyNode(child, key));
      if (hasChildren(child, key)) descendByKey(child);
    }
  }

  return result;
}

module.exports = flattenTree;
