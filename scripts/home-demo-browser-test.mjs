// The app window in the homepage hero is a mock built in the page, filled with sample projects. This drives it the way a
// visitor would, at desktop and phone width: projects, tasks, sending, stopping, approvals, questions, menus, panes, boards.
// Run after `npm run build`: node scripts/home-demo-browser-test.mjs
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve('dist');
const types = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.json': 'application/json', '.webm': 'video/webm', '.mp4': 'video/mp4' };
const server = createServer(async (req, res) => {
  let name = new URL(req.url, 'http://localhost').pathname;
  if (name.endsWith('/')) name += 'index.html';
  const file = path.resolve(root, `.${name}`);
  if (!file.startsWith(root + path.sep)) { res.writeHead(400); res.end(); return; }
  try { const data = await readFile(file);
    res.setHeader('Content-Type', types[path.extname(file)] || 'text/html');
    // videos are read in parts, as on the real host
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    res.setHeader('Accept-Ranges', 'bytes');
    if (!range) { res.end(data); return; }
    const from = Number(range[1]), to = range[2] ? Math.min(Number(range[2]), data.length - 1) : data.length - 1;
    res.writeHead(206, { 'Content-Range': `bytes ${from}-${to}/${data.length}`, 'Content-Length': to - from + 1 });
    res.end(data.subarray(from, to + 1));
  }
  catch { res.writeHead(404); res.end(); }
}).listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true });
let checks = 0;
const ok = (value, message) => { assert.ok(value, message); checks += 1; };
const same = (a, b, message) => { assert.equal(a, b, message); checks += 1; };

async function open(width, options = {}, pathname = '/') {
  const context = await browser.newContext({ viewport: { width, height: width > 900 ? 800 : 844 }, hasTouch: width < 900, isMobile: width < 900, ...options });
  await context.addCookies([{ name: 'codevalanche_consent', value: 'declined', url: origin }]);
  const page = await context.newPage();
  const errors = [];
  await page.route('https://**/*', route => route.abort());
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error' && !/ERR_FAILED|Failed to load resource|delivered via a <meta> element/.test(message.text())) errors.push(message.text()); });
  await page.goto(origin + pathname, { waitUntil: 'load' });
  await page.evaluate(() => scrollTo(0, document.querySelector('#cvm').getBoundingClientRect().top + scrollY - 76));
  return { context, page, errors };
}
const state = (page, id) => page.evaluate(conv => document.querySelector(`.cvm-conv[data-conv="${conv}"]`).dataset.s, id);
const until = (page, id, s, timeout = 25000) => page.waitForFunction(([conv, want]) => document.querySelector(`.cvm-conv[data-conv="${conv}"]`).dataset.s === want, [id, s], { timeout });
const shown = (page, selector) => page.evaluate(sel => { const el = document.querySelector(sel); return !!el && el.offsetParent !== null && getComputedStyle(el).visibility !== 'hidden'; }, selector);
const tap = (page, selector) => page.locator(selector).first().click();
const phone = width => width < 900;
async function openTask(page, width, id) {
  if (phone(width) && !(await shown(page, `.cvm-side:not([hidden]) .cvm-task[data-open="${id}"]`))) await tap(page, '#cvm-burger');
  if (phone(width)) await page.waitForTimeout(260);
  await tap(page, `.cvm-side:not([hidden]) .cvm-task[data-open="${id}"]`);
}

