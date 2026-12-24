// The comparison pages are complete without this file: it adds the finder, the filter and playback.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;

// Finder: every need is worth one point, half when the app does it partly. Ties are alphabetical.
const finder = $('#finder');
if (finder) {
  const { apps, needs } = JSON.parse($('#finder-data').textContent);
  const WORTH = { y: 1, p: .5, n: 0, u: 0 };
  const WORD = { y: 'yes', p: 'partly', n: 'no', u: 'not mentioned' };
  const boxes = $$('input[type=checkbox]', finder);
  const list = $('ol', finder), verdict = $('[data-verdict]', finder), clear = $('[data-clear]', finder), presets = $('[data-presets]', finder), live = $('[data-live]', finder);
  const items = new Map($$('li', list).map(item => [item.dataset.app, item]));
  const half = score => `${Math.floor(score) || (score % 1 ? '' : '0')}${score % 1 ? '½' : ''}`;

  const update = (save = true) => {
    const chosen = boxes.filter(box => box.checked).map(box => box.value);
    const ranked = apps.map(app => ({ app, score: chosen.reduce((sum, id) => sum + WORTH[app.levels[id]], 0) }))
      .sort((a, b) => b.score - a.score || a.app.name.localeCompare(b.app.name, 'en'));
    const before = new Map([...items].map(([slug, item]) => [slug, item.getBoundingClientRect().top]));
    for (const { app, score } of ranked) {
      const item = items.get(app.slug);
      item.classList.toggle('top', chosen.length > 0 && score > 0 && score === ranked[0].score);
      $('.pips', item).replaceChildren(...chosen.map(id => {
        const pip = document.createElement('i');
        pip.className = `lv ${app.levels[id]}`; pip.title = `${needs[id]}: ${WORD[app.levels[id]]}`;
        return pip;
      }));
      $('em', item).textContent = chosen.length ? `${half(score)} of ${chosen.length}` : '';
      list.append(item);
    }
    if (motion) for (const [slug, item] of items) {
      const moved = before.get(slug) - item.getBoundingClientRect().top;
      if (moved) item.animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' });
    }
    const best = ranked.filter(entry => entry.score === ranked[0].score).map(entry => entry.app.name);
    const strong = document.createElement('strong');
    strong.textContent = best.length > 3 ? `${best.length} apps` : best.length === 1 ? best[0] : `${best.slice(0, -1).join(', ')} and ${best.at(-1)}`;
    verdict.replaceChildren(...(chosen.length ? [strong, best.length === 1 ? ' fits best' : ' fit best'] : ['Pick what matters to you.']));
    $('span', live).textContent = verdict.textContent;
    clear.hidden = !chosen.length;
    for (const button of $$('button', presets)) button.setAttribute('aria-pressed', String(button.dataset.needs.split(',').sort().join() === [...chosen].sort().join()));
    // The choice stays in the address, so it can be shared.
    if (save) history.replaceState(null, '', chosen.length ? `#need=${chosen.join(',')}` : location.pathname);
  };
  const choose = ids => { for (const box of boxes) box.checked = ids.includes(box.value); update(); };

  presets.hidden = false; live.hidden = false;
  finder.addEventListener('submit', event => event.preventDefault());
  finder.addEventListener('change', () => update());
  clear.addEventListener('click', () => { choose([]); boxes[0].focus(); });
  presets.addEventListener('click', event => { const button = event.target.closest('button'); if (button) choose(button.dataset.needs.split(',')); });
  const shared = location.hash.match(/^#need=([a-z,]+)$/)?.[1];
  if (shared) choose(shared.split(',')); else update(false);
}

// Table filter.
const only = $('[data-only]');
if (only) {
  only.hidden = false;
  $('input', only).addEventListener('change', event => $('.points').classList.toggle('differences', event.target.checked));
}

// Recordings play only on screen, never on their own when motion is reduced, and can be paused.
for (const video of $$('[data-clip]')) {
  const button = $('[data-clip-toggle]', video.parentNode);
  let held = !motion, seen = false;
  const run = () => { if (seen && !held) video.play()?.catch(() => {}); else video.pause(); };
  const sync = () => button.classList.toggle('playing', !video.paused);
  button.hidden = false;
  video.addEventListener('play', sync); video.addEventListener('pause', sync);
  button.addEventListener('click', () => { held = !video.paused; seen = true; run(); });
  new IntersectionObserver(entries => { seen = entries[0].isIntersecting; run(); }, { threshold: .45 }).observe(video);
}
// The film is downloaded only when it is asked for.
for (const video of $$('[data-film]')) {
  const button = $('[data-film-play]', video.parentNode);
  button.hidden = false;
  button.addEventListener('click', () => { button.hidden = true; video.controls = true; video.focus(); video.play()?.catch(() => {}); });
  video.addEventListener('ended', () => { video.controls = false; button.hidden = false; video.load(); });
}
