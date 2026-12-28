import { faq, h2, keys, list, note, p, steps, table, tip, ui, warn } from '../kit.mjs';

export const app = {
  title: 'The app',
  pages: [
    {
      slug: 'app/arcade',
      version: '1.1.93',
      platforms: 'Windows, Linux',
      nav: 'Arcade',
      title: 'Arcade: play while your agents work',
      seoTitle: 'Codevalanche Arcade: play while your AI agents work',
      description: '12 games that work offline, a daily challenge, and a workshop where your agent builds a puzzle from your idea. Your scores stay on your device.',
      body: `
${p('Arcade is in the left bar. Open it while an agent works on something long, or whenever you want a break.')}
${h2('games', 'The games')}
${list([
  '12 games come with the app: Bloomfall, Bubble Grove, Block Harbor, Reef, Dice Hunt, Supernova, Merge Reactor, Companion Express, Pocket Golf, Cloud Mail, Two Poles and Fireflies. All of them work offline.',
  'Each game has its own page with pictures, how to play and the controls.',
  'A daily challenge brings three short rounds each day.',
  'Your progress, favourites and scores are kept on this device only.',
  'Sound is off until you turn it on.',
])}
${h2('while', 'While an agent works')}
${p(`A game pauses when you leave it. ${ui('Keep in corner')} keeps it small beside your work. Arcade tells you when the agent has a question, needs an approval or has finished.`)}
${h2('create', 'Create a game')}
${steps([
  [`Press ${ui('Create a game')}.`, 'Pick one of six templates, or write your own idea.'],
  ['Choose the world, the hero and the difficulty.', 'The preview plays itself, so you see how the game can be won.'],
  [`Press ${ui('Send to your agent')}.`, 'This sends one normal message, which uses your subscription or key.'],
  ['Play it.', 'Before a game is accepted, a solver checks that it can be won. Then you can edit the board or ask the agent for changes.'],
])}
${note('The workshop makes small turn-based board games. It does not make racing, shooting or multiplayer games.')}`,
    },
    {
      slug: 'app/video-editor',
      version: '1.1.93',
      platforms: 'Windows, Linux',
      nav: 'Video editor',
      title: 'The video editor',
      seoTitle: 'A video editor for your launch clip, inside Codevalanche',
      description: 'Cut a video inside your project: layers, titles, captions, sound and effects, with edits proposed by an agent and an MP4 made on your computer.',
      body: `
${p(`Open ${ui('Video')} in a project’s right bar, or start a new project of the type Video. The editor stays beside the conversation.`)}
${h2('edit', 'What you can do')}
${table([
  ['Layers', 'Video, pictures, sound, titles and effects, each on its own track, with opacity and six blend modes.'],
  ['Cut', 'Split, trim, reorder and change the speed. You can undo up to 100 steps.'],
  ['Effects', 'Black and white, warm, vivid and vignette. Crossfade, or dip to black or white.'],
  ['Sound', 'Volume, fades and automatic level. The sound editor finds pauses and exports WAV.'],
  ['Captions', 'Write them or import an SRT file. On Windows, speech can be turned into captions on your computer.'],
  ['Record my app', 'Records one window you choose, up to 5 minutes. Windows only.'],
])}
${h2('agent', 'Edit with an agent')}
${list([
  'An agent’s edits appear beside your own version. You apply them or take them back one at a time.',
  `Mark what must stay as it is with ${ui('Protect from AI')}.`,
  'Your video and audio stay on your computer. If you use an online model, it gets only the text you approved.',
])}
${h2('export', 'Export')}
${p('On Windows, the MP4 is made on your computer at 30 frames per second: 1080 × 1920 for TikTok, Reels and Shorts, or 1920 × 1080 for YouTube.')}
${note('On Linux you can edit, but MP4 export and some effects may be missing in this version.')}
${h2('limits', 'Limits')}
${list([
  'A video can be up to 5 minutes long, with up to 320 MiB of files.',
  'H.264 MP4 files work best. MOV and WebM work where your system can read them.',
])}
${p('A project is saved on your computer, also when the app closes.')}`,
    },
    {
      slug: 'app/languages',
      version: '1.1.93',
      platforms: 'Windows, Linux',
      nav: '66 languages',
      title: 'Use Codevalanche in 66 languages',
      seoTitle: 'Codevalanche in 66 languages',
      description: 'Codevalanche speaks 66 languages, from English and Spanish to Hindi, Swahili, Persian and Japanese. Change the interface language in Settings.',
      body: `
${p('The whole app is translated into 66 languages, including Arabic, Hebrew, Persian, Urdu, Pashto and Sindhi, which are written from right to left.')}
${h2('list', 'The languages')}
${table([
  ['አማርኛ (Amharic)', 'العربية الفصحى (Arabic)', 'Azərbaycan (Azerbaijani)'],
  ['বাংলা (Bangla)', 'Български (Bulgarian)', 'မြန်မာ (Burmese)'],
  ['简体中文 (Chinese, Simplified)', '繁體中文 (Chinese, Traditional)', 'Hrvatski (Croatian)'],
  ['Čeština (Czech)', 'Dansk (Danish)', 'Nederlands (Dutch)'],
  ['English', 'Filipino', 'Suomi (Finnish)'],
  ['Français (French)', 'Deutsch (German)', 'Ελληνικά (Greek)'],
  ['ગુજરાતી (Gujarati)', 'Hausa', 'עברית (Hebrew)'],
  ['हिन्दी (Hindi)', 'Magyar (Hungarian)', 'Igbo'],
  ['Bahasa Indonesia (Indonesian)', 'Italiano (Italian)', '日本語 (Japanese)'],
  ['Basa Jawa (Javanese)', 'ಕನ್ನಡ (Kannada)', 'Қазақ тілі (Kazakh)'],
  ['ខ្មែរ (Khmer)', '한국어 (Korean)', 'Malagasy'],
  ['Bahasa Melayu (Malay)', 'മലയാളം (Malayalam)', 'मराठी (Marathi)'],
  ['नेपाली (Nepali)', 'Norsk bokmål (Norwegian Bokmål)', 'ଓଡ଼ିଆ (Odia)'],
  ['Oromoo (Oromo)', 'پښتو (Pashto)', 'فارسی (Persian)'],
  ['Polski (Polish)', 'Português do Brasil (Portuguese, Brazil)', 'Português de Portugal (Portuguese, Portugal)'],
  ['ਪੰਜਾਬੀ (Punjabi)', 'Română (Romanian)', 'Русский (Russian)'],
  ['Српски (Serbian)', 'سنڌي (Sindhi)', 'සිංහල (Sinhala)'],
  ['Slovenčina (Slovak)', 'Español (Spanish)', 'Español de Latinoamérica (Spanish, Latin America)'],
  ['Kiswahili (Swahili)', 'Svenska (Swedish)', 'தமிழ் (Tamil)'],
  ['తెలుగు (Telugu)', 'ไทย (Thai)', 'Türkçe (Turkish)'],
  ['Українська (Ukrainian)', 'اردو (Urdu)', 'O‘zbek (Uzbek)'],
  ['Tiếng Việt (Vietnamese)', 'Èdè Yorùbá (Yoruba)', 'isiZulu (Zulu)'],
])}
${note('All languages except English were translated automatically, and Settings says so. People who speak Tamil and Korean have already corrected some texts. You can correct a text on <a href="https://github.com/Radovar-com/Codevalanche/blob/main/CONTRIBUTING.md#translations">GitHub</a>.')}
${h2('change', 'Change the language')}
${steps([
  ['Open Settings', `(${keys('Ctrl', ',')}).`],
  [`Choose ${ui('Interface language')}.`, `Pick a language, or ${ui('System language')} to follow your system. If your system uses a language the app does not offer, it says which one it uses instead. Type in the list to search it.`],
])}
${h2('agents', 'The agents’ language')}
${p('The interface language changes Codevalanche’s own words. The agents answer in the language you write to them in. Dictation understands 99 languages and can detect yours automatically; see <a href="/docs/agents/voice/">Voice</a>.')}
${note('This website is available in 17 of them, from the language menu at the bottom of each page, including these docs.')}`,
    },
    {
      slug: 'app/updates',
      version: '1.1.93',
      platforms: 'Windows, Linux',
      nav: 'Updates',
      title: 'Updates',
      seoTitle: 'How Codevalanche updates itself',
      description: 'How Codevalanche finds, downloads, verifies and installs updates, how required updates work, and where to read the release notes.',
      body: `
${p('Codevalanche checks a public, signed update file regularly. It sends nothing that identifies you.')}
${note('On Linux the app does not update itself: download the new <code>.deb</code> package from the <a href="/download/">download page</a> and install it the same way. The rest of this page is about Windows.')}
${h2('flow', 'How an update arrives')}
${steps([
  [`${ui('Update available')}.`, `With ${ui('Update automatically')} on, Codevalanche downloads the update in the background. With it off, you start the download.`],
  ['Download.', 'You can keep working. If the connection drops, the verified part is kept and the download resumes.'],
  ['Verification.', 'The downloaded installer is checked against the checksum published for the release. If it does not match, it is quarantined and never installed. A release without a checksum is not installed either.'],
  [`${ui('Ready to install')}.`, `The update installs when you quit Codevalanche. To have it now, choose ${ui('Restart to update')}: the app closes, installs it and reopens.`],
])}
${h2('required', 'Required updates')}
${p(`A version that is no longer supported shows ${ui('Required update')}. Install it to keep using Codevalanche.`)}
${h2('notes', 'Release notes')}
${p('After an update Codevalanche shows what changed. Settings › Help & About lets you read the same notes again, with the full release history. The <a href="/changelog.html">changelog</a> on this site has them too.')}
${h2('agents', 'Updates of the AI apps')}
${p('On Windows, Codex, Gemini CLI and Kimi Code can update on their own while idle. For Claude Code, Gemini CLI and other agents, AI apps on this PC shows when an update is available and installs it for you when it can. See <a href="/docs/your-ais/">Connect your AIs</a>.')}
${h2('problems', 'If an update fails')}
${p('Your installed app stays as it was. If a new version fails to start twice in a row, Codevalanche goes back to the previous one by itself. See <a href="/docs/troubleshooting/install-and-updates/">Install and update problems</a>.')}`,
    },
    {
      slug: 'app/account',
      version: '1.1.93',
      platforms: 'Windows, Linux',
      nav: 'Your account',
      title: 'Your Codevalanche account',
      seoTitle: 'Your Codevalanche account and Guest mode',
      description: 'What the Codevalanche account is for, how to sign in or continue as Guest, and how it differs from your AI accounts.',
      body: `
${p('The Codevalanche account is your profile with Codevalanche. It is separate from your AI accounts: signing in here does not connect Claude, ChatGPT or any other AI.')}
${h2('sign-in', 'Sign in or continue as Guest')}
${list([
  'Sign in with email or Google. Sign-in happens securely in your browser, then Codevalanche opens again.',
  'Or continue as Guest and use the app without an account.',
  'The session works offline for up to 30 days, then the app asks you to sign in again. Nothing is lost.',
])}
${h2('manage', 'Manage it')}
${p('On the website, <a href="/account/">your account</a> shows your profile, your signed-in sessions (and lets you end them), and lets you delete the account.')}
${h2('data', 'What the account holds')}
${p('Your email address, display name, optional short bio and sign-in method. Never your prompts, conversations, code or keys. See <a href="/docs/privacy/">Where your code goes</a>.')}`,
    },
    {
      slug: 'app/import',
      version: '1.1.93',
      platforms: 'Windows, Linux',
      nav: 'Import conversations',
      title: 'Import conversations from other AI apps',
      seoTitle: 'Import Claude Code, Codex and ChatGPT conversations',
      description: 'Bring your existing conversations from other AI apps on your PC, or from a ChatGPT export, into Codevalanche and keep them in sync.',
      body: `
${p(`Settings › Data & Storage › Import finds the conversations you have in Claude Code, Codex and Cursor on this PC.`)}
${h2('apps', 'From apps on this PC')}
${steps([
  ['Open the import settings.', 'Codevalanche lists the apps it found.'],
  ['Choose what to import.', 'Each conversation comes with its last 100 text messages.'],
  ['Keep in sync (optional).', 'It is off until you turn it on. While Codevalanche runs, it imports new conversations from those apps shortly after they appear.'],
])}
${h2('chatgpt', 'From ChatGPT')}
${steps([
  ['Export your data', 'in ChatGPT’s settings.'],
  ['Point Codevalanche at the export:', 'the <code>conversations.json</code> file or the export <code>.zip</code>.'],
])}
${note('Continuing an imported conversation keeps your local changes; it continues in a new conversation when needed.')}`,
    },
    {
      slug: 'app/shortcuts',
      version: '1.1.93',
      platforms: 'Windows, Linux',
      nav: 'Keyboard shortcuts',
      title: 'Keyboard shortcuts',
      seoTitle: 'Codevalanche keyboard shortcuts',
      description: 'All default keyboard shortcuts in Codevalanche: command palette, new chat, voice mode, panes, the message box. Change any of them in Settings.',
      body: `
${p(`Change, add or reset shortcuts in Settings › ${ui('Keyboard shortcuts')}. Shortcuts that belong to one place, such as the message box, are fixed.`)}
${h2('global', 'Everywhere')}
${table([
  [keys('Ctrl', 'K'), 'Open the command palette'],
  [keys('Ctrl', 'I'), 'Focus the message box'],
  [keys('Ctrl', 'N'), 'New chat'],
  [keys('Ctrl', 'Shift', 'N'), 'New window'],
  [keys('Ctrl', 'O'), 'Open folder'],
  [keys('Ctrl', ','), 'Open settings'],
  [keys('Ctrl', '/'), 'Keyboard shortcuts'],
  [keys('Ctrl', 'F'), 'Search chats'],
  [keys('Ctrl', 'Shift', 'A'), 'Next conversation waiting for you'],
  [keys('Ctrl', 'Shift', '['), 'Previous chat'],
  [keys('Ctrl', 'Shift', 'Space'), 'Start or stop voice mode'],
], ['Keys', 'Action'])}
${h2('panes', 'Panes and layout')}
${table([
  [keys('Ctrl', '1'), 'Show or hide Files'],
  [keys('Ctrl', '2'), 'Show or hide Changes'],
  [keys('Ctrl', '3'), 'Show or hide the Browser'],
  [keys('Ctrl', '4'), 'Show or hide the Terminal pane'],
  [keys('Ctrl', '5'), 'Show or hide the side chat'],
  [keys('Ctrl', '\\'), 'Close all panes'],
  [keys('Ctrl', 'B'), 'Show or hide the project sidebar'],
  [keys('Ctrl', 'J'), 'Show or hide the terminal'],
  [keys('Ctrl', 'P'), 'Open the Files panel'],
  [keys('Ctrl', 'T'), 'Open the Browser panel'],
  [keys('Ctrl', 'Alt', 'S'), 'Open the side chat'],
  [keys('Ctrl', 'Alt', 'B'), 'Toggle the side panel'],
  [keys('Ctrl', 'Shift', 'E'), 'Toggle the file tree'],
  [keys('Ctrl', '`'), 'Open the terminal'],
  [keys('Ctrl', 'R'), 'Reload the preview page'],
  [keys('Ctrl', 'Shift', 'X'), 'Annotate the page'],
], ['Keys', 'Action'])}
${h2('composer', 'In the message box')}
${table([
  [keys('Enter'), 'Send. While the agent works, the message goes to it or waits its turn'],
  [keys('Ctrl', 'Enter'), 'While the agent works, send the other way: wait instead of going in, or the reverse'],
  [keys('Shift', 'Enter'), 'New line'],
  [keys('Esc'), 'Stop the run'],
  [keys('Ctrl', 'U'), 'Add photos and files'],
  ['<code>/</code>', 'Open slash commands'],
], ['Keys', 'Action'])}`,
    },
  ],
};

export const privacy = {
  title: 'Privacy and security',
  pages: [
    {
      slug: 'privacy',
      version: '1.1.93',
      platforms: 'Windows, Linux',
      nav: 'Where your code goes',
      title: 'Where your code goes',
      seoTitle: 'Where your code goes: privacy in Codevalanche',
      description: 'Your code and conversations go straight from your PC to the AI you chose, or never leave it with local models. What is stored, where, and how keys are protected.',
      body: `
