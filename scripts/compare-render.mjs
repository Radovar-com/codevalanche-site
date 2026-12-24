// Renders /compare/ and one page per app from content/compare/apps.mjs.
// Like the guides, these pages are English only: links to them carry data-english-only.
import { readFileSync } from 'node:fs';
import { parse, serializeOuter } from 'parse5';
import { ART } from '../content/guides/art.mjs';
import { APPS, COMPARE_UPDATED, OUR_VERSION, ROWS, US, tally } from '../content/compare/apps.mjs';
import { SITE_ORIGIN } from './guides-render.mjs';

export const compareFooterColumn = () => `<div class="footer-links" data-english-only><p class="footer-col-title">Compare</p>${APPS.map(app => `<a href="/compare/${app.slug}/">vs ${esc(app.name)}</a>`).join('')}<a href="/compare/">Find your app</a></div><!-- /english-only -->`;
export const compareForHome = () => `<div class="home-guides rev" data-english-only><b>Compare</b>${['claude-desktop', 'codex-app', 'cursor'].map(slug => APPS.find(app => app.slug === slug)).map(app => `<a href="/compare/${app.slug}/"><small>Codevalanche vs</small>${esc(app.name)}</a>`).join('')}<a class="more" href="/compare/">Find your app</a></div><!-- /english-only -->`;

const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = html => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
const dateLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${COMPARE_UPDATED}T00:00:00Z`));
const EVERYONE = [US, ...APPS];
const DEFAULT_NEEDS = ['agents', 'local', 'windows'];
const PRESETS = [
  ['My code stays on my PC', ['windows', 'local', 'telemetry', 'source']],
  ['I work on a Mac', ['mac', 'agents', 'source']],
  ['I answer from my phone', ['phone', 'remote', 'agents']],
  ['I talk to my agents', ['windows', 'agents', 'voice']],
];

const HUB = {
  path: '/compare/', file: 'compare/index.html', slug: 'index',
  title: 'Compare coding agent apps: find the one that fits',
  description: 'Say what you need and see which app for coding agents fits best: Codevalanche, Claude Desktop, Codex, Cursor, T3 Code, Orca, Conductor or Synara.',
};
export const COMPARE_PAGES = [HUB, ...APPS.map(app => ({ ...app, path: `/compare/${app.slug}/`, file: `compare/${app.slug}/index.html` }))]
  // llms-full.txt and the sitemap read the same fields as for guides.
  .map(page => ({ ...page, nav: page.title }));

const levelName = { y: 'Yes', p: 'Partly', n: 'No', u: 'Not mentioned' };
const mark = level => `<i class="lv ${level}" aria-hidden="true"></i>`;
const icon = body => `<svg class="ui" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const ARROW = icon('<path d="M5 12h14M13 6l6 6-6 6"/>');

/** Pieces of the app that the home page already shows, so there is one copy of each. */
const home = parse(readFileSync(new URL('../src/index.html', import.meta.url), 'utf8'));
function fromHome(test) {
  let found = null;
  const walk = node => {
    if (found) return;
    const attributes = Object.fromEntries((node.attrs ?? []).map(attribute => [attribute.name, attribute.value]));
    if (node.tagName && test(node.tagName, attributes)) { found = node; return; }
    for (const child of node.childNodes ?? []) walk(child);
  };
  walk(home);
  if (!found) throw new Error('A piece of the home page used by the comparison pages is missing');
  return serializeOuter(found);
}
const symbols = [...new Set(['u-cpu', 'u-plus', 'u-mic'])].map(id => fromHome((tag, attributes) => tag === 'symbol' && attributes.id === id)).join('');
const localScene = fromHome((tag, attributes) => tag === 'div' && attributes.class === 'stage local').replaceAll('<button ', '<button disabled ');
const voiceScene = fromHome((tag, attributes) => attributes.id === 'vstage').replace(/ id="v(stage|line|ph)"/g, ' data-v$1').replace(/\brev\b ?/, '');
const clip = (name, label) => `<div class="clip"><video data-clip muted loop playsinline preload="none" width="1440" height="900" poster="/assets/clips/${name}.webp" aria-label="${label}"><source src="/assets/clips/${name}.webm" type="video/webm"><source src="/assets/clips/${name}.mp4" type="video/mp4"></video><button class="clip-btn" type="button" data-clip-toggle hidden><span class="is-play">Play</span><span class="is-pause">Pause</span></button></div>`;

