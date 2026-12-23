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

module.exports = function flattenTree(root, key) {
  var result = [];
  var stack = [];
  var active = typeof Set === 'function' ? new Set() : null;

  function visit(node) {
    var copy = assign({}, node);
    delete copy[key];
    result.push(copy);

    // Match the property reads and length check in 1.0.0, including getters.
    if (!node[key] || !(node[key].length > 0)) return;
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
    var circular = active
      ? active.has(node)
      : stack.some(function (frame) {
          return frame.node === node;
        });
    if (circular) throw new RangeError('Circular tree');
    if (active) active.add(node);
    stack.push({ node: node, children: children, length: children.length, index: 0 });
  }

  var frame, index;
  visit(root);
  while (stack.length) {
    frame = stack[stack.length - 1];
    if (frame.index === frame.length) {
      if (active) active.delete(frame.node);
      stack.pop();
    } else {
      // Like Array#map, skip holes and ignore appends during traversal.
      index = frame.index++;
      if (index in frame.children) visit(frame.children[index]);
    }
  }

  return result;
};