${p('The short version: your conversations, files and code do not pass through Codevalanche’s servers. They go straight from your computer to the AI provider you picked, or never leave your computer if you use a local model.')}
${h2('flows', 'Where each thing goes')}
${table([
  ['Your messages, the files the agent reads, tool results', 'To the AI provider you chose (for example Anthropic, OpenAI, Google), under its terms.'],
  ['The same, with a local model', 'Nowhere. They stay on your computer.'],
  ['Voice dictation', 'On Windows it runs on your computer by default. On Linux only cloud voice is available. The audio clip goes to Groq or OpenAI, with your own key, only after you choose cloud voice in Settings › Voice and accept the notice that names the provider who receives it.'],
  ['Computer use screenshots', 'To the model you picked, only while you use the feature. Windows only.'],
  ['Connectors (GitHub, Figma, Google, Vercel…)', 'Only what the features you use need.'],
], ['What', 'Where it goes'])}
${h2('local', 'What stays on your computer')}
${list([
  'Conversations and run history, preferences, Computer use rules, voice transcripts and the app log (passwords and tokens masked).',
  'API keys, connector sign-ins and your account session are stored encrypted. On Windows they are tied to your Windows account. On Linux the encryption key is kept in your desktop keyring; without a keyring the app does not save them.',
  'The AI apps (Claude Code, Codex and others) keep their own data in their own folders. Codevalanche reads which Claude Code and Codex account is signed in from those files, to show it to you; that stays on your computer.',
])}
${p('Settings › Storage shows what Codevalanche keeps and how much space it uses.')}
${h2('codevalanche', 'What Codevalanche receives')}
${list([
  'Your account details if you create an account.',
  'Feedback, only when you send it. Keys, tokens, email addresses and personal folder paths are removed from the text first.',
  `Error reports with no ID, only if you turn on ${ui('Help improve the app')} in Settings. The current version sends no usage statistics.`,
])}
${p('Codevalanche never receives your prompts, conversations, files, code, API keys or screenshots.')}
${h2('downloads', 'What the app downloads')}
${p('A public, signed update file and model list; AI tools, local models, engines and voices when you ask for them. Those servers see your IP address, as with any download. Updates, local engines and voices are downloaded on Windows only.')}
${p('Full details are in the <a href="/privacy.html">privacy policy</a>. For how the app is protected, see <a href="/security/">Security</a>. Error reports, log export, service connections and merge checks are explained in <a href="/docs/privacy/details/">Privacy and permissions in detail</a>.')}`,
    },
    {
      slug: 'privacy/details',
      version: '1.1.93',
      platforms: 'Windows, Linux',
      nav: 'Privacy and permissions in detail',
      title: 'Privacy and permissions in detail',
      seoTitle: 'Privacy and permissions in detail: Codevalanche',
      description: 'What an error report, feedback or a log export contains, what a connected service can do, which project settings can run programs and why a merge can be held back.',
      body: `