const SCENES = {
  team: ['Coordinator', `<div class="clip film"><video data-film muted playsinline preload="none" width="1600" height="1000" poster="/assets/clips/film.webp" aria-label="Film of the app: a request is split between three agents, a command waits for approval, tests pass and the changed lines are shown."><source src="/assets/clips/film.webm" type="video/webm"><source src="/assets/clips/film.mp4" type="video/mp4"></video><button class="film-btn" type="button" data-film-play hidden><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg><span>Watch it work, 82 seconds</span></button></div>`, '/how-it-works/', 'How the Coordinator works', 'Recorded in the app with a model running on the PC. Edited, with the waiting cut short.'],
  local: ['Local models', localScene, '/local-ai/', 'Local AI in Codevalanche', 'Drawn from the app’s own screen, with sample models.'],
  voice: ['Voice conversation', voiceScene, '/docs/agents/voice/', 'How voice works', 'Drawn from the app’s own message box. Needs a Claude Code model.'],
  pages: ['Pages', clip('pages', 'A page written by an agent, open in the app: a comment is added to one row and stays in the margin next to it.'), '/#pages', 'See it on the home page', 'Recorded in the app, with a sample project.'],
  private: ['Privacy', `<div class="cmp-art">${ART.privacy}</div>`, '/docs/privacy/check/', 'Check it yourself', 'Example of three tasks on three models.'],
};

const cell = ([level, text]) => `${mark(level)}<span>${text}</span>`;
const cta = `<section class="band cmp-final"><div class="frame"><h2><span class="lead">Do not take our word for it.</span> Give it one task.</h2><p>Open a folder you already have, sign in with a plan you already pay for, and watch your agents get to work. Free, open source, no account needed.</p><div class="cmp-actions"><a class="btn btn-primary" data-release-primary href="/download/"><span>Download</span></a><a class="btn btn-ghost" href="https://github.com/Radovar-com/Codevalanche" rel="noopener">Read the code</a></div></div></section>`;
const correction = `Something out of date or unfair? Write to <a href="mailto:info@radovar.com" data-contact-id="info">info@radovar.com</a>. We correct it, also when the correction is not in our favour.`;

const bar = app => {
  const result = tally(app);
  const part = (key, label) => result[key].map(id => `<i class="${key}" title="${esc(ROWS.find(row => row.id === id).name)}: ${label}"></i>`).join('');
  return `<span class="tally" aria-hidden="true">${part('us', 'more in Codevalanche')}${part('even', 'about the same')}${part('unknown', 'not known')}${part('them', `more in ${esc(app.name)}`)}</span>`;
};
const card = app => {
  const result = tally(app);
  return `<a class="vs-card" style="--t:${app.tint}" href="/compare/${app.slug}/"><small>Codevalanche vs</small><strong>${esc(app.name)}</strong><span>${esc(app.line)}</span>${bar(app)}<em>${result.us.length} for us, ${result.them.length} for them${ARROW}</em></a>`;
};

/** The finder's rule. src/compare/compare.js repeats it in the browser; a test holds the two together. */
export function rank(needs) {
  const worth = { y: 1, p: .5, n: 0, u: 0 };
  return EVERYONE.map(app => ({ app, score: needs.reduce((sum, id) => sum + worth[app.cells[id][0]], 0) }))
    .sort((a, b) => b.score - a.score || a.app.name.localeCompare(b.app.name, 'en'));
}
const half = score => `${Math.floor(score) || (score % 1 ? '' : '0')}${score % 1 ? '½' : ''}`;

