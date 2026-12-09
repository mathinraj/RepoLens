/**
 * Tests for conversation history in prompts (follow-up questions).
 * Run: node RepoLens-extension/shared/prompts.test.js
 */
const path = require('path');
const assert = require('assert');

require(path.join(__dirname, '../background/prompts.js'));
const { buildMessages } = global.RepoLensPrompts;

const page = { type: 'pr', org: 'acme', repo: 'payments', prNumber: 482, label: 'PR #482' };
const base = { pageType: 'pr', mode: 'instant', githubContext: null, pageScrape: null, page };

const tests = {
  'no history: a single user message': () => {
    const { messages } = buildMessages({ ...base, question: 'Summarize this PR' });
    assert.strictEqual(messages.length, 1);
    assert.strictEqual(messages[0].role, 'user');
    assert.ok(!messages[0].content.includes('Earlier messages'));
  },
  'history becomes alternating turns before the question': () => {
    const { messages } = buildMessages({
      ...base,
      question: 'What about the tests?',
      history: [{ question: 'Summarize this PR', answer: 'Adds idempotency keys.', pageLabel: 'PR #482' }],
    });
    assert.deepStrictEqual(messages.map((m) => m.role), ['user', 'assistant', 'user']);
    assert.ok(messages[0].content.startsWith('Summarize this PR'));
    assert.ok(messages[0].content.includes('asked on PR #482'));
    assert.strictEqual(messages[1].content, 'Adds idempotency keys.');
    assert.ok(messages[2].content.includes('Earlier messages'));
    assert.ok(messages[2].content.trim().endsWith('What about the tests?'));
  },
  'only the last 4 turns, long answers shortened, empty ones skipped': () => {
    const history = Array.from({ length: 6 }, (_, i) => ({ question: `Q${i}`, answer: i === 5 ? 'x'.repeat(3000) : `A${i}` }));
    history.push({ question: 'unanswered', answer: '' });
    const { messages } = buildMessages({ ...base, question: 'next', history });
    const users = messages.filter((m) => m.role === 'user').map((m) => m.content);
    assert.deepStrictEqual(users.slice(0, -1), ['Q3', 'Q4', 'Q5']);
    const last = messages[messages.length - 2];
    assert.strictEqual(last.role, 'assistant');
    assert.ok(last.content.length < 1600 && last.content.includes('shortened'));
  },
  'selected code goes right before the question, with file and lines': () => {
    const { messages } = buildMessages({
      ...base,
      question: 'Why is this retried?',
      selection: { text: 'retry(3)', path: 'src/RetryPolicy.java', startLine: 12, endLine: 18 },
    });
    const content = messages[0].content;
    const at = content.indexOf('## Selected code');
    assert.ok(at > 0 && at < content.indexOf('## Question'));
    assert.ok(content.includes('File: src/RetryPolicy.java, Lines 12–18'));
    assert.ok(content.includes('```\nretry(3)\n```'));
  },
  'no selection section without selected text': () => {
    const { messages } = buildMessages({ ...base, question: 'q', selection: { text: '  ', path: 'a.js' } });
    assert.ok(!messages[0].content.includes('Selected code'));
  },
  'answer language is an instruction in the system prompt': () => {
    assert.ok(buildMessages({ ...base, question: 'q', language: 'Tamil' }).system.includes('Write the whole answer in Tamil.'));
    assert.ok(!buildMessages({ ...base, question: 'q' }).system.includes('Write the whole answer'));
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
