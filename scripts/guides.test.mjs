import assert from 'node:assert/strict';
import test from 'node:test';
import { GUIDES } from '../content/guides/pages.mjs';
import { GUIDE_PAGES, GUIDES_HEADER_LINK, guidesForHome, removeEnglishOnly, renderGuidePage } from './guides-render.mjs';

test('every guide has its own title, description, canonical and one h1', () => {
  assert.equal(new Set(GUIDE_PAGES.map(page => page.path)).size, GUIDE_PAGES.length);
  const titles = new Set();
  for (const page of GUIDE_PAGES) {
    const html = renderGuidePage(page);
    assert.ok(!titles.has(page.title), `duplicate title ${page.title}`);
    titles.add(page.title);
    assert.ok(html.includes(`<link rel="canonical" href="https://codevalanche.com${page.path}">`));
    assert.ok(page.description.length >= 70 && page.description.length <= 170, `${page.path} description length ${page.description.length}`);
    assert.equal((html.match(/<h1>/g) ?? []).length, 1, page.path);
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => JSON.parse(json));
  }
});

test('a guide that describes other products names its sources', () => {
  for (const guide of GUIDES) {
    if (!/T3 Code|Orca|Claude Desktop/.test(guide.body)) continue;
    assert.ok(guide.sources?.length, `${guide.slug} has no sources`);
    for (const [, href] of guide.sources) assert.match(href, /^https:\/\//);
  }
});

test('guides stay out of the other languages', () => {
  const page = `<nav><a href="/docs/">Docs</a>${GUIDES_HEADER_LINK}<a href="/changelog.html">Changelog</a></nav>${guidesForHome()}<p>after</p>`;
  assert.equal(removeEnglishOnly(page), '<nav><a href="/docs/">Docs</a><a href="/changelog.html">Changelog</a></nav><p>after</p>');
});