function finder() {
  const groups = [...new Set(ROWS.filter(row => row.need).map(row => row.group))];
  const chips = groups.map(group => `<fieldset><legend>${group}</legend><div>${ROWS.filter(row => row.need && row.group === group).map(row => `<label><input type="checkbox" value="${row.id}"${DEFAULT_NEEDS.includes(row.id) ? ' checked' : ''}><span>${row.need}</span></label>`).join('')}</div></fieldset>`).join('');
  const ranked = rank(DEFAULT_NEEDS);
  const rows = ranked.map(({ app, score }) => `<li data-app="${app.slug}" style="--t:${app.tint}"${score === ranked[0].score ? ' class="top"' : ''}><a href="${app === US ? '/download/' : `/compare/${app.slug}/`}"><b>${esc(app.name)}</b><span class="pips">${DEFAULT_NEEDS.map(id => mark(app.cells[id][0])).join('')}</span><em>${half(score)} of ${DEFAULT_NEEDS.length}</em></a></li>`).join('');
  const data = { needs: Object.fromEntries(ROWS.filter(row => row.need).map(row => [row.id, row.need])), apps: EVERYONE.map(app => ({ slug: app.slug, name: app.name, levels: Object.fromEntries(ROWS.map(row => [row.id, app.cells[row.id][0]])) })) };
  return `<div class="finder" id="finder">
      <form class="needs" aria-label="What you need"><div class="presets" hidden data-presets><span>Start from</span>${PRESETS.map(([name, ids]) => `<button type="button" data-needs="${ids.join(',')}">${name}</button>`).join('')}</div>${chips}<a class="live" href="#ranking" hidden data-live><span></span>${ARROW}</a></form>
      <div class="ranking" id="ranking"><div class="ranking-head"><p data-verdict aria-live="polite">${verdictFor(ranked, DEFAULT_NEEDS.length)}</p><button type="button" data-clear hidden>Clear</button></div><ol>${rows}</ol><p class="key">${['y', 'p', 'n', 'u'].map(level => `<span>${mark(level)}${levelName[level]}</span>`).join('')}</p></div>
      <script type="application/json" id="finder-data">${JSON.stringify(data)}</script>
    </div>`;
}
export function verdictFor(ranked, count) {
  const best = ranked.filter(item => item.score === ranked[0].score).map(item => item.app.name);
  if (!count) return 'Pick what matters to you.';
  const names = best.length > 3 ? `${best.length} apps` : best.length === 1 ? best[0] : `${best.slice(0, -1).join(', ')} and ${best.at(-1)}`;
  return `<strong>${names}</strong> ${best.length === 1 ? 'fits' : 'fit'} best`;
}

