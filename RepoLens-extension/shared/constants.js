/**
 * Shared config for the RepoLens extension.
 * Kept as a plain script (not ES module) so content scripts can load it via manifest.
 */
const REPOLENS = {
  EXTENSION_NAME: 'RepoLens',
  HOST: 'github.com',
  /** Content script registered at runtime for a GitHub Enterprise host */
  GHE_SCRIPT_ID: 'repolens-ghe',
  GITHUB_API: 'https://api.github.com',
  SITE_URL: 'https://repolensio.vercel.app',
  REPO_URL: 'https://github.com/mathinraj/RepoLens',
  RELEASES_URL: 'https://github.com/mathinraj/RepoLens/releases',
  CHANGELOG_URL: 'https://repolensio.vercel.app/changelog.html',
  CHROME_STORE_URL: 'https://chromewebstore.google.com/detail/khjmcbpiaknmadpolbifmjacjieeogci',
  EDGE_STORE_URL: 'https://microsoftedge.microsoft.com/addons/detail/ojmbadnopajnjgpnhchlhndloikaampe',
  RELEASES_API: 'https://api.github.com/repos/mathinraj/RepoLens/releases',
  SAMPLE_PR_URL: 'https://github.com/markedjs/marked/pull/3600',

  /** Which store this build is for: 'chrome' | 'edge' | 'firefox'. scripts/build-zip.sh rewrites this line per store. */
  STORE: 'chrome',
  /** Firefox Add-ons listing */
  AMO_URL: 'https://addons.mozilla.org/firefox/addon/repolens-ai-answers-for-github/',
  /**
   * WebAuthn relying party for the key lock on Firefox, which rejects
   * moz-extension:// origins and (since Firefox 150) accepts a domain the
   * extension has host permission for. Credentials are bound to it, so it must
   * never change. Chromium uses the extension ID instead.
   */
  WEBAUTHN_RP_ID: 'repolensio.vercel.app',
  WEBAUTHN_MIN_FIREFOX: 150,

  /**
   * AI providers. Each has its own key + model storage slot so switching
   * providers never loses credentials.
   */
  PROVIDERS: {
    anthropic: {
      id: 'anthropic',
      label: 'Anthropic Claude',
      short: 'Claude',
      apiBase: 'https://api.anthropic.com',
      defaultModel: 'claude-sonnet-4-6',
      keyPlaceholder: 'sk-ant-…',
      keyUrl: 'https://console.anthropic.com/settings/keys',
      keyHost: 'console.anthropic.com',
      keyStorage: 'repolensAnthropicKey',
      modelStorage: 'repolensModel',
    },
    openai: {
      id: 'openai',
      label: 'OpenAI (ChatGPT models)',
      short: 'ChatGPT',
      apiBase: 'https://api.openai.com',
      defaultModel: 'gpt-4.1',
      keyPlaceholder: 'sk-…',
      keyUrl: 'https://platform.openai.com/api-keys',
      keyHost: 'platform.openai.com',
      keyStorage: 'repolensOpenAIKey',
      modelStorage: 'repolensModelOpenAI',
    },
    gemini: {
      id: 'gemini',
      label: 'Google Gemini',
      short: 'Gemini',
      apiBase: 'https://generativelanguage.googleapis.com',
      defaultModel: 'gemini-2.5-flash',
      keyPlaceholder: 'AIza…',
      keyUrl: 'https://aistudio.google.com/app/apikey',
      keyHost: 'aistudio.google.com',
      keyStorage: 'repolensGeminiKey',
      modelStorage: 'repolensModelGemini',
    },
    xai: {
      id: 'xai',
      label: 'xAI Grok',
      short: 'Grok',
      apiBase: 'https://api.x.ai',
      defaultModel: 'grok-4.7',
      keyPlaceholder: 'xai-…',
      keyUrl: 'https://console.x.ai',
      keyHost: 'console.x.ai',
      keyStorage: 'repolensXaiKey',
      modelStorage: 'repolensModelXai',
      /** Optional host permission, requested in Settings; without it the browser blocks the API. */
      optionalOrigin: 'https://api.x.ai/*',
    },
    ollama: {
      id: 'ollama',
      label: 'Local (Ollama)',
      short: 'Local',
      apiBase: 'http://localhost:11434',
      defaultModel: 'llama3.2',
      keyPlaceholder: 'http://localhost:11434',
      keyUrl: 'https://ollama.com/download',
      keyHost: 'ollama.com',
      /** For a local provider the "key" slot holds the server address. */
      keyStorage: 'repolensOllamaUrl',
      modelStorage: 'repolensModelOllama',
      local: true,
    },
  },
  DEFAULT_PROVIDER: 'anthropic',

  /** chrome.storage.local keys. Secrets live in local (never sync) storage. */
  STORAGE: {
    PROVIDER: 'repolensProvider',
    GITHUB_TOKEN: 'repolensGithubToken',
    /** GitHub Enterprise Server: hostname (e.g. github.acme.com) and its own token */
    GHE_HOST: 'repolensGheHost',
    GHE_TOKEN: 'repolensGheToken',
    PREFETCH: 'repolensPrefetch',
    PIN_PROMPT_DISMISSED: 'repolensPinPromptDismissed',
    INSTALLED_AT: 'repolensInstalledAt',
    ANSWER_COUNT: 'repolensAnswerCount',
    /** { version, url, name, checkedAt } from the latest GitHub release */
    LATEST_RELEASE: 'repolensLatestRelease',
    /** { from, to, seen } set when the extension updates */
    WHATS_NEW: 'repolensWhatsNew',
    /** { all: boolean, repos: ['org/repo', …] } — where the on-page lens is hidden */
    LENS_HIDDEN: 'repolensLensHidden',
    /** { rated: true } or { remindAt: epoch ms } */
    RATE_PROMPT: 'repolensRatePrompt',
    /** { credentialId, enabledAt } while the Touch ID / Windows Hello key lock is on */
    KEY_LOCK: 'repolensKeyLock',
    /** 'repo' (default): one conversation per repo; 'page': one per page */
    HISTORY_SCOPE: 'repolensHistoryScope',
    /** { on: boolean, providers: [providerId, …] } for comparing answers in the panel */
    COMPARE: 'repolensCompare',
    /** true once the user dismissed the "protect your keys" suggestion */
    LOCK_NUDGE_DISMISSED: 'repolensLockNudgeDismissed',
    /** true once the Settings tour was finished or skipped */
    SETTINGS_TOUR_DONE: 'repolensSettingsTourDone',
    /** 'auto' (browser language) or a code from ANSWER_LANGUAGES */
    ANSWER_LANGUAGE: 'repolensAnswerLanguage',
    /** { month: 'YYYY-MM', answers, usd, priced, providers: { id: { answers, usd, input, output } } } */
    USAGE: 'repolensUsage',
  },

  /** Languages offered for answers: [code, name in that language]. */
  ANSWER_LANGUAGES: [
    ['en', 'English'],
    ['ar', 'العربية'],
    ['bn', 'বাংলা'],
    ['de', 'Deutsch'],
    ['es', 'Español'],
    ['fr', 'Français'],
    ['hi', 'हिन्दी'],
    ['id', 'Bahasa Indonesia'],
    ['it', 'Italiano'],
    ['ja', '日本語'],
    ['ko', '한국어'],
    ['ml', 'മലയാളം'],
    ['nl', 'Nederlands'],
    ['pl', 'Polski'],
    ['pt-BR', 'Português (Brasil)'],
    ['ru', 'Русский'],
    ['ta', 'தமிழ்'],
    ['te', 'తెలుగు'],
    ['tr', 'Türkçe'],
    ['uk', 'Українська'],
    ['vi', 'Tiếng Việt'],
    ['zh-CN', '简体中文'],
    ['zh-TW', '繁體中文'],
  ],

  /** Appended to answers added as a GitHub comment; the user can delete it. */
  COMMENT_FOOTER: '\n\n<sub>Answered with [RepoLens](https://repolensio.vercel.app)</sub>',

  /** When the popup asks for a store rating. */
  RATE: {
    MIN_ANSWERS: 10,
    MIN_DAYS: 3,
    REMIND_DAYS: 14,
  },

  /**
   * "More from the developer" in the popup. Bundled (never fetched remotely)
   * so store reviewers see exactly what ships.
   */
  MORE_APPS: [
    {
      name: 'TouchLock',
      desc: 'Lock your browser with Touch ID, Windows Hello, or a PIN',
      url: 'https://touchlock.vercel.app',
      icon: 'icons/apps/touchlock.png',
    },
    {
      name: 'SpendTrak',
      desc: 'Privacy-first expense tracker that syncs with Google Drive',
      url: 'https://spendtrak.vercel.app',
      icon: 'icons/apps/spendtrak.png',
    },
    {
      name: 'Bing it',
      desc: 'Smart auto-searcher with human-like typing',
      url: 'https://bingit.vercel.app',
      icon: 'icons/apps/bingit.png',
    },
    {
      name: 'AutoPrompt for Copilot',
      desc: 'Batch prompts for Copilot, with 5,700+ built in',
      url: 'https://auto-prompt-for-copilot.vercel.app',
      icon: 'icons/apps/autoprompt.png',
    },
  ],

  /** Message types exchanged between content script, panel, and service worker */
  MSG: {
    PAGE_INFO: 'REPOLENS_PAGE_INFO',
    OPEN_PANEL: 'REPOLENS_OPEN_PANEL',
    GET_PAGE_INFO: 'REPOLENS_GET_PAGE_INFO',
    ASK: 'REPOLENS_ASK',
    ASK_CHUNK: 'REPOLENS_ASK_CHUNK',
    /** The answer so far while it streams (whole text, not a delta) */
    ASK_PARTIAL: 'REPOLENS_ASK_PARTIAL',
    ASK_PROGRESS: 'REPOLENS_ASK_PROGRESS',
    ASK_DONE: 'REPOLENS_ASK_DONE',
    ASK_ERROR: 'REPOLENS_ASK_ERROR',
    /** Sent once every provider in an ask has answered or failed */
    ASK_FINISHED: 'REPOLENS_ASK_FINISHED',
    /** Firefox in-page drawer: content script ↔ popup / background */
    DRAWER_TOGGLE: 'REPOLENS_DRAWER_TOGGLE',
    DRAWER_STATE: 'REPOLENS_DRAWER_STATE',
    GET_TAB_ID: 'REPOLENS_GET_TAB_ID',
    /** From the drawer's panel, which can't reach tabs or the options page itself */
    OPEN_OPTIONS: 'REPOLENS_OPEN_OPTIONS',
    LIST_MODELS: 'REPOLENS_LIST_MODELS',
    SCRAPE_PAGE: 'REPOLENS_SCRAPE_PAGE',
    PREFETCH_DONE: 'REPOLENS_PREFETCH_DONE',
    PANEL_HELLO: 'REPOLENS_PANEL_HELLO',
    PANEL_CLOSE: 'REPOLENS_PANEL_CLOSE',
    PANEL_STATE: 'REPOLENS_PANEL_STATE',
    PANEL_OPENED: 'REPOLENS_PANEL_OPENED',
    CLOSE_PANEL: 'REPOLENS_CLOSE_PANEL',
    /** Selected code: content script → background (stored per tab until the panel takes it) */
    ASK_SELECTION: 'REPOLENS_ASK_SELECTION',
    /** Background → panels: a selection is waiting for this tab */
    SELECTION_READY: 'REPOLENS_SELECTION_READY',
    /** Panel → background: hand over (and clear) this tab's waiting selection */
    TAKE_SELECTION: 'REPOLENS_TAKE_SELECTION',
    /** Background → content script: send the current selection (keyboard shortcut) */
    SELECTION_REQUEST: 'REPOLENS_SELECTION_REQUEST',
    /** Panel → background → content script: put an answer in the page's comment box */
    INSERT_COMMENT: 'REPOLENS_INSERT_COMMENT',
  },

  PAGE_TYPES: {
    REPO: 'repo',
    PR: 'pr',
    FILE: 'file',
    COMMIT: 'commit',
    UNKNOWN: 'unknown',
  },

  MODES: {
    INSTANT: 'instant',
    DEEP: 'deep',
  },
};

// Expose for content scripts and service worker (non-module contexts)
if (typeof globalThis !== 'undefined') {
  globalThis.REPOLENS = REPOLENS;
}
