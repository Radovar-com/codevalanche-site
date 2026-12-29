// Facts for /compare/. Everything about another product comes from its own pages
// (the sources at the end of each entry), read on COMPARE_UPDATED.
// Codevalanche cells describe the public version, 1.1.93.
// The arcade and video rows were added on 28 December 2026, after reading the same apps’ pages again for them.
//
// A cell is [level, text]: y = yes, p = partly, n = no, u = not mentioned in the pages we read.
export const COMPARE_UPDATED = '2026-12-24';
export const OUR_VERSION = '1.1.93';

// What the app does comes first, where it runs comes last.
export const ROWS = [
  { id: 'agents', name: 'Agents from different makers', need: 'Claude, Codex and others together', group: 'What runs it' },
  { id: 'local', name: 'Local models', need: 'Models on my own computer', group: 'What runs it' },
  { id: 'accounts', name: 'Work and personal accounts', need: 'Work and personal accounts', group: 'What runs it' },
  { id: 'team', name: 'One agent directing others', need: 'An agent that runs a team', group: 'How I work' },
  { id: 'voice', name: 'Voice', need: 'Talk, and hear it answer', group: 'How I work' },
  { id: 'undo', name: 'Putting files back', need: 'Undo what an agent did', group: 'How I work' },
  { id: 'pick', name: 'Click a page element to change it', need: 'Click a page, ask for a change', group: 'How I work' },
  { id: 'worktrees', name: 'Separate copies (worktrees)' },
  { id: 'computer', name: 'Agents using desktop apps', need: 'Agents that use desktop apps', group: 'How I work' },
  { id: 'arcade', name: 'Games while agents work', need: 'Something to play while agents work', group: 'How I work' },
  { id: 'video', name: 'Video editor with tracks', need: 'A video editor in the app', group: 'How I work' },
  { id: 'price', name: 'Price of the app', need: 'A free app, no paid tier', group: 'Terms' },
  { id: 'source', name: 'Source code', need: 'Open source', group: 'Terms' },
  { id: 'telemetry', name: 'Usage data', need: 'No usage data unless I say so', group: 'Terms' },
  { id: 'windows', name: 'Windows', need: 'Windows', group: 'Where I work' },
  { id: 'linux', name: 'Linux', need: 'Linux', group: 'Where I work' },
  { id: 'mac', name: 'macOS', need: 'A Mac', group: 'Where I work' },
  { id: 'phone', name: 'Phone', need: 'My phone', group: 'Where I work' },
  { id: 'remote', name: 'Agents on another machine', need: 'Another machine or the cloud', group: 'Where I work' },
];

const UNKNOWN = ['u', 'Not mentioned in the pages we read'];

export const US = {
  slug: 'codevalanche', name: 'Codevalanche', tint: '110,231,208',
  cells: {
    windows: ['y', 'Windows 11'],
    mac: ['n', 'Not yet'],
    linux: ['p', 'Debian and Ubuntu, <a href="/guides/claude-code-linux-app/">with gaps</a>'],
    phone: ['n', 'Not yet'],
    remote: ['n', 'Not yet'],
    agents: ['y', 'Claude Code, Codex, Gemini CLI, Grok Build, OpenCode, Kimi Code and others'],
    local: ['y', 'Built in on Windows: picks, downloads, checks and runs them'],
    accounts: ['y', 'Yes, chosen for each run'],
    team: ['y', 'Yes, the Coordinator (experimental)'],
    worktrees: ['y', 'Yes, a project setting'],
    undo: ['y', 'One click undoes a whole turn, when its earlier state was recorded'],
    pick: ['y', 'Yes'],
    voice: ['y', 'Talks and listens, with a Claude Code model. Dictation for all.'],
    computer: ['p', 'Yes, on Windows'],
    arcade: ['y', '12 games that work offline, and a workshop where your agent builds more'],
    video: ['y', 'Layers, captions and edits by agents. MP4 export on Windows'],
    price: ['y', 'Free, no paid tier'],
    source: ['y', 'Open, Apache 2.0'],
    telemetry: ['y', 'None unless you turn it on'],
  },
};

