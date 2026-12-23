'use strict';

const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

const cwd = mkdtempSync(join(tmpdir(), 'tree-flatten-'));
const npm = process.env.npm_execpath;

function run(...args) {
  execFileSync(process.execPath, args, { cwd, stdio: 'inherit' });
}

function example(filename) {
  return JSON.parse(execFileSync(process.execPath, [filename], { cwd }));
}

try {
  const [pack] = JSON.parse(
    execFileSync(process.execPath, [
      npm,
      'pack',
      '--json',
      '--ignore-scripts',
      '--pack-destination',
      cwd,
    ])
  );
  const files = pack.files.map((file) => file.path).sort();
  assert.deepEqual(files, [
    'LICENSE',
    'README.md',
    'build/index.d.ts',
    'build/index.js',
    'build/tree-flatten.d.ts',
    'build/tree-flatten.js',
    'package.json',
  ]);
  console.log(pack.filename, pack.size, 'bytes', files);
  writeFileSync(join(cwd, 'package.json'), '{"private":true}');
  run(
    npm,
    'install',
    '--ignore-scripts',
    '--offline',
    '--no-audit',
    '--no-fund',
    `./${pack.filename}`
  );
  const pkg = require(join(cwd, 'node_modules/tree-flatten/package.json'));
  assert.deepEqual(pkg.dependencies ?? {}, {});
  cpSync('tests/consumer', cwd, { recursive: true });
  run('javascript.mjs');

  const readme = readFileSync(join(cwd, 'node_modules/tree-flatten/README.md'), 'utf8');
  const examples = [
    ...readme.replaceAll('\r\n', '\n').matchAll(/^```(js|mjs|ts)\n([\s\S]*?)^```$/gm),
  ];
  assert.deepEqual(
    examples.map((match) => match[1]),
    ['js', 'mjs', 'ts']
  );
  for (const [, language, source] of examples) {
    const output = language === 'ts' ? 'names' : 'rows';
    writeFileSync(
      join(cwd, language === 'ts' ? 'typescript.mts' : `example.${language}`),
      `${source}\nconsole.log(JSON.stringify(${output}));`
    );
  }
  run(
    resolve('node_modules/typescript/bin/tsc'),
    '--strict',
    '--module',
    'nodenext',
    '--target',
    'es2022',
    'commonjs.cts',
    'module.mts',
    'typescript.mts'
  );
  run('commonjs.cjs');
  run('module.mjs');
  assert.deepEqual(
    example('example.js'),
    ['docs', 'guide', 'install', 'api'].map((name) => ({ name }))
  );
  assert.deepEqual(example('example.mjs'), [{ id: 1 }, { id: 2 }]);
  assert.deepEqual(example('typescript.mjs'), ['docs', 'api']);
  console.log('Packed JavaScript, TypeScript and README examples passed.');
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