const matrix = () => `<div class="matrix-wrap" tabindex="0" role="region" aria-label="All apps, all points"><table class="matrix"><thead><tr><th scope="col"><span class="sr">Point</span></th>${EVERYONE.map(app => `<th scope="col"${app === US ? ' class="us"' : ''}>${app === US ? esc(app.name) : `<a href="/compare/${app.slug}/">${esc(app.name)}</a>`}</th>`).join('')}</tr></thead><tbody>${ROWS.map(row => `<tr><th scope="row">${row.name}</th>${EVERYONE.map(app => `<td${app === US ? ' class="us"' : ''} title="${esc(app.name)}: ${esc(strip(app.cells[row.id][1]))}">${mark(app.cells[row.id][0])}<span class="sr">${esc(strip(app.cells[row.id][1]))}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

const renderHub = () => shell(HUB, `<section class="cmp-hero"><div class="frame">
    <span class="eyebrow">Compare</span><h1><span class="lead">Eight apps want your code.</span> Which one deserves it?</h1>
    <p class="cmp-lede">Tap what matters to you and watch the ranking move. We make one of the eight, and when it loses, you will see that too.</p>
    ${finder()}
  </div></section>
  <section class="band"><div class="frame"><div class="sec-head"><div><span class="eyebrow">Side by side</span><h2><span class="lead">Pick a rival.</span> We will be honest.</h2></div><p>What you gain, what they do better, and where we read it.</p></div>
    <div class="vs-grid">${APPS.map(card).join('')}<a class="vs-card to-guide" href="/guides/multi-agent-apps-compared/"><small>Guide</small><strong>How to choose</strong><span>Four of these apps in one longer read.</span><em>Read the guide${ARROW}</em></a></div>
  </div></section>
  <section class="band"><div class="frame"><div class="sec-head"><div><span class="eyebrow">Everything at once</span><h2><span class="lead">${ROWS.length} points. Eight apps.</span> Nothing hidden.</h2></div><p>Point at a mark to read the detail. The words and the sources are on each app’s page.</p></div>
    ${matrix()}
    <p class="key wide">${['y', 'p', 'n', 'u'].map(level => `<span>${mark(level)}${level === 'u' ? 'Not mentioned in the pages we read' : levelName[level]}</span>`).join('')}</p>
    <p class="cmp-note">Read on ${dateLabel} from each maker’s own pages. The Codevalanche column is the public version, ${OUR_VERSION}. This is about what the apps can do. We do not claim that ours is the fastest. ${correction}</p>
  </div></section>
  ${cta}`);

function renderApp(page) {
  const app = APPS.find(item => item.slug === page.slug);
  const result = tally(app);
  const name = esc(app.name);
  const names = key => result[key].map(id => `<li>${ROWS.find(row => row.id === id).name}</li>`).join('');
  const others = APPS.filter(item => item !== app);
  const reasons = app.reasons.map(([id, title, text], index) => {
    const [eyebrow, scene, href, link, caption] = SCENES[id];
    return `<div class="why${index % 2 ? ' flip' : ''}"><div class="why-copy"><span class="eyebrow">${eyebrow}</span><h3>${title}</h3><p>${text}</p><a class="more" href="${href}">${link}${ARROW}</a></div><figure>${scene}<figcaption>${caption}</figcaption></figure></div>`;
  }).join('');
  const rows = ROWS.map(row => {
    const key = ['us', 'even', 'them', 'unknown'].find(item => result[item].includes(row.id));
    return `<tr class="${key}"><th scope="row">${row.name}</th><td>${cell(US.cells[row.id])}</td><td data-name="${name}">${cell(app.cells[row.id])}</td></tr>`;
  }).join('');
  return shell(page, `<section class="cmp-hero vs" style="--t:${app.tint}"><div class="frame">
    <ol class="cmp-crumbs"><li><a href="/compare/">Compare</a></li><li aria-current="page">${name}</li></ol>
    <h1><span class="a">Codevalanche</span> <i>vs</i> <span class="b">${name}</span></h1>
    <p class="cmp-lede">${esc(app.line)}</p>
    <div class="duel"><div class="side a"><small>Pick Codevalanche if</small><p>${esc(app.us)}</p></div><div class="side b"><small>Pick ${name} if</small><p>${esc(app.them)}</p></div></div>
    <div class="score"><p><b>${result.us.length}</b> more in Codevalanche</p><p class="mid"><b>${result.even.length}</b> about the same${result.unknown.length ? `, <b>${result.unknown.length}</b> not known` : ''}</p><p class="end"><b>${result.them.length}</b> more in ${name}</p>${bar(app)}<ul>${names('us')}</ul><ul class="end">${names('them')}</ul></div>
    <p class="cmp-note">${esc(app.note)} We make Codevalanche, so read this with that in mind. Checked on ${dateLabel} in ${name}’s own pages, <a href="#sources">listed below</a>.</p>
  </div></section>
  <section class="band"><div class="frame"><div class="sec-head"><div><span class="eyebrow">Our side</span><h2><span class="lead">What changes</span> the day you switch.</h2></div></div>${reasons}</div></section>
  <section class="band" style="--t:${app.tint}"><div class="frame"><div class="sec-head"><div><span class="eyebrow them">The other side</span><h2><span class="lead">Where ${name}</span> is ahead of us.</h2></div><p>If one of these is a must for you, it is the better choice today.</p></div>
    <ul class="ahead">${app.ahead.map(([title, text]) => `<li><b>${esc(title)}</b><p>${esc(text)}</p></li>`).join('')}</ul></div></section>
  <section class="band" id="table" style="--t:${app.tint}"><div class="frame"><div class="sec-head"><div><span class="eyebrow">Point by point</span><h2><span class="lead">The whole list,</span> nothing left out.</h2></div><label class="only" hidden data-only><input type="checkbox"><span>Only the differences</span></label></div>
    <table class="points"><thead><tr><th scope="col"><span class="sr">Point</span></th><th scope="col">Codevalanche ${OUR_VERSION}</th><th scope="col">${name}</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="key wide">${['y', 'p', 'n', 'u'].map(level => `<span>${mark(level)}${levelName[level]}</span>`).join('')}</p>
    <p class="cmp-note">Prices are for the app. The AI you use inside it is paid to its own provider.</p></div></section>
  <section class="band"><div class="frame cmp-two"><div><h2><span class="lead">Try both.</span> Nothing to move.</h2><ol class="moves"><li><b>Open the same folder.</b> Your code, its Git history and files such as <code>CLAUDE.md</code> and <code>AGENTS.md</code> stay where they are.</li><li><b>Sign in with your own plan.</b> Claude, ChatGPT or an API key. Or download a local model and skip this step.</li><li><b>Give both the same small task.</b> Keep the result you like. Your project works with either app.</li></ol></div>
    <div class="cmp-faq"><h2>Questions</h2>${app.faq.map(([question, answer]) => `<details><summary>${esc(question)}</summary><p>${esc(answer)}</p></details>`).join('')}</div></div></section>
  <section class="band"><div class="frame"><div class="cmp-sources"><h2 id="sources">Sources</h2><p>Read on ${dateLabel}. ${correction}</p><ul>${app.sources.map(([label, href]) => `<li><a href="${href}" rel="noopener">${esc(label)}</a></li>`).join('')}</ul></div>
    <h2 class="small">More comparisons</h2><div class="vs-grid">${others.map(card).join('')}</div></div></section>
  ${cta}`);
}

function schema(page) {
  const url = `${SITE_ORIGIN}${page.path}`;
  const publisher = { '@id': 'https://radovar.com/#organization' };
  const crumbs = [{ '@type': 'ListItem', position: 1, name: 'Compare', item: `${SITE_ORIGIN}/compare/` }];
  if (page.faq) crumbs.push({ '@type': 'ListItem', position: 2, name: page.title, item: url });
  return { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: page.title, description: page.description, inLanguage: 'en', dateModified: COMPARE_UPDATED, publisher, isPartOf: { '@id': `${SITE_ORIGIN}/#website` } },
    { '@type': 'BreadcrumbList', itemListElement: crumbs },
    ...(page.faq ? [{ '@type': 'FAQPage', mainEntity: page.faq.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) }] : []),
  ] };
}

