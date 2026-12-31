// Renders the guides from content/guides: /guides/ and one page per guide.
// Guides are English only. Links to them carry data-english-only, and the
// build leaves those out of the other languages.
import { ART } from '../content/guides/art.mjs';
import { GUIDES, GUIDES_UPDATED, HOME_GUIDES } from '../content/guides/pages.mjs';
import { YEAR_CARD } from '../content/year/2026.mjs';

export const SITE_ORIGIN = 'https://codevalanche.com';
export const GUIDES_HEADER_LINK = '<a href="/guides/" data-english-only>Guides</a>';
const esc = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = html => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const minutes = body => Math.max(2, Math.round(strip(body).split(' ').length / 200));
const dateLabel = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${GUIDES_UPDATED}T00:00:00Z`));

const HUB = {
  path: '/guides/',
  file: 'guides/index.html',
  title: 'Guides to working with coding agents',
  description: 'Practical guides to Claude Code, Codex and local models: using them together, keeping them apart, what they send, and how the apps around them compare.',
};
export const GUIDE_PAGES = [HUB, ...GUIDES.map(guide => ({ ...guide, path: `/guides/${guide.slug}/`, file: `guides/${guide.slug}/index.html` }))];
export const guideOf = slug => GUIDE_PAGES.find(page => page.slug === slug);

for (const guide of GUIDES) {
  for (const field of ['slug', 'topic', 'title', 'nav', 'description', 'lede', 'answer', 'body']) if (!guide[field]) throw new Error(`Guide ${guide.slug ?? '?'} has no ${field}`);
  if (!ART[guide.art]) throw new Error(`Guide ${guide.slug} has no drawing`);
}

export const removeEnglishOnly = html => html.replace(/<(a|section|div)\b[^>]*\bdata-english-only\b[^>]*>[\s\S]*?<\/\1>(?:<!-- \/english-only -->)?/g, '');

/** Every link from a guide to this site must lead to a page that exists. */
export function checkGuideLinks(page, known) {
  for (const [, target] of (page.body ?? '').matchAll(/href="(\/[^"#?]*)/g)) if (!known.has(target)) throw new Error(`Guide ${page.path} links to missing ${target}`);
}

function schema(page) {
  const url = `${SITE_ORIGIN}${page.path}`;
  const questions = [...(page.body ?? '').matchAll(/<details><summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)];
  return { '@context': 'https://schema.org', '@graph': [
    { '@type': page === HUB ? 'CollectionPage' : 'WebPage', '@id': `${url}#webpage`, url, name: page.title, inLanguage: 'en', isPartOf: { '@id': `${SITE_ORIGIN}/#website` } },
    ...(page === HUB ? [{ '@type': 'WebPage', url, name: page.title, inLanguage: 'en' }] : [
      { '@type': 'Article', headline: page.title, description: page.description, url, inLanguage: 'en', datePublished: GUIDES_UPDATED, dateModified: GUIDES_UPDATED, author: { '@id': 'https://radovar.com/#organization' }, publisher: { '@id': 'https://radovar.com/#organization' } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Guides', item: `${SITE_ORIGIN}/guides/` },
        { '@type': 'ListItem', position: 2, name: page.title, item: url },
      ] },
      ...(questions.length ? [{ '@type': 'FAQPage', mainEntity: questions.map(([, question, answer]) => ({ '@type': 'Question', name: strip(question), acceptedAnswer: { '@type': 'Answer', text: strip(answer) } })) }] : []),
    ]),
  ] };
}

