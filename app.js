(() => {
  'use strict';

  const { INGREDIENTS, RECIPES, COMMON } = window.COOLY;
  const ING = new Map(INGREDIENTS.map((i) => [i.id, i]));
  const STORE_KEY = 'cooly:v1';
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);

  const hero = $('hero');
  const dock = $('dock');
  const search = $('search');
  const chips = $('chips');
  const input = $('q');
  const clearBtn = $('clear');
  const suggest = $('suggest');
  const filtersEl = $('filters');
  const resultsTitle = $('results-title');
  const resultsSub = $('results-sub');
  const grid = $('grid');
  const empty = $('empty');
  const live = $('live');
  const prep = $('prep');

  // ---------- Helpers ----------
  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const euro = (n) => `€${n.toFixed(2)}`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  function highlight(text, q) {
    const i = q ? norm(text).indexOf(q) : -1;
    if (i < 0) return esc(text);
    return esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  }

  // ---------- Derived recipe data ----------
  // Diets come from ingredient flags (see data.js), so they can't drift out of sync.
  const usage = new Map();
  for (const r of RECIPES) {
    const flags = new Set(r.ingredients.flatMap((id) => ING.get(id).flags || []));
    r.diet = {
      vegan: !['meat', 'fish', 'dairy', 'egg', 'honey'].some((f) => flags.has(f)),
      vegetarian: !flags.has('meat') && !flags.has('fish'),
      glutenFree: !flags.has('gluten'),
      dairyFree: !flags.has('dairy'),
    };
    r.haystack = norm([r.name, ...r.ingredients.map((id) => ING.get(id).name)].join(' '));
    for (const id of r.ingredients) usage.set(id, (usage.get(id) || 0) + 1);
  }
  [...RECIPES].sort((a, b) => b.popularity - a.popularity).forEach((r, i) => { r.rank = i + 1; });

  function dietLabel(r) {
    const tags = [];
    if (r.diet.vegan) tags.push('Vegan');
    else if (r.diet.vegetarian) tags.push('Vegetarian');
    if (r.diet.glutenFree) tags.push('Gluten-free');
    return tags.join(' · ');
  }

  const FILTERS = [
    { id: 'vegan', label: 'Vegan', emoji: '🌱', test: (r) => r.diet.vegan },
    { id: 'vegetarian', label: 'Vegetarian', emoji: '🥕', test: (r) => r.diet.vegetarian },
    { id: 'gluten-free', label: 'Gluten-free', emoji: '🌾', test: (r) => r.diet.glutenFree },
    { id: 'dairy-free', label: 'Dairy-free', emoji: '🥛', test: (r) => r.diet.dairyFree },
    { id: 'quick', label: '20 min or less', emoji: '⏱️', test: (r) => r.time <= 20 },
    { id: 'cheap', label: 'Under €1.50', emoji: '💶', test: (r) => r.cost < 1.5 },
  ];

  // README thresholds: green = nothing missing, yellow = 1–3 missing, red = 4 or more.
  const STATUS = {
    ready: { icon: '✓', group: 'Ready to cook', desc: 'You have everything you need.' },
    almost: { icon: '!', group: 'Almost there', desc: 'Missing 1 to 3 ingredients.' },
    far: { icon: '✕', group: 'Needs a shop', desc: 'Missing 4 or more ingredients.' },
  };
  const ORDER = ['ready', 'almost', 'far'];

  // ---------- State ----------
  const state = { have: [], filters: new Set(), query: '' };

  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
    if (saved) {
      state.have = (saved.have || []).filter((id) => ING.has(id));
      state.filters = new Set((saved.filters || []).filter((id) => FILTERS.some((f) => f.id === id)));
    }
  } catch { /* storage unavailable: start empty */ }

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ have: state.have, filters: [...state.filters] }));
    } catch { /* ignore */ }
  }

  function evaluate(r) {
    const have = new Set(state.have);
    const missing = r.ingredients.filter((id) => !have.has(id));
    const n = missing.length;
    return { missing, n, status: n === 0 ? 'ready' : n <= 3 ? 'almost' : 'far' };
  }

  function view() {
    const q = norm(state.query);
    const active = FILTERS.filter((f) => state.filters.has(f.id));
    const mode = state.have.length ? 'match' : q ? 'search' : 'popular';
    const rows = RECIPES
      .filter((r) => active.every((f) => f.test(r)) && (!q || r.haystack.includes(q)))
      .map((r) => ({ r, m: mode === 'match' ? evaluate(r) : null }));

    if (mode === 'match') {
      rows.sort((a, b) =>
        ORDER.indexOf(a.m.status) - ORDER.indexOf(b.m.status) ||
        a.m.n - b.m.n ||
        b.r.popularity - a.r.popularity);
    } else {
      rows.sort((a, b) => b.r.popularity - a.r.popularity);
    }
    return { mode, q, rows, active };
  }

  // ---------- Scroll reveal ----------
  const revealer = new IntersectionObserver((entries) => {
    let i = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target;
      const delay = Math.min(i++, 6) * 70;
      el.style.setProperty('--d', `${delay}ms`);
      el.classList.add('is-visible');
      revealer.unobserve(el);
      // Drop the stagger afterwards so later colour changes aren't delayed.
      setTimeout(() => el.style.removeProperty('--d'), delay + 800);
    }
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });

  // ---------- Cards ----------
  const cardEls = new Map();
  const headEls = new Map();

  function card(r, m, q) {
    let el = cardEls.get(r.id);
    if (!el) {
      el = document.createElement('li');
      el.className = 'card reveal';
      el.style.setProperty('--hue', r.hue);
      cardEls.set(r.id, el);
    }
    const sig = (m ? m.missing.join(',') : '-') + '|' + q;
    if (el.dataset.sig === sig) return el;
    el.dataset.sig = sig;

    if (m) el.dataset.status = m.status;
    else delete el.dataset.status;

    const pills = r.ingredients.map((id) => {
      const ing = ING.get(id);
      const missing = m && m.missing.includes(id);
      let cls = 'pill';
      if (m) cls += missing ? ' miss' : ' have';
      if (q && norm(ing.name).includes(q)) cls += ' hit';
      return `<li class="${cls}">${esc(ing.name)}${missing ? '<span class="sr-only"> (missing)</span>' : ''}</li>`;
    }).join('');

    const status = m
      ? `<p class="status"><span class="status-icon" aria-hidden="true">${STATUS[m.status].icon}</span>${m.n ? `${m.n} missing` : 'Ready to cook'}</p>`
      : '';
    const rank = !m && r.rank <= 3 ? `<span class="rank">🔥 #${r.rank} popular</span>` : '';
    const diet = dietLabel(r);

    el.innerHTML = `
      <div class="card-media">${rank}<span class="card-emoji" aria-hidden="true">${r.emoji}</span></div>
      <div class="card-body">
        ${status}
        <h3 id="t-${r.id}">${esc(r.name)}</h3>
        <p class="meta"><span>⏱ ${r.time} min</span><span>${euro(r.cost)} / serving</span>${diet ? `<span class="diet">${diet}</span>` : ''}</p>
        <ul class="pills" aria-label="Ingredients">${pills}</ul>
        <button type="button" class="btn btn-primary" data-prep="${r.id}" aria-describedby="t-${r.id}">
          Start prepping <span class="arrow" aria-hidden="true">→</span>
        </button>
      </div>`;
    return el;
  }

  function groupHead(status, count) {
    let el = headEls.get(status);
    if (!el) {
      el = document.createElement('li');
      el.className = 'group-head reveal';
      el.dataset.status = status;
      headEls.set(status, el);
    }
    const s = STATUS[status];
    el.innerHTML = `<h3>${s.group}</h3><span class="count"><span aria-hidden="true">${count}</span><span class="sr-only">${plural(count, 'recipe', 'recipes')}</span></span><p>${s.desc}</p>`;
    return el;
  }

  // Re-render the grid, animating cards that stay from their old spot to the new one (FLIP).
  function place(nodes) {
    const current = new Set(grid.children);
    const before = new Map();
    if (motion.matches) {
      for (const el of current) if (el.classList.contains('is-visible')) before.set(el, el.getBoundingClientRect());
    }
    // Cards coming back into the list should reveal again rather than pop in.
    for (const el of nodes) if (!current.has(el)) el.classList.remove('is-visible');

    grid.replaceChildren(...nodes);

    for (const el of nodes) {
      if (!el.classList.contains('is-visible')) { revealer.observe(el); continue; }
      const a = before.get(el);
      if (!a) continue;
      const b = el.getBoundingClientRect();
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      el.animate(
        [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
        { duration: 520, easing: 'cubic-bezier(.2, .8, .2, 1)' },
      );
    }
  }

  // ---------- Render ----------
  let announceTimer;
  function announce(text, now = false) {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => { live.textContent = text; }, now ? 50 : 700);
  }

  function render(prefix = '') {
    const { mode, q, rows, active } = view();
    const nodes = [];
    const counts = { ready: 0, almost: 0, far: 0 };

    if (mode === 'match') {
      for (const s of ORDER) {
        const group = rows.filter((x) => x.m.status === s);
        counts[s] = group.length;
        if (!group.length) continue;
        nodes.push(groupHead(s, group.length));
        for (const x of group) nodes.push(card(x.r, x.m, q));
      }
    } else {
      for (const x of rows) nodes.push(card(x.r, null, q));
    }
    place(nodes);

    const n = rows.length;
    const filterNote = active.length ? ` Filtered: ${active.map((f) => f.label).join(', ')}.` : '';
    if (mode === 'match') {
      resultsTitle.textContent = 'What you can cook';
      resultsSub.textContent = `${plural(n, 'recipe', 'recipes')}, fewest missing ingredients first.${filterNote}`;
    } else if (mode === 'search') {
      resultsTitle.textContent = `Recipes with “${state.query.trim()}”`;
      resultsSub.textContent = `${plural(n, 'recipe', 'recipes')} found.${filterNote}`;
    } else {
      resultsTitle.textContent = 'Popular this week';
      resultsSub.textContent = `Student favourites. Add what you have to see what you can cook.${filterNote}`;
    }

    empty.hidden = n > 0;
    if (!n) {
      $('empty-text').textContent = q
        ? `No recipe contains “${state.query.trim()}” with the current filters.`
        : 'No recipe fits all the selected filters. Try removing one.';
    }

    renderChips();

    const summary = mode === 'match'
      ? `${counts.ready} ready to cook, ${counts.almost} almost there, ${counts.far} need a shop.`
      : `${plural(n, 'recipe', 'recipes')} shown.`;
    announce(prefix + summary, Boolean(prefix));
  }

  const chipEls = new Map();
  function renderChips() {
    const nodes = state.have.map((id) => {
      let el = chipEls.get(id);
      if (!el) {
        const ing = ING.get(id);
        el = document.createElement('li');
        el.className = 'chip';
        el.innerHTML = `<span aria-hidden="true">${ing.emoji}</span>${esc(ing.name)}<button type="button" class="chip-remove" data-remove="${id}" aria-label="Remove ${esc(ing.name)}">×</button>`;
        chipEls.set(id, el);
      }
      return el;
    });
    chips.replaceChildren(...nodes);
    search.classList.toggle('has-chips', nodes.length > 0);
    clearBtn.hidden = !nodes.length && !state.query;
    input.placeholder = nodes.length ? 'Add more…' : 'Add an ingredient, e.g. eggs';
  }

  function renderFilters() {
    filtersEl.innerHTML = FILTERS.map((f) =>
      `<button type="button" class="filter" data-filter="${f.id}" aria-pressed="${state.filters.has(f.id)}"><span aria-hidden="true">${f.emoji}</span>${f.label}</button>`,
    ).join('');
  }

  // ---------- Ingredients ----------
  function addIngredient(id) {
    if (state.have.includes(id)) return;
    state.have.push(id);
    setQuery('');
    save();
    render(`${ING.get(id).name} added. `);
  }

  function removeIngredient(id) {
    const previous = [...state.have];
    state.have = state.have.filter((x) => x !== id);
    save();
    render(`${ING.get(id).name} removed. `);
    offerUndo(`${ING.get(id).name} removed`, previous);
  }

  // ---------- Undo (removing is never final) ----------
  const toast = $('toast');
  let toastTimer;
  let undoHave = null;

  function offerUndo(text, previous) {
    undoHave = previous;
    $('toast-text').textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 8000);
  }

  function hideToast(force = false) {
    // Don't pull the button away from someone who is about to press it.
    if (!force && toast.matches(':hover, :focus-within')) {
      toastTimer = setTimeout(hideToast, 3000);
      return;
    }
    clearTimeout(toastTimer);
    toast.hidden = true;
    undoHave = null;
  }

  $('toast-undo').addEventListener('click', () => {
    if (!undoHave) return;
    state.have = undoHave;
    save();
    hideToast(true);
    render('Undone. ');
    input.focus();
  });

  function setQuery(value) {
    state.query = value;
    if (input.value !== value) input.value = value;
  }

  // ---------- Autocomplete ----------
  let options = [];
  let activeIndex = -1;

  function scoreIngredient(ing, q) {
    const names = [ing.name, ...(ing.aliases || [])].map(norm);
    let best = { score: 0, alias: null };
    names.forEach((n, k) => {
      let s = 0;
      if (n.startsWith(q)) s = 4;
      else if (n.split(/\s+/).some((w) => w.startsWith(q))) s = 3;
      else if (n.includes(q)) s = 1;
      if (k > 0 && s) s -= 0.5; // the main name wins over an alias
      if (s > best.score) best = { score: s, alias: k > 0 ? (ing.aliases[k - 1]) : null };
    });
    return best;
  }

  function buildOptions() {
    const q = norm(state.query);
    const have = new Set(state.have);
    if (!q) {
      return {
        label: 'Common ingredients',
        ings: COMMON.filter((id) => !have.has(id)).map((id) => ({ ing: ING.get(id), alias: null })),
        recipes: [],
      };
    }
    const ings = INGREDIENTS
      .filter((i) => !have.has(i.id))
      .map((ing) => ({ ing, ...scoreIngredient(ing, q) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || (usage.get(b.ing.id) || 0) - (usage.get(a.ing.id) || 0) || a.ing.name.localeCompare(b.ing.name))
      .slice(0, 6);
    const recipes = RECIPES.filter((r) => norm(r.name).includes(q)).slice(0, 3);
    return { label: 'Ingredients', ings, recipes };
  }

  function renderSuggest() {
    const q = norm(state.query);
    const { label, ings, recipes } = buildOptions();
    options = [
      ...ings.map((x) => ({ type: 'ing', id: x.ing.id })),
      ...recipes.map((r) => ({ type: 'recipe', id: r.id })),
    ];
    // While typing, the best match is pre-selected so Enter adds it straight away.
    activeIndex = q && options.length ? 0 : -1;

    if (!options.length && !q) { closeSuggest(); return; }

    let i = 0;
    const opt = (inner, hint) =>
      `<div class="option" role="option" id="opt-${i}" data-index="${i}" aria-selected="${i++ === activeIndex}">${inner}${hint ? `<span class="option-hint">${hint}</span>` : ''}</div>`;

    let html = '';
    if (ings.length) {
      html += `<div role="group" aria-labelledby="lbl-ing"><div class="suggest-label" id="lbl-ing">${label}</div>` +
        ings.map(({ ing, alias }) => opt(
          `<span class="option-emoji" aria-hidden="true">${ing.emoji}</span><span>${highlight(ing.name, q)}${alias ? ` <span class="muted">(${highlight(alias, q)})</span>` : ''}</span>`,
          plural(usage.get(ing.id) || 0, 'recipe', 'recipes'),
        )).join('') + '</div>';
    }
    if (recipes.length) {
      html += '<div role="group" aria-labelledby="lbl-rec"><div class="suggest-label" id="lbl-rec">Recipes</div>' +
        recipes.map((r) => opt(
          `<span class="option-emoji" aria-hidden="true">${r.emoji}</span><span>${highlight(r.name, q)}</span>`,
          `${r.time} min`,
        )).join('') + '</div>';
    }
    if (!options.length) {
      html = `<p class="suggest-empty">No ingredient or recipe called “${esc(state.query.trim())}”.</p>`;
    }

    suggest.innerHTML = html;
    suggest.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    syncActive();
  }

  function closeSuggest() {
    suggest.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    activeIndex = -1;
  }

  function syncActive() {
    for (const el of suggest.querySelectorAll('.option')) {
      const on = Number(el.dataset.index) === activeIndex;
      el.setAttribute('aria-selected', String(on));
      if (on) el.scrollIntoView({ block: 'nearest' });
    }
    if (activeIndex >= 0) input.setAttribute('aria-activedescendant', `opt-${activeIndex}`);
    else input.removeAttribute('aria-activedescendant');
  }

  function move(step) {
    if (!options.length) return;
    activeIndex = activeIndex < 0
      ? (step > 0 ? 0 : options.length - 1)
      : (activeIndex + step + options.length) % options.length;
    syncActive();
  }

  function choose(index) {
    const o = options[index];
    if (!o) return;
    if (o.type === 'ing') {
      addIngredient(o.id);
      renderSuggest();
      input.focus();
    } else {
      closeSuggest();
      openPrep(o.id);
    }
  }

  input.addEventListener('input', () => {
    state.query = input.value;
    renderSuggest();
    render();
  });

  input.addEventListener('focus', renderSuggest);
  input.addEventListener('blur', closeSuggest);

  input.addEventListener('keydown', (e) => {
    const open = !suggest.hidden;
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (open) move(1); else renderSuggest();
        break;
      case 'ArrowUp':
        if (open) { e.preventDefault(); move(-1); }
        break;
      case 'Enter':
        if (open && activeIndex >= 0) { e.preventDefault(); choose(activeIndex); } else closeSuggest();
        break;
      case ',':
        if (state.query.trim()) {
          e.preventDefault();
          if (options[activeIndex]?.type === 'ing') choose(activeIndex);
        }
        break;
      case 'Escape':
        if (open) { e.preventDefault(); closeSuggest(); } else if (input.value) { setQuery(''); render(); }
        break;
      case 'Backspace':
        if (!input.value && state.have.length) removeIngredient(state.have[state.have.length - 1]);
        break;
    }
  });

  // Keep focus in the input while picking with the mouse or a finger.
  suggest.addEventListener('mousedown', (e) => e.preventDefault());
  suggest.addEventListener('click', (e) => {
    const el = e.target.closest('.option');
    if (el) choose(Number(el.dataset.index));
  });
  suggest.addEventListener('pointermove', (e) => {
    const el = e.target.closest('.option');
    if (el && Number(el.dataset.index) !== activeIndex) { activeIndex = Number(el.dataset.index); syncActive(); }
  });

  // Clicking empty space in the pill-shaped bar should still focus the input.
  search.addEventListener('click', (e) => {
    if (e.target === search || e.target === chips) input.focus();
  });

  chips.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove]');
    if (!btn) return;
    removeIngredient(btn.dataset.remove);
    input.focus();
  });

  clearBtn.addEventListener('click', () => {
    const previous = [...state.have];
    state.have = [];
    setQuery('');
    save();
    render('Cleared. ');
    if (previous.length) offerUndo(`${plural(previous.length, 'ingredient', 'ingredients')} cleared`, previous);
    input.focus();
  });

  filtersEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    const id = btn.dataset.filter;
    if (state.filters.has(id)) state.filters.delete(id); else state.filters.add(id);
    btn.setAttribute('aria-pressed', String(state.filters.has(id)));
    save();
    render();
  });

  $('empty-reset').addEventListener('click', () => {
    setQuery('');
    state.filters.clear();
    renderFilters();
    save();
    render();
    input.focus();
  });

  // ---------- Prep dialog ----------
  function openPrep(id) {
    const r = RECIPES.find((x) => x.id === id);
    const m = state.have.length ? evaluate(r) : null;
    prep.style.setProperty('--hue', r.hue);
    $('prep-emoji').textContent = r.emoji;
    $('prep-title').textContent = r.name;
    const diet = dietLabel(r);
    $('prep-meta').innerHTML = `<span>⏱ ${r.time} min</span><span>${euro(r.cost)} / serving</span>${diet ? `<span class="diet">${diet}</span>` : ''}`;
    $('prep-ingredients').innerHTML = r.ingredients.map((iid) => {
      const ing = ING.get(iid);
      const tag = !m ? '' : m.missing.includes(iid)
        ? '<span class="tag">Missing</span>'
        : '<span class="tag">You have it</span>';
      const cls = !m ? '' : m.missing.includes(iid) ? 'miss' : 'have';
      return `<li class="${cls}"><span aria-hidden="true">${ing.emoji}</span>${esc(ing.name)}${tag}</li>`;
    }).join('');
    $('prep-steps').innerHTML = r.steps.map((s) => `<li>${esc(s)}</li>`).join('');
    prep.showModal();
    prep.scrollTop = 0;
  }

  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-prep]');
    if (btn) openPrep(btn.dataset.prep);
  });

  // Click on the backdrop closes the dialog.
  prep.addEventListener('click', (e) => { if (e.target === prep) prep.close(); });

  // ---------- Scroll effects ----------
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY;
      const max = root.scrollHeight - window.innerHeight;
      root.style.setProperty('--scroll', max > 0 ? (y / max).toFixed(4) : '0');
      if (motion.matches) root.style.setProperty('--hero', Math.min(1, y / hero.offsetHeight).toFixed(3));
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  new IntersectionObserver(([e]) => {
    dock.classList.toggle('is-stuck', !e.isIntersecting);
  }).observe(hero);

  // ---------- Start ----------
  revealer.observe(document.querySelector('.results-head'));
  renderFilters();
  render();
  onScroll();
})();