function shell(page, main) {
  const url = `${SITE_ORIGIN}${page.path}`;
  const title = page.path === HUB.path ? `${page.title} | Codevalanche` : `${page.title}: an honest comparison`;
  const image = `${SITE_ORIGIN}/assets/compare/${page.slug}.jpg`;
  const alt = page.path === HUB.path ? 'Eight apps want your code. Which one deserves it?' : `${page.title}. ${page.line}`;
  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0a0b0c">
  <meta name="description" content="${esc(page.description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(page.description)}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(alt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(page.description)}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${esc(alt)}">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <script>(function(){document.documentElement.setAttribute("data-theme","dark");document.documentElement.classList.add("js")})()</script>
  <link rel="stylesheet" href="/styles.css">
  <link rel="stylesheet" href="/home.css">
  <link rel="stylesheet" href="/guides/guides.css">
  <link rel="stylesheet" href="/compare/compare.css">
  <script type="application/ld+json">${JSON.stringify(schema(page))}</script>
  <title>${esc(title)}</title>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <!-- site-header -->
  <main class="cvx cmp" id="main"><svg width="0" height="0" style="position:absolute" aria-hidden="true">${symbols}</svg>
  ${main}
  </main>
  <!-- site-footer -->
  <script src="/config.js"></script>
  <script src="/downloads.js"></script>
  <script type="module" src="/site.js"></script>
  <script type="module" src="/compare/compare.js"></script>
</body>
</html>
`;
}

export const renderComparePage = page => (page.path === HUB.path ? renderHub() : renderApp(page));
/** Links from these pages to the rest of the site must lead somewhere. */
export function checkCompareLinks(html, known) {
  for (const [, target] of html.matchAll(/href="(\/[^"#?]*)/g)) if (!known.has(target) && !/\.(css|svg|js)$/.test(target)) throw new Error(`Comparison page links to missing ${target}`);
}