export function shell(page, main) {
  const url = `${SITE_ORIGIN}${page.path}`;
  const title = `${page.seoTitle ?? page.title} | Codevalanche`;
  const image = `${SITE_ORIGIN}${page.image ?? '/assets/codevalanche-link-card.png'}`;
  const alt = page.imageAlt ?? 'The Codevalanche app with three tasks and an open conversation.';
  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0a0b0c">
  <meta name="description" content="${esc(page.description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="${page === HUB ? 'website' : 'article'}">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(page.description)}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${alt}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(page.description)}">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${alt}">
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <script>(function(){document.documentElement.setAttribute("data-theme","dark");document.documentElement.classList.add("js")})()</script>
  <link rel="stylesheet" href="/styles.css">
  <link rel="stylesheet" href="/product-pages.css">
  <link rel="stylesheet" href="/docs/docs.css">
  <link rel="stylesheet" href="/guides/guides.css">
  <script type="application/ld+json">${JSON.stringify(page.schema ?? schema(page))}</script>
  <title>${esc(title)}</title>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <!-- site-header -->
${main}
  <!-- site-footer -->
  <script src="/config.js"></script>
  <script src="/downloads.js"></script>
  <script type="module" src="/site.js"></script>
</body>
</html>
`;
}

const card = (guide, lead = false) => `<a class="guide-card${lead ? ' lead' : ''}" href="/guides/${guide.slug}/"><span class="guide-art">${ART[guide.art]}</span><span class="guide-text"><small>${esc(guide.topic)} · ${minutes(guide.body)} min read</small><strong>${esc(lead ? guide.title : guide.nav)}</strong><span>${esc(lead ? guide.answer : guide.description)}</span></span></a>`;

function renderHub() {
  const [lead, ...rest] = GUIDES;
  return shell(HUB, `  <main class="guides shell" id="main">
    <header class="guides-head"><p class="kicker">Guides</p><h1>Get more out of the agents you already pay for.</h1>
    <p class="docs-lede">Short, practical and checked. When we mention someone else’s product, we link the page we read and say when we read it.</p></header>
    ${card(lead, true)}
    <div class="guide-grid">${rest.map(guide => card(guide)).join('')}</div>
    ${YEAR_CARD}
    <p class="guides-foot">Looking for how a part of the app works? That is in the <a href="/docs/">documentation</a>. Want a guide that is not here? Write to <a href="mailto:info@radovar.com" data-contact-id="info">info@radovar.com</a>.</p>
  </main>`);
}

function renderArticle(page) {
  const toc = [...page.body.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map(([, id, text]) => `<li><a href="#${id}">${text}</a></li>`).join('');
  const at = GUIDES.findIndex(guide => guide.slug === page.slug);
  const next = [1, 2].map(step => GUIDES[(at + step) % GUIDES.length]);
  const sources = page.sources ? `<section class="guide-sources"><h2 id="sources">Sources</h2><p>Read on ${dateLabel}.</p><ul>${page.sources.map(([name, href]) => `<li><a href="${href}" rel="noopener">${esc(name)}</a></li>`).join('')}</ul></section>` : '';
  return shell(page, `  <div class="guide-shell shell${page.wide ? ' wide' : ''}">
    <main class="docs-article" id="main">
      <ol class="docs-crumbs"><li><a href="/guides/">Guides</a></li><li aria-current="page">${esc(page.topic)}</li></ol>
      <h1>${esc(page.title)}</h1>
      <p class="docs-lede">${esc(page.lede)}</p>
      <p class="docs-meta">${minutes(page.body)} min read · Updated ${dateLabel} · By the Codevalanche team</p>
      <div class="guide-answer"><div><strong>The short answer</strong><p>${esc(page.answer)}</p></div></div>
      ${page.body}
      ${sources}
      <aside class="guide-try"><div><strong>Try it with your own project</strong><span>Free and open source. No account needed.</span></div><a class="button button-primary" data-release-primary href="/download/">Download</a></aside>
      <nav class="guide-next" aria-label="More guides">${next.map(guide => card(guide)).join('')}</nav>
    </main>
    <aside class="docs-toc" aria-label="On this page"><p>On this page</p><ul>${toc}${sources ? '<li><a href="#sources">Sources</a></li>' : ''}</ul></aside>
  </div>`);
}

export const renderGuidePage = page => (page.path === HUB.path ? renderHub() : renderArticle(page));

/** The strip of guides on the English home page. */
export const guidesForHome = () => `<div class="home-guides rev" data-english-only><b>From the guides</b>${HOME_GUIDES.map(guide => `<a href="/guides/${guide.slug}/"><small>${esc(guide.topic)}</small>${esc(guide.nav)}</a>`).join('')}<a class="more" href="/guides/">All guides</a></div><!-- /english-only -->`;
