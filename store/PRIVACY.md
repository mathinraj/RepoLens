# RepoLens Privacy Policy

_Last updated: December 3, 2026_

RepoLens is a browser extension for Chrome, Edge, and Firefox that answers questions about the GitHub page you are viewing. This policy explains what data it handles. In short: **RepoLens has no servers of its own and does not collect, sell, or share your data.** Everything runs in your browser and talks directly to GitHub and to the AI provider you choose (Anthropic, OpenAI, Google, or xAI) using credentials you provide.

## What RepoLens accesses

| Data | Why | Where it goes |
|---|---|---|
| The URL path of github.com pages you visit (e.g. `owner/repo/pull/12`) | To detect whether you are on a repo, pull request, file, or commit page and show the right suggested questions | Stays in your browser |
| Visible content of the current github.com page (PR title/description, file text, README, commit message) | Read **only when you ask a question**, to give the AI context | Sent to your selected AI provider with your question |
| Repository data from the GitHub API (README, diffs, file contents, comments, CODEOWNERS) | To give the AI accurate context for your question | Fetched from `api.github.com`, then sent to your selected AI provider with your question |
| Token counts and estimated cost of each answer, and this month's totals | To show what your keys are spending | Stored in your browser only |
| Questions you type | To answer them | Sent to your selected AI provider |
| Code you select on a GitHub page (only when you choose "Ask RepoLens" or press the shortcut) | So you can ask about those exact lines | Sent to your selected AI provider with your question |
| Your AI provider API key(s), optional GitHub token, and optional GitHub Enterprise host and token | To call those services on your behalf | Stored in your browser; each key is sent only to the service that issued it |
| Conversation history (your questions and answers, up to 30 per repository, or per page if you choose that in Settings) | So answers are still there when you come back | Stored in your browser only |
| Settings (provider, model, mode, pre-fetch toggle, where the on-page lens is hidden) | To remember your settings | Stored in your browser only |
| Key lock credential ID (only if you turn on Touch ID / Windows Hello protection) | To ask your device to verify it's you before keys are shown or changed | Stored in your browser only. Verification is done by your operating system; RepoLens never receives your fingerprint, face, or PIN |

## Where data is stored

All data RepoLens stores is kept in the extension's local storage on your device. It is **not** synced to your browser account and is never sent to the RepoLens developer.

## Third parties

RepoLens sends data only to these services, and only to do what you asked:

- **Your selected AI provider** receives your question plus the page and repository context needed to answer it, authenticated with your own API key. Only the provider you pick receives data (when you use Compare in the RepoLens panel, each provider you tick receives the same question and context). To answer follow-up questions, your last few questions and answers in the same conversation are sent along with your new question, and each one's handling of that data is governed by its own terms:
  - Anthropic (`api.anthropic.com`): <https://www.anthropic.com/legal/privacy>
  - OpenAI (`api.openai.com`): <https://openai.com/policies/privacy-policy>
  - Google Gemini API (`generativelanguage.googleapis.com`): <https://ai.google.dev/gemini-api/terms> and <https://policies.google.com/privacy>. Note that Google may use data sent with free-tier Gemini API keys to improve its products; see Google's terms.
  - xAI (`api.x.ai`), only if you add a Grok key and allow RepoLens to reach it: <https://x.ai/legal/privacy-policy>
  - Local (Ollama), only if you pick it: your question and page context go to the Ollama server at the address you enter, normally `http://localhost:11434` on your own computer. Nothing is sent to the internet.
- **Your GitHub Enterprise Server** (only if you add one in Settings): RepoLens asks your browser for access to that one site, shows the RepoLens lens there, reads its pages when you ask a question, and calls its API (`https://<your host>/api/v3`) with the token you provide. Nothing else changes: that data goes to your selected AI provider with your question, like github.com content. Removing the host in Settings gives the access back.
- **GitHub** (`api.github.com`): receives read-only API requests for the repository you are viewing, authenticated with your GitHub token if you provided one. See <https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement>.

If you enable **Pre-fetch page context** and have set a GitHub token, RepoLens requests basic context for repository pages from the GitHub API in the background as you browse github.com. This data goes only to GitHub and is not sent to any AI provider until you ask a question.

RepoLens contains no analytics, advertising, or tracking, and loads no remote code.

**Update check:** about twice a day, RepoLens asks GitHub (`api.github.com/repos/mathinraj/RepoLens/releases`) for the latest RepoLens release so it can tell you when an update or new release notes are available. The request contains no personal data and never includes your GitHub token.

## Feedback and uninstall survey

**Feedback** links (toolbar popup, Settings, welcome and What's new pages) open the feedback form at `repolensio.vercel.app/feedback.html`. When RepoLens is uninstalled, your browser opens a short survey at `repolensio.vercel.app/uninstall.html`. Both links carry these diagnostics in the URL: RepoLens version and store build, browser and version, operating system, selected AI provider and model, whether an API key and a GitHub token are set (yes/no), number of answers received, and days since install. They never include API keys, tokens, repository names, questions, or answers.

Nothing is sent unless you press **Send**. When you do, your message, those diagnostics (attached automatically), and your email address (only if you enter one) are delivered to the developer by email through [EmailJS](https://www.emailjs.com/legal/privacy-policy/). The website is hosted on Vercel, which may keep standard request logs (including page URLs) as described in [Vercel's privacy policy](https://vercel.com/legal/privacy-policy).

## Your control

- **Clear a conversation:** use the **Clear** button in the RepoLens panel.
- **Remove credentials:** delete them on the RepoLens Settings page.
- **Key lock:** optionally require Touch ID or Windows Hello before keys are shown or changed on the Settings page. It protects the page, not the stored data: keys are not encrypted.
- **Delete everything:** uninstall the extension; your browser deletes all of its stored data.
- **Revoke access:** revoke your AI key with its provider ([Anthropic](https://console.anthropic.com/settings/keys), [OpenAI](https://platform.openai.com/api-keys), [Google AI Studio](https://aistudio.google.com/app/apikey)) or the GitHub token at <https://github.com/settings/tokens>.

## Data use commitments

RepoLens does not sell user data, does not use or transfer it for purposes unrelated to answering your questions, and does not use it to determine creditworthiness or for lending.

## Changes

If this policy changes, the updated version will be published at this URL with a new "Last updated" date.

## Contact

Questions about this policy: use the [feedback form](https://repolensio.vercel.app/feedback.html).