${p('The app keeps its messages short. This page has the details behind them.')}
${h2('reports', 'Error reports')}
${p(`Error reports are off until you turn on ${ui('Help improve the app')} in Settings. When something fails, a report contains:`)}
${list([
  'the app version and the operating system',
  'which error happened, and on which screen and step',
  'the type of AI in use',
  'the hour, not the exact time',
])}
${p('It never contains your conversations, files, folders, keys or email. Turning reports off stops sending and deletes the ones still waiting on your computer.')}
${h2('feedback', 'Feedback')}
${p('Feedback contains the description you write, the category you pick and the part of the app you were in. Technical reports stay on your computer, and the sign-ins saved by the app are not shared. Before you send, the app says whether the feedback is anonymous or linked to the account you are signed in with.')}
${h2('logs', 'Exporting logs')}
${p(`${ui('Export logs')} puts recent logs, versions and the state of local models into one zip file on your computer. The app does not upload it. Keys, tokens, email addresses and personal paths are removed; your prompts, conversations and files are never included.`)}
${h2('dictation', 'Dictation with a cloud service')}
${p(`If no speech engine is installed on your computer, the app can offer a cloud service instead. If you accept, each clip you dictate goes to that provider, with your own key and under its terms. This lasts until a speech engine is installed on your computer, or until you turn it off in Settings › Voice.`)}
${h2('services', 'Connecting Supabase and Vercel')}
${table([
  ['Supabase', 'You sign in with your browser. The app stores the sign-in securely until you disconnect, and it never appears in the chat. An operation that fails is not tried again on its own.'],
  ['Vercel', 'The token stays encrypted on your computer until you disconnect. The app checks the team and the project before it saves the connection. Connecting publishes nothing.'],
], ['Service', 'What happens'])}
${p('In both cases, agents working in the folders you linked can use the connection.')}
${h2('claude-settings', 'Trusting a project’s Claude settings')}
${p('A project can carry its own Claude settings: rules, commands and instructions. Some of them can run programs on your computer. Trust them only if you know where the project comes from.')}
${h2('merge', 'When a merge is held back')}
${p('Codevalanche holds a merge back in two cases, and nothing is merged until you decide:')}
${table([
  ['Something git runs on its own has changed', `The app compares it with the version it kept for the project. The change can come from an agent or from you, and it would run with your rights. If you trust it, press ${ui('Merge with them')}.`],
  ['An agent’s work holds files that probably do not belong there', 'Files that look like secrets, are larger than 5 MB or are build output. The merge is held even if a later commit removed them, because they stay in the history. The check does not promise to catch every secret.'],
], ['Case', 'What it means'])}
${h2('force-push', 'Make every Push a force push')}
${p(`With this setting on, ${ui('Push')} and ${ui('Commit and push')} replace the remote branch with yours. The app refuses when the remote has commits you never pulled, so other people’s work is not overwritten.`)}
${p('To delete your account, see <a href="/docs/app/account/">Your account</a>. For how long Codevalanche keeps data, see the <a href="/privacy.html">privacy policy</a>.')}`,
    },
  ],
};