export const APPS = [
  {
    slug: 'claude-desktop', name: 'Claude Desktop', by: 'Anthropic', tint: '232,140,104',
    title: 'Codevalanche vs Claude Desktop',
    description: 'Codevalanche and Claude Desktop, the app with Claude Code inside, compared on 24 December 2026: agents, local models, undo, cloud, phone, price and usage data.',
    line: 'Keep the Claude you love. Give it a whole team.',
    note: 'This is about the Code tab of the Claude desktop app, where Claude Code runs.',
    them: 'Claude is the only AI you use, and you want sessions that keep running in the cloud when your computer is off.',
    us: 'You want Claude Code, Codex and models on your own PC working side by side, while you direct.',
    cells: {
      windows: ['y', 'Yes'], mac: ['y', 'Yes'], linux: ['p', 'Beta, for Ubuntu and Debian'],
      phone: ['y', 'Through the Claude apps'], remote: ['y', 'Cloud sessions and SSH'],
      agents: ['n', 'Claude Code'], local: UNKNOWN, accounts: ['p', 'With a setting outside the app'],
      team: ['y', 'Yes, with Claude subagents'], worktrees: ['y', 'Yes, a switch per session'],
      undo: ['u', 'Not described on the desktop pages we read'], pick: ['y', 'Yes, in the Browser pane'],
      voice: ['y', 'Voice calls, in beta on paid plans'], computer: ['p', 'macOS and Windows, on paid plans'],
      arcade: UNKNOWN, video: ['p', 'Claude Motion makes animations, on Team and Enterprise plans'],
      price: ['n', 'Claude Code in it needs a paid plan'], source: ['n', 'Not open source'],
      telemetry: ['p', 'Claude Code sends usage metrics by default; can be turned off'],
    },
    reasons: [
      ['team', 'Give Claude a second pair of eyes.', 'Claude writes it, Codex checks it. The Coordinator hands the work across and brings you the result, each agent on your own subscription. Claude Desktop runs Claude Code and no other agent.'],
      ['local', 'Hit the limit. Keep building.', 'When Claude’s limit runs out, move to a model on your own PC and carry on. On Windows, Codevalanche finds one that fits, downloads it and runs it inside Claude Code itself.'],
      ['private', 'Some code should never leave the room.', 'Give that task to a model on your own PC, and it is read there. Give the next one to Claude. You choose every time, and we get no usage data unless you turn it on.'],
    ],
    ahead: [
      ['The cloud.', 'Its cloud sessions go on when you close the app. Ours need your computer to be on.'],
      ['It is on the Mac.', 'We are still working on our Mac version.'],
      ['Your phone.', 'You can follow cloud sessions from the Claude app. We have no phone app yet.'],
      ['Straight from the source.', 'It is made by the people who make Claude Code, and it can watch a pull request and fix failing checks.'],
    ],
    faq: [
      ['Does Codevalanche work with my Claude subscription?', 'Yes. It starts Claude Code on your computer with your own sign-in, so your plan and its limits apply as usual. Codevalanche never sees your password.'],
      ['Will my CLAUDE.md still work?', 'Yes. Claude Code itself runs in your project folder, so it reads the same file.'],
      ['Do I lose anything if I go back?', 'No. Your project stays in the same folder on your disk. There is nothing to convert.'],
    ],
    sources: [
      ['Claude Code desktop', 'https://code.claude.com/docs/en/desktop'], ['Desktop quickstart and plans', 'https://code.claude.com/docs/en/desktop-quickstart'],
      ['Claude Desktop on Linux', 'https://code.claude.com/docs/en/desktop-linux'], ['Data usage', 'https://code.claude.com/docs/en/data-usage'],
      ['Claude Motion', 'https://felloai.com/make-videos-with-claude/'],
    ],
  },
  {
    slug: 'codex-app', name: 'Codex app', by: 'OpenAI', tint: '156,163,255',
    title: 'Codevalanche vs the Codex app',
    description: 'Codevalanche and OpenAI’s Codex app compared on 24 December 2026: agents, local models, voice, undo, phone, cloud, price and source code, with sources.',
    line: 'Love Codex? Give it colleagues.',
    note: 'Codex now lives inside the ChatGPT desktop app: you choose Codex in the sidebar.',
    them: 'OpenAI’s models are all you need, and you want Codex on your phone, in the cloud and on a Mac.',
    us: 'You want Codex, Claude Code and models on your own PC on one team, in an app that is free and open.',
    cells: {
      windows: ['y', 'Yes'], mac: ['y', 'Yes'], linux: ['p', 'Preview, for Ubuntu, Debian, Fedora and Arch'],
      phone: ['y', 'iOS and Android'], remote: ['y', 'SSH hosts and Codex cloud'],
      agents: ['n', 'Codex'], local: ['p', 'Only through a compatible endpoint you configure'],
      accounts: UNKNOWN, team: ['y', 'Yes, with Codex subagents'], worktrees: ['y', 'Yes, per chat'],
      undo: ['y', 'Revert a file, a part of it or the whole diff'], pick: ['y', 'Yes, with Annotate'],
      voice: ['y', 'Talks and listens, on paid plans. Dictation too.'], computer: ['p', 'macOS and Windows, in supported regions'],
      arcade: UNKNOWN, video: UNKNOWN,
      price: ['p', 'In every ChatGPT plan; the free one is limited'], source: ['p', 'The command-line Codex is open; the app is not listed as open'],
      telemetry: ['u', 'See OpenAI’s privacy pages'],
    },
    reasons: [
      ['team', 'Codex, meet the team.', 'One goal in. The Coordinator gives one part to Codex, another to Claude Code and a third to a model on your PC, then reports back to you. The ChatGPT plan you already have comes along.'],
      ['local', 'Out of quota? You are not done.', 'On Windows, move the work to your own PC. Codevalanche recommends a model that fits it, downloads it, checks it and runs it inside Codex or Claude Code. No endpoint to set up, no limit to wait for.'],
      ['voice', 'Talk to the mind that does the work.', 'ChatGPT Voice is, in OpenAI’s words, “powered by GPT-Live”, and hands your request to the task’s model. Here nobody stands in between: your words go to the Claude model you picked, and you hear its own answer.'],
    ],
    ahead: [
      ['It is on your phone.', 'Start work, approve steps and review from iOS or Android. We have no phone app yet.'],
      ['Codex cloud.', 'Tasks can run on OpenAI’s machines, away from your computer. Ours run on your PC.'],
      ['It is on the Mac.', 'We are still working on our Mac version.'],
      ['Partial reverts.', 'Its review pane can stage or revert one part of a file, and takes comments on single lines.'],
    ],
    faq: [
      ['Can I use my ChatGPT plan in Codevalanche?', 'Yes. Codex comes with Codevalanche. You sign in with your own ChatGPT account and your plan’s limits apply as usual.'],
      ['Do I have to stop using the Codex app?', 'No. Both open the same folder on your disk, so you can try Codevalanche on one task. Do not let two apps edit the same files at the same moment.'],
      ['Is Codevalanche made by OpenAI?', 'No. It is an independent open source app made by Radovar.'],
    ],
    sources: [
      ['ChatGPT desktop app', 'https://learn.chatgpt.com/docs/app.md'], ['Plans', 'https://learn.chatgpt.com/docs/pricing.md'],
      ['Linux app', 'https://learn.chatgpt.com/docs/linux/linux-app'], ['Models', 'https://learn.chatgpt.com/docs/models.md'],
      ['Browser', 'https://learn.chatgpt.com/docs/browser.md'], ['Review changes', 'https://learn.chatgpt.com/docs/code-review.md'],
      ['Worktrees', 'https://learn.chatgpt.com/docs/environments/git-worktrees.md'], ['Remote connections', 'https://learn.chatgpt.com/docs/remote-connections.md'],
      ['Voice', 'https://learn.chatgpt.com/docs/features/voice.md'], ['Computer use', 'https://learn.chatgpt.com/docs/computer-use'],
      ['Open source', 'https://learn.chatgpt.com/docs/open-source.md'],
    ],
  },
  {
    slug: 'conductor', name: 'Conductor', by: 'for Mac', tint: '255,190,112',
    title: 'Codevalanche vs Conductor',
    description: 'Looking for Conductor on Windows or Linux? Codevalanche and Conductor compared on 24 December 2026: platforms, agents, local models, cloud and usage data.',
    line: 'Your agents in concert. On Windows.',
    note: 'Conductor’s own pages say that it “is not available for Windows or Linux yet”.',
    them: 'You work on a Mac, your team shares cloud workspaces, and every task ends as a pull request.',
    us: 'You want a team of agents on your Windows PC today. On Debian or Ubuntu too, with some gaps.',
    cells: {
      windows: ['n', 'Not yet'], mac: ['y', 'Yes'], linux: ['n', 'Not yet'], phone: ['p', 'iPhone'],
      remote: ['y', 'Cloud workspaces, on paid plans'], agents: ['y', 'Claude Code, Codex, Cursor, OpenCode, Muse Code and Antigravity'],
      local: UNKNOWN, accounts: UNKNOWN, team: UNKNOWN, worktrees: ['y', 'Yes, for every workspace'],
      undo: ['p', 'Keeps a checkpoint for each turn'], pick: UNKNOWN, voice: UNKNOWN, computer: UNKNOWN,
      arcade: UNKNOWN, video: UNKNOWN,
      price: ['p', 'Cloud needs a paid plan; no prices on the pages we read'], source: UNKNOWN,
      telemetry: ['p', 'Sends analytics; the page we read names no off switch'],
    },
    reasons: [
      ['team', 'The whole team. On your PC.', 'Several agents at once, each with its own task and, if you like, its own copy of the code. You set one goal, the Coordinator splits it and reports back. On Windows 11 today, and on Debian and Ubuntu with some gaps.'],
      ['local', 'No cloud? Keep going.', 'On Windows, Codevalanche downloads a model that fits your computer and runs it inside Claude Code or Codex. The AI comes to your code, not the other way round.'],
      ['private', 'Open to the last line. Quiet by default.', 'You can read every line of the app, and it sends no usage data unless you turn it on. Conductor’s privacy page describes analytics sent to PostHog.'],
    ],
    ahead: [
      ['It is made for the Mac.', 'We have no Mac version yet.'],
      ['Cloud workspaces for teams.', 'Colleagues can share chats, follow a workspace and take over. Codevalanche is for one person on one PC.'],
      ['From issue to merge.', 'It has a page of checks for each workspace: Git status, CI, deployments, comments and to-dos.'],
      ['iPhone.', 'You can read, send and stop from the Conductor app for iOS.'],
    ],
    faq: [
      ['Is there a Conductor for Windows?', 'Not on 24 December 2026, according to its own pages. Codevalanche runs on Windows 11.'],
      ['Is Codevalanche a copy of Conductor?', 'No. The idea of several agents side by side is shared by many apps. Our Coordinator, local model engine, pages and voice are our own.'],
      ['Do I need GitHub?', 'No. Codevalanche opens any folder. Git adds separate copies and a second safety net.'],
    ],
    sources: [
      ['Installation', 'https://www.conductor.build/docs/installation'], ['All documentation in one file', 'https://www.conductor.build/llms-full.txt'],
      ['Agents and providers', 'https://www.conductor.build/docs/guides/providers'], ['Checkpoints', 'https://www.conductor.build/docs/reference/checkpoints'],
      ['Cloud FAQ', 'https://www.conductor.build/docs/cloud/faq'], ['iPhone remote control', 'https://www.conductor.build/docs/reference/remote-control'],
      ['Privacy', 'https://www.conductor.build/docs/reference/privacy'],
    ],
  },
  {
    slug: 't3-code', name: 'T3 Code', by: 'T3 Tools', tint: '196,150,255',
    title: 'Codevalanche vs T3 Code',
    description: 'Codevalanche and T3 Code compared on 24 December 2026: two free, open source apps for coding agents. Local models, voice, usage data, phone and remote access.',
    line: 'The agents you know. Plus AI that lives on your PC.',
    note: 'Both are free and open source, and both run the agents you already use.',
    them: 'You want to approve steps from your phone, or run agents on a machine in another room.',
    us: 'You want AI on your own hardware, a voice that answers back and no usage data unless you say so.',
    cells: {
      windows: ['y', 'Yes'], mac: ['y', 'Yes'], linux: ['y', 'Yes'], phone: ['y', 'iOS and Android'],
      remote: ['y', 'Your network, Tailscale or T3 Connect'], agents: ['y', 'Claude Code, Codex, OpenCode, Grok Build, Antigravity and others'],
      local: ['n', 'No; its FAQ says it focuses on frontier agents'], accounts: ['y', 'Yes'], team: ['y', 'Yes, agents can delegate'],
      worktrees: ['y', 'Yes, per thread'], undo: ['p', 'Yes, in threads with their own worktree'], pick: ['y', 'Yes'],
      voice: ['p', 'Dictation, recordings and Read aloud'], computer: UNKNOWN, arcade: UNKNOWN, video: UNKNOWN,
      price: ['y', 'Free'], source: ['y', 'Open, MIT'],
      telemetry: ['p', 'On by default with hashed IDs; can be turned off'],
    },
    reasons: [
      ['local', 'They said no to local models. We built them in.', 'Does T3 Code support local models? Its own FAQ answers “No”. On Windows, Codevalanche recommends one for your hardware, downloads it, checks it and runs it. Your PC becomes the AI.'],
      ['voice', 'Put the keyboard down.', 'Talk. Pause. It is sent. The answer comes back in a voice made on your own PC, and your hands stay free. It works with Claude Code models. T3 Code has dictation and a Read aloud button.'],
      ['private', 'What you build is your business.', 'Codevalanche sends no usage data unless you turn it on, and we publish the steps to check that yourself. T3 Code sends usage events unless you choose Off.'],
    ],
    ahead: [
      ['Your phone.', 'Real iOS and Android apps that show the same threads as your desktop. We have none yet.'],
      ['Other machines.', 'Run the server on any computer and connect from anywhere. We cannot do that yet.'],
      ['Mac and all of Linux.', 'It is on all three systems, with packages for Arch and Nix.'],
      ['Sharing.', 'You can invite someone to watch a thread in their browser with a guest link.'],
    ],
    faq: [
      ['Is Codevalanche faster than T3 Code?', 'We do not claim that. This page is about what each app can do. Try both on your own project and see which one feels right.'],
      ['Can I use both?', 'Yes. Both work on folders on your disk and use the agents already signed in there. Use one at a time on the same files.'],
      ['Are both really free?', 'Yes. You pay only the AI providers you choose. T3 Connect is free for up to 3 host machines.'],
    ],
    sources: [
      ['README', 'https://github.com/pingdotgg/t3code'], ['FAQ', 'https://github.com/pingdotgg/t3code/blob/main/docs/user/faq.md'],
      ['Usage data', 'https://github.com/pingdotgg/t3code/blob/main/docs/user/telemetry.md'], ['Browser', 'https://github.com/pingdotgg/t3code/blob/main/docs/user/browser.md'],
      ['Voice input', 'https://github.com/pingdotgg/t3code/blob/main/docs/user/voice-input.md'], ['Rewind and files', 'https://github.com/pingdotgg/t3code/blob/main/docs/user/composer.md'],
      ['Subagents', 'https://github.com/pingdotgg/t3code/blob/main/docs/user/subagents.md'], ['Guest links', 'https://github.com/pingdotgg/t3code/blob/main/docs/user/guest-links.md'],
    ],
  },
  {
    slug: 'synara', name: 'Synara', by: 'open source', tint: '255,148,170',
    title: 'Codevalanche vs Synara',
    description: 'Codevalanche and Synara compared on 24 December 2026: two open source workspaces for coding agents. Local models, price, voice, usage data, Mac and remote access.',
    line: 'Every feature free. The AI engine included.',
    note: 'Both are open source, both run Claude Code and Codex, and both can direct a team of agents.',
    them: 'You are on a Mac, want up to 100 tasks in one swarm, or want to reach your agents from an iPhone.',
    us: 'You are on Windows and want local AI without the setup, agents that use your apps and nothing behind a paid tier.',
    cells: {
      windows: ['y', 'Yes'], mac: ['y', 'Yes'], linux: ['y', 'Yes'], phone: ['p', 'iPhone and iPad, in beta, with paid Alto'],
      remote: ['p', 'From another computer, with paid Alto'], agents: ['y', 'Claude Code, Codex, Cursor, OpenCode, Antigravity and others'],
      local: ['p', 'Through OpenCode or Pi, if you set them up there'], accounts: ['y', 'Yes'], team: ['y', 'Yes, hubs and swarms'],
      worktrees: ['y', 'Yes'], undo: ['y', 'Yes, checkpoints'], pick: ['y', 'Yes, annotations'], voice: ['p', 'Dictation'],
      computer: ['p', 'Yes, on macOS, in beta'], arcade: UNKNOWN, video: UNKNOWN,
      price: ['p', 'Free; Alto adds features for $9.99 a month'], source: ['y', 'Open, MIT'],
      telemetry: ['p', 'On by default, with a notice; can be turned off'],
    },
    reasons: [
      ['local', 'Local AI, without the homework.', 'In Synara, a local model comes through another tool that you set up first. On Windows, Codevalanche does the whole job: it recommends one, downloads it, checks it and runs it inside Claude Code or Codex.'],
      ['pages', 'Nothing behind a paywall.', 'Everything in Codevalanche is free, including pages you can edit, comment on and compare. Synara’s app is free too, but its design canvas, remote access and shared pages come with Alto, at $9.99 a month.'],
      ['voice', 'Say it. Then hear it answer.', 'Synara takes dictation. Codevalanche talks back: speak hands-free with a Claude Code model, and it listens, works and answers in a natural voice made on your own PC.'],
    ],
    ahead: [
      ['It is on the Mac.', 'With extras made for it, such as approvals in the notch. We have no Mac version yet.'],
      ['Bigger teams.', 'A swarm can plan up to 100 tasks and work on 8 at a time.'],
      ['Away from your desk.', 'With Alto you can reach your agents from another computer, an iPhone or an iPad. We cannot do that yet.'],
      ['Shared pages.', 'Alto can publish a page as a link and update it. Our pages are saved or exported as files.'],
    ],
    faq: [
      ['Which one should I pick on Windows?', 'If you want local models, spoken answers or agents that use Windows apps, pick Codevalanche. If you want remote access or large swarms, look at Synara.'],
      ['Can I use both?', 'Yes. Both work on folders on your disk with the agents already signed in there. Use one at a time on the same files.'],
      ['Do both need an account?', 'Neither needs one for work on your own computer.'],
    ],
    sources: [
      ['README', 'https://github.com/Emanuele-web04/synara'], ['Pricing', 'https://www.trysynara.com/pricing'], ['Providers', 'https://github.com/Emanuele-web04/synara/blob/main/docs/providers.md'],
      ['Swarms', 'https://github.com/Emanuele-web04/synara/blob/main/docs/swarms.md'], ['Hubs', 'https://github.com/Emanuele-web04/synara/blob/main/docs/hubs.md'],
      ['Computer use', 'https://github.com/Emanuele-web04/synara/blob/main/docs/computer-use-cua/README.md'], ['Product analytics', 'https://github.com/Emanuele-web04/synara/blob/main/docs/diagnostics.md'],
      ['Synara’s own comparison pages', 'https://www.trysynara.com/compare'],
    ],
  },
  {
    slug: 'cursor', name: 'Cursor', by: 'now Grok Build', tint: '196,200,206',
    title: 'Codevalanche vs Cursor (now Grok Build)',
    description: 'Codevalanche and Cursor, renamed Grok Build in November 2026, compared: your own subscriptions, local models, privacy, cloud agents, price and source code.',
    line: 'You already pay for great AI. Put it to work.',
    note: 'Cursor was renamed Grok Build on 30 November 2026. The editor, your sessions and other makers’ models stayed.',
    them: 'You want a full code editor with tab completion, cloud agents and a phone app, on one bill.',
    us: 'You want the Claude or ChatGPT plan you already have, or a model on your own PC, to do the work.',
    cells: {
      windows: ['y', 'Yes'], mac: ['y', 'Yes'], linux: ['y', 'Yes'], phone: ['y', 'iOS and Android'],
      remote: ['y', 'Cloud agents and SSH'], agents: ['p', 'Its own agent, with models from several makers'],
      local: UNKNOWN, accounts: UNKNOWN, team: ['y', 'Yes, in a Project'], worktrees: ['y', 'Yes'],
      undo: ['y', 'Yes, checkpoints'], pick: ['y', 'Yes, Design Mode'], voice: ['y', 'Talks and listens, through Grok Voice'],
      computer: UNKNOWN, arcade: UNKNOWN, video: UNKNOWN,
      price: ['p', 'Limited free plan, then from $8 a month'], source: UNKNOWN,
      telemetry: ['u', 'Has a Privacy Mode, on by default for teams'],
    },
    reasons: [
      ['private', 'Straight to your model. No stop on the way.', 'Even with your own API key, Grok Build says that requests “are routed through Grok Build’s servers”. In Codevalanche they go from your computer straight to the provider you picked.'],
      ['team', 'The plans you pay for, on one team.', 'This is the real Claude Code and the real Codex, signed in with your own accounts. Give the Coordinator one goal and it splits the work between them.'],
      ['local', 'Turn your PC into an AI provider.', 'Download a model once and work without the cloud. On Windows, Codevalanche chooses one that fits, checks it and runs it inside Claude Code or Codex.'],
    ],
    ahead: [
      ['It is a full code editor.', 'Tab completion, an IDE and agents in one app. Codevalanche is a workspace for agents, not an editor to replace yours.'],
      ['Cloud agents.', 'Many can run at once, and you can follow them from the web, Slack, GitHub or Linear.'],
      ['More places.', 'Mac, a complete Linux version, iOS and Android.'],
      ['More detail when you point.', 'Its Design Mode also passes the component’s name in React, Vue and Svelte apps.'],
    ],
    faq: [
      ['Is Cursor gone?', 'No. It was renamed Grok Build on 30 November 2026. Its makers say the core app is unchanged.'],
      ['Can I keep my editor?', 'Yes. Codevalanche works on the folder on your disk, so you can have the same project open in any editor.'],
      ['Can I use Grok in Codevalanche?', 'Yes. Grok Build can be added as an agent, and xAI as an API key.'],
    ],
    sources: [
      ['Cursor is now Grok Build', 'https://grok.com/news/cursor-is-now-grok-build'], ['Plans and prices', 'https://docs.grok.com/build/agents-window/help/account-and-billing/pricing.md'],
      ['Agents Window', 'https://docs.grok.com/build/agents-window/agent/agents-window.md'], ['Agent, checkpoints and projects', 'https://docs.grok.com/build/agents-window/agent/overview.md'],
      ['Your own API keys', 'https://docs.grok.com/build/agents-window/help/models-and-usage/api-keys.md'], ['Privacy', 'https://docs.grok.com/build/agents-window/help/security-and-privacy/privacy.md'],
      ['Design Mode', 'https://docs.grok.com/build/agents-window/agent/design-mode.md'], ['Voice chat', 'https://docs.grok.com/build/agents-window/agent/voice-chat.md'],
      ['Mobile', 'https://docs.grok.com/build/agents-window/cloud-agent/mobile.md'],
    ],
  },
  {
    slug: 'orca', name: 'Orca', by: 'Stably', tint: '112,176,255',
    title: 'Codevalanche vs Orca',
    description: 'Codevalanche and Orca compared on 24 December 2026: local models, voice, pages and undo on one side; bots, remote servers, Mac and phone apps on the other.',
    line: 'One PC. One calm place. AI built in.',
    note: 'Both are free and open source. Orca has the longest list of agents of the apps here.',
    them: 'You want agents in many places at once: SSH hosts, cloud machines, your phone, and bots in Slack or Linear.',
    us: 'You want one calm place on your PC, with local AI built in, spoken answers and plans you can write on.',
    cells: {
      windows: ['y', 'Yes, with a signed installer'], mac: ['y', 'Yes'], linux: ['y', 'Yes'], phone: ['y', 'iOS and Android'],
      remote: ['y', 'Orca servers, SSH hosts and cloud machines'], agents: ['y', 'Any agent that runs in a terminal'],
      local: UNKNOWN, accounts: ['y', 'Yes'], team: ['y', 'Yes'], worktrees: ['y', 'Yes, one of its core ideas'],
      undo: ['y', 'Rewind, with files when a snapshot exists'], pick: ['y', 'Yes, Design Mode'], voice: ['p', 'Dictation'],
      computer: ['y', 'Yes, on all three systems'], arcade: UNKNOWN, video: UNKNOWN,
      price: ['y', 'Free'], source: ['y', 'Open, MIT'],
      telemetry: ['p', 'Collected with pseudonymous IDs; can be turned off'],
    },
    reasons: [
      ['local', 'It does not only run agents. It brings the AI.', 'Orca runs the agents you install. On Windows, Codevalanche also finds a model that fits your PC, downloads it, checks it and runs it inside Claude Code or Codex.'],
      ['voice', 'Do not just dictate. Have the conversation.', 'Orca types what you say. Here your agent answers: talk hands-free with a Claude Code model, hear it reply, and cut in when you change your mind.'],
      ['pages', 'Grab a pen. The plan is yours to mark up.', 'Plans, reports and mockups open as real pages, not a wall of text. Comment on a line, edit the words yourself, compare versions and ask for the next one.'],
    ],
    ahead: [
      ['More agents.', 'If it runs in a terminal, it runs in Orca.'],
      ['More places.', 'SSH hosts, its own servers, cloud machines, a Mac app and phone apps. We have none of these yet.'],
      ['Bots.', 'Ask from Slack, Linear or GitHub and come back to a pull request. We have nothing like it.'],
      ['A signed Windows installer.', 'Ours is not signed yet, so Windows shows a SmartScreen warning.'],
    ],
    faq: [
      ['Is Codevalanche simpler than Orca?', 'It does less in fewer places. If you work on one PC, that can be what you want. If you run agents on many machines, Orca fits better today.'],
      ['Can both use my Claude and ChatGPT plans?', 'Yes. Both run Claude Code and Codex with your own sign-in.'],
      ['Do both have computer use?', 'Yes. Orca has it on Windows, macOS and Linux. We have it on Windows.'],
    ],
    sources: [
      ['README', 'https://github.com/stablyai/orca'], ['Worktrees', 'https://orca.dev/docs/model/worktrees'], ['Chat and rewind', 'https://orca.dev/docs/agents/native-chat'],
      ['Design Mode', 'https://orca.dev/docs/browser/design-mode'], ['Usage and accounts', 'https://orca.dev/docs/agents/usage-tracking'],
      ['Voice settings', 'https://orca.dev/docs/settings#voice'], ['Computer use', 'https://orca.dev/docs/cli/computer-use'], ['Telemetry', 'https://orca.dev/docs/telemetry'],
      ['Bots', 'https://orca.dev/docs/bots'],
    ],
  },
];

const RANK = { y: 2, p: 1, n: 0 };
/** Who has more in each row. Rows we could not check are counted apart, never as a win. */
export function tally(app) {
  const result = { us: [], even: [], them: [], unknown: [] };
  for (const row of ROWS) {
    const ours = US.cells[row.id][0], theirs = app.cells[row.id][0];
    const key = theirs === 'u' ? 'unknown' : RANK[ours] > RANK[theirs] ? 'us' : RANK[ours] < RANK[theirs] ? 'them' : 'even';
    result[key].push(row.id);
  }
  return result;
}
