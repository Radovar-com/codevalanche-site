import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { YEAR_CARD } from '../content/year/2026.mjs';
import { removeEnglishOnly } from './guides-render.mjs';
import { YEAR_PAGE, renderYearPage } from './year-render.mjs';

const source = path => new URL(`../src${path}`, import.meta.url);

test('the film page names its film for search engines', async () => {
  const html = renderYearPage();
  assert.equal((html.match(/<h1>/g) ?? []).length, 1);
  assert.ok(YEAR_PAGE.description.length >= 70 && YEAR_PAGE.description.length <= 170);
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const film = graph.find(item => item['@type'] === 'VideoObject');
  for (const field of ['name', 'description', 'thumbnailUrl', 'uploadDate', 'duration', 'contentUrl']) assert.ok(film[field]?.length, field);
  for (const file of [YEAR_PAGE.film, YEAR_PAGE.poster, YEAR_PAGE.image]) assert.ok((await stat(source(file))).size < 25 * 1024 * 1024, file);
});

test('the number of public releases is the one in the changelog', async () => {
  const notes = (await readdir(new URL('../content/releases/', import.meta.url))).filter(name => name.endsWith('.json'));
  const in2026 = (await Promise.all(notes.map(async name => JSON.parse(await readFile(new URL(`../content/releases/${name}`, import.meta.url), 'utf8')))))
    .filter(release => release.date <= YEAR_PAGE.published);
  assert.equal(in2026.length, 28);
  assert.match(renderYearPage(), /28 public releases in 10 weeks/);
});

test('the film card stays out of the other languages', () => {
  assert.equal(removeEnglishOnly(`<p>a</p>${YEAR_CARD}<p>b</p>`), '<p>a</p><p>b</p>');
});
