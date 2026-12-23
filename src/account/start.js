import { START_KEY, desktopStart } from './desktopSignin.js'
const start = window.top === window.self ? desktopStart(location.href, window.CODEVALANCHE_CONFIG.supabaseUrl) : null
if (start) {
  try { sessionStorage.setItem(START_KEY, JSON.stringify({ mode: start.mode, at: Date.now() })) } catch {}
  location.replace(start.url)
} else history.replaceState(null, '', location.pathname)
