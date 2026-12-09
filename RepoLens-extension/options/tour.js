/**
 * Step-by-step spotlight tour for the Settings page.
 * RepoLensTour.start(steps, { onEnd }) where each step is
 * { target: CSS selector, title, text }. Steps whose target is missing or
 * hidden are skipped.
 */
(function (root) {
  let active = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function start(steps, { onEnd } = {}) {
    if (active) return;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const returnFocus = document.activeElement;

    const shade = el('div', 'tour-shade');
    const spot = el('div', 'tour-spot');
    const card = el('div', 'tour-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-labelledby', 'tour-title');
    card.setAttribute('aria-describedby', 'tour-text');
    const count = el('p', 'tour-count');
    const title = el('h3', 'tour-title');
    title.id = 'tour-title';
    const text = el('p', 'tour-text');
    text.id = 'tour-text';
    const actions = el('div', 'tour-actions');
    const skipBtn = el('button', 'tour-skip', 'Skip tour');
    const backBtn = el('button', 'tour-back', 'Back');
    const nextBtn = el('button', 'tour-next', 'Next');
    [skipBtn, backBtn, nextBtn].forEach((b) => { b.type = 'button'; });
    actions.append(skipBtn, el('span', 'tour-gap'), backBtn, nextBtn);
    card.append(count, title, text, actions);
    document.body.append(shade, spot, card);

    const visible = (step) => {
      const t = document.querySelector(step.target);
      return t && t.getClientRects().length > 0 ? t : null;
    };
    const shown = steps.filter(visible);
    let index = 0;

    function place() {
      const target = visible(shown[index]);
      if (!target) return;
      const pad = 8;
      const r = target.getBoundingClientRect();
      Object.assign(spot.style, {
        top: `${r.top - pad}px`,
        left: `${r.left - pad}px`,
        width: `${r.width + pad * 2}px`,
        height: `${r.height + pad * 2}px`,
      });
      const gap = 14;
      const cw = card.offsetWidth;
      const ch = card.offsetHeight;
      const below = r.bottom + pad + gap;
      const above = r.top - pad - gap - ch;
      let top = below + ch <= innerHeight - 12 ? below : above >= 12 ? above : innerHeight - ch - 12;
      top = Math.max(12, top);
      const left = Math.min(Math.max(12, r.left), innerWidth - cw - 12);
      card.style.top = `${top}px`;
      card.style.left = `${left}px`;
    }

    function show(i) {
      index = i;
      const step = shown[index];
      count.textContent = `${index + 1} of ${shown.length}`;
      title.textContent = step.title;
      text.textContent = step.text;
      backBtn.hidden = index === 0;
      const last = index === shown.length - 1;
      nextBtn.textContent = last ? 'Done' : 'Next';
      skipBtn.hidden = last;
      visible(step).scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
      place();
      nextBtn.focus({ preventScroll: true });
    }

    function end() {
      removeEventListener('scroll', place, true);
      removeEventListener('resize', place);
      document.removeEventListener('keydown', onKey, true);
      shade.remove();
      spot.remove();
      card.remove();
      active = null;
      if (returnFocus && returnFocus.focus) returnFocus.focus({ preventScroll: true });
      if (onEnd) onEnd();
    }

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); end(); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); nextBtn.click(); return; }
      if (e.key === 'ArrowLeft' && index > 0) { e.preventDefault(); show(index - 1); return; }
      if (e.key === 'Tab') {
        const buttons = [skipBtn, backBtn, nextBtn].filter((b) => !b.hidden);
        const at = buttons.indexOf(document.activeElement);
        e.preventDefault();
        const next = e.shiftKey ? (at <= 0 ? buttons.length - 1 : at - 1) : (at + 1) % buttons.length;
        buttons[next].focus();
      }
    }

    nextBtn.addEventListener('click', () => (index === shown.length - 1 ? end() : show(index + 1)));
    backBtn.addEventListener('click', () => show(index - 1));
    skipBtn.addEventListener('click', end);
    addEventListener('scroll', place, true);
    addEventListener('resize', place);
    document.addEventListener('keydown', onKey, true);

    active = { end };
    if (!shown.length) { end(); return; }
    show(0);
  }

  root.RepoLensTour = { start, isActive: () => Boolean(active) };
})(globalThis);
