/* Presentation only. The existing script.js remains responsible for loading v8 and inference. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const input = $('question'), ask = $('ask-button'), answer = $('answer'), status = $('status');
  const search = $('topic-search'), count = $('topic-count'), reset = $('reset-filters');
  const filters = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('.topic-card')];
  const groups = [...document.querySelectorAll('[data-group]')];
  let filter = 'all';
  const normalise = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function updateLibrary() {
    const query = normalise(search.value);
    const tokens = query ? query.split(' ') : [];
    let visible = 0;
    cards.forEach(card => {
      const text = normalise(card.dataset.search);
      const show = (filter === 'all' || card.dataset.discipline === filter) && tokens.every(token => text.includes(token));
      card.hidden = !show;
      if (show) visible++;
    });
    groups.forEach(group => {
      const matches = [...group.querySelectorAll('.topic-card')].filter(card => !card.hidden).length;
      group.hidden = matches === 0;
      group.querySelector('.science-count').textContent = matches;
    });
    filters.forEach(button => {
      const active = button.dataset.filter === filter;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    count.textContent = `${visible} ${visible === 1 ? 'topic' : 'topics'} ${filter === 'all' && !query ? 'available' : 'found'}`;
    $('no-topics').hidden = visible !== 0;
    reset.hidden = filter === 'all' && !search.value;
  }
  filters.forEach(button => button.addEventListener('click', () => { filter = button.dataset.filter; updateLibrary(); }));
  search.addEventListener('input', updateLibrary);
  reset.addEventListener('click', () => { filter = 'all'; search.value = ''; updateLibrary(); search.focus(); });
  const selected = $('selected-topic');
  document.querySelectorAll('[data-question]').forEach(button => button.addEventListener('click', () => {
    input.value = button.dataset.question;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    selected.textContent = button.dataset.topic;
    selected.hidden = false;
    input.focus({ preventScroll: true });
    $('ask').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }));
  input.addEventListener('input', () => { selected.hidden = true; });
  // Do not bind a second Enter handler: the original model controller may already handle Enter.
  const initialAnswer = 'Your answer will appear here.';
  const copy = $('copy-answer'), feedback = $('copy-feedback');
  function updateAnswer() {
    const value = answer.innerText.trim();
    const hasAnswer = !!value && value !== initialAnswer;
    answer.closest('.answer-surface').classList.toggle('has-answer', hasAnswer);
    copy.disabled = !hasAnswer || ask.disabled;
  }
  function updateStatus() {
    const wrapper = status.closest('.status-wrap');
    const message = status.textContent.toLowerCase();
    const failed = /error|failed|unable|could not|couldn't/.test(message);
    wrapper.classList.toggle('error', failed);
    wrapper.classList.toggle('ready', !failed && !ask.disabled);
    updateAnswer();
  }
  new MutationObserver(updateAnswer).observe(answer, { childList: true, subtree: true, characterData: true });
  new MutationObserver(updateStatus).observe(status, { childList: true, subtree: true, characterData: true });
  new MutationObserver(updateStatus).observe(ask, { attributes: true, attributeFilter: ['disabled'] });
  copy.addEventListener('click', async () => {
    const value = answer.innerText.trim();
    if (!value || copy.disabled) return;
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else {
        const field = document.createElement('textarea'); field.value = value; field.style.cssText = 'position:fixed;left:-9999px'; document.body.append(field); field.select();
        try { if (!document.execCommand('copy')) throw new Error('Copy unavailable'); } finally { field.remove(); }
      }
      copy.querySelector('span').textContent = 'Copied'; feedback.textContent = 'Response copied.';
    } catch (_) { copy.querySelector('span').textContent = 'Copy failed'; feedback.textContent = 'Unable to copy. Select the response and copy manually.'; }
    setTimeout(() => { copy.querySelector('span').textContent = 'Copy'; }, 2000);
  });
  updateLibrary(); updateStatus();
})();
