// Renders the yearly film page from content/year. English only, like the guides.
import { YEAR, YEAR_BODY, YOUTUBE } from '../content/year/2026.mjs';
import { SITE_ORIGIN, shell } from './guides-render.mjs';

const url = `${SITE_ORIGIN}${YEAR.path}`;
const publisher = { '@id': 'https://radovar.com/#organization' };
const schema = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebPage', '@id': `${url}#webpage`, url, name: YEAR.title, description: YEAR.description, inLanguage: 'en', datePublished: YEAR.published, isPartOf: { '@id': `${SITE_ORIGIN}/#website` }, mainEntity: { '@id': `${url}#film` } },
  { '@type': 'VideoObject', '@id': `${url}#film`, name: YEAR.title, description: YEAR.description, thumbnailUrl: [`${SITE_ORIGIN}${YEAR.image}`], uploadDate: `${YEAR.published}T18:00:00Z`, duration: YEAR.duration, contentUrl: `${SITE_ORIGIN}${YEAR.film}`, inLanguage: 'en', publisher, ...(YOUTUBE ? { sameAs: YOUTUBE } : {}) },
] };

export const YEAR_PAGE = { ...YEAR, schema, body: YEAR_BODY };

export const renderYearPage = () => shell(YEAR_PAGE, `  <main class="year docs-article shell" id="main">
    <p class="kicker">31 December 2026</p>
    <h1>${YEAR.title}</h1>
    <p class="docs-lede">28 public releases in 10 weeks, from 1.0.0 on 20 October to 1.1.93 on 29 December. Here is what changed, on film and in writing.</p>
    <figure class="year-film"><video controls playsinline preload="none" width="1600" height="900" poster="${YEAR.poster}" aria-label="Film: the Codevalanche features and releases of 2026"><source src="${YEAR.film}" type="video/mp4"></video>
    <figcaption>58 seconds, with music and no speech. The app scenes are recordings of the real app.${YOUTUBE ? ` <a href="${YOUTUBE}" rel="noopener">Watch it on YouTube</a>.` : ''}</figcaption></figure>
    ${YEAR_BODY}
    <aside class="guide-try"><div><strong>Try it with your own project</strong><span>Free and open source. No account needed.</span></div><a class="button button-primary" data-release-primary href="/download/">Download</a></aside>
  </main>`);
