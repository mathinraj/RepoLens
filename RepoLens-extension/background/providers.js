/**
 * LLM provider adapters (Anthropic, OpenAI, Gemini, xAI Grok) behind one interface:
 *   streamCompletion(providerId, { apiKey, system, messages, maxTokens, model }, { onChunk, signal })
 *   listModels(providerId, apiKey)
 * All calls use the user's own key, straight from the browser.
 */
(function (root) {
  const { PROVIDERS } = root.REPOLENS;

  function httpError(message, status) {
    return Object.assign(new Error(message.trim()), {
      status,
      retryable: status === 429 || status >= 500,
    });
  }

  /** Map an HTTP failure to a user-facing message. */
  async function apiError(res, providerLabel, extractDetail) {
    const body = await res.text().catch(() => '');
    let detail = '';
    try {
      detail = extractDetail(JSON.parse(body)) || '';
    } catch {
      detail = body.slice(0, 300);
    }
    const s = res.status;
    if (s === 401 || (s === 400 && /api key not valid|invalid api key|api_key_invalid/i.test(detail))) {
      return httpError(`${providerLabel} API key is invalid. Update it in RepoLens Settings.`, 401);
    }
    if (s === 403) return httpError(`${providerLabel} API key lacks permission. ${detail}`, s);
    if (s === 404) return httpError(`Model not available for this ${providerLabel} key. Pick another model and try again. ${detail}`, s);
    if (s === 429) {
      return /quota|billing|insufficient/i.test(detail)
        ? httpError(`${providerLabel} quota exceeded or billing not set up. ${detail}`, 402)
        : httpError(`${providerLabel} is rate-limited. Please wait a moment and try again.`, s);
    }
    if (s === 529 || s === 503) return httpError(`${providerLabel} is overloaded right now. Please try again shortly.`, s);
    return httpError(`${providerLabel} API ${s}: ${detail || res.statusText}`, s);
  }

  /** Yield parsed JSON payloads from an SSE response body. */
  async function* readSse(res) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          yield JSON.parse(payload);
        } catch {
          // ignore partial / non-JSON lines
        }
      }
    }
  }

  // ─── Anthropic ──────────────────────────────────────────────────────────────

  const anthropic = {
    label: 'Anthropic',
    headers(apiKey) {
      return {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      };
    },
    detail: (j) => j?.error?.message,

    async stream({ apiKey, system, messages, maxTokens, model }, { onChunk, signal }) {
      const res = await fetch(`${PROVIDERS.anthropic.apiBase}/v1/messages`, {
        method: 'POST',
        headers: this.headers(apiKey),
        body: JSON.stringify({ model, max_tokens: maxTokens, system, messages, stream: true }),
        signal,
      });
      if (!res.ok) throw await apiError(res, this.label, this.detail);

      let fullText = '';
      const usage = { input: 0, output: 0 };
      for await (const event of readSse(res)) {
        if (event.type === 'content_block_delta' && event.delta?.type === 'text_delta') {
          fullText += event.delta.text;
          onChunk?.(event.delta.text);
        } else if (event.type === 'message_start') {
          const u = event.message?.usage || {};
          usage.input = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0);
          usage.output = u.output_tokens || 0;
        } else if (event.type === 'message_delta' && event.usage) {
          usage.output = event.usage.output_tokens || usage.output;
        } else if (event.type === 'error') {
          throw httpError(event.error?.message || 'Anthropic stream error', 500);
        }
      }
      return { fullText, usage: usage.input || usage.output ? usage : null };
    },

    async listModels(apiKey) {
      const res = await fetch(`${PROVIDERS.anthropic.apiBase}/v1/models?limit=100`, {
        headers: this.headers(apiKey),
      });
      if (!res.ok) throw await apiError(res, this.label, this.detail);
      const data = await res.json();
      return (data.data || []).map((m) => ({ id: m.id, label: m.display_name || m.id }));
    },
  };

  // ─── OpenAI-compatible APIs (OpenAI, xAI Grok) ──────────────────────────────

  /**
   * fetch() fails with a bare TypeError when the browser blocks the request,
   * which for an optional-permission provider usually means access wasn't granted.
   */
  async function send(providerId, label, url, init) {
    try {
      return await fetch(url, init);
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      const origin = PROVIDERS[providerId].optionalOrigin;
      const granted = origin && root.chrome?.permissions?.contains
        ? await root.chrome.permissions.contains({ origins: [origin] }).catch(() => true)
        : true;
      if (!granted) {
        throw httpError(`RepoLens can't reach ${new URL(PROVIDERS[providerId].apiBase).host}. Open Settings, select ${label}, and allow access.`, 403);
      }
      throw httpError(`Couldn't reach ${label}. Check your connection and try again.`, 503);
    }
  }

  /** isChatModel(id) keeps only chat models from /v1/models. */
  function openAiCompatible(providerId, label, isChatModel) {
    const base = () => PROVIDERS[providerId].apiBase;
    return {
      label,
      headers(apiKey) {
        return { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` };
      },
      detail: (j) => j?.error?.message || (typeof j?.error === 'string' ? j.error : '') || j?.message,

      async stream({ apiKey, system, messages, maxTokens, model }, { onChunk, signal }) {
        const res = await send(providerId, label, `${base()}/v1/chat/completions`, {
          method: 'POST',
          headers: this.headers(apiKey),
          body: JSON.stringify({
            model,
            // max_completion_tokens includes reasoning tokens on reasoning models.
            max_completion_tokens: maxTokens,
            messages: [{ role: 'system', content: system }, ...messages],
            stream: true,
            // Token counts arrive in a final chunk with an empty choices list.
            stream_options: { include_usage: true },
          }),
          signal,
        });
        if (!res.ok) throw await apiError(res, label, this.detail);

        let fullText = '';
        let usage = null;
        for await (const event of readSse(res)) {
          if (event.error) throw httpError(event.error.message || `${label} stream error`, 500);
          if (event.usage) usage = { input: event.usage.prompt_tokens || 0, output: event.usage.completion_tokens || 0 };
          const text = event.choices?.[0]?.delta?.content;
          if (text) {
            fullText += text;
            onChunk?.(text);
          }
        }
        return { fullText, usage };
      },

      async listModels(apiKey) {
        const res = await send(providerId, label, `${base()}/v1/models`, { headers: this.headers(apiKey) });
        if (!res.ok) throw await apiError(res, label, this.detail);
        const data = await res.json();
        return (data.data || [])
          .filter((m) => isChatModel(m.id))
          .sort((a, b) => (b.created || 0) - (a.created || 0))
          .map((m) => ({ id: m.id, label: m.id }));
      },
    };
  }

  // /v1/models also returns embeddings, audio, image, moderation, etc.
  const OPENAI_CHAT_MODEL = /^(gpt-|o\d|chatgpt-)/i;
  const OPENAI_NON_CHAT = /audio|realtime|tts|transcribe|image|search|embedding|instruct|moderation|dall-e|whisper|codex|computer-use|-\d{4}-\d{2}-\d{2}$/i;
  const openai = openAiCompatible('openai', 'OpenAI', (id) => OPENAI_CHAT_MODEL.test(id) && !OPENAI_NON_CHAT.test(id));

  const XAI_NON_CHAT = /image|imagine|video|vision|embed|tts|audio|voice|realtime/i;
  const xai = openAiCompatible('xai', 'Grok', (id) => /^grok/i.test(id) && !XAI_NON_CHAT.test(id));

  // ─── Google Gemini ──────────────────────────────────────────────────────────

  const GEMINI_NON_CHAT = /embedding|aqa|imagen|image|tts|audio|live|veo|learnlm|robotics/i;

  const gemini = {
    label: 'Gemini',
    headers(apiKey) {
      return { 'content-type': 'application/json', 'x-goog-api-key': apiKey };
    },
    detail: (j) => j?.error?.message,

    async stream({ apiKey, system, messages, maxTokens, model }, { onChunk, signal }) {
      const url = `${PROVIDERS.gemini.apiBase}/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`;
      const res = await fetch(url, {
        method: 'POST',
        headers: this.headers(apiKey),
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
          // Thinking tokens count against maxOutputTokens on 2.5+ models.
          generationConfig: { maxOutputTokens: maxTokens },
        }),
        signal,
      });
      if (!res.ok) throw await apiError(res, this.label, this.detail);

      let fullText = '';
      let blockReason = '';
      let usage = null;
      for await (const event of readSse(res)) {
        if (event.error) throw httpError(event.error.message || 'Gemini stream error', 500);
        if (event.promptFeedback?.blockReason) blockReason = event.promptFeedback.blockReason;
        const u = event.usageMetadata;
        // Thinking tokens are billed as output.
        if (u) usage = { input: u.promptTokenCount || 0, output: (u.candidatesTokenCount || 0) + (u.thoughtsTokenCount || 0) };
        const parts = event.candidates?.[0]?.content?.parts || [];
        for (const part of parts) {
          if (part.text && !part.thought) {
            fullText += part.text;
            onChunk?.(part.text);
          }
        }
      }
      if (!fullText && blockReason) {
        throw httpError(`Gemini blocked this request (${blockReason}).`, 400);
      }
      return { fullText, usage };
    },

    async listModels(apiKey) {
      const res = await fetch(`${PROVIDERS.gemini.apiBase}/v1beta/models?pageSize=1000`, {
        headers: this.headers(apiKey),
      });
      if (!res.ok) throw await apiError(res, this.label, this.detail);
      const data = await res.json();
      return (data.models || [])
        .filter(
          (m) =>
            (m.supportedGenerationMethods || []).includes('generateContent') &&
            /gemini/i.test(m.name) &&
            !GEMINI_NON_CHAT.test(m.name)
        )
        .map((m) => ({ id: m.name.replace(/^models\//, ''), label: m.displayName || m.name }));
    },
  };

  // ─── Local models (Ollama) ──────────────────────────────────────────────────
  // Ollama's own API, not its OpenAI-compatible one, so RepoLens can raise the
  // context window (num_ctx); the default is too small for page context.

  const OLLAMA_CONTEXT_TOKENS = 16384;
  const OLLAMA_ORIGINS_FIX = 'OLLAMA_ORIGINS=chrome-extension://*,moz-extension://*';

  /** "localhost:11434/" → "http://localhost:11434" (the address stored in the key slot). */
  function ollamaBase(address) {
    let v = String(address || '').trim() || PROVIDERS.ollama.apiBase;
    if (!/^https?:\/\//i.test(v)) v = `http://${v}`;
    return v.replace(/\/+$/, '');
  }

  /** Host permission a provider needs at runtime, or null when the manifest already grants it. */
  function originFor(providerId, key) {
    const p = PROVIDERS[providerId];
    if (p?.optionalOrigin) return p.optionalOrigin;
    if (p?.local) {
      try {
        const u = new URL(ollamaBase(key));
        return `${u.protocol}//${u.hostname}/*`;
      } catch {
        return null;
      }
    }
    return null;
  }

  async function ollamaFetch(address, path, init) {
    const base = ollamaBase(address);
    let res;
    try {
      res = await fetch(`${base}${path}`, init);
    } catch (err) {
      if (err?.name === 'AbortError') throw err;
      const origin = originFor('ollama', address);
      const granted = origin && root.chrome?.permissions?.contains
        ? await root.chrome.permissions.contains({ origins: [origin] }).catch(() => true)
        : true;
      if (!granted) throw httpError(`RepoLens can't reach ${new URL(base).host}. Open Settings, select Local (Ollama), and allow access.`, 403);
      throw httpError(`Couldn't reach Ollama at ${base}. Make sure Ollama is running (open the Ollama app, or run "ollama serve").`, 503);
    }
    if (res.status === 403) {
      throw httpError(`Ollama blocked RepoLens. Quit Ollama, set ${OLLAMA_ORIGINS_FIX}, and start it again. Settings shows the exact steps.`, 403);
    }
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      let detail = body.slice(0, 300);
      try { detail = JSON.parse(body).error || detail; } catch { /* plain text */ }
      if (res.status === 404) throw httpError(`That model isn't installed in Ollama. Pick another model, or run "ollama pull" for it. ${detail}`, 404);
      throw httpError(`Ollama ${res.status}: ${detail || res.statusText}`, res.status);
    }
    return res;
  }

  /** Yield parsed JSON objects from a newline-delimited JSON body. */
  async function* readNdjson(res) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          yield JSON.parse(line);
        } catch {
          // ignore partial lines
        }
      }
    }
    if (buffer.trim()) {
      try { yield JSON.parse(buffer); } catch { /* ignore */ }
    }
  }

  const OLLAMA_NON_CHAT = /embed|bge-|minilm|nomic/i;

  const ollama = {
    label: 'Ollama',
    async stream({ apiKey, system, messages, maxTokens, model }, { onChunk, signal }) {
      const res = await ollamaFetch(apiKey, '/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: system }, ...messages],
          stream: true,
          options: { num_ctx: OLLAMA_CONTEXT_TOKENS, num_predict: maxTokens },
        }),
        signal,
      });
      let fullText = '';
      let usage = null;
      for await (const event of readNdjson(res)) {
        if (event.error) throw httpError(`Ollama: ${event.error}`, 500);
        const text = event.message?.content;
        if (text) {
          fullText += text;
          onChunk?.(text);
        }
        if (event.done) usage = { input: event.prompt_eval_count || 0, output: event.eval_count || 0 };
      }
      return { fullText, usage };
    },

    async listModels(apiKey) {
      const res = await ollamaFetch(apiKey, '/api/tags', {});
      const data = await res.json();
      return (data.models || [])
        .map((m) => m.name || m.model)
        .filter((name) => name && !OLLAMA_NON_CHAT.test(name))
        .map((name) => ({ id: name, label: name }));
    },
  };

  const ADAPTERS = { anthropic, openai, gemini, xai, ollama };

  function adapter(providerId) {
    const a = ADAPTERS[providerId];
    if (!a) throw new Error(`Unknown AI provider: ${providerId}`);
    return a;
  }

  /**
   * @returns {Promise<{ fullText: string, usage: { input: number, output: number } | null, model: string, provider: string }>}
   */
  async function streamCompletion(providerId, opts, handlers = {}) {
    const { fullText, usage } = await adapter(providerId).stream(opts, handlers);
    return { fullText, usage: usage || null, model: opts.model, provider: providerId };
  }

  function listModels(providerId, apiKey) {
    return adapter(providerId).listModels(apiKey);
  }

  root.RepoLensProviders = { streamCompletion, listModels, originFor, ollamaBase, OLLAMA_ORIGINS_FIX };
})(globalThis);
