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
  var flatten = [assign({}, root)];
  delete flatten[0][key];

  if (root[key] && root[key].length > 0) {
    return flatten.concat(
      root[key]
        .map(function (child) {
          return flattenTree(child, key);
        })
        .reduce(function (a, b) {
          return a.concat(b);
        }, [])
    );
  }

  return flatten;
};
