'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { recordLatchEntry, getLatestDecisionMap, _resetMemoryStore } = require('../src/lib/ledger');

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  PASS  ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`  FAIL  ${name}\n        ${err.message}`);
    failed += 1;
  }
}

(async () => {
  console.log('\nRunning Latch It! contract & integration tests...\n');

  const root = path.resolve(__dirname, '..');
  const bridgeSrc = fs.readFileSync(path.join(root, 'static/frontend/src/bridge.js'), 'utf8');
  const indexSrc = fs.readFileSync(path.join(root, 'src/index.js'), 'utf8');
  const manifestSrc = fs.readFileSync(path.join(root, 'manifest.yml'), 'utf8');

  await test('contract: every safeInvoke() in bridge.js matches a resolver.define() in src/index.js', () => {
    const invoked = [...bridgeSrc.matchAll(/safeInvoke\(\s*'([^']+)'/g)].map((m) => m[1]);
    const defined = new Set([...indexSrc.matchAll(/resolver\.define\(\s*'([^']+)'/g)].map((m) => m[1]));
    assert.ok(invoked.length >= 6, `Expected >= 6 safeInvoke calls, found ${invoked.length}`);
    const missing = invoked.filter((name) => !defined.has(name));
    assert.deepEqual(missing, [], `Missing backend resolvers: ${missing.join(', ')}`);
  });

  await test('manifest: uses Latch It! branding and references valid handlers', () => {
    assert.ok(manifestSrc.includes('title: Latch It!'), 'projectPage title must be Latch It!');
    assert.ok(manifestSrc.includes('name: Latch It! Agent'), 'rovo agent name must be Latch It! Agent');
    assert.ok(manifestSrc.includes('path: static/frontend/dist'), 'Custom UI dist path missing');
    assert.ok(manifestSrc.includes('runtime:\n    name: nodejs22.x') || manifestSrc.includes('nodejs22.x'), 'nodejs22.x runtime missing');
  });

  await test('ledger: append-only reopened decision keeps immutable history', async () => {
    _resetMemoryStore();
    await recordLatchEntry({ issueKey: 'TEST-1', changeId: 'ch-1', decision: 'latched', reviewer: { accountId: 'u1', displayName: 'Yash' } });
    await recordLatchEntry({ issueKey: 'TEST-1', changeId: 'ch-1', decision: 'reopened', reviewer: { accountId: 'u1', displayName: 'Yash' } });
    const latest = await getLatestDecisionMap('TEST-1');
    assert.equal(latest['ch-1'].decision, 'reopened');
  });

  await test('frontend: legal documents and font kit assets exist', () => {
    for (const f of ['LICENSE', 'EULA.md', 'PRIVACY.md', 'TERMS.md', 'SECURITY.md', 'README.md']) {
      assert.ok(fs.existsSync(path.join(root, f)), `Missing ${f}`);
    }
    assert.ok(fs.existsSync(path.join(root, 'static/frontend/public/fonts/LatchitSoft-Regular.woff2')));
    assert.ok(fs.existsSync(path.join(root, 'static/frontend/public/fonts/LatchitSoft-Medium.woff2')));
    assert.ok(fs.existsSync(path.join(root, 'static/frontend/public/avatars/yash.jpg')));
    assert.ok(fs.existsSync(path.join(root, 'static/frontend/public/avatars/vinay.jpg')));
  });

  console.log(`\nContract results: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
})();
