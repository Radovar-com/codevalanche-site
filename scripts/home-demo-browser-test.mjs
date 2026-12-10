// The app demo in the homepage hero: it plays itself, every click in the window moves it on, the button to press is
// always on screen, and it works by mouse, touch and keyboard at desktop and phone width.
// Run after `npm run build`: node scripts/home-demo-browser-test.mjs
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
const current = page => page.evaluate(() => document.querySelector('#demo-steps li.on')?.id.slice(5));
const waitFor = (page, id, timeout = 4000) => page.waitForFunction(step => document.querySelector('#demo-steps li.on')?.id === `demo-${step}`, id, { timeout });
const toView = page => page.evaluate(() => scrollTo(0, document.querySelector('#demo').getBoundingClientRect().top + scrollY - 70));
const pause = page => page.locator('#demo-pause').click();
async function shown(page, id, label) {
  await waitFor(page, id);
  await page.waitForFunction(shot => { const img = document.querySelector('#demo-film img:last-of-type'); return img.currentSrc.includes(shot) && img.complete && img.naturalWidth > 0; }, `demo-${id}`);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${label}: no sideways scroll`);
  assert.match(await page.locator('#demo-live').textContent(), new RegExp(escape(await page.locator(`#demo-${id} b`).textContent())), `${label}: step announced`);
  checks++;
}
const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// The spot to press is a real button with a name, at least 44px on touch, and fully inside the picture and the screen.
async function pressable(page, id, label, touch) {
  const hot = page.locator('#demo-hot');
  await page.waitForTimeout(1250); // the camera has arrived
  assert.equal(await hot.getAttribute('aria-label'), await page.locator(`#demo-${id} .demo-do`).textContent(), `${label}: the spot is named after the app button`);
  const box = await hot.boundingBox(), frame = await page.locator('#demo-cam').boundingBox(), view = page.viewportSize();
  assert.ok(box.x >= frame.x - 1 && box.y >= frame.y - 1 && box.x + box.width <= frame.x + frame.width + 8 && box.y + box.height <= frame.y + frame.height + 8, `${label}: the spot is inside the picture ${JSON.stringify(box)} ${JSON.stringify(frame)}`);
  assert.ok(box.y >= 0 && box.y + box.height <= view.height, `${label}: the spot is on screen without scrolling further`);
  if (touch) assert.ok(box.width >= 43.5 && box.height >= 43.5, `${label}: touch target is ${box.width}x${box.height}`);
}

