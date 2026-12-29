// How Codevalanche is made: what we measured, and what is done, in work or missing.
// Every number here is already in a published release note (content/releases).
import { faq, h2, list, note, p, table } from '../docs/kit.mjs';

const amount = ms => (ms >= 1000 ? `${ms / 1000} s` : `${ms} ms`);
const bars = rows => `<div class="gbars">${rows.map(([name, before, now]) => `<figure><figcaption>${name}</figcaption><div class="gbar"><span>Before</span><i style="width:100%"></i><b>${amount(before)}</b></div><div class="gbar now"><span>Now</span><i style="width:${(now / before * 100).toFixed(1)}%"></i><b>${amount(now)}</b></div></figure>`).join('')}</div>`;
const timeline = (steps, end) => `<div class="gline"><div class="gaxis" aria-hidden="true">${steps.map(([ms]) => `<i style="left:${(ms / end * 100).toFixed(1)}%"></i>`).join('')}</div><ol>${steps.map(([ms, text]) => `<li><b>${ms} ms</b>${text}</li>`).join('')}</ol></div>`;

export const tests = {
  slug: 'how-we-test',
  topic: 'Behind the app',
  art: 'tests',
  title: 'How we test Codevalanche, with the numbers',
  nav: 'How we test',
  description: 'What we measure before a Codevalanche release, the results for versions 1.1.87 to 1.1.89, and what we have not measured yet.',
  lede: 'An app that lets agents change your files has to be boringly reliable. This page shows what we measured, on which version, and where our knowledge ends.',
  answer: 'We test with real agents, not only with simulated ones. We publish a number only if we measured it, and we say so when a change made no difference.',
  body: [
    h2('stop', 'Stop has to mean stop'),
    p('When an agent starts doing the wrong thing, the Stop button is the most important one in the app. In version 1.1.88 we measured what happens after the click, on Windows:'),
    timeline([[22, 'the stop request has left the window'], [111, 'the agent is cancelled'], [286, 'the conversation is confirmed idle and ready for your next message']], 300),
    p('On Linux, with a local Qwen model and no network, each run was cancelled 38 to 48 milliseconds after Stop.'),
    p('Speed is only half of it. After a stop, the next message has to go on in the same conversation, not start a new one or disappear. On Linux it did so 3 times out of 3. We checked version 1.1.88 on Windows with Claude Code in 15 of 15 rounds.'),
    h2('faster', 'What got faster'),
    p('Measured in version 1.1.87, against the version before it:'),
    bars([
      ['Saving a draft while Git is busy in another project', 3400, 16],
      ['Coming back to a project, across 20 projects', 300, 162],
      ['Sending a message in an existing conversation', 568, 469],
      ['Sending the first message of a new conversation', 804, 716],
    ]),
    p('The last two measure when the request leaves your computer. How long the model then thinks is up to the model.'),
    h2('update', 'Updates that can go back'),
    p('An update must never cost you work. In a Windows Sandbox we updated from 1.1.87 to 1.1.88 with unsent drafts open, restarted, and then interrupted the start of the new version twice on purpose. The app went back to 1.1.87 by itself and the drafts were still there.'),
    h2('models', 'Local models'),
    p('For version 1.1.89 we ran Muse-Glimmer 1.5 30B and NemoChonk Nano 95B on a PC with 64 GB of memory. Both read the text in a screenshot correctly. The first image can take about two minutes, and we would rather tell you now than let you think that it is stuck.'),
    h2('nothing', 'When a change does nothing'),
    p('In 1.1.88 we moved to a newer version of Tauri, the framework under the app. It fixed secondary windows on some Linux desktops. We looked for a speed gain and measured none, so the release notes say that.'),
    h2('unknown', 'What we have not measured'),
    list([
      'Other computers. These numbers come from our own machines; yours will differ.',
      'Other apps. We have no fair speed comparison with them, so we <a href="/guides/multi-agent-apps-compared/">do not claim one</a>.',
      'Linux beyond Ubuntu 24.04, except for what people report to us.',
      'Long-term use by many people. The project is young.',
    ]),
    h2('yourself', 'Check it yourself'),
    p('The <a href="https://github.com/Radovar-com/Codevalanche">source code</a> is public, and the test suites are in the same place. For the privacy side there are <a href="/docs/privacy/check/">steps with tools that come with Windows</a>. If you measure something different, <a href="https://github.com/Radovar-com/Codevalanche/issues">tell us</a> what you ran and on which computer.'),
    note('Every number on this page is also in the <a href="/changelog.html">changelog</a> of the version it belongs to.'),
  ].join('\n'),
};

