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
  var result = [copyNode(root, key)];
  if (!hasChildren(root, key)) return result;
  return flattenChildren(root, key, result);
}

function flattenChildren(root, key, result) {
  var stack = [];
  var active = null;

  function descend(node) {
    var children = node[key];

    // Arrays from other realms have their own Array.prototype.map.
    var map = children.map;
    var customMap =
      map !== Array.prototype.map &&
      (!Array.isArray(Object.getPrototypeOf(children)) ||
        Object.prototype.hasOwnProperty.call(children, 'map'));

    // Keep 1.0.0's behavior for non-arrays and overridden map methods.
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

    // Only ancestors are active. Shared subtrees must be visited again.
    if (!active && stack.length && typeof Set === 'function') {
      active = new Set();
      active.add(root);
    }
    var circular = active
      ? active.has(node)
      : stack.some(function (frame) {
          return frame.node === node;
        });
    if (circular) throw new RangeError('Circular tree');
    if (active) active.add(node);
    stack.push({ node: node, children: children, length: children.length, index: 0 });
  }

  var frame, index, child;
  descend(root);
  while (stack.length) {
    frame = stack[stack.length - 1];
    if (frame.index === frame.length) {
      if (active) active.delete(frame.node);
      stack.pop();
    } else {
      // Like Array#map, skip holes and ignore appends during traversal.
      index = frame.index++;
      if (index in frame.children) {
        child = frame.children[index];
        result.push(copyNode(child, key));
        if (hasChildren(child, key)) descend(child);
      }
    }
  }

  return result;
}

module.exports = flattenTree;
