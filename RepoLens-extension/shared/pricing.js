/**
 * Bundled list prices for the per-answer cost estimate. Standard tier, USD per
 * 1M tokens, short-context rates (long-prompt tiers, caching and batch
 * discounts are ignored). Update CHECKED and the table each release.
 */
(function (root) {
  const CHECKED = '2026-12-09';

  /** [providerId, model name as published, input $/1M, output $/1M] */
  const TABLE = [
    ['anthropic', 'Claude Fable 5.2', 8, 40],
    ['anthropic', 'Claude Fable 5.1', 10, 50],
    ['anthropic', 'Claude Fable 5', 10, 50],
    ['anthropic', 'Claude Mythos 5.2', 8, 40],
    ['anthropic', 'Claude Mythos 5.1', 10, 50],
    ['anthropic', 'Claude Mythos 5', 10, 50],
    ['anthropic', 'Claude Opus 5.5', 4, 20],
    ['anthropic', 'Claude Opus 5', 5, 25],
    ['anthropic', 'Claude Opus 4.8', 5, 25],
    ['anthropic', 'Claude Opus 4.7', 5, 25],
    ['anthropic', 'Claude Opus 4.6', 5, 25],
    ['anthropic', 'Claude Opus 4.5', 5, 25],
    ['anthropic', 'Claude Sonnet 5.5', 2, 10],
    ['anthropic', 'Claude Sonnet 5', 2, 10],
    ['anthropic', 'Claude Sonnet 4.6', 3, 15],
    ['anthropic', 'Claude Sonnet 4.5', 3, 15],
    ['anthropic', 'Claude Haiku 5.5', 0.1, 0.5],
    ['anthropic', 'Claude Haiku 4.5', 1, 5],

    ['openai', 'GPT-6.2 Astra', 8, 40],
    ['openai', 'GPT-6.2 Sol', 2, 10],
    ['openai', 'GPT-6.1 Sol', 2, 10],
    ['openai', 'GPT-6.1 Terra', 1, 5],
    ['openai', 'GPT-6 Astra', 10, 50],
    ['openai', 'GPT-6 Sol', 2, 10],
    ['openai', 'GPT-6 Luna', 0.1, 0.5],
    ['openai', 'GPT-5.6 Sol', 5, 30],
    ['openai', 'GPT-5.6 Terra', 2, 12],
    ['openai', 'GPT-5.6 Luna', 0.2, 1.2],
    ['openai', 'GPT-5.5', 5, 30],
    ['openai', 'GPT-5.4', 2.5, 15],
    ['openai', 'GPT-5.4 mini', 0.75, 4.5],
    ['openai', 'GPT-5.4 nano', 0.2, 1.25],
    ['openai', 'GPT-5.2', 1.75, 14],
    ['openai', 'GPT-5', 1.25, 10],
    ['openai', 'GPT-5 mini', 0.25, 2],
    ['openai', 'GPT-5 nano', 0.05, 0.4],
    ['openai', 'GPT-4.1', 2, 8],
    ['openai', 'GPT-4.1 mini', 0.4, 1.6],
    ['openai', 'GPT-4.1 nano', 0.1, 0.4],
    ['openai', 'GPT-4o', 2.5, 10],
    ['openai', 'GPT-4o mini', 0.15, 0.6],
    ['openai', 'o3', 2, 8],
    ['openai', 'o4-mini', 1.1, 4.4],

    ['gemini', 'Gemini 4 Neon', 3, 15],
    ['gemini', 'Gemini 4 Carbon', 4, 20],
    ['gemini', 'Gemini 4 Argon', 4, 20],
    ['gemini', 'Gemini 4 Hydrogen', 1.5, 7.5],
    ['gemini', 'Gemini 3.8 Flash', 0.75, 3.75],
    ['gemini', 'Gemini 3.6 Flash', 0.75, 3.75],
    ['gemini', 'Gemini 3.5 Flash-Lite', 0.3, 2.5],
    ['gemini', 'Gemini 3.1 Pro', 2, 12],
    ['gemini', 'Gemini 3.1 Flash-Lite', 0.25, 1.5],
    ['gemini', 'Gemini 3 Flash', 0.5, 3],
    ['gemini', 'Gemini 2.5 Pro', 1.25, 10],
    ['gemini', 'Gemini 2.5 Flash', 0.3, 2.5],
    ['gemini', 'Gemini 2.5 Flash-Lite', 0.1, 0.4],

    ['xai', 'Grok 4.7', 2, 6],
    ['xai', 'Grok 4.6', 2, 6],
    ['xai', 'Grok 4.5', 2, 6],
    ['xai', 'Grok 4.3', 1.25, 2.5],
    ['xai', 'Grok 4.20', 1.25, 2.5],
  ];

  /** "claude-sonnet-4-6-20250929", "Claude Sonnet 4.6" → "claude-sonnet-4-6-…" */
  const normalize = (s) => String(s || '').toLowerCase().replace(/^models\//, '').replace(/[\s._/]+/g, '-');

  const ROWS = TABLE.map(([providerId, name, input, output]) => ({ providerId, key: normalize(name), input, output }));

  /**
   * Longest published name that prefixes the model ID. What follows must not
   * be another short version number, so "gpt-5-7" never prices as "gpt-5",
   * while dated IDs ("…-4-6-20250929") and "-preview" still match.
   */
  function priceFor(providerId, model) {
    const id = normalize(model);
    let best = null;
    for (const row of ROWS) {
      if (row.providerId !== providerId || !id.startsWith(row.key)) continue;
      const rest = id.slice(row.key.length);
      if (rest && (!rest.startsWith('-') || /^-\d{1,2}(-|$)/.test(rest))) continue;
      if (!best || row.key.length > best.key.length) best = row;
    }
    return best ? { input: best.input, output: best.output } : null;
  }

  /** USD for one answer, or null when the model isn't in the table. */
  function estimate(providerId, model, usage) {
    if (!usage) return null;
    const price = priceFor(providerId, model);
    if (!price) return null;
    return ((usage.input || 0) * price.input + (usage.output || 0) * price.output) / 1e6;
  }

  root.RepoLensPricing = { CHECKED, priceFor, estimate };
})(globalThis);
