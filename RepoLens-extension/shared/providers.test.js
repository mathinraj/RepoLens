/**
 * Tests for the OpenAI-compatible adapters (OpenAI, xAI Grok) with a stubbed fetch.
 * Run: node RepoLens-extension/shared/providers.test.js
 */
const path = require('path');
const assert = require('assert');

require(path.join(__dirname, 'constants.js'));
require(path.join(__dirname, '../background/providers.js'));
const Providers = global.RepoLensProviders;

let calls = [];
function stubFetch(handler) {
  calls = [];
  global.fetch = async (url, init = {}) => {
    calls.push({ url, init });
    return handler(url, init);
  };
}

function sseResponse(events) {
  const body = events.map((e) => `data: ${typeof e === 'string' ? e : JSON.stringify(e)}\n\n`).join('');
  const bytes = new TextEncoder().encode(body);
  return {
    ok: true,
    status: 200,
    body: { getReader: () => { let done = false; return { read: async () => (done ? { done: true } : ((done = true), { done: false, value: bytes })) }; } },
  };
}

const tests = {
  'Grok lists only chat models, newest first': async () => {
    stubFetch(async () => ({
      ok: true,
      json: async () => ({ data: [
        { id: 'grok-4.6', created: 2 },
        { id: 'grok-imagine-image', created: 9 },
        { id: 'grok-4.7', created: 3 },
        { id: 'grok-2-vision-1212', created: 1 },
      ] }),
    }));
    const models = await Providers.listModels('xai', 'xai-test');
    assert.deepStrictEqual(models.map((m) => m.id), ['grok-4.7', 'grok-4.6']);
    assert.strictEqual(calls[0].url, 'https://api.x.ai/v1/models');
    assert.strictEqual(calls[0].init.headers.authorization, 'Bearer xai-test');
  },
  'Grok streams chat completions with the system prompt first': async () => {
    stubFetch(async () => sseResponse([
      { choices: [{ delta: { content: 'Refunds ' } }] },
      { choices: [{ delta: { content: 'are safe.' } }] },
      '[DONE]',
    ]));
    const chunks = [];
    const result = await Providers.streamCompletion(
      'xai',
      { apiKey: 'xai-test', system: 'SYS', messages: [{ role: 'user', content: 'Q' }], maxTokens: 100, model: 'grok-4.7' },
      { onChunk: (t) => chunks.push(t) }
    );
    assert.strictEqual(result.fullText, 'Refunds are safe.');
    assert.deepStrictEqual(chunks, ['Refunds ', 'are safe.']);
    assert.strictEqual(calls[0].url, 'https://api.x.ai/v1/chat/completions');
    const body = JSON.parse(calls[0].init.body);
    assert.strictEqual(body.model, 'grok-4.7');
    assert.deepStrictEqual(body.messages.map((m) => m.role), ['system', 'user']);
    assert.strictEqual(body.stream, true);
  },
  'a blocked Grok request without access asks the user to allow it': async () => {
    stubFetch(async () => { throw new TypeError('Failed to fetch'); });
    global.chrome = { permissions: { contains: async () => false } };
    try {
      await assert.rejects(Providers.listModels('xai', 'k'), (err) => err.status === 403 && /allow access/.test(err.message) && /api\.x\.ai/.test(err.message));
    } finally {
      delete global.chrome;
    }
  },
  'a network failure with access granted reads as a connection problem': async () => {
    stubFetch(async () => { throw new TypeError('Failed to fetch'); });
    global.chrome = { permissions: { contains: async () => true } };
    try {
      await assert.rejects(Providers.listModels('xai', 'k'), (err) => err.status === 503 && /connection/.test(err.message));
    } finally {
      delete global.chrome;
    }
  },
  'an invalid Grok key reads as invalid': async () => {
    stubFetch(async () => ({ ok: false, status: 400, statusText: 'Bad Request', text: async () => JSON.stringify({ error: 'Incorrect API key provided: xa***. Invalid API key.' }) }));
    await assert.rejects(Providers.listModels('xai', 'bad'), (err) => err.status === 401 && /Grok API key is invalid/.test(err.message));
  },
  'OpenAI still filters to chat models': async () => {
    stubFetch(async () => ({ ok: true, json: async () => ({ data: [{ id: 'gpt-4.1', created: 1 }, { id: 'text-embedding-3-small', created: 2 }] }) }));
    const models = await Providers.listModels('openai', 'sk');
    assert.deepStrictEqual(models.map((m) => m.id), ['gpt-4.1']);
  },
};

(async () => {
  let failed = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try {
      await fn();
      console.log(`ok  - ${name}`);
    } catch (err) {
      failed += 1;
      console.error(`FAIL: ${name}\n${err.message}`);
    }
  }
  if (failed) process.exit(1);
})();
