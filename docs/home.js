// Firefox and Edge visitors get their own store listing as the main button.
const stores = {
  Firefox: 'https://addons.mozilla.org/firefox/addon/repolens-ai-answers-for-github/',
  Edge: 'https://microsoftedge.microsoft.com/addons/detail/repolens-%E2%80%93-ai-answers-for/ojmbadnopajnjgpnhchlhndloikaampe',
};
const browser = /Firefox\//.test(navigator.userAgent) ? 'Firefox' : /Edg\//.test(navigator.userAgent) ? 'Edge' : null;
if (browser) {
  document.querySelectorAll('[data-primary]').forEach((a) => {
    a.href = stores[browser];
    a.textContent = a.textContent.replace('Chrome', browser);
  });
  if (browser === 'Firefox') document.querySelectorAll('[data-secondary]').forEach((a) => a.remove());
}
