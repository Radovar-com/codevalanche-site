import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { APPS, COMPARE_UPDATED, OUR_VERSION, ROWS, US, tally } from '../content/compare/apps.mjs';
import { COMPARE_PAGES, compareFooterColumn, rank, renderComparePage } from './compare-render.mjs';
import { removeEnglishOnly } from './guides-render.mjs';

test('every app answers every point, and names where it was read', () => {
  for (const app of [US, ...APPS]) for (const row of ROWS) {
    assert.match(app.cells[row.id]?.[0] ?? '', /^[ypnu]$/, `${app.slug} ${row.id}`);
    assert.ok(app.cells[row.id][1], `${app.slug} ${row.id}`);
  }
  for (const app of APPS) {
    assert.ok(app.sources.length >= 4, app.slug);
    for (const [, href] of app.sources) assert.match(href, /^https:\/\//);
    assert.ok(app.ahead.length >= 3, `${app.slug}: say where it is better`);
    const result = tally(app);
    assert.equal(result.us.length + result.even.length + result.them.length + result.unknown.length, ROWS.length);
    assert.ok(result.unknown.every(id => app.cells[id][0] === 'u'), 'a gap in what we read is never counted for us');
  }
});

test('every page has its own title, description, canonical, share image and one h1', () => {
  assert.equal(new Set(COMPARE_PAGES.map(page => page.title)).size, APPS.length + 1);
  for (const page of COMPARE_PAGES) {
    const html = renderComparePage(page);
    assert.ok(html.includes(`<link rel="canonical" href="https://codevalanche.com${page.path}">`));
    assert.ok(page.description.length >= 70 && page.description.length <= 170, `${page.path} ${page.description.length}`);
    assert.equal((html.match(/<h1>/g) ?? []).length, 1, page.path);
    assert.ok(existsSync(new URL(`../src/assets/compare/${page.slug}.jpg`, import.meta.url)), `${page.slug}.jpg`);
    assert.ok(html.includes(OUR_VERSION));
    for (const [, json] of html.matchAll(/<script type="application\/(?:ld\+)?json"[^>]*>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => JSON.parse(json));
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${page.path} repeats an id`);
  }
  assert.match(COMPARE_UPDATED, /^\d{4}-\d\d-\d\d$/);
});

test('the finder does not favour us', () => {
  assert.notEqual(rank(['mac'])[0].app, US);
  assert.equal(rank(['mac', 'phone', 'remote']).at(-1).app, US);
  // On a tie the order is alphabetical, whoever that puts first.
  assert.deepEqual(rank([]).map(item => item.app.name), [US, ...APPS].map(app => app.name).sort((a, b) => a.localeCompare(b, 'en')));
  const browser = readFileSync(new URL('../src/compare/compare.js', import.meta.url), 'utf8');
  assert.ok(browser.includes('WORTH = { y: 1, p: .5, n: 0, u: 0 }'), 'the browser scores like the server');
});

test('comparisons stay out of the other languages', () => {
  assert.equal(removeEnglishOnly(`<i>${compareFooterColumn()}</i><p>after</p>`), '<i></i><p>after</p>');
});

test('the home page says about the other apps only what the comparison pages say', () => {
  const home = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
  const section = home.slice(home.indexOf('id="side-by-side"'), home.indexOf('id="agents"'));
  const plain = html => html.replace(/<[^>]+>/g, '');
  const cards = [...section.matchAll(/href="\/compare\/([a-z0-9-]+)\/"><small>Codevalanche vs<\/small><b translate="no">([^<]+)<\/b><span>([^<]+)<\/span>/g)].map(match => match.slice(1));
  assert.deepEqual(cards, APPS.map(app => [app.slug, app.name, app.line]));
  const lists = section.split('<ul class="sbs-roll">').slice(1).map(part => part.slice(0, part.indexOf('</ul>')));
  for (const [index, row] of ['arcade', 'video'].entries()) {
    const items = [...lists[index].matchAll(/<li(?: class="(\w+)")?><b translate="no">([^<]+)<\/b><span>([^<]+)<\/span>/g)];
    assert.deepEqual(items.map(match => match[2]), [US, ...APPS].map(app => app.name));
    for (const [at, app] of [US, ...APPS].entries()) {
      const level = app.cells[row][0];
      assert.equal(plain(items[at][3]) === 'Not mentioned', level === 'u', `${app.slug} ${row}`);
      assert.equal(items[at][1] === 'part', level === 'p', `${app.slug} ${row}`);
    }
  }
  // "First" is only ever said of the whole combination, and only as far as we know.
  assert.equal((home.match(/\bthe first (?:coding )?app\b/g) ?? []).length, (home.match(/As far as we know, Codevalanche is the first coding app to put an arcade and a multi-track video editor next to your agents, with a Coordinator/g) ?? []).length);
});