for (const width of [1280, 390]) {
  const { context, page, errors } = await open(width);
  const at = `${width}px`;

  // the guided path opens the right place and follows what the visitor does; the demo stays free to use
  {
    const guided = await open(width);
    const g = guided.page;
    const step = name => g.locator(`#guide [data-guide="${name}"]`);
    const says = () => g.locator('#guide [data-say]:not([hidden])').getAttribute('data-say');
    const done = name => step(name).evaluate(el => el.classList.contains('done'));
    same(await says(), 'start', `${at}: the guide starts with an invitation`);
    await step('task').click();
    ok(await shown(g, '.cvm-conv[data-conv="t-chart"]'), `${at}: step one opens a conversation`);
    same(await done('task'), false, `${at}: opening it is not yet a task given`);
    await tap(g, '#cvm-send');
    same(await done('task'), true, `${at}: sending the message completes step one`);
    await step('approve').click();
    await tap(g, '.cvm-conv[data-conv="t-banner"] [data-allow="once"]');
    same(await done('approve'), true, `${at}: answering the command completes step two`);
    await step('changes').click();
    ok(await shown(g, '.cvm-pn[data-kind="changes"][data-proj="trail"]'), `${at}: step three shows the changed files`);
    same(await says(), 'end', `${at}: the guide ends with the download`);
    await tap(g, '#demo-reset');
    same(await says(), 'start', `${at}: Start again resets the guide`);
    ok(await g.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${at}: the guide fits the page`);

    // recordings play only on screen and can be paused
    const clip = g.locator('#annotate video');
    same(await clip.evaluate(v => v.paused), true, `${at}: a recording off screen does not play`);
    await clip.scrollIntoViewIfNeeded();
    await g.evaluate(() => document.querySelector('#annotate video').scrollIntoView({ block: 'center', behavior: 'instant' }));
    await g.waitForFunction(() => { const v = document.querySelector('#annotate video'); return !v.paused && v.currentTime > 0; });
    await g.locator('#annotate [data-clip-toggle]').click();
    same(await clip.evaluate(v => v.paused), true, `${at}: the recording can be paused`);

    // the film waits for a click: nothing is downloaded before it, then it plays with the browser's controls
    const film = g.locator('#film video');
    await film.scrollIntoViewIfNeeded();
    same(await film.evaluate(v => v.paused && v.readyState === 0 && !v.controls), true, `${at}: the film waits for a click`);
    await g.locator('[data-film-play]').click();
    await g.waitForFunction(() => { const v = document.querySelector('#film video'); return !v.paused && v.currentTime > 0; });
    same(await film.evaluate(v => v.controls && document.querySelector('[data-film-play]').hidden), true, `${at}: the film plays with controls`);
    await film.evaluate(v => { v.pause(); v.currentTime = v.duration - 0.2; return v.play(); });
    await g.waitForFunction(() => !document.querySelector('[data-film-play]').hidden);
    same(guided.errors.join('\n'), '', `${at}: no errors in the guide`);
    await guided.context.close();
  }

  // the window is full from the first look: three projects, a Coordinator and seven tasks, a conversation on screen
  same(await page.locator('#cvm .cvm-tab').count(), 3, `${at}: three project tabs`);
  same(await page.locator('#cvm .cvm-side:not([hidden]) .cvm-task').count(), 8, `${at}: Coordinator and seven tasks in the first project`);
  ok((await page.locator('#cvm .cvm-conv:not([hidden])').innerText()).length > 300, `${at}: the first conversation is full`);
  const thin = await page.evaluate(() => [...document.querySelectorAll('#cvm .cvm-conv')].filter(c => [...c.children].filter(n => !n.hidden && !n.matches('.cvm-live,.cvm-stopped,i')).length < 1).map(c => c.dataset.conv));
  same(thin.join(), '', `${at}: no conversation starts empty`);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${at}: the page does not scroll sideways`);
  if (!phone(width)) {
    const ys = await page.evaluate(() => [...document.querySelectorAll('#cvm .cvm-rrail button')].map(b => b.getBoundingClientRect().top));
    ok(ys.length === 7 && ys.every((y, i) => !i || Math.abs(y - ys[i - 1] - 38) <= 2), `${at}: the seven pane buttons sit 38 px apart, as in the app`);
  }

  // every task of every project opens a filled conversation
  for (const proj of ['trail', 'lumen', 'meridian']) {
    await tap(page, `#cvm .cvm-tab[data-proj="${proj}"]`);
    same(await page.locator(`#cvm .cvm-tab[data-proj="${proj}"]`).getAttribute('aria-pressed'), 'true', `${at}: ${proj} tab is selected`);
    const ids = await page.evaluate(() => [...document.querySelectorAll('#cvm .cvm-side:not([hidden]) .cvm-task')].map(t => t.dataset.open));
    ok(ids.length >= 7, `${at}: ${proj} lists its tasks`);
    for (const id of ids) {
      await openTask(page, width, id);
      const text = await page.locator('#cvm-col .cvm-conv:not([hidden])').innerText();
      same(await page.locator('#cvm-col .cvm-conv:not([hidden])').getAttribute('data-conv'), id, `${at}: ${id} is on screen`);
      ok(text.trim().length > 120, `${at}: ${id} shows content at once`);
    }
  }
  await tap(page, '#cvm .cvm-tab[data-proj="trail"]');

  // an approval: Allow once lets the agent finish, and the Coordinator that waited for it wraps up
  await openTask(page, width, 't-banner');
  same(await state(page, 't-banner'), 'ok', `${at}: the banner task waits for an approval`);
  ok(await shown(page, '.cvm-conv[data-conv="t-banner"] .cvm-approve'), `${at}: the approval card is on screen`);
  await tap(page, '.cvm-conv[data-conv="t-banner"] [data-allow="once"]');
  same(await state(page, 't-banner'), 'run', `${at}: the agent runs after Allow once`);
  await until(page, 't-banner', 'ver', 40000); checks += 1;
  await until(page, 't-coord', 'ver', 40000); checks += 1;
  same(await page.locator('.cvm-side .cvm-task[data-open="t-coord"] .cb samp').textContent(), '3/3', `${at}: the Coordinator card counts three verified agents`);

  // a question: one tap answers it and the agent goes on
  await openTask(page, width, 't-es');
  same(await state(page, 't-es'), 'ask', `${at}: the translation task asks a question`);
  await tap(page, '.cvm-conv[data-conv="t-es"] [data-answer]');
  await until(page, 't-es', 'done'); checks += 1;

  // Send with the prepared follow-up, then Stop and continue
  await openTask(page, width, 't-chart');
  ok((await page.inputValue('#cvm-in')).length > 5, `${at}: a follow-up is ready in the composer`);
  same(await page.locator('#cvm-send').getAttribute('data-mode'), 'send', `${at}: the round button sends`);
  await tap(page, '#cvm-send');
  same(await state(page, 't-chart'), 'run', `${at}: the agent works after Send`);
  await page.waitForFunction(() => document.querySelector('#cvm-send').dataset.mode === 'stop'); checks += 1;
  await tap(page, '#cvm-send');
  same(await state(page, 't-chart'), 'stop', `${at}: Stop stops the agent`);
  ok(await shown(page, '.cvm-conv[data-conv="t-chart"] .cvm-stopped'), `${at}: the conversation says it was stopped`);
  await page.locator('#cvm-in').press('Enter');
  same(await state(page, 't-chart'), 'run', `${at}: Enter continues the work`);
  await until(page, 't-chart', 'done'); checks += 1;

  // a message of the visitor's own gets an honest answer
  await page.fill('#cvm-in', 'Add a dark theme');
  await page.locator('#cvm-in').press('Enter');
  await page.waitForSelector('.cvm-conv[data-conv="t-chart"] .cvm-p.note'); checks += 1;
  ok((await page.locator('.cvm-conv[data-conv="t-chart"] .cvm-user').last().innerText()).includes('Add a dark theme'), `${at}: the visitor's message is in the conversation`);

  // model and permission menus
  await tap(page, '#cvm-model');
  ok(await shown(page, '#cvm-models'), `${at}: the model menu opens`);
  await page.fill('#cvm-q', 'gpt');
  same(await page.locator('#cvm-models [data-model]:not([hidden])').count(), 3, `${at}: the search keeps the three GPT models`);
  await tap(page, '#cvm-models [data-model="GPT-6-Sol"]');
  same(await page.locator('#cvm-model samp').innerText(), 'GPT-6-Sol', `${at}: the composer shows the chosen model`);
  same(await page.locator('.cvm-side .cvm-task[data-open="t-chart"] .md samp').textContent(), 'GPT-6-Sol', `${at}: the task card shows the chosen model`);
  await tap(page, '#cvm-perm');
  ok(await shown(page, '#cvm-perms'), `${at}: the permission menu opens`);
  await tap(page, '#cvm-perms .pg:not([hidden]) [data-perm="Full access"]');
  same(await page.locator('#cvm-perm samp').innerText(), 'Full access', `${at}: the composer shows the chosen permission`);
  await page.keyboard.press('Escape');

  // the panes of the right rail
  for (const kind of ['files', 'changes', 'browser', 'terminal', 'chat', 'artifacts']) {
    await tap(page, `#cvm .cvm-rrail [data-pane="${kind}"]`);
    ok(await shown(page, `#cvm-aside .cvm-pn[data-kind="${kind}"][data-proj="trail"]`), `${at}: the ${kind} pane opens`);
    ok((await page.locator(`#cvm-aside .cvm-pn[data-kind="${kind}"][data-proj="trail"]`).textContent()).trim().length > 60, `${at}: the ${kind} pane has content`);
  }
  await tap(page, '#cvm .cvm-rrail [data-pane="files"]');
  await tap(page, '#cvm-aside .cvm-pn[data-kind="files"][data-proj="trail"] [data-file="pkgfile"]');
  ok((await page.locator('#cvm-aside .cvm-pn[data-kind="files"][data-proj="trail"] .fb:not([hidden])').innerText()).includes('trailhead'), `${at}: another file opens`);
  await tap(page, '#cvm .cvm-rrail [data-pane="changes"]');
  await tap(page, '#cvm-aside .cvm-pn[data-kind="changes"][data-proj="trail"] [data-commit]');
  same(await page.locator('#cvm .cvm-rrail .bdg').innerText(), '', `${at}: Commit clears the changes badge`);
  await tap(page, '#cvm .cvm-rrail [data-pane="chat"]');
  await page.fill('#cvm-aside .cvm-pn[data-kind="chat"][data-proj="trail"] .cvm-sin', 'Where are the tests?');
  await page.locator('#cvm-aside .cvm-pn[data-kind="chat"][data-proj="trail"] .cvm-sin').press('Enter');
  await page.waitForSelector('#cvm-aside .cvm-pn[data-kind="chat"][data-proj="trail"] .cvm-p.note'); checks += 1;
  await tap(page, '#cvm-aside-x');
  ok(!(await shown(page, '#cvm-aside')), `${at}: the pane closes`);

  // the Coordinator's report opens its agent's task
  await openTask(page, width, 't-coord');
  await tap(page, '.cvm-conv[data-conv="t-coord"] [data-agent-open="t-tiles"]');
  if (phone(width)) same(await page.locator('#cvm-col .cvm-conv:not([hidden])').getAttribute('data-conv'), 't-tiles', `${at}: the agent's task opens`);
  else ok(await shown(page, '#cvm-aconv .cvm-conv[data-conv="t-tiles"]'), `${at}: the agent's task opens beside the Coordinator`);

  // boards, in the order of the app: Projects, Tasks, Pages, Arcade, Automations
  same(await page.locator('#cvm .cvm-lrail [data-board]').evaluateAll(nodes => nodes.map(node => node.dataset.board).join()), 'projects,tasks,pages,arcade,auto', `${at}: the five sections are in the left bar`);
  if (phone(width)) { await tap(page, '#cvm-burger'); await page.waitForTimeout(260); await tap(page, '.cvm-side:not([hidden]) .cvm-mnav [data-board="projects"]'); }
  else await tap(page, '#cvm .cvm-lrail [data-board="projects"]');
  ok(await shown(page, '.cvm-board[data-board="projects"]'), `${at}: the Projects page opens`);
  await tap(page, '.cvm-board[data-board="projects"] .ptile[data-goproj="meridian"]');
  same(await page.locator('#cvm .cvm-tab[data-proj="meridian"]').getAttribute('aria-pressed'), 'true', `${at}: a project tile opens the project`);
  if (phone(width)) { await tap(page, '#cvm-burger'); await page.waitForTimeout(260); await tap(page, '.cvm-side:not([hidden]) .cvm-mnav [data-board="tasks"]'); }
  else await tap(page, '#cvm .cvm-lrail [data-board="tasks"]');
  ok(await shown(page, '.cvm-board[data-board="tasks"] .tcard'), `${at}: the Tasks page opens`);
  for (const name of ['pages', 'arcade']) {
    await tap(page, '#cvm .cvm-tab[data-proj="meridian"]');
    if (phone(width)) { await tap(page, '#cvm-burger'); await page.waitForTimeout(260); await tap(page, `.cvm-side:not([hidden]) .cvm-mnav [data-board="${name}"]`); }
    else await tap(page, `#cvm .cvm-lrail [data-board="${name}"]`);
    ok(await shown(page, `.cvm-board[data-board="${name}"]`), `${at}: the ${name} page opens`);
    await page.waitForFunction(board => [...document.querySelectorAll(`.cvm-board[data-board="${board}"] img`)].slice(0, 2).every(image => image.complete && image.naturalWidth > 0), name);
  }
  await tap(page, '#cvm .cvm-tab[data-proj="meridian"]');
  if (phone(width)) { await tap(page, '#cvm-burger'); await page.waitForTimeout(260); await tap(page, '.cvm-side:not([hidden]) .cvm-mnav [data-board="auto"]'); }
  else await tap(page, '#cvm .cvm-lrail [data-board="auto"]');
  const sw = page.locator('.cvm-board[data-board="auto"] .sw').first();
  const before = await sw.getAttribute('aria-checked'); await sw.click();
  ok((await sw.getAttribute('aria-checked')) !== before, `${at}: an automation switch flips`);
  await tap(page, '#cvm .cvm-tab[data-proj="meridian"]');

  // the second approval and the Coordinator's question, in another project
  await openTask(page, width, 'm-coord');
  await tap(page, '.cvm-conv[data-conv="m-coord"] [data-answer]');
  await until(page, 'm-keys', 'run'); checks += 1;
  await openTask(page, width, 'm-migr');
  await tap(page, '.cvm-conv[data-conv="m-migr"] [data-allow="deny"]');
  same(await state(page, 'm-migr'), 'stop', `${at}: Deny stops the task`);
  ok(await shown(page, '.cvm-conv[data-conv="m-migr"] .cvm-denied'), `${at}: the conversation says nothing was run`);

  // a control outside the demo says so; Start again restores the first look
  if (!phone(width)) { await tap(page, '#cvm-me'); ok(await shown(page, '#cvm-acct'), `${at}: the account card opens`); await page.keyboard.press('Escape'); }
  await tap(page, '#cvm .crow [data-na]');
  ok(await shown(page, '#cvm-toast'), `${at}: a control outside the demo says so`);
  await tap(page, '#demo-reset');
  same(await state(page, 't-banner'), 'ok', `${at}: Start again restores the approval`);
  same(await page.locator('#cvm .cvm-tab[data-proj="trail"]').getAttribute('aria-pressed'), 'true', `${at}: Start again returns to the first project`);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${at}: still no sideways scroll at the end`);

  same(errors.join('\n'), '', `${at}: no errors on the page`);
  await context.close();
}

// with reduced motion the window still answers
{
  const { context, page, errors } = await open(1280, { reducedMotion: 'reduce' });
  await tap(page, '.cvm-side:not([hidden]) .cvm-task[data-open="t-banner"]');
  await tap(page, '.cvm-conv[data-conv="t-banner"] [data-allow="once"]');
  await until(page, 't-banner', 'ver', 40000); checks += 1;
  same(errors.join('\n'), '', 'reduced motion: no errors on the page');
  await context.close();
}

// in another language the window's own labels are translated, the chip under the message box included
{
  const { context, page, errors } = await open(1280, {}, '/ro/');
  await tap(page, '.cvm-side:not([hidden]) .cvm-task[data-open="t-chart"]');
  await tap(page, '#cvm-perm');
  const chip = (await page.locator('#cvm-perm samp').textContent()).trim();
  same(chip, (await page.locator('#cvm-perms [aria-checked="true"] b').textContent()).trim(), 'ro: the permission chip shows the menu label');
  ok(chip && chip !== 'Accept edits', 'ro: the permission chip is translated');
  same(errors.join('\n'), '', 'ro: no errors on the page');
  await context.close();
}

// in a right-to-left language the window stays centered, keeps the app's left-to-right layout and still answers
for (const width of [1280, 390]) {
  const { context, page, errors } = await open(width, {}, '/ar/');
  const box = await page.evaluate(() => { const r = document.querySelector('#cvm').getBoundingClientRect(); return { left: r.left, right: innerWidth - r.right, dir: getComputedStyle(document.querySelector('#cvm')).direction }; });
  ok(box.left >= 0 && box.right >= 0 && Math.abs(box.left - box.right) <= 2, `ar ${width}: the window is centered (${box.left} / ${box.right})`);
  same(box.dir, 'ltr', `ar ${width}: the window keeps the app's layout`);
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `ar ${width}: no sideways scroll`);
  await tap(page, '#cvm .cvm-tab[data-proj="lumen"]');
  same(await page.locator('#cvm .cvm-tab[data-proj="lumen"]').getAttribute('aria-pressed'), 'true', `ar ${width}: a project tab opens`);
  same(errors.join('\n'), '', `ar ${width}: no errors on the page`);
  await context.close();
}

await browser.close();
server.close();
console.log(`home demo: ${checks} checks at 1280 and 390 px, in three languages (one right-to-left); no errors`);
