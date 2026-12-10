// The clickable app demo in the homepage hero: every tab to its last screen, by mouse and by keyboard,
// at desktop and phone width. Run after `npm run build`: node scripts/home-demo-browser-test.mjs
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve('dist');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  let name = new URL(req.url, 'http://localhost').pathname;
  if (name.endsWith('/')) name += 'index.html';
  const file = path.resolve(root, `.${name}`);
  if (!file.startsWith(root + path.sep)) { res.writeHead(400); res.end(); return; }
  try { const data = await readFile(file); res.setHeader('Content-Type', types[path.extname(file)] || 'text/html'); res.end(data); }
  catch { res.writeHead(404); res.end(); }
}).listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true });
let FLOWS = {};
let checks = 0;

async function open(width, options = {}) {
  const context = await browser.newContext({ viewport: { width, height: width > 900 ? 800 : 844 }, hasTouch: width < 900, isMobile: width < 900, ...options });
  await context.addCookies([{ name: 'codevalanche_consent', value: 'declined', url: origin }]);
  const page = await context.newPage();
  const errors = [], shots = [];
  await page.route('https://**/*', route => route.abort());
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && !/ERR_FAILED|Failed to load resource|delivered via a <meta> element/.test(message.text())) errors.push(message.text()); });
  page.on('request', request => { const name = /\/assets\/shots\/(demo-[a-z]+-\d)/.exec(request.url()); if (name) shots.push(name[1]); });
  await page.goto(origin, { waitUntil: 'load' });
  return { context, page, errors, shots };
}
const current = page => page.evaluate(() => document.querySelector('#demo-steps li:not([hidden])')?.id);
async function shown(page, id, label) {
  assert.equal(await current(page), `demo-${id}`, label);
  await page.waitForFunction(shot => { const img = document.querySelector('#win img'); return img.currentSrc.includes(shot) && img.complete && img.naturalWidth > 0; }, `demo-${id}`);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${label}: no sideways scroll`);
  assert.equal(await page.locator('#demo-live').textContent(), await page.locator(`#demo-${id} p`).textContent(), `${label}: step announced`);
  checks++;
}

for (const width of [1280, 390]) {
  // Loading the page asks for one demo capture only.
  let { context, page, errors, shots } = await open(width);
  FLOWS = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#demo [role=tab]')].map(tab => {
    const steps = []; let id = `${tab.dataset.flow}-1`;
    while (id && !steps.includes(id)) { steps.push(id); id = document.querySelector(`#demo-${id} button`)?.dataset.to; }
    return [tab.dataset.flow, steps];
  })));
  const firstFlow = Object.keys(FLOWS)[0];
  assert.ok(firstFlow, 'the demo has at least one tab');
  await page.waitForTimeout(600);
  assert.deepEqual([...new Set(shots)], [`demo-${firstFlow}-1`], `${width}: one demo capture on load`);
  assert.equal(await page.locator(`#demo-tab-${firstFlow}`).getAttribute('aria-selected'), 'true');
  await shown(page, `${firstFlow}-1`, `${width} load`);

  const flows1 = Object.keys(FLOWS).length;
  assert.equal(await page.locator('.demo-tabs').isVisible(), flows1 > 1, 'tabs show only when there is more than one');
  // Mouse or finger: the spot on the capture, then "Start again".
  for (const [flow, steps] of Object.entries(FLOWS)) {
    if (flows1 > 1) await page.locator(`#demo-tab-${flow}`).click();
    assert.equal(await page.locator(`#demo-tab-${flow}`).getAttribute('aria-selected'), 'true');
    for (const [index, step] of steps.entries()) {
      await shown(page, step, `${width} pointer ${step}`);
      const hot = page.locator('#demo-hot');
      if (index < steps.length - 1) {
        // Layout size, not the on-screen box: the window tilts a little under the pointer.
        const box = await hot.evaluate(el => ({ width: el.offsetWidth, height: el.offsetHeight }));
        if (width < 900) assert.ok(box.width >= 44 && box.height >= 44, `${width} ${step}: touch target ${box.width}x${box.height}`);
        assert.ok(await hot.getAttribute('aria-label'), `${step}: the spot has a name`);
        await hot.click();
      } else assert.equal(await hot.isVisible(), false, `${step}: last screen has no spot`);
    }
    await page.locator(`#demo-${steps.at(-1)} button`).click();
    await shown(page, steps[0], `${width} ${flow} start again`);
  }
  // Chat without Stop: the finished answer.
  if (FLOWS.chat) {
    await page.locator('#demo-tab-chat').click();
    await page.locator('#demo-chat-1 button').click();
    await page.locator('#demo-chat-2 button').nth(1).click();
    await shown(page, 'chat-4', `${width} chat answer`);
  }
  assert.deepEqual(errors, [], `${width}: no errors (pointer)`);
  await context.close();

  // Keyboard only: arrows between tabs, Enter on a tab, Tab to the step's button, Enter through the screens.
  ({ context, page, errors } = await open(width));
  if (await page.locator('.demo-tabs').isVisible()) await page.locator(`#demo-tab-${firstFlow}`).focus();
  const flows = Object.entries(FLOWS);
  for (const [index, [flow, steps]] of flows.entries()) {
    if (flows1 > 1) {
      assert.equal(await page.evaluate(() => document.activeElement.id), `demo-tab-${flow}`);
      await page.keyboard.press('Enter');
      await shown(page, steps[0], `${width} keys ${flow}`);
      await page.keyboard.press('Tab');
    } else await page.locator(`#demo-${steps[0]} button`).focus();
    assert.equal(await page.evaluate(() => document.activeElement.closest('li')?.id), `demo-${steps[0]}`, `${flow}: Tab reaches the step's button`);
    for (const step of steps.slice(1)) { await page.keyboard.press('Enter'); await shown(page, step, `${width} keys ${step}`); }
    assert.equal(await page.evaluate(() => document.activeElement.closest('li')?.id), `demo-${steps.at(-1)}`, `${flow}: focus on Start again`);
    await page.keyboard.press('Enter');
    await shown(page, steps[0], `${width} keys ${flow} start again`);
    if (flows1 < 2) break;
    await page.locator(`#demo-tab-${flow}`).focus();
    await page.keyboard.press('ArrowRight');
    if (index === flows.length - 1) assert.equal(await page.evaluate(() => document.activeElement.id), `demo-tab-${firstFlow}`, 'arrows wrap around');
  }
  assert.deepEqual(errors, [], `${width}: no errors (keyboard)`);
  await context.close();
}

// Without JavaScript: the capture alone, no tabs, no buttons.
const plain = await open(1280, { javaScriptEnabled: false });
assert.equal(await plain.page.locator('#win img').isVisible(), true);
for (const selector of ['.demo-tabs', '#demo-steps', '#demo-hot']) assert.equal(await plain.page.locator(selector).isVisible(), false, `no JS: ${selector} hidden`);
await plain.context.close();

await browser.close();
server.close();
console.log(`home demo: ${checks} screens checked at 1280 and 390 px, pointer and keyboard; no errors`);
