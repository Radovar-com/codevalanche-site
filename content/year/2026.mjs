// The 2026 film page. English only, like the guides.
// The same film on the official channel; leave empty when there is none.
export const YOUTUBE = 'https://www.youtube.com/watch?v=yXdFI7YGjKg';
export const YEAR = {
  path: '/2026/',
  file: '2026/index.html',
  title: 'Codevalanche in 2026: the year in one minute',
  description: 'A one-minute film and the full list: 28 public releases in 10 weeks, Linux, open source, a Coordinator for your agents, local models and 66 languages.',
  published: '2026-12-31',
  film: '/assets/films/2026.mp4',
  poster: '/assets/films/2026.webp',
  image: '/assets/films/2026-social.png',
  imageAlt: 'Codevalanche. 2026. Our year in review.',
  duration: 'PT58S',
};
export const YEAR_CARD = `<a class="year-card" data-english-only href="${YEAR.path}"><img src="${YEAR.poster}" width="1600" height="900" loading="lazy" decoding="async" alt=""><span><small>Film · 58 seconds</small><strong>What Codevalanche can do, in one minute</strong><span>The features and the releases of 2026, on film and in writing.</span></span></a>`;
export const YEAR_BODY = `
<h2 id="features">What the app learned to do</h2>
<ul>
<li><strong>A team of agents.</strong> You make one request. A <a href="/docs/projects/coordinator/">Coordinator</a> starts several agents and brings their work back to you.</li>
<li><strong>Repairs you can check.</strong> When an agent changes code and adds or changes a test, Codevalanche can run that test on the old code and on the new code, and tell you what it saw.</li>
<li><strong>One list for everything that waits for you.</strong> Allow, deny or answer agents from several projects without switching between them.</li>
<li><strong>Local models that see your images.</strong> <a href="/docs/local-models/">Models that run on your own computer</a> can read the pictures you attach, if the model supports images.</li>
<li><strong>A voice.</strong> <a href="/docs/agents/voice/">Talk with your agent</a> and interrupt it when you want.</li>
<li><strong>An arcade.</strong> <a href="/docs/app/arcade/">12 games that work offline</a>, for while your agents work.</li>
<li><strong>A video editor.</strong> <a href="/docs/app/video-editor/">Cut a video inside your project</a>. An agent proposes the edits and you accept them one at a time.</li>
<li><strong>66 languages.</strong> The translations are automatic, and anyone can correct a text on GitHub.</li>
</ul>
<h2 id="dates">The dates</h2>
<ul>
<li><strong>20 October.</strong> Version 1.0.0, the first public release, for Windows.</li>
<li><strong>10 December.</strong> Version 1.1.83: local models see your images.</li>
<li><strong>15 December.</strong> Version 1.1.85: talk with your agent.</li>
<li><strong>19 December.</strong> Version 1.1.86: <a href="/guides/claude-code-linux-app/">Codevalanche on Linux</a>.</li>
<li><strong>20 December.</strong> The <a href="https://github.com/Radovar-com/Codevalanche" rel="noopener">source code</a> became public under the Apache License 2.0.</li>
<li><strong>27 December.</strong> Version 1.1.92: 66 languages.</li>
<li><strong>29 December.</strong> Version 1.1.93: the arcade and the video editor. It was the 28th public release in 10 weeks.</li>
</ul>
<p>Every version, with what changed in it, is in the <a href="/changelog.html">changelog</a>.</p>`;
