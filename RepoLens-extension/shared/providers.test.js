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
  'OpenAI-compatible streams ask for and read token usage': async () => {
    stubFetch(async () => sseResponse([
      { choices: [{ delta: { content: 'Hi' } }] },
      { choices: [], usage: { prompt_tokens: 1200, completion_tokens: 80 } },
      '[DONE]',
    ]));
    const result = await Providers.streamCompletion('xai', { apiKey: 'k', system: 's', messages: [], maxTokens: 10, model: 'grok-4.7' });
    assert.deepStrictEqual(result.usage, { input: 1200, output: 80 });
    assert.deepStrictEqual(JSON.parse(calls[0].init.body).stream_options, { include_usage: true });
  },
  'Anthropic usage comes from message_start and message_delta': async () => {
    stubFetch(async () => sseResponse([
      { type: 'message_start', message: { usage: { input_tokens: 900, cache_read_input_tokens: 100, output_tokens: 1 } } },
      { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Yes' } },
      { type: 'message_delta', usage: { output_tokens: 42 } },
    ]));
    const result = await Providers.streamCompletion('anthropic', { apiKey: 'k', system: 's', messages: [], maxTokens: 10, model: 'claude-sonnet-4-6' });
    assert.strictEqual(result.fullText, 'Yes');
    assert.deepStrictEqual(result.usage, { input: 1000, output: 42 });
  },
  'Gemini usage counts thinking tokens as output': async () => {
    stubFetch(async () => sseResponse([
      { candidates: [{ content: { parts: [{ text: 'Ok' }] } }], usageMetadata: { promptTokenCount: 500, candidatesTokenCount: 20, thoughtsTokenCount: 30 } },
    ]));
    const result = await Providers.streamCompletion('gemini', { apiKey: 'k', system: 's', messages: [], maxTokens: 10, model: 'gemini-2.5-flash' });
    assert.deepStrictEqual(result.usage, { input: 500, output: 50 });
  },
  'Ollama lists installed chat models from the saved address': async () => {
    stubFetch(async () => ({ ok: true, status: 200, json: async () => ({ models: [{ name: 'llama3.2:latest' }, { name: 'nomic-embed-text:latest' }, { name: 'qwen3:8b' }] }) }));
    const models = await Providers.listModels('ollama', 'localhost:11434/');
    assert.deepStrictEqual(models.map((m) => m.id), ['llama3.2:latest', 'qwen3:8b']);
    assert.strictEqual(calls[0].url, 'http://localhost:11434/api/tags');
  },
  'Ollama streams its own chat API with a larger context window': async () => {
    const lines = [
      { message: { content: 'Local ' }, done: false },
      { message: { content: 'answer' }, done: false },
      { message: { content: '' }, done: true, prompt_eval_count: 3000, eval_count: 150 },
    ].map((l) => JSON.stringify(l)).join('\n');
    const bytes = new TextEncoder().encode(lines);
    stubFetch(async () => ({ ok: true, status: 200, body: { getReader: () => { let done = false; return { read: async () => (done ? { done: true } : ((done = true), { done: false, value: bytes })) }; } } }));
    const result = await Providers.streamCompletion('ollama', { apiKey: 'http://localhost:11434', system: 'S', messages: [{ role: 'user', content: 'Q' }], maxTokens: 2048, model: 'llama3.2' });
    assert.strictEqual(result.fullText, 'Local answer');
    assert.deepStrictEqual(result.usage, { input: 3000, output: 150 });
    const body = JSON.parse(calls[0].init.body);
    assert.strictEqual(calls[0].url, 'http://localhost:11434/api/chat');
    assert.ok(body.options.num_ctx >= 16384);
    assert.strictEqual(body.options.num_predict, 2048);
  },
  'Ollama refusing the extension explains OLLAMA_ORIGINS': async () => {
    stubFetch(async () => ({ ok: false, status: 403, text: async () => '' }));
    await assert.rejects(Providers.listModels('ollama', ''), (err) => err.status === 403 && /OLLAMA_ORIGINS=chrome-extension/.test(err.message));
  },
  'Ollama not running says so': async () => {
    stubFetch(async () => { throw new TypeError('Failed to fetch'); });
    global.chrome = { permissions: { contains: async () => true } };
    try {
      await assert.rejects(Providers.listModels('ollama', ''), (err) => err.status === 503 && /Make sure Ollama is running/.test(err.message));
    } finally {
      delete global.chrome;
    }
  },
  'permission origin follows the Ollama address': () => {
    assert.strictEqual(Providers.originFor('ollama', 'http://192.168.1.5:11434'), 'http://192.168.1.5/*');
    assert.strictEqual(Providers.originFor('ollama', ''), 'http://localhost/*');
    assert.strictEqual(Providers.originFor('xai', 'xai-key'), 'https://api.x.ai/*');
    assert.strictEqual(Providers.originFor('openai', 'sk'), null);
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
