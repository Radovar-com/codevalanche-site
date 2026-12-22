// The desktop app's own sign-in. The app opens /account/start/, which carries
// its request on to the provider and remembers, for this browser only, that the
// person came from the app. No DOM here, so every rule is tested on its own.
export const DESKTOP_CLIENT_ID = 'dbc345e9-8821-43a3-b912-93ab74f8b548'
export const START_KEY = 'codevalanche-account-start'
const BOUND_PREFIX = 'codevalanche-account-start:'
// An authorization request lives ten minutes at the provider.
export const START_LIFETIME_MS = 10 * 60 * 1000
const REQUEST_KEYS = ['client_id', 'redirect_uri', 'response_type', 'scope', 'state', 'nonce', 'code_challenge', 'code_challenge_method']
const DESKTOP_SCOPES = ['openid', 'profile', 'email', 'offline_access']

// Only the app's own callback on this very computer.
export function isDesktopCallback(value) {
  let url
  try { url = new URL(value) } catch { return false }
  return url.protocol === 'http:' && url.hostname === '127.0.0.1' && url.port !== '' && !url.username && !url.password
    && url.pathname === '/codevalanche/oidc/callback'
}
// The provider address for a request the desktop app made, or null for anything else.
export function desktopStart(href, supabaseUrl) {
  const params = new URL(href).searchParams
  for (const key of [...REQUEST_KEYS, 'start']) if (params.getAll(key).length !== 1 || !params.get(key) || params.get(key).length > 512) return null
  if ([...params.keys()].length !== REQUEST_KEYS.length + 1) return null
  const callback = new URL(isDesktopCallback(params.get('redirect_uri')) ? params.get('redirect_uri') : 'http://refused.invalid/?')
  if (params.get('client_id') !== DESKTOP_CLIENT_ID || callback.hostname !== '127.0.0.1' || callback.search || callback.hash
    || params.get('response_type') !== 'code' || params.get('code_challenge_method') !== 'S256'
    || !['signin', 'signup'].includes(params.get('start'))
    || params.get('scope').split(' ').some(scope => !DESKTOP_SCOPES.includes(scope))) return null
  const target = new URL(`${supabaseUrl}/auth/v1/oauth/authorize`)
  for (const key of REQUEST_KEYS) target.searchParams.set(key, params.get(key))
  return { url: target.href, mode: params.get('start') }
}
function read(storage, key, now) {
  try {
    const value = JSON.parse(storage.getItem(key))
    if (['signin', 'signup'].includes(value?.mode) && Number.isFinite(value.at) && value.at <= now && now - value.at < START_LIFETIME_MS) return { mode: value.mode, at: value.at }
    storage.removeItem(key)
  } catch {}
  return null
}
// The start page leaves its mark in this tab; the first request that comes back
// to it takes the mark, so a confirmation link opened in another tab of this
// browser still belongs to the same sign-in.
export function desktopSignin(authorizationId, { session, local, now = Date.now() }) {
  if (!authorizationId) return null
  const key = BOUND_PREFIX + authorizationId
  const bound = read(local, key, now)
  if (bound) return bound
  const started = read(session, START_KEY, now)
  try { session.removeItem(START_KEY) } catch {}
  if (!started) return null
  try {
    for (const old of Object.keys(local).filter(name => name.startsWith(BOUND_PREFIX))) read(local, old, now)
    local.setItem(key, JSON.stringify(started))
  } catch {}
  return started
}
// The extra "Allow access" page is left out only when all of this holds: the
// page said it connects the Codevalanche app on this computer, the same person
// signed in on it just now, and the request really is that app asking for its
// usual access with an answer that stays on this computer.
export function continuesWithoutAsking({ started, freshUserId, userId, details }) {
  return Boolean(started) && Boolean(userId) && freshUserId === userId
    && details?.client?.id === DESKTOP_CLIENT_ID && isDesktopCallback(details.redirect_uri)
    && String(details.scope || '').split(/\s+/).filter(Boolean).every(scope => DESKTOP_SCOPES.includes(scope))
}
