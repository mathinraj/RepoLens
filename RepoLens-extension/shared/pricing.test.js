/**
 * Tests for model → price matching in the cost estimate.
 * Run: node RepoLens-extension/shared/pricing.test.js
 */
const path = require('path');
const assert = require('assert');

require(path.join(__dirname, 'pricing.js'));
const { priceFor, estimate } = global.RepoLensPricing;

const tests = {
  'API model IDs match published names': () => {
    assert.deepStrictEqual(priceFor('anthropic', 'claude-sonnet-4-6'), { input: 3, output: 15 });
    assert.deepStrictEqual(priceFor('gemini', 'gemini-2.5-flash'), { input: 0.3, output: 2.5 });
    assert.deepStrictEqual(priceFor('gemini', 'models/gemini-2.5-pro'), { input: 1.25, output: 10 });
    assert.deepStrictEqual(priceFor('xai', 'grok-4.7'), { input: 2, output: 6 });
    assert.deepStrictEqual(priceFor('openai', 'gpt-4.1'), { input: 2, output: 8 });
  },
  'the most specific name wins': () => {
    assert.deepStrictEqual(priceFor('gemini', 'gemini-2.5-flash-lite'), { input: 0.1, output: 0.4 });
    assert.deepStrictEqual(priceFor('openai', 'gpt-4.1-mini'), { input: 0.4, output: 1.6 });
    assert.deepStrictEqual(priceFor('openai', 'gpt-5-nano'), { input: 0.05, output: 0.4 });
  },
  'dated and preview IDs still match': () => {
    assert.deepStrictEqual(priceFor('anthropic', 'claude-sonnet-4-5-20250929'), { input: 3, output: 15 });
    assert.deepStrictEqual(priceFor('gemini', 'gemini-3.1-pro-preview'), { input: 2, output: 12 });
    assert.deepStrictEqual(priceFor('xai', 'grok-4.20-0309-reasoning'), { input: 1.25, output: 2.5 });
  },
  'an unknown newer version is not priced as an older one': () => {
    assert.strictEqual(priceFor('openai', 'gpt-5.7'), null);
    assert.strictEqual(priceFor('anthropic', 'claude-opus-4-1'), null);
    assert.strictEqual(priceFor('xai', 'grok-4'), null);
    assert.strictEqual(priceFor('gemini', 'claude-sonnet-4-6'), null);
  },
  'estimate multiplies tokens by the per-million price': () => {
    const usd = estimate('anthropic', 'claude-sonnet-4-6', { input: 10_000, output: 1_000 });
    assert.ok(Math.abs(usd - 0.045) < 1e-9);
    assert.strictEqual(estimate('ollama', 'llama3.2', { input: 10, output: 10 }), null);
    assert.strictEqual(estimate('anthropic', 'claude-sonnet-4-6', null), null);
  },
};

let failed = 0;
for (const [name, fn] of Object.entries(tests)) {
  try {
    fn();
    console.log(`ok  - ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`FAIL: ${name}\n${err.message}`);
  }
}
if (failed) process.exit(1);
