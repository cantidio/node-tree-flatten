'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { test } = require('node:test');

test('running the package check directly explains how to invoke it through npm', () => {
  const script = require.resolve('../scripts/test-package');
  const result = spawnSync(process.execPath, [script], {
    encoding: 'utf8',
    env: { ...process.env, npm_execpath: undefined },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /npm run test:package/);
});
