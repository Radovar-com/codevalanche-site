// One small line drawing per guide: it shows the idea of the guide, not the app.
const svg = body => `<svg viewBox="0 0 320 150" aria-hidden="true" focusable="false">${body}</svg>`;
const box = (x, y, w, h, cls = '') => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="9"/>`;
const label = (x, y, text, cls = '') => `<text class="${cls}" x="${x}" y="${y}">${text}</text>`;
const line = (d, cls = '') => `<path class="${cls}" d="${d}"/>`;

export const ART = {
  together: svg(`${box(20, 24, 104, 38, 'a')}${label(72, 48, 'Claude Code')}${box(20, 88, 104, 38, 'b')}${label(72, 112, 'Codex')}${line('M124 43C168 43 160 75 200 75', 'a')}${line('M124 107C168 107 160 75 200 75', 'b')}${box(200, 52, 100, 46)}${label(250, 80, 'one project')}`),
  local: svg(`${box(84, 18, 152, 92)}${line('M66 126H254')}${line('M130 110L124 126M190 110L196 126')}${box(134, 40, 52, 48, 'a fill')}${line('M146 40V31M160 40V31M174 40V31M146 88V97M160 88V97M174 88V97M134 52H125M134 64H125M134 76H125M186 52H195M186 64H195M186 76H195', 'a')}${label(160, 68, 'model')}`),
  accounts: svg(`${box(30, 46, 120, 74, 'a')}${label(90, 80, 'work')}${label(90, 100, 'own limits', 's')}${box(170, 46, 120, 74, 'b')}${label(230, 80, 'personal')}${label(230, 100, 'own limits', 's')}${line('M90 46V28H230V46')}${label(160, 21, 'one computer', 's')}`),
  parallel: svg(`${line('M20 75H300')}${line('M60 75C84 75 84 30 112 30H206C234 30 234 75 258 75', 'a')}${line('M60 75C84 75 84 120 112 120H170C198 120 198 75 222 75', 'b')}<circle cx="60" cy="75" r="5"/><circle class="b" cx="222" cy="75" r="5"/><circle class="a" cx="258" cy="75" r="5"/>${label(160, 20, 'booking', 's')}${label(140, 141, 'emails', 's')}`),
  compare: svg(`${[0, 1, 2, 3].map(i => box(26 + i * 70, 20, 58, 110, i === 0 ? 'a' : '')).join('')}${[[34, 22, 30, 16], [24, 34, 18, 28], [30, 18, 34, 24], [18, 30, 24, 34]].map((column, i) => column.map((width, j) => line(`M${38 + i * 70} ${42 + j * 22}h${width}`, i === 0 ? 'a' : 'dim')).join('')).join('')}`),
  privacy: svg(`${box(20, 26, 140, 98)}${label(90, 52, 'your computer', 's')}${line('M44 74H136M44 88H120M44 102H128', 'dim')}${line('M160 75H214', 'a')}${line('M206 68l9 7-9 7', 'a')}${box(222, 48, 80, 54, 'a')}${label(262, 79, 'the model')}`),
  linux: svg(`${box(40, 22, 240, 106)}${line('M40 46H280')}<circle cx="54" cy="34" r="3"/><circle cx="66" cy="34" r="3"/><circle cx="78" cy="34" r="3"/>${label(60, 74, '$ sudo apt install', 'm')}${label(60, 94, '  ./codevalanche.deb', 'm a')}<rect class="a fill" x="60" y="106" width="8" height="12"/>`),
  tests: svg(`${line('M30 112H290')}${line('M30 112V104M95 112V104M160 112V104M225 112V104M290 112V104', 'dim')}<circle class="a" cx="50" cy="112" r="6"/><circle class="a" cx="131" cy="112" r="6"/><circle class="a" cx="290" cy="112" r="6"/>${line('M50 100V52M131 100V72M290 100V38', 'a')}${label(50, 42, 'stop', 's')}${label(131, 62, 'cancelled', 's')}${label(284, 28, 'idle', 's')}`),
  road: svg(`${box(24, 24, 84, 102)}${box(118, 24, 84, 102, 'a')}${box(212, 24, 84, 102)}${label(66, 46, 'done', 's')}${label(160, 46, 'now', 's')}${label(254, 46, 'next', 's')}${line('M38 66H94M38 84H88M38 102H94M226 66H282M226 84H270', 'dim')}${line('M132 66H188M132 84H176', 'a')}`),
};