const road = items => `<div class="groad">${items.map(([title, text, on]) => `<div${on ? ' class="on"' : ''}><h3>${title}</h3><p>${text}</p></div>`).join('')}</div>`;

export const roadmap = {
  slug: 'what-is-next',
  topic: 'Behind the app',
  art: 'road',
  title: 'What is done, what we are working on, and what is missing',
  nav: 'What is next',
  description: 'The public list for Codevalanche: what shipped recently, what is in work now, what comes after it, and the gaps we know about. No dates that we cannot keep.',
  lede: 'You should not have to guess whether the thing you are missing is coming. This is our list, including the parts that do not look good.',
  answer: 'In work now: a Mac version. After that: the phone and signed Windows installers. We do not give dates, because we would only have to break them.',
  body: [
    h2('now', 'In work now'),
    road([
      ['Codevalanche for Mac', 'The same app on macOS.', true],
    ]),
    h2('next', 'After that'),
    road([
      ['On your phone', 'See what your agents are doing and answer them when you are away from the computer.'],
      ['Signed Windows installers', 'So that Windows stops showing its SmartScreen warning when you install the app.'],
    ]),
    h2('done', 'Done recently'),
    table([
      ['1.1.93', 'Arcade, with 12 games and a workshop where your agent builds your own. A video editor with layers. Agents in your own browser. One look for every section.'],
      ['1.1.92', '48 more languages. A project can ask you before it merges. New models appear without connecting again. Claude Code installs from the app on Linux.'],
      ['1.1.91', 'Pages with previews in the left menu. Tasks in columns. Stop from the first moment of an answer. A project whose folder was moved stays open.'],
      ['1.1.90', 'One list where you answer every waiting agent. A check that shows whether a repair really worked.'],
      ['1.1.89', 'New Claude models appear without an app update. More local models, and local models that read images.'],
      ['1.1.88', 'Stop within milliseconds. Your place in a long conversation is kept.'],
      ['1.1.87', 'Queued messages can be corrected before they go. Coming back to a project is almost twice as fast.'],
      ['1.1.86', 'Linux, as a .deb for Debian and Ubuntu.'],
    ], ['Version', 'What changed']),
    p('The full list is in the <a href="/changelog.html">changelog</a>.'),
    h2('missing', 'Missing, and we know it'),
    p('No plan with a date for these yet:'),
    list([
      'On Linux: automatic updates, dictation on your computer, computer use, the built-in terminal and our local model engine. <a href="/guides/claude-code-linux-app/">Details</a>.',
      'Running agents on another machine.',
      'Windows and Linux on ARM.',
    ]),
    h2('you', 'What should come first?'),
    p('A short message about what stopped you is worth more to us than a long wish list. <a href="https://github.com/Radovar-com/Codevalanche/issues">Open an issue</a> or write to <a href="mailto:info@radovar.com">info@radovar.com</a>. If you would like to help, translations are a good place to start.'),
    faq([
      ['Where are the customer quotes?', 'There are none yet. When people agree to be quoted, with their name, their words will be here. We will not make them up.'],
      ['Will it stay free?', 'The app is free and its source code is public under the Apache 2.0 license. That license cannot be taken back for the versions that are already out.'],
    ]),
  ].join('\n'),
};
