import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { adapters } from '../src/engines.mjs';

const jsdomVersion = createRequire(import.meta.url)('jsdom/package.json').version;

// warpdom behaves like the jsdom version it is given; DOMParity compares it
// with the jsdom it probes, so it is given that one.
test('warpdom is created with the probed jsdom version', async () => {
  assert.equal(adapters.warpdom.setup, `createWindow({ url: 'http://localhost/', jsdom: '${jsdomVersion}' })`);
  const jsdom = await adapters.jsdom.create('jsdom');
  const warpdom = await adapters.warpdom.create('warpdom');
  try {
    // jsdom 31.0.0 added CSSMarginRule; warpdom has it from its jsdom 31 profile.
    assert.equal(typeof warpdom.window.CSSMarginRule, typeof jsdom.window.CSSMarginRule);
  } finally {
    jsdom.close();
    warpdom.close();
  }
});
