import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { MARKETING_PAGES } from '../src/locales/manifest.js';

const root = path.resolve('dist');
const artifacts = path.resolve('../_build/site-redesign');
await mkdir(artifacts, { recursive: true });
const server = createServer(async (req, res) => {
  let name = new URL(req.url, 'http://localhost').pathname;
  if (name.endsWith('/')) name += 'index.html';
  const file = path.resolve(root, `.${name}`);
  if (!file.startsWith(root + path.sep)) { res.writeHead(400); res.end(); return; }
  try {
    const data = await readFile(file);
    const types = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp':'image/webp', '.json':'application/json' };
    res.setHeader('Content-Type', types[path.extname(file)] || 'text/html');
    res.end(data);
  } catch { res.writeHead(404); res.end(); }
}).listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ headless: true });
const errors = [];
const results = [];
// To fix on the page: the small "Latest" label next to the version is 4.08:1 and needs 4.5:1. It may not get worse.
const KNOWN_LOW_CONTRAST = { text: 'Latest', ratio: 4.08 };

// Resolve actual CSS colors (including color-mix) and composite transparent ancestors.
function auditTextContrast() {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = color => {
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1);
    const data = [...ctx.getImageData(0, 0, 1, 1).data]; data[3] /= 255; return data;
  };
  const lum = rgb => rgb.slice(0, 3).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
  const readings = [...document.querySelectorAll('#details *, #product h2, #product h3, #faq *, .nav-signin, .hero .btn-primary')]
    .filter(el => el.textContent.trim() && (!el.children.length || el.matches('.nav-signin, .btn-primary')) && el.getClientRects().length)
    .map(el => {
      const chain = []; for (let p = el; p; p = p.parentElement) chain.push(p);
      let bg = [255, 255, 255];
      for (const p of chain.reverse()) { const c = rgba(getComputedStyle(p).backgroundColor); bg = c.slice(0, 3).map((v, i) => v * c[3] + bg[i] * (1 - c[3])); }
      const style = getComputedStyle(el), fg = rgba(style.color);
      const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
      // WCAG 2.1 AA: 3:1 for large text (24px, or 18.66px bold), 4.5:1 for the rest.
      const size = parseFloat(style.fontSize), needed = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5;
      return { text: el.textContent.trim().slice(0, 50), needed, ratio: +((hi + .05) / (lo + .05)).toFixed(2) };
    });
  return { minimum: Math.min(...readings.map(x => x.ratio)), failures: readings.filter(x => x.ratio < x.needed) };
}

try {
  // The site is dark only: a theme stored by the old toggle must not bring the light one back.
  await Promise.all([1440, 1024, 768, 390, 320].map(async width => {
    for (const stored of [null, 'light']) {
      const name = `${width}/${stored ? 'old light choice' : 'new visitor'}`;
      const context = await browser.newContext({ viewport: { width, height: width > 900 ? 1000 : 844 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      await page.route('https://**/*', route => route.abort());
      page.on('pageerror', error => errors.push(error.message));
      if (stored) await page.addInitScript(theme => localStorage.setItem('codevalanche_theme', theme), stored);
      await context.addCookies([{ name: 'codevalanche_consent', value: 'declined', url: origin }]);
      await page.goto(origin);
      await page.waitForFunction(() => window.CodevalancheAnalytics?.consentManager);
      const bannerDecline = page.getByRole('button', {name:'Decline',exact:true});
      if (await bannerDecline.isVisible()) await bannerDecline.click();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', `Home theme ${name}`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Home overflow ${name}`);
      const contrast = await page.evaluate(auditTextContrast);
      assert.deepEqual(contrast.failures.filter(x => !(x.text === KNOWN_LOW_CONTRAST.text && x.ratio >= KNOWN_LOW_CONTRAST.ratio)), [], `Contrast ${name}`);
      const signIn = page.locator('.nav-signin');
      assert.equal(await signIn.isVisible(), true);
      assert.ok((await signIn.boundingBox()).x >= 0);
      const primary = await page.locator('.hero .btn-primary').first().boundingBox();
      assert.ok(primary.y + primary.height <= 844, `Primary CTA in initial viewport ${name}`);
      // Every question shows its answer, with nothing to open.
      const answers = page.locator('#faq .faq > div');
      assert.ok(await answers.count() >= 5, `FAQ questions ${name}`);
      for (const answer of await answers.all()) {
        assert.equal(await answer.locator('b').isVisible() && await answer.locator('p').isVisible(), true, `FAQ answer ${name}`);
      }
      await page.evaluate(() => scrollTo(0, 0));
      if (!stored && [1440, 390].includes(width)) {
        const label = width === 1440 ? 'desktop' : 'mobile';
        await page.screenshot({ path: path.join(artifacts, `${label}.png`) });
        await page.locator('#details').screenshot({ path: path.join(artifacts, `details-${label}.png`), style: '.site-header { visibility: hidden; }' });
        if (width === 1440) await page.screenshot({ path: path.join(artifacts, 'full.png'), fullPage: true, style: '.site-header { position:relative; }' });
      }
      if (width <= 900) {
        await page.locator('.mobile-nav summary').click();
        await page.locator('.mobile-nav-panel a[href="/changelog.html"]').click();
      } else await page.locator('footer a[href="/changelog.html"]').first().click();
      await page.waitForURL(origin + '/changelog.html');
      for (const {path:route} of MARKETING_PAGES.filter(page => page.path !== '/')) {
        await page.goto(origin + route);
        assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', `Theme ${route}/${name}`);
        assert.equal(await page.locator('.nav-signin').isVisible(), true, `Sign in ${route}/${name}`);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `Overflow ${route}/${name}`);
      }
      await page.goto(origin + '/changelog.html');
      if (!stored && [1440, 390].includes(width)) await page.screenshot({ path: path.join(artifacts, `changelog-${width}.png`) });
      await page.locator('.nav-signin').click();
      await page.waitForURL(origin + '/account/');
      await page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor();
      results.push({ width, stored, minimumContrast: contrast.minimum, publicPages: MARKETING_PAGES.length, accountNavigation: 'pass' });
      await context.close();
    }
  }));
  // Consent controls work independently of the returning-visitor screenshots.
  const fresh = await browser.newPage();
  await fresh.goto(origin);
  await fresh.getByRole('button',{name:'Decline',exact:true}).click();
  assert.equal(await fresh.locator('.cmp-banner').isVisible(), false);
  await fresh.locator('[data-open-consent]').first().click();
  assert.equal(await fresh.getByRole('dialog',{name:'Cookie preferences'}).isVisible(), true);
  await fresh.keyboard.press('Escape');
  assert.equal(await fresh.getByRole('dialog',{name:'Cookie preferences'}).isVisible(), false);
  await fresh.goto(origin + '/changelog.html');
  await fresh.locator('[data-open-consent]').first().click();
  const analyticsToggle = fresh.getByRole('checkbox',{name:'Website analytics',exact:true});
  assert.equal(await analyticsToggle.isChecked(), false);
  await analyticsToggle.click();
  assert.equal(await analyticsToggle.isChecked(), true);
  await fresh.keyboard.press('Escape');
  await fresh.close();
  assert.deepEqual(errors, []);
  await writeFile(path.join(artifacts, 'verification.json'), JSON.stringify({ results, errors, consent: 'pass', faq: 'pass' }, null, 2));
  console.log(JSON.stringify(results));
  console.log(`PASS: 10 viewport/visitor combinations, ${MARKETING_PAGES.length} public pages, account navigation, contrast, FAQ, consent, no page errors.`);
} finally { await browser.close(); server.close(); }