for (const width of [1280, 390]) {
  const touch = width < 900;
  // Loading the page asks for one demo capture, and nothing moves while the demo is off screen.
  let { context, page, errors, shots } = await open(width);
  const flows = await page.evaluate(() => [...document.querySelectorAll('#demo .demo-chap')].map(chip => {
    const steps = []; let id = `${chip.dataset.flow}-1`;
    while (id) { steps.push(id); id = document.querySelector(`#demo-${id}`)?.dataset.to; }
    return [chip.dataset.flow, steps];
  }));
  assert.equal(flows.length, 4, 'the demo has four chapters');
  const [firstFlow, firstSteps] = flows[0];
  await page.waitForTimeout(3200);
  assert.deepEqual([...new Set(shots)], [`demo-${firstFlow}-1`], `${width}: one demo capture on load`);
  await shown(page, `${firstFlow}-1`, `${width} load`);

  // The whole window fits on the screen, so nothing to press can sit below the edge.
  await toView(page);
  const win = await page.locator('#win').boundingBox();
  assert.ok(win.y >= 0 && win.y + win.height <= page.viewportSize().height, `${width}: the window fits the screen (${Math.round(win.y)}..${Math.round(win.y + win.height)})`);

  // On screen it plays itself: the pointer presses the real button and the next screen comes.
  await waitFor(page, firstSteps[1], 9000);
  assert.equal(await page.locator(`.demo-chap[data-flow="${firstFlow}"]`).getAttribute('aria-current'), 'true');
  checks++;

  // Pause holds it; Play lets it go on.
  await pause(page);
  assert.equal(await page.locator('#demo-pause span:not([hidden])').textContent(), 'Play the demo');
  const held = await current(page);
  await page.waitForTimeout(6500);
  assert.equal(await current(page), held, `${width}: paused, the story waits`);
  await pause(page);
  assert.equal(await page.locator('#demo-pause span:not([hidden])').textContent(), 'Pause the demo');
  await page.waitForFunction(step => document.querySelector('#demo-steps li.on')?.id !== `demo-${step}`, held, { timeout: 9000 });
  await pause(page);
  checks++;

  // Every chapter, by pressing the real button on each screen.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (const [flow, steps] of flows) {
    await page.locator(`.demo-chap[data-flow="${flow}"]`).click();
    for (let index = 0; index < steps.length; index++) {
      const id = steps[index], label = `${width} ${id}`;
      await shown(page, id, label);
      assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), height, `${label}: the page does not jump`);
      if (touch) assert.equal(await page.locator(`#demo-${id} b`).isVisible(), true, `${label}: the caption shows under the picture`);
      else assert.equal(await page.locator('#demo-note b').textContent(), await page.locator(`#demo-${id} b`).textContent(), `${label}: the note shows the step`);
      if (index < steps.length - 1) { await pressable(page, id, label, touch); await page.locator('#demo-hot').click(); }
      else assert.equal(await page.locator('#demo-hot').isHidden(), true, `${label}: the last screen has nothing to press`);
    }
  }

  // A click anywhere else in the window also moves on: the pointer presses the button for you.
  await page.locator(`.demo-chap[data-flow="${firstFlow}"]`).click();
  await shown(page, firstSteps[0], `${width} anywhere`);
  await page.locator('#demo-cam').click({ position: { x: 30, y: 30 } });
  await shown(page, firstSteps[1], `${width} anywhere, next`);
  // The agent can be left to finish instead of being stopped.
  await page.locator('.demo-chap[data-flow="chat"]').click();
  await page.locator('#demo-hot').click();
  await shown(page, 'chat-2', `${width} working`);
  await page.locator('#demo-cam').click({ position: { x: 30, y: 30 } });
  await shown(page, 'chat-4', `${width} finished`);
  // From a last screen a click opens the next chapter.
  await page.locator('#demo-cam').click({ position: { x: 30, y: 30 } });
  await shown(page, `${flows[2][0]}-1`, `${width} next chapter`);

  // Keyboard only: Enter on a chapter, Tab to the spot, Enter through the screens; the story waits while focus is inside.
  await page.reload({ waitUntil: 'load' });
  await toView(page);
  const [lastFlow, lastSteps] = flows[flows.length - 1];
  await page.locator(`.demo-chap[data-flow="${lastFlow}"]`).focus();
  await page.keyboard.press('Enter');
  await shown(page, lastSteps[0], `${width} keyboard`);
  await page.waitForTimeout(6000);
  assert.equal(await current(page), lastSteps[0], `${width}: with keyboard focus inside, nothing moves by itself`);
  await page.keyboard.press('Tab');
  for (let index = 1; index < lastSteps.length; index++) {
    assert.equal(await page.evaluate(() => document.activeElement.id), 'demo-hot', `${width}: focus is on the spot`);
    await page.keyboard.press('Enter');
    await shown(page, lastSteps[index], `${width} keyboard ${lastSteps[index]}`);
  }
  assert.equal(await page.evaluate(() => document.activeElement.dataset.flow), lastFlow, `${width}: at the end focus rests on the chapter`);
  assert.deepEqual(errors, [], `${width}: no page errors`);
  await context.close();

  // Reduced motion: nothing plays by itself, there is no pause button, and pressing still works.
  ({ context, page, errors } = await open(width, { reducedMotion: 'reduce' }));
  await toView(page);
  await page.waitForTimeout(6000);
  assert.equal(await current(page), firstSteps[0], `${width}: reduced motion does not autoplay`);
  assert.equal(await page.locator('#demo-pause').isVisible(), false);
  await pressable(page, firstSteps[0], `${width} reduced motion`, touch);
  await page.locator('#demo-cam').click({ position: { x: 30, y: 30 } });
  await shown(page, firstSteps[1], `${width} reduced motion, next`);
  assert.deepEqual(errors, []);
  await context.close();

  // Without JavaScript the first capture shows and none of the controls do.
  ({ context, page } = await open(width, { javaScriptEnabled: false }));
  assert.equal(await page.locator('#demo-film img').isVisible(), true);
  for (const part of ['.demo-bar', '#demo-hot', '#demo-note', '#demo-steps', '.demo-hint']) assert.equal(await page.locator(part).isVisible(), false, `${width} no JS: ${part} is hidden`);
  await context.close();
  checks++;
}

await browser.close();
server.close();
console.log(`home demo: ${checks} checks at 1280 and 390 px by pointer, touch and keyboard; no errors`);
