// Spaced-retrieval queue kept in localStorage. No network, no account; ratings never leave the browser.
(() => {
  const INTERVALS = [1, 3, 7, 21]; // days after a correct answer, by box
  const key = (domain) => `lg:review:${domain}`;
  const DAY = 86400000;
  const load = (domain) => { try { return JSON.parse(localStorage.getItem(key(domain))) || {}; } catch { return {}; } };
  const save = (domain, state) => { try { localStorage.setItem(key(domain), JSON.stringify(state)); return true; } catch { return false; } };
  const rate = (state, id, result, now) => {
    const prev = state[id] ?? { box: 0 };
    const box = result === 'good' ? Math.min(prev.box + 1, INTERVALS.length) : 0;
    state[id] = { box, due: now + (box === 0 ? 1 : INTERVALS[box - 1]) * DAY, last: now };
    return state[id];
  };
  const domainOf = () => location.pathname.split('/').filter(Boolean).find((_, i, a) => a[i + 1] === 'review' || a[i + 2] === 'practice') ?? '';
  const now = Date.now();

  const dataEl = document.getElementById('review-data');
  if (dataEl) {
    const { domain, base, questions } = JSON.parse(dataEl.textContent);
    let state = load(domain);
    const due = () => questions.filter((q) => state[q.id] && state[q.id].due <= now).sort((a, b) => state[a.id].due - state[b.id].due);
    const card = document.getElementById('review-card');
    const el = (id) => document.getElementById(id);
    const show = () => {
      const queue = due();
      const seen = questions.filter((q) => state[q.id]).length;
      el('review-summary').textContent = queue.length ? `${queue.length} question${queue.length === 1 ? '' : 's'} due. ${seen} of ${questions.length} started.` : `Nothing due. ${seen} of ${questions.length} started.`;
      card.hidden = !queue.length;
      el('review-empty').hidden = queue.length > 0;
      if (!queue.length) return;
      const q = queue[0];
      el('rc-meta').textContent = `${q.topicTitle} · ${q.kind}`;
      el('rc-scenario').textContent = q.scenario.replace(/`/g, '');
      el('rc-question').textContent = q.question.replace(/`/g, '');
      el('rc-answer').textContent = q.answer.replace(/`/g, '');
      el('rc-source').textContent = `Source: learning guide, "${q.section}"`;
      el('rc-details').open = false;
      card.dataset.qid = q.id;
    };
    card.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rate]');
      if (!b) return;
      rate(state, card.dataset.qid, b.dataset.rate, Date.now());
      save(domain, state);
      show();
    });
    show();
    return;
  }

  // Practice page: rate in place; the queue picks the question up from here.
  const domain = domainOf();
  const state = load(domain);
  for (const li of document.querySelectorAll('.q[data-qid]')) {
    const out = li.querySelector('.rated');
    const describe = (s) => (s ? `Rated ${s.box === 0 ? 'missed' : 'got it'}; next review ${new Date(s.due).toLocaleDateString()}.` : '');
    out.textContent = describe(state[li.dataset.qid]);
    li.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rate]');
      if (!b) return;
      const s = rate(state, li.dataset.qid, b.dataset.rate, Date.now());
      out.textContent = save(domain, state) ? describe(s) : 'Could not save (browser storage is blocked).';
    });
  }
})();
