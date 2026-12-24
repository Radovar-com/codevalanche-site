// Draws the share images for /compare/ into src/assets/compare/. Run by hand after changing a name or a tally:
//   node scripts/compare-images.mjs [path to Chrome]
import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { APPS, tally } from '../content/compare/apps.mjs';

const root = new URL('../', import.meta.url);
const font = async name => `data:font/woff2;base64,${(await readFile(new URL(`src/assets/fonts/${name}`, root))).toString('base64')}`;
const logo = (await readFile(new URL('src/assets/favicon.svg', root))).toString('base64');
const geist = await font('geist-4.woff2');

const frame = (tint, body) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:G;src:url(${geist}) format("woff2");font-weight:100 900}
*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;padding:64px 72px;position:relative;overflow:hidden;color:#f2f4f3;font-family:G;background:radial-gradient(60% 90% at 0 0,rgba(110,231,208,.2),transparent 70%),radial-gradient(65% 100% at 100% 60%,rgba(${tint},.25),transparent 70%),#0a0b0c}
.logo{display:flex;align-items:center;gap:14px;font-size:25px;font-weight:500}.logo img{width:38px}
h1{margin-top:62px;font-weight:500;font-size:112px;line-height:1.02;letter-spacing:-.055em}h1 i{display:block;font-style:normal;font-size:30px;letter-spacing:0;color:#8a9193;margin:10px 0 6px 8px}h1 b{font-weight:500;color:rgb(${tint})}h1 em{font-style:normal;color:#747c7e}
.bar{position:absolute;left:72px;right:72px;bottom:64px;display:flex;gap:8px}.bar u{flex:1;height:22px;border-radius:5px;background:#33393b}.bar .us{background:#6ee7d0}.bar .them{background:rgb(${tint})}
.count{position:absolute;left:72px;right:72px;bottom:104px;display:flex;justify-content:space-between;font-size:25px;color:#aeb5b6}
</style><div class="logo"><img src="data:image/svg+xml;base64,${logo}">Codevalanche</div>${body}`;

const browser = await chromium.launch({ executablePath: process.argv[2] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await mkdir(new URL('src/assets/compare/', root), { recursive: true });
const draw = async (name, html) => {
  await page.setContent(html); await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: new URL(`src/assets/compare/${name}.jpg`, root).pathname, type: 'jpeg', quality: 88 });
};
for (const app of APPS) {
  const result = tally(app);
  const bar = ['us', 'even', 'unknown', 'them'].flatMap(key => result[key].map(() => `<u class="${key}"></u>`)).join('');
  await draw(app.slug, frame(app.tint, `<h1>Codevalanche<i>vs</i><b>${app.name}</b></h1><p class="count"><span>${result.us.length} more in Codevalanche</span><span>${result.them.length} more in ${app.name}</span></p><div class="bar">${bar}</div>`));
}
await draw('index', frame('122,167,255', `<h1 style="font-size:104px"><em>Eight apps for<br>coding agents.</em><br>Which one is yours?</h1>`));
await browser.close();
