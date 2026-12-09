/**
 * RepoLens preferences page — AI provider + credentials, model, background behavior.
 */
(function () {
  const { STORAGE, PROVIDERS, DEFAULT_PROVIDER, SITE_URL } = globalThis.REPOLENS;
  const GitHub = globalThis.RepoLensGitHub;
  const Providers = globalThis.RepoLensProviders;

  const pickerEl = document.getElementById('provider-picker');
  const keyInput = document.getElementById('api-key');
  const keyLabel = document.getElementById('api-key-label');
  const keyLink = document.getElementById('api-key-link');
  const tokenInput = document.getElementById('github-token');
  const modelSelect = document.getElementById('model-select');
  const modelHint = document.getElementById('model-hint');
  const customWrap = document.getElementById('custom-wrap');
  const customInput = document.getElementById('custom-model');
  const prefetchToggle = document.getElementById('prefetch-toggle');
  const toastEl = document.getElementById('toast');

  const CUSTOM_VALUE = '__custom__';

  /** Per-provider values, so switching providers keeps each key and model. */
  const drafts = { keys: {}, models: {} };
  /** Last values written to storage, to save (and re-check) only what changed. */
  const saved = {};
  let providerId = DEFAULT_PROVIDER;
  let checkSeq = 0;

  document.getElementById('version').textContent = `v${chrome.runtime.getManifest().version}`;

  const provider = () => PROVIDERS[providerId];

  // ─── Provider picker ────────────────────────────────────────────────────────
  function renderPicker() {
    pickerEl.innerHTML = '';
    for (const p of Object.values(PROVIDERS)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'provider-option' + (p.id === providerId ? ' is-active' : '');
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(p.id === providerId));
      btn.dataset.provider = p.id;

      const name = document.createElement('span');
      name.className = 'provider-name';
      name.textContent = p.label.split(' (')[0];
      const state = document.createElement('span');
      state.className = 'provider-state';
      const hasKey = Boolean(drafts.keys[p.id]);
      state.classList.toggle('has-key', hasKey);
      if (p.local) state.textContent = hasKey ? 'Set up' : 'No key needed';
      else state.textContent = hasKey ? 'Key added' : 'No key';
      btn.append(name, state);

      btn.addEventListener('click', () => {
        // permissions.request() needs this click's user gesture, so it runs before any await.
        const origin = Providers.originFor(p.id, drafts.keys[p.id]);
        if (origin) requestOrigin(p, origin);
        switchProvider(p.id);
      });
      pickerEl.appendChild(btn);
    }
    renderMultiCallout();
  }

  function renderMultiCallout() {
    const withKeys = Object.values(PROVIDERS).filter((p) => drafts.keys[p.id]);
    const callout = document.getElementById('multi-callout');
    const title = document.getElementById('multi-title');
    const text = document.getElementById('multi-text');
    callout.classList.toggle('is-ready', withKeys.length >= 2);
    if (withKeys.length >= 2) {
      const names = withKeys.map((p) => p.short);
      title.textContent = `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]} are ready to use together`;
      text.textContent = 'In the side panel, switch the AI for any question, or ask them all at once and compare their answers. The card selected here is the default.';
    } else {
      title.textContent = 'Add more than one key to use them together';
      text.textContent = 'Every key you add stays saved. In the side panel you can then switch the AI for any question, or ask several at once and compare their answers. The card selected here is the default.';
    }
  }

  function stashCurrent() {
    drafts.keys[providerId] = keyInput.value.trim();
    drafts.models[providerId] = selectedModelValue();
  }

  async function switchProvider(id) {
    if (id === providerId) return;
    if (!(await requireUnlock())) return;
    stashCurrent();
    providerId = id;
    // Picking Local means "use Ollama on this computer"; its address has a sensible default.
    if (provider().local && !drafts.keys[id]) drafts.keys[id] = provider().apiBase;
    applyProvider();
    save();
  }

  function applyProvider() {
    const p = provider();
    const local = Boolean(p.local);
    keyLabel.textContent = local ? 'Ollama address' : `${p.label.split(' (')[0]} API key`;
    keyInput.type = local ? 'text' : 'password';
    document.getElementById('api-key-reveal').classList.toggle('is-hidden', local);
    if (!local) setRevealed(document.getElementById('api-key-reveal'), false);
    document.getElementById('cloud-hint').classList.toggle('is-hidden', local);
    document.getElementById('local-hint').classList.toggle('is-hidden', !local);
    keyLink.href = p.keyUrl;
    keyLink.textContent = p.keyHost;
    keyInput.placeholder = p.keyPlaceholder;
    keyInput.value = drafts.keys[providerId] || '';
    customInput.placeholder = `e.g. ${p.defaultModel}`;
    renderPicker();
    renderModels([]);
  }

  // ─── Model list ─────────────────────────────────────────────────────────────
  function selectedModelValue() {
    const v = modelSelect.value;
    return v === CUSTOM_VALUE ? customInput.value.trim() : v;
  }

  function renderModels(models) {
    const p = provider();
    const current = drafts.models[providerId] || '';
    modelSelect.innerHTML = '';

    const def = document.createElement('option');
    def.value = '';
    def.textContent = `Default — ${p.defaultModel}`;
    modelSelect.appendChild(def);

    const known = new Set(['']);
    for (const m of models) {
      if (m.id === p.defaultModel) continue;
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label && m.label !== m.id ? `${m.label} (${m.id})` : m.id;
      modelSelect.appendChild(opt);
      known.add(m.id);
    }

    const custom = document.createElement('option');
    custom.value = CUSTOM_VALUE;
    custom.textContent = 'Custom…';
    modelSelect.appendChild(custom);

    if (current && !known.has(current)) {
      modelSelect.value = CUSTOM_VALUE;
      customInput.value = current;
    } else {
      modelSelect.value = current;
    }
    customWrap.classList.toggle('is-hidden', modelSelect.value !== CUSTOM_VALUE);
  }

  modelSelect.addEventListener('change', () => {
    customWrap.classList.toggle('is-hidden', modelSelect.value !== CUSTOM_VALUE);
    drafts.models[providerId] = selectedModelValue();
    if (modelSelect.value === CUSTOM_VALUE) customInput.focus();
    else save();
  });
  customInput.addEventListener('input', () => {
    drafts.models[providerId] = selectedModelValue();
    scheduleSave();
  });
  keyInput.addEventListener('input', () => {
    drafts.keys[providerId] = keyInput.value.trim();
    scheduleSave();
  });
  tokenInput.addEventListener('input', () => scheduleSave());
  prefetchToggle.addEventListener('change', () => save());

  // ─── Status checks ──────────────────────────────────────────────────────────
  function setCheck(key, state, value) {
    const li = document.querySelector(`.check[data-key="${key}"]`);
    if (!li) return;
    li.querySelector('.dot').className = `dot is-${state}`;
    li.querySelector('.check-value').textContent = value;
  }

  // ─── Providers behind an optional host permission (xAI Grok) ────────────────
  const grantBtn = document.getElementById('ai-grant');

  const originOf = (p) => Providers.originFor(p.id, p.id === providerId ? keyInput.value : drafts.keys[p.id]);

  function hasOrigin(p) {
    const origin = originOf(p);
    return origin ? chrome.permissions.contains({ origins: [origin] }).catch(() => false) : Promise.resolve(true);
  }

  function requestOrigin(p, origin = originOf(p)) {
    return chrome.permissions.request({ origins: [origin] })
      .catch(() => false)
      .then((granted) => {
        if (providerId === p.id) checkAi();
        return granted;
      });
  }

  grantBtn.addEventListener('click', () => requestOrigin(provider()));

  async function checkAi() {
    const seq = ++checkSeq;
    const id = providerId;
    const apiKey = keyInput.value.trim();
    const p = provider();
    const granted = await hasOrigin(p);
    if (seq !== checkSeq) return;
    grantBtn.classList.toggle('is-hidden', granted);
    if (!granted) {
      const host = new URL(p.local ? Providers.ollamaBase(apiKey) : p.apiBase).host;
      grantBtn.textContent = `Allow access to ${host}`;
      setCheck('ai', 'bad', `RepoLens needs your permission to reach ${host} for ${p.local ? 'Ollama' : p.short}.`);
      modelHint.textContent = 'Allow access, then the models your key can use load here.';
      renderModels([]);
      return;
    }
    if (!apiKey) {
      setCheck('ai', 'bad', p.local ? 'Enter the address Ollama runs on, usually http://localhost:11434' : 'Required — paste a key to start asking');
      modelHint.textContent = 'Add an API key to load the models available to you.';
      renderModels([]);
      return;
    }
    setCheck('ai', 'pending', 'Checking…');
    try {
      const models = await Providers.listModels(id, apiKey);
      if (seq !== checkSeq) return;
      if (p.local && !models.length) {
        setCheck('ai', 'warn', 'Connected to Ollama, but no models yet. Run "ollama pull llama3.2", then reload this page.');
      } else {
        setCheck('ai', 'ok', p.local ? `Connected to Ollama — ${models.length} models installed` : `Valid — ${models.length} models available`);
      }
      modelHint.textContent = 'Used for both Instant and Deep answers.';
      renderModels(models);
    } catch (err) {
      if (seq !== checkSeq) return;
      setCheck('ai', 'bad', err.status === 401 ? 'Invalid key' : err.message.slice(0, p.local ? 220 : 90));
      if (p.local && /blocked RepoLens/.test(err.message)) document.getElementById('local-help').open = true;
      renderModels([]);
    }
  }

  async function checkGitHub() {
    const token = tokenInput.value.trim();
    if (!token) {
      setCheck('github', 'warn', 'No token yet. Public repos work fine; add one for private repos.');
      return;
    }
    setCheck('github', 'pending', 'Checking…');
    try {
      const viewer = await GitHub.getViewer(token);
      setCheck('github', 'ok', `Connected as @${viewer.login}`);
    } catch (err) {
      setCheck('github', 'bad', err.status === 401 ? 'Invalid or expired token' : err.message.slice(0, 80));
    }
  }

  // ─── GitHub Enterprise ──────────────────────────────────────────────────────
  const gheHostInput = document.getElementById('ghe-host');
  const gheTokenInput = document.getElementById('ghe-token');
  const gheConnectBtn = document.getElementById('ghe-connect');
  const gheRemoveBtn = document.getElementById('ghe-remove');
  /** The Enterprise host currently saved (and granted), or '' */
  let gheHost = '';

  /** "https://github.acme.com/foo" → "github.acme.com" (keeps a port); '' if invalid. */
  function normalizeHost(value) {
    const v = String(value || '').trim();
    if (!v) return '';
    try {
      return new URL(v.includes('://') ? v : `https://${v}`).host.toLowerCase();
    } catch {
      return '';
    }
  }

  function renderGhe() {
    const connected = Boolean(gheHost);
    gheConnectBtn.textContent = connected ? 'Update' : 'Connect';
    gheConnectBtn.classList.toggle('is-connected', connected);
    gheRemoveBtn.classList.toggle('is-hidden', !connected);
    document.querySelector('.check[data-key="ghe"]').classList.toggle('is-hidden', !connected && !gheHostInput.value.trim());
  }

  async function checkGhe() {
    renderGhe();
    if (!gheHost) return;
    const granted = await chrome.permissions.contains({ origins: [`https://${gheHost}/*`] }).catch(() => false);
    if (!granted) {
      setCheck('ghe', 'bad', `No access to ${gheHost}. Press Connect to allow it.`);
      return;
    }
    const token = gheTokenInput.value.trim();
    if (!token) {
      setCheck('ghe', 'warn', `Connected to ${gheHost} without a token: public repos only.`);
      return;
    }
    setCheck('ghe', 'pending', 'Checking…');
    try {
      const viewer = await GitHub.forHost(gheHost).getViewer(token);
      setCheck('ghe', 'ok', `Connected to ${gheHost} as @${viewer.login}`);
    } catch (err) {
      setCheck('ghe', 'bad', err.status === 401 ? `Invalid or expired token for ${gheHost}` : `Couldn't reach ${gheHost}: ${String(err.message).slice(0, 60)}`);
    }
  }

  // permissions.request() needs the click's user gesture, so it runs first.
  gheConnectBtn.addEventListener('click', () => {
    const host = normalizeHost(gheHostInput.value);
    if (!host) {
      setCheck('ghe', 'bad', 'Enter your GitHub Enterprise address, like github.yourcompany.com.');
      document.querySelector('.check[data-key="ghe"]').classList.remove('is-hidden');
      return;
    }
    if (host === 'github.com') {
      setCheck('ghe', 'warn', 'github.com works already. This is only for GitHub Enterprise Server.');
      document.querySelector('.check[data-key="ghe"]').classList.remove('is-hidden');
      return;
    }
    chrome.permissions.request({ origins: [`https://${host}/*`] }).then(async (granted) => {
      if (!granted) {
        setCheck('ghe', 'bad', `Access to ${host} wasn't allowed.`);
        document.querySelector('.check[data-key="ghe"]').classList.remove('is-hidden');
        return;
      }
      if (gheHost && gheHost !== host) chrome.permissions.remove({ origins: [`https://${gheHost}/*`] }).catch(() => {});
      gheHost = host;
      gheHostInput.value = host;
      await chrome.storage.local.set({ [STORAGE.GHE_HOST]: host, [STORAGE.GHE_TOKEN]: gheTokenInput.value.trim() });
      saved[STORAGE.GHE_TOKEN] = gheTokenInput.value.trim();
      toast('Saved');
      checkGhe();
    });
  });

  gheRemoveBtn.addEventListener('click', async () => {
    if (!(await requireUnlock())) return;
    const host = gheHost;
    gheHost = '';
    gheHostInput.value = '';
    gheTokenInput.value = '';
    await chrome.storage.local.remove([STORAGE.GHE_HOST, STORAGE.GHE_TOKEN]);
    saved[STORAGE.GHE_TOKEN] = '';
    if (host) chrome.permissions.remove({ origins: [`https://${host}/*`] }).catch(() => {});
    toast('Removed');
    renderGhe();
  });

  gheHostInput.addEventListener('input', renderGhe);
  gheTokenInput.addEventListener('input', () => { if (gheHost) scheduleSave(); });

  function runChecks() {
    return Promise.all([checkAi(), checkGitHub(), checkGhe()]);
  }

  // ─── Load / auto-save ───────────────────────────────────────────────────────
  function currentValues() {
    const values = {
      [STORAGE.PROVIDER]: providerId,
      [STORAGE.GITHUB_TOKEN]: tokenInput.value.trim(),
      [STORAGE.PREFETCH]: prefetchToggle.checked,
      [STORAGE.GHE_TOKEN]: gheTokenInput.value.trim(),
    };
    for (const p of Object.values(PROVIDERS)) {
      values[p.keyStorage] = drafts.keys[p.id] || '';
      values[p.modelStorage] = drafts.models[p.id] || '';
    }
    return values;
  }

  async function loadPrefs() {
    const keys = [STORAGE.PROVIDER, STORAGE.GITHUB_TOKEN, STORAGE.PREFETCH, STORAGE.GHE_HOST, STORAGE.GHE_TOKEN];
    for (const p of Object.values(PROVIDERS)) keys.push(p.keyStorage, p.modelStorage);
    const s = await chrome.storage.local.get(keys);

    for (const p of Object.values(PROVIDERS)) {
      drafts.keys[p.id] = s[p.keyStorage] || '';
      drafts.models[p.id] = typeof s[p.modelStorage] === 'string' ? s[p.modelStorage] : '';
    }
    providerId = PROVIDERS[s[STORAGE.PROVIDER]] ? s[STORAGE.PROVIDER] : DEFAULT_PROVIDER;
    tokenInput.value = s[STORAGE.GITHUB_TOKEN] || '';
    prefetchToggle.checked = s[STORAGE.PREFETCH] !== false;
    gheHost = s[STORAGE.GHE_HOST] || '';
    gheHostInput.value = gheHost;
    gheTokenInput.value = s[STORAGE.GHE_TOKEN] || '';
    Object.assign(saved, currentValues());
  }

  let toastTimer = 0;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 1600);
  }

  let saveTimer = 0;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 600);
  }

  async function save() {
    clearTimeout(saveTimer);
    stashCurrent();
    const values = currentValues();
    const changed = Object.keys(values).filter((k) => values[k] !== saved[k]);
    if (!changed.length) return;
    Object.assign(saved, values);
    await chrome.storage.local.set(values);
    toast('Saved');
    renderPicker();
    renderLockNudge();
    if (changed.includes(STORAGE.PROVIDER) || changed.includes(provider().keyStorage)) checkAi();
    if (changed.includes(STORAGE.GITHUB_TOKEN)) checkGitHub();
    if (changed.includes(STORAGE.GHE_TOKEN)) checkGhe();
  }

  window.addEventListener('pagehide', () => save());

  const revealButtons = document.querySelectorAll('.reveal-btn');

  function setRevealed(btn, show) {
    // The Local "key" is a server address, not a secret.
    const plain = btn.dataset.target === 'api-key' && provider().local;
    document.getElementById(btn.dataset.target).type = show || plain ? 'text' : 'password';
    btn.textContent = show ? 'Hide' : 'Show';
  }

  revealButtons.forEach((btn) => {
    btn.addEventListener('click', async () => {
      const show = document.getElementById(btn.dataset.target).type === 'password';
      if (show && !(await requireUnlock())) return;
      setRevealed(btn, show);
    });
  });

  // ─── Touch ID / Windows Hello key lock ──────────────────────────────────────
  const KeyLock = globalThis.RepoLensKeyLock;
  const RELOCK_AFTER_MS = 5 * 60 * 1000;
  const lockToggle = document.getElementById('key-lock-toggle');
  const lockMsg = document.getElementById('key-lock-msg');
  const lockReset = document.getElementById('key-lock-reset');
  const lockBar = document.getElementById('lock-bar');
  const lockBarText = document.getElementById('lock-bar-text');
  const lockBarBtn = document.getElementById('lock-bar-btn');
  const secretInputs = [keyInput, tokenInput, gheTokenInput];

  let lockCredential = null;
  let unlocked = false;
  let relockTimer = 0;
  let verifying = null;

  const isLocked = () => Boolean(lockCredential) && !unlocked;

  document.querySelectorAll('.auth-name').forEach((el) => { el.textContent = KeyLock.authName(); });
  // Firefox registers the lock under the site domain, so its system prompt names that domain.
  document.querySelectorAll('.firefox-only').forEach((el) => el.classList.toggle('is-hidden', globalThis.REPOLENS.STORE !== 'firefox'));

  function showLockMsg(text, ok = false) {
    lockMsg.textContent = text;
    lockMsg.classList.toggle('is-ok', ok);
    lockMsg.classList.toggle('is-hidden', !text);
  }

  function applyLockUi() {
    const locked = isLocked();
    for (const input of secretInputs) {
      input.readOnly = locked;
      input.classList.toggle('is-locked', locked);
    }
    if (locked) revealButtons.forEach((btn) => setRevealed(btn, false));

    lockBar.classList.toggle('is-hidden', !lockCredential);
    lockBar.classList.toggle('is-unlocked', !locked);
    lockBarText.textContent = locked
      ? `Keys are locked with ${KeyLock.authName()}.`
      : 'Keys unlocked. They lock again after 5 minutes without activity.';
    lockBarBtn.textContent = locked ? 'Unlock' : 'Lock now';
    lockToggle.checked = Boolean(lockCredential);
    lockReset.classList.toggle('is-hidden', !lockCredential);
    renderLockNudge();
  }

  // Suggest the lock once a key is saved, if this device supports it.
  const nudge = document.getElementById('lock-nudge');
  const nudgeText = document.getElementById('lock-nudge-text');
  const nudgeOn = document.getElementById('lock-nudge-on');
  let nudgeDismissed = true;
  let lockAvailable = false;

  function hasSavedSecret() {
    return Object.values(PROVIDERS).some((p) => !p.local && saved[p.keyStorage])
      || Boolean(saved[STORAGE.GITHUB_TOKEN]) || Boolean(saved[STORAGE.GHE_TOKEN]);
  }

  function renderLockNudge() {
    nudge.classList.toggle('is-hidden', nudgeDismissed || !lockAvailable || Boolean(lockCredential) || !hasSavedSecret());
  }

  async function turnLockOn(onWaiting) {
    if (!(await KeyLock.isAvailable())) {
      const err = new Error('unavailable');
      err.friendly = KeyLock.unavailableReason() || `${KeyLock.authName()} isn't available on this device. RepoLens needs a built-in fingerprint, face, or PIN sign-in (Touch ID or Windows Hello).`;
      throw err;
    }
    if (onWaiting) onWaiting();
    lockCredential = await KeyLock.enable();
    unlocked = true;
    touchActivity();
  }

  nudgeOn.addEventListener('click', async () => {
    nudgeOn.disabled = true;
    try {
      await turnLockOn(() => { nudgeText.textContent = `Waiting for ${KeyLock.authName()}…`; });
      showLockMsg(`Lock is on. Keys now need ${KeyLock.authName()} to view or change.`, true);
      toast('Key lock is on');
    } catch (err) {
      nudgeText.textContent = err.friendly || KeyLock.friendlyError(err);
    } finally {
      nudgeOn.disabled = false;
      applyLockUi();
    }
  });

  document.getElementById('lock-nudge-later').addEventListener('click', () => {
    nudgeDismissed = true;
    renderLockNudge();
    chrome.storage.local.set({ [STORAGE.LOCK_NUDGE_DISMISSED]: true });
  });

  function relock() {
    clearTimeout(relockTimer);
    unlocked = false;
    applyLockUi();
  }

  function touchActivity() {
    if (!unlocked || !lockCredential) return;
    clearTimeout(relockTimer);
    relockTimer = setTimeout(relock, RELOCK_AFTER_MS);
  }

  ['pointerdown', 'keydown', 'input'].forEach((type) => document.addEventListener(type, touchActivity, true));

  /** Resolves true when the lock is off, already unlocked, or the user verifies. */
  async function requireUnlock({ fresh = false } = {}) {
    if (!lockCredential || (unlocked && !fresh)) return true;
    if (verifying) return verifying;
    verifying = (async () => {
      try {
        await KeyLock.verify(lockCredential);
        unlocked = true;
        showLockMsg('');
        touchActivity();
        return true;
      } catch (err) {
        showLockMsg(KeyLock.friendlyError(err));
        return false;
      } finally {
        verifying = null;
        applyLockUi();
      }
    })();
    return verifying;
  }

  lockBarBtn.addEventListener('click', () => (isLocked() ? requireUnlock() : relock()));

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes[STORAGE.KEY_LOCK]) return;
    const next = changes[STORAGE.KEY_LOCK].newValue?.credentialId || null;
    if (next === lockCredential) return;
    lockCredential = next;
    unlocked = false;
    applyLockUi();
  });

  // Locked inputs are read-only; trying to edit one asks to unlock first.
  for (const input of secretInputs) {
    const unlockThenFocus = async () => {
      if (isLocked() && (await requireUnlock())) input.focus();
    };
    input.addEventListener('click', unlockThenFocus);
    input.addEventListener('keydown', (e) => {
      if (!isLocked() || e.key === 'Tab' || e.key === 'Shift' || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      unlockThenFocus();
    });
    input.addEventListener('paste', (e) => {
      if (!isLocked()) return;
      e.preventDefault();
      unlockThenFocus();
    });
  }

  lockToggle.addEventListener('change', async () => {
    const wantOn = lockToggle.checked;
    lockToggle.checked = Boolean(lockCredential);
    lockToggle.disabled = true;
    try {
      if (wantOn) {
        await turnLockOn(() => showLockMsg(`Waiting for ${KeyLock.authName()}…`, true));
        showLockMsg(`Lock is on. Keys now need ${KeyLock.authName()} to view or change.`, true);
      } else {
        if (!(await requireUnlock({ fresh: true }))) return;
        await KeyLock.disable();
        lockCredential = null;
        unlocked = false;
        clearTimeout(relockTimer);
        showLockMsg('Lock is off.', true);
      }
    } catch (err) {
      showLockMsg(err.friendly || KeyLock.friendlyError(err));
    } finally {
      lockToggle.disabled = false;
      applyLockUi();
    }
  });

  // Recovery when the OS credential is gone (e.g. Windows Hello was reset):
  // anyone can clear the keys, but nobody can read them without verifying.
  lockReset.addEventListener('click', async () => {
    const ok = window.confirm('Remove all saved API keys and the GitHub token, and turn the lock off? You will need to paste your keys again.');
    if (!ok) return;
    const remove = [STORAGE.KEY_LOCK, STORAGE.GITHUB_TOKEN, STORAGE.GHE_TOKEN, ...Object.values(PROVIDERS).map((p) => p.keyStorage)];
    await chrome.storage.local.remove(remove);
    lockCredential = null;
    unlocked = false;
    await loadPrefs();
    applyProvider();
    applyLockUi();
    showLockMsg('Keys removed and lock turned off.', true);
    runChecks();
  });

  // ─── Answer language ────────────────────────────────────────────────────────
  const languageSelect = document.getElementById('answer-language');
  const browserLanguage = (() => {
    const code = chrome.i18n?.getUILanguage?.() || navigator.language || 'en';
    try {
      return new Intl.DisplayNames([code], { type: 'language' }).of(code) || code;
    } catch {
      return code;
    }
  })();
  languageSelect.append(new Option(`Browser language (${browserLanguage})`, 'auto'));
  for (const [code, name] of globalThis.REPOLENS.ANSWER_LANGUAGES) languageSelect.append(new Option(name, code));

  chrome.storage.local.get(STORAGE.ANSWER_LANGUAGE).then((s) => {
    const value = s[STORAGE.ANSWER_LANGUAGE] || 'auto';
    languageSelect.value = [...languageSelect.options].some((o) => o.value === value) ? value : 'auto';
  });

  languageSelect.addEventListener('change', async () => {
    await chrome.storage.local.set({ [STORAGE.ANSWER_LANGUAGE]: languageSelect.value });
    toast('Saved');
  });

  // Shows the shortcut the user actually set, where the browser allows reading it.
  chrome.commands?.getAll?.().then((commands) => {
    const cmd = commands.find((c) => c.name === 'ask-selection');
    const kbd = document.getElementById('selection-shortcut');
    if (cmd && kbd) kbd.textContent = cmd.shortcut || 'not set';
  }).catch(() => {});

  // ─── Usage this month ───────────────────────────────────────────────────────
  const usageTotal = document.getElementById('usage-total');
  const usageList = document.getElementById('usage-list');
  const usageReset = document.getElementById('usage-reset');
  const checked = new Date(`${globalThis.RepoLensPricing.CHECKED}T12:00:00`)
    .toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  document.getElementById('usage-note').textContent =
    `An estimate from list prices checked ${checked}. Free-tier keys (like a free Gemini key) aren't charged, and your provider's bill is the real number.`;

  const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const dollars = (usd) => (usd > 0 && usd < 0.01 ? 'under $0.01' : `$${usd.toFixed(2)}`);

  function renderUsage(u) {
    const current = u && u.month === monthKey() && u.answers > 0;
    usageReset.classList.toggle('is-hidden', !current);
    if (!current) {
      usageTotal.textContent = 'No answers yet this month.';
      usageList.replaceChildren();
      return;
    }
    const unpriced = u.answers - (u.priced || 0);
    usageTotal.textContent = `About ${dollars(u.usd || 0)} across ${u.answers} ${u.answers === 1 ? 'answer' : 'answers'}`
      + (unpriced > 0 ? ` (${unpriced} with no price: local or unlisted models)` : '');
    usageList.replaceChildren(...Object.entries(u.providers || {}).map(([id, v]) => {
      const p = PROVIDERS[id];
      const li = document.createElement('li');
      const name = document.createElement('strong');
      name.textContent = p?.short || id;
      const cost = p?.local ? 'free' : v.priced ? `about ${dollars(v.usd || 0)}` : 'no price listed';
      li.append(name, ` ${v.answers} ${v.answers === 1 ? 'answer' : 'answers'} · ${cost}`);
      return li;
    }));
  }

  chrome.storage.local.get(STORAGE.USAGE).then((s) => renderUsage(s[STORAGE.USAGE]));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE.USAGE]) renderUsage(changes[STORAGE.USAGE].newValue);
  });
  usageReset.addEventListener('click', async () => {
    await chrome.storage.local.remove(STORAGE.USAGE);
    renderUsage(null);
    toast('Reset');
  });

  // ─── Conversation history scope ─────────────────────────────────────────────
  const scopeToggle = document.getElementById('history-scope-toggle');
  const scopeHint = document.getElementById('history-scope-hint');

  function renderScopeHint() {
    scopeHint.textContent = scopeToggle.checked
      ? 'Questions on any page of a repo (home, folders, files, PRs) share one history. Each repo keeps its own.'
      : 'Each page (a PR, a file, a folder) keeps its own history.';
  }

  chrome.storage.local.get(STORAGE.HISTORY_SCOPE).then((s) => {
    scopeToggle.checked = s[STORAGE.HISTORY_SCOPE] !== 'page';
    renderScopeHint();
  });

  scopeToggle.addEventListener('change', async () => {
    renderScopeHint();
    await chrome.storage.local.set({ [STORAGE.HISTORY_SCOPE]: scopeToggle.checked ? 'repo' : 'page' });
    toast('Saved');
  });

  // ─── On-page lens ───────────────────────────────────────────────────────────
  const Lens = globalThis.RepoLensLens;
  const lensToggle = document.getElementById('lens-toggle');
  const lensRepos = document.getElementById('lens-repos');
  const lensReposRow = document.getElementById('lens-repos-row');
  const lensReposHint = document.getElementById('lens-repos-hint');

  async function renderLens() {
    const { all, repos } = await Lens.get();
    lensToggle.checked = !all;
    lensReposRow.classList.toggle('is-hidden', !repos.length);
    lensReposHint.textContent = all
      ? 'Kept for when you turn the lens back on.'
      : 'Hidden from the toolbar popup. Show it again here.';
    lensRepos.replaceChildren(...repos.map((repo) => {
      const li = document.createElement('li');
      const name = document.createElement('code');
      name.textContent = repo;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'repo-show-btn';
      btn.textContent = 'Show';
      btn.setAttribute('aria-label', `Show the lens on ${repo}`);
      btn.addEventListener('click', () => Lens.setRepo(repo, false).then(() => toast('Saved')));
      li.append(name, btn);
      return li;
    }));
  }

  lensToggle.addEventListener('change', () => Lens.setAll(!lensToggle.checked).then(() => toast('Saved')));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE.LENS_HIDDEN]) renderLens();
  });
  renderLens();

  document.getElementById('privacy-link').href = `${SITE_URL}/privacy.html`;
  const feedbackLink = document.getElementById('feedback-link');
  const refreshFeedbackLink = () => globalThis.RepoLensSupport.feedbackUrl().then((url) => { feedbackLink.href = url; });
  chrome.storage.onChanged.addListener((_, area) => { if (area === 'local') refreshFeedbackLink(); });
  refreshFeedbackLink();

  // ─── Guided tour ────────────────────────────────────────────────────────────
  const auth = KeyLock.authName();
  const TOUR_STEPS = [
    { target: '[data-tour="provider"]', title: 'Pick your AI', text: 'Choose Claude, ChatGPT, Gemini or Grok with your own key, or Local to run a model on this computer with Ollama. The selected card is the default for new questions.' },
    { target: '[data-tour="key"]', title: 'Paste your API key', text: 'It is checked right away: a green dot means it works. The key stays in this browser and goes only to that provider.' },
    { target: '[data-tour="model"]', title: 'Choose a model', text: 'The default is a good start. Once your key works, this lists the models it can use.' },
    { target: '[data-tour="github"]', title: 'GitHub token (optional)', text: 'Public repos work without one. Add a read-only token for private repos and higher GitHub limits. Open "How to create a token" for the steps.' },
    { target: '[data-tour="ghe"]', title: 'GitHub Enterprise (optional)', text: 'If your company runs its own GitHub server, connect it here and RepoLens works there too.' },
    { target: '[data-tour="answers"]', title: 'Answer language', text: 'Get answers in your language. Code and file names stay as they are.' },
    { target: '[data-tour="usage"]', title: 'What your keys cost', text: 'An estimate of this month\u2019s spending from list prices. Your provider\u2019s bill is the real number.' },
    { target: '[data-tour="convo"]', title: 'Conversations', text: 'Keep one conversation per repo, or a separate one for each page.' },
    { target: '[data-tour="lens"]', title: 'On-page lens', text: 'The lens button on GitHub pages. Hide it if you prefer the toolbar icon or the keyboard shortcut.' },
    { target: '[data-tour="security"]', title: 'Protect your keys', text: `Turn on ${auth} so showing or changing a key needs your fingerprint or face. Changes on this page save automatically. Replay this tour from the top anytime.` },
  ];

  function startTour() {
    globalThis.RepoLensTour.start(TOUR_STEPS, {
      onEnd: () => chrome.storage.local.set({ [STORAGE.SETTINGS_TOUR_DONE]: true }),
    });
  }

  document.getElementById('tour-btn').addEventListener('click', startTour);

  (async function init() {
    await loadPrefs();
    lockCredential = await KeyLock.credentialId();
    const flags = await chrome.storage.local.get([STORAGE.LOCK_NUDGE_DISMISSED, STORAGE.SETTINGS_TOUR_DONE]);
    nudgeDismissed = Boolean(flags[STORAGE.LOCK_NUDGE_DISMISSED]);
    lockAvailable = await KeyLock.isAvailable();
    applyProvider();
    applyLockUi();
    if (!flags[STORAGE.SETTINGS_TOUR_DONE]) startTour();
    await runChecks();
  })();
})();
