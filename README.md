<div align="center">

<br>

# 🔍 RepoLens

**Your AI co-pilot for reading code on GitHub.**

*Understand any repo, pull request, file, or commit — without ever leaving the page.*

<br>

![Made for](https://img.shields.io/badge/made%20for-github.com-0969da?style=for-the-badge&logo=github)
![Powered by](https://img.shields.io/badge/AI-Claude%20%7C%20ChatGPT%20%7C%20Gemini%20%7C%20Grok-6e40c9?style=for-the-badge)
[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Install-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/repolens-%E2%80%93-ai-answers-for/khjmcbpiaknmadpolbifmjacjieeogci)
[![Firefox Add-ons](https://img.shields.io/badge/Firefox%20Add--ons-Install-FF7139?style=for-the-badge&logo=firefoxbrowser&logoColor=white)](https://addons.mozilla.org/firefox/addon/repolens-ai-answers-for-github/)
[![Microsoft Edge Add-ons](https://img.shields.io/badge/Edge%20Add--ons-Install-0078D7?style=for-the-badge&logo=microsoftedge&logoColor=white)](https://microsoftedge.microsoft.com/addons/detail/repolens-%E2%80%93-ai-answers-for/ojmbadnopajnjgpnhchlhndloikaampe)

**[Add to Chrome](https://chromewebstore.google.com/detail/repolens-%E2%80%93-ai-answers-for/khjmcbpiaknmadpolbifmjacjieeogci)** · **[Add to Firefox](https://addons.mozilla.org/firefox/addon/repolens-ai-answers-for-github/)** · **[Add to Edge](https://microsoftedge.microsoft.com/addons/detail/repolens-%E2%80%93-ai-answers-for/ojmbadnopajnjgpnhchlhndloikaampe)** · [Website](https://repolensio.vercel.app) · [Changelog](https://repolensio.vercel.app/changelog.html)

<br>

</div>

---

<div align="center">

### Ever opened a giant pull request and thought *"…what am I even looking at?"*

</div>

<br>

RepoLens quietly rides along on `github.com`. The moment you land on a repo, PR,
file, or commit, a small lens appears in the corner. Click it, and a panel slides in that
already *knows* what you're looking at — ready to summarize, explain, and dig in.

No copy-pasting into a chatbot. No context-switching. No "let me just read all 40 files first."
Just answers, streaming in, right where you're already working.

<br>

---

## 🎬 The 10-second flow

```
   You're on a PR   ──▶   Click the lens   ──▶   Pick a question   ──▶   Read the answer
   ( 40 files 😵 )        ( panel opens )        ( or type your own )      ( streams in ⚡ )
```

<br>

---

## 🧠 It reads the room

RepoLens knows the difference between a sprawling monorepo and a one-line commit — and asks
the right questions for each.

<table>
<tr>
<td width="50%" valign="top">

### 📦 On a **repo**
> *What does this repo do?*
> *What's the tech stack & architecture?*
> *Where are the main entry points?*
> *What are the key modules?*

</td>
<td width="50%" valign="top">

### 🔀 On a **pull request**
> *Summarize this PR in plain English.*
> *What's the risk of this change?*
> *Does it touch auth, payments, or schemas?*
> *Are there enough tests?*

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 📄 On a **file**
> *Explain this file's job.*
> *What depends on it?*
> *Any code-quality risks here?*
> *Who owns it?*

</td>
<td width="50%" valign="top">

### 📌 On a **commit**
> *What changed, and why?*
> *What's the scope of impact?*

</td>
</tr>
</table>

<br>

---

## ✨ Why it feels good to use

- **⚡ Answers stream live** — first words in under a second, no spinner-staring.
- **🎚️ Two gears** — *Instant* for a quick read of the page, *Enhanced* for full-repo depth (related files, PR comments, linked issues, ownership).
- **💬 Chips or free-text** — tap a suggested question or ask your own.
- **⚖️ Pick or compare AIs** — switch provider and model from the side panel, or, with two or more keys, send one question to several AIs and flip between their answers.
- **🔁 Follow-ups just work** — ask "what about the tests?" after a summary; the last few turns of the conversation go along with each question.
- **🎯 Ask about the code you select** — highlight lines in a file or diff, then press **Ask RepoLens** (or <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>); the question goes in with the file and line numbers.
- **📋 Copy or comment** — copy any answer as Markdown (or every AI's answer at once), or drop it into the pull request's comment box to review and post.
- **🌍 Answers in your language** — pick an answer language in Settings; code and file names stay as they are.
- **💸 Know what it costs** — each answer shows an estimated cost from your AI's token counts and list prices, and Settings adds up the month.
- **🏠 Local models too** — run a model on your own computer with [Ollama](https://ollama.com): no key, no cost, nothing leaves your machine.
- **🏢 GitHub Enterprise too** — add your company's GitHub Enterprise Server in Settings and RepoLens works there as well.
- **🔐 Bring your own key, no servers** — talks directly to GitHub and your chosen AI provider (Claude, ChatGPT, Gemini, or Grok) from your browser. Keys never leave your machine except to those APIs.
- **🪶 Stays out of the way** — a side panel that sits *beside* your code, not on top of it.

<br>

---

## 🚀 Get it running

1. Install RepoLens from the [Chrome Web Store](https://chromewebstore.google.com/detail/repolens-%E2%80%93-ai-answers-for/khjmcbpiaknmadpolbifmjacjieeogci), [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/repolens-%E2%80%93-ai-answers-for/ojmbadnopajnjgpnhchlhndloikaampe), or [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/repolens-ai-answers-for-github/). For development, open `chrome://extensions` (or `edge://extensions`), turn on **Developer mode**, click **Load unpacked**, and pick `RepoLens-extension/`.
2. The welcome page opens; click **Open Settings**, pick a provider, and paste its API key: [Anthropic](https://console.anthropic.com/settings/keys), [OpenAI](https://platform.openai.com/api-keys), [Google Gemini](https://aistudio.google.com/app/apikey), or [xAI Grok](https://console.x.ai) (Grok also asks to allow access to `api.x.ai`).
3. Optionally add a **GitHub token** (see below).
4. Open any [github.com](https://github.com) page and click the blue lens on the page, the toolbar icon → **Open RepoLens panel**, or press <kbd>Ctrl/Cmd</kbd>+<kbd>Shift</kbd>+<kbd>L</kbd>. Ask away 🎉

The toolbar popup also shows which AI provider and model are active, lets you hide the on-page lens on the current repo or everywhere, and has a **Settings** button.

### 🦊 Firefox

RepoLens for Firefox (140 or later) is published on [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/repolens-ai-answers-for-github/). To try a development copy, run `scripts/build-zip.sh`, then open `about:debugging` → **This Firefox** → **Load Temporary Add-on**, and pick `dist/firefox/manifest.json` (or the `-firefox.zip` from a release). Temporary add-ons are removed when Firefox restarts.

It works like the Chrome version, with these differences:
- Firefox only opens its sidebar from browser UI, so RepoLens opens as a **panel docked inside the GitHub page** instead. The on-page lens, the toolbar popup, and <kbd>Ctrl/Cmd</kbd>+<kbd>Shift</kbd>+<kbd>L</kbd> all open it; the ✕ button or <kbd>Esc</kbd> closes it. On wide windows the page moves over to make room, and the panel reopens if you reload the tab.
- If Firefox installs it without site access, the popup shows an **Allow access** button.
- The Touch ID / Windows Hello key lock needs Firefox 150 or later, and the system prompt names `repolensio.vercel.app`.

There is one codebase for all browsers: `RepoLens-extension/`. Firefox uses `manifest.firefox.json`, and `scripts/build-zip.sh` sets each build's `STORE` constant (`chrome`, `edge`, or `firefox`) that the code branches on. Keep the `version` in both manifests the same; the build stops if they differ.

To bump the version, run `python3 dev-tools/bump-version.py` (or pass it, e.g. `python3 dev-tools/bump-version.py 1.4.1`). It updates both manifests together after a confirmation prompt, and changes nothing if any file doesn't match. It leaves `docs/changelog.html`, the "New in" banner in `docs/index.html`, and the GitHub release notes alone; edit those by hand.

<br>

---

## ⚙️ Dial it in

Everything lives on the Settings page (gear icon in the panel or popup), and changes save automatically:

| Setting | Needed? | What it's for |
|---|:---:|---|
| AI provider + API key | ✅ | Anthropic Claude, OpenAI, Google Gemini, or xAI Grok; billed to your account with that provider. Keys for every provider are kept, so you can switch any time |
| GitHub token | — * | Private repos, higher API limits, code search in Deep mode, background pre-fetch |
| Model | — | Per provider. Defaults: `claude-sonnet-4-6`, `gpt-4.1`, `gemini-2.5-flash`. Lists the models your key can use |
| Pre-fetch | — | Warms GitHub context as you browse (needs a token) |
| Conversation per repo | — | On by default: every page of a repo (home, folders, files, PRs) shares one history; each repo keeps its own. Turn off for one history per page |
| On-page lens | — | Show or hide the floating lens everywhere, and un-hide repos you hid from the popup |
| GitHub Enterprise | — | Host (e.g. `github.yourcompany.com`) and a token for that server. RepoLens asks for access to that one site only, then the lens and answers work there too |
| Key lock | — | Require Touch ID / Windows Hello before keys are shown or changed, or providers switched. Guards the page only; keys aren't encrypted |

<sub>\* Without a token RepoLens works on public repos using GitHub's anonymous limit of 60 requests per hour. A Deep answer uses roughly 10–25 requests. Use a [fine-grained token](https://github.com/settings/personal-access-tokens/new) with read-only *Contents*, *Pull requests*, *Issues* and *Metadata*.</sub>

> 🔐 Keys are stored in `chrome.storage.local` (never synced) and each sent only to the service that issued it (`api.anthropic.com`, `api.openai.com`, `generativelanguage.googleapis.com`, `api.github.com`). There is no RepoLens server. See the [privacy policy](store/PRIVACY.md).

<br>

---

### 🔍 RepoLens

*What used to take 5–10 minutes of squinting at code now takes one click.*

</div>
