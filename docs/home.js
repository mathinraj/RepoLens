// Firefox visitors get the Firefox Add-ons listing as the main button.
if (/Firefox\//.test(navigator.userAgent)) {
  const amo = 'https://addons.mozilla.org/firefox/addon/repolens-ai-answers-for-github/';
  document.querySelectorAll('[data-primary]').forEach((a) => {
    a.href = amo;
    a.textContent = a.textContent.replace('Chrome', 'Firefox');
  });
  document.querySelectorAll('[data-secondary]').forEach((a) => a.remove());
}
