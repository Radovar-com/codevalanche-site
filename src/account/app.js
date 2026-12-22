import { createClient } from '@supabase/supabase-js'
import { safeError, identityLabels, authCallback, normalizeAccountError, normalizeAccountProfile, passwordProblem, MIN_PASSWORD_LENGTH, captchaModes, turnstileSiteKey, emailLocaleFor, accountServerVersion, V1_ACCOUNT_ACTIONS, deviceLabel, desktopPlatform } from './helpers.js'
import { createAccountSessionLifecycle, accountAuthFetch } from './sessionLifecycle.js'
import { createAccountSecurity } from './security.js'
import { authenticatorQrSource } from './authenticatorQr.js'
import { operatorStep, accessSummary } from './operatorFlow.js'
import { emailLinkCallback, exchangeEmailLink, emailLinkFragment, EMAIL_LINK_SPENT, providerReturnNotice, unfinishedLinkNotice, validateNewPassword, recoveryNotice } from './recovery.js'
import { loadTurnstile } from './captcha.js'
import { createAccountAnalytics } from './analytics.js'
import { desktopSignin, continuesWithoutAsking, isDesktopCallback } from './desktopSignin.js'
import { MFA_STRINGS, mfaText, totpCodeFrom } from './mfa-i18n.js'
import { initializeLocale, localizeDocument } from '../locales/runtime.js'
import { localizedMarketingPath } from '../locales/manifest.js'
// GitHub Pages cannot send frame-ancestors: the account never runs inside another page.
if (window.top !== window.self) { document.documentElement.replaceChildren(); throw new Error('The account page does not run in a frame.') }
const localeState = await initializeLocale(document)
localizeDocument(document, localeState.catalog, localeState.locale)
const t = localeState.translate
const $ = (id) => document.getElementById(id)
const config = window.CODEVALANCHE_CONFIG
// Which account server the page talks to (config.js accountServer). "v1" is the
// account function that is live today: the page calls only its actions and
// keeps the features that need newer server actions hidden. "v2" enables
// everything (API v2 operations, recovery codes, activity, analytics consent).
const v2 = accountServerVersion(config) === 'v2'
// This capability exposes only server-classified operator consent, not account v2.
const operatorOAuth = v2 || config.operatorOAuth === true
for (const id of ['analytics-section', 'activity-section']) if ($(id)) $(id).hidden = !v2
// Two-step verification texts follow the page language: Romanian has its own
// reviewed texts (mfa-i18n.js); every other language goes through the site catalog.
const mfaLocale = /^ro(?:-|$)/i.test(localeState.locale?.tag || '') ? 'ro' : 'en'
const T = (key, vars = {}) => mfaLocale === 'ro' ? mfaText('ro', key, vars) : t(MFA_STRINGS.en[key] ?? '', vars)
document.querySelectorAll('[data-mfa]').forEach(element => { element.textContent = T(element.dataset.mfa) })
if ($('mfa-qr')) $('mfa-qr').alt = T('qrAlt')
let pendingFactorId = null, mfaFactors = [], pendingRecoveryEnrollment = null
const accountAnalytics = createAccountAnalytics({ config: window.CODEVALANCHE_ANALYTICS })
// Cloudflare Turnstile: inert until config.turnstileSiteKey is set (one key for
// every account form). Tokens are single-use, so each widget is reset after each attempt.
const siteKey = turnstileSiteKey(config)
const captchaWidgets = new Map()
async function showCaptcha(id, visible) {
  if (!$(id)) return
  $(id).hidden = !siteKey || !visible
  if (!siteKey || !visible || captchaWidgets.has(id)) return
  const entry = { widget: null, token: '' }
  captchaWidgets.set(id, entry)
  try {
    const turnstile = await loadTurnstile()
    entry.widget = turnstile.render($(id), { sitekey: siteKey, callback: token => { entry.token = typeof token === 'string' ? token : '' }, 'expired-callback': () => { entry.token = '' }, 'error-callback': () => { entry.token = '' } })
  } catch { captchaWidgets.delete(id); notice('The security check could not load. Check your connection and try again.', true) }
}
function captchaFor(id) {
  if (!siteKey) return undefined
  const token = captchaWidgets.get(id)?.token
  if (!token) throw { code: 'captcha_required' }
  return token
}
function resetCaptcha(id) {
  const entry = captchaWidgets.get(id)
  if (!entry) return
  entry.token = ''
  try { if (entry.widget !== null) window.turnstile?.reset(entry.widget) } catch {}
}
// Language of the account emails (supabase/templates): the language chosen on
// the site, else the browser's, when a template exists for it.
function emailLocale() {
  const chosen = localeState.locale?.tag && !/^en(?:-|$)/i.test(localeState.locale.tag) ? [localeState.locale.tag] : []
  return emailLocaleFor([...chosen, ...(navigator.languages?.length ? navigator.languages : [navigator.language])])
}
const storageKey = `sb-${new URL(config.supabaseUrl).hostname.split('.')[0]}-auth-token`
const lifecycle = createAccountSessionLifecycle(storageKey)
const client = createClient(config.supabaseUrl, config.supabasePublishableKey, { auth: { flowType: 'pkce', detectSessionInUrl: false, persistSession: true, autoRefreshToken: true, storageKey, lock: lifecycle.lock }, global: { fetch: accountAuthFetch } })
const redirectTo = authCallback(location.href)
const authorizationId = redirectTo.searchParams.get('authorization_id')
// Set when the desktop app itself opened this sign-in (/account/start/).
const started = (() => { try { return desktopSignin(authorizationId, { session: sessionStorage, local: localStorage }) } catch { return null } })()
// The confirmation link of a new account says so, and is told apart from a social sign-in.
const confirmTo = new URL(redirectTo); confirmTo.searchParams.set('confirm', '1')
// Social sign-in returns to /account/?authorization_id. Give that preserved
// connection context the same explicit reauthentication action as /authorize/.
if (authorizationId && !$('operator-reauth')) {
  const button = document.createElement('button'); button.id = 'operator-reauth'; button.type = 'button'; button.className = 'cr-btn cr-btn-primary'; button.hidden = true; button.textContent = t('Sign in again')
  $('account-state-logout').before(button)
}
const recoveryRedirect = new URL(redirectTo); recoveryRedirect.searchParams.set('flow', 'recovery')
const initialFlow = new URL(location.href).searchParams.get('flow')
// An accepted invitation sets the account's first password through the recovery-mode form.
let mode = 'signin', user = null, recovery = ['recovery', 'invite'].includes(initialFlow), invite = initialFlow === 'invite', busy = false
let accountStatus = 'signed-out', renderGeneration = 0, currentSession = null, operatorConsent = null
let cleanupPromise = null, cleanupPending = false, ownedSignin = false
// The person who signed in on this very page, and a new account waiting for its email link.
let freshUserId = null, awaiting = null, accountChosen = false
const security = createAccountSecurity(client, { isRecovery: () => recovery, assertRemoval: () => apiV2('security.mfa.remove-authorize') })
const operatorContext = () => operatorOAuth && Boolean(authorizationId) && !recovery
const nativeAuthenticatorAllowed = () => !recovery && accountStatus === 'ready' && (v2 || (operatorContext() && operatorConsent === true))
async function nativeAuthenticatorRequest(work) {
  const generation = renderGeneration
  try {
    const result = await work()
    if (generation !== renderGeneration || !nativeAuthenticatorAllowed()) throw { code: 'account_request_superseded' }
    return result
  } catch (error) { if (generation !== renderGeneration) throw { code: 'account_request_superseded' }; throw error }
}
function clearNativePresentation() {
  if ($('authenticator-secret')) {
    $('authenticator-secret').textContent = ''; $('authenticator-verify').hidden = true
    $('mfa-code').value = ''; $('mfa-factor-id').value = ''
    $('authenticator-qr')?.removeAttribute('src')
    if ($('authenticator-manual')) $('authenticator-manual').open = false
    if ($('authenticator-setup')) $('authenticator-setup').hidden = true
    if ($('authenticator-qr-error')) $('authenticator-qr-error').hidden = true
    if ($('authenticator-restart')) $('authenticator-restart').hidden = true
    if ($('native-mfa-feedback')) $('native-mfa-feedback').textContent = ''
    if ($('authenticator-start')) $('authenticator-start').hidden = false
    if ($('native-mfa-code-title')) $('native-mfa-code-title').textContent = t('2. Enter the code')
  }
}
function clearNativeAuthenticator() { security.clear(); clearNativePresentation() }
function updateAuthenticatorPanel() {
  // While Company OS asks for consent, the security-code setup is not the next step: the approval
  // itself answers parentMfaRequired and only then is the consent card swapped for the setup.
  const operatorConsentShown = operatorContext() && $('consent') && !$('consent').hidden
  if ($('authenticator-section')) $('authenticator-section').hidden = !user || recovery || operatorConsentShown || !(v2 ? ['ready', 'deletion-pending'].includes(accountStatus) : nativeAuthenticatorAllowed())
  if ($('mfa-remove')) $('mfa-remove').hidden = !v2
  const companyOs = operatorContext() && operatorConsent === true
  // An account that already has a verified authenticator continues with it; a new QR code is the secondary path.
  const existing = companyOs && (user?.factors || []).some(factor => factor.factor_type === 'totp' && factor.status === 'verified')
  if ($('native-mfa-title')) $('native-mfa-title').textContent = t(companyOs ? (existing ? 'Enter your security code' : 'Add a security code') : 'Set up your authenticator')
  if ($('native-mfa-intro')) $('native-mfa-intro').textContent = t(companyOs ? (existing ? 'Company OS asks for the six-digit code from the authenticator app on your phone.' : 'Company OS asks for a six-digit code from an authenticator app on your phone, such as Google Authenticator or Microsoft Authenticator.') : 'Open your authenticator app, add an account, and scan this code.')
  if ($('authenticator-add') && $('mfa-step-up')) {
    $('authenticator-add').className = existing ? 'quiet' : 'cr-btn cr-btn-primary'; $('mfa-step-up').className = existing ? 'cr-btn cr-btn-primary' : 'quiet'
    $('authenticator-add').textContent = t(existing ? 'Set up a new authenticator instead' : 'Create a QR code')
    $('mfa-step-up').textContent = t(existing ? 'Enter code' : 'Use an existing authenticator')
    if (existing) $('authenticator-add').before($('mfa-step-up')); else $('mfa-step-up').before($('authenticator-add'))
    const note = $('authenticator-start').querySelector('.native-mfa-note'); if (note) note.hidden = existing
  }
  updateOperatorSteps()
}
// An app asking for this account (Company OS) gets one card at a time under a
// three-step progress line; a failure replaces the card instead of floating as a toast.
function updateOperatorSteps() {
  const steps = $('operator-steps'); if (!steps) return
  // The desktop app has no security-code step of its own.
  const active = operatorContext() && !started
  steps.hidden = !active; $('stage').classList.toggle('operator-flow', operatorContext())
  if (!active) return
  const current = operatorStep({ consent: !$('consent').hidden, securityCode: !$('mfa-challenge').hidden || !$('authenticator-section').hidden })
  for (const item of steps.children) {
    const step = Number(item.dataset.step)
    item.dataset.state = step < current ? 'done' : step === current ? 'current' : 'next'
    if (step === current) item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current')
  }
}
let operatorRestartSignsOut = false
function showOperatorFailure(message, signOut = false) {
  operatorRestartSignsOut = signOut
  $('operator-failure-text').textContent = message
  $('operator-failure').hidden = false; $('stage').classList.add('operator-failed'); notice()
}
function clearOperatorFailure() { if ($('operator-failure')) { $('operator-failure').hidden = true; $('stage').classList.remove('operator-failed') } }
// Signed in, the status line is a toast: confirmations fade on their own after
// a reading time that follows their length; errors stay until the next action.
let noticeTimer = null
function noticeTranslated(message = '', error = false) {
  clearTimeout(noticeTimer)
  $('status').textContent = message; $('status').dataset.error = String(error)
  if (message && !error && $('stage').classList.contains('signed-in')) noticeTimer = setTimeout(() => { if ($('status').textContent === message) $('status').textContent = '' }, Math.min(10000, Math.max(4000, message.length * 60)))
}
function notice(message = '', error = false) { noticeTranslated(t(message), error) }
// Profile rows: Save and Cancel appear only once a field differs from what is saved.
let savedProfile = { displayName: '', bio: '' }
function updateProfileDirty() {
  $('profile-actions').hidden = $('display-name').value === savedProfile.displayName && $('bio').value === savedProfile.bio
}
function initials(value = '') {
  const words = String(value).split('@')[0].split(/[\s._-]+/).filter(Boolean)
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || '?')[0]).toUpperCase()
}
// The email row shows the current address; editing it reveals the change action.
function resetEmailChange() {
  $('new-email').value = user?.email || ''
  updateEmailDirty()
}
function updateEmailDirty() {
  const changed = $('new-email').value.trim().toLowerCase() !== String(user?.email || '').toLowerCase()
  $('email-change-actions').hidden = !changed; $('email-change-hint').hidden = !changed
}
function renderSessions(sessions = []) {
  if (!sessions?.length) { $('sessions').replaceChildren(sessionRow(t('No session details available.'), '', false)); return }
  $('sessions').replaceChildren(...sessions.map(session => {
    const device = deviceLabel(session.userAgent)
    const name = device ? (device.browser && device.os ? t('{browser} on {os}', device) : device.browser || device.os) : session.label || t('Signed-in session')
    const since = session.createdAt && Number.isFinite(Date.parse(session.createdAt)) ? t('Signed in {date}', { date: new Intl.DateTimeFormat(localeState.locale.tag, { dateStyle: 'medium' }).format(new Date(session.createdAt)) }) : ''
    return sessionRow(name, since, session.current === true)
  }))
}
function sessionRow(name, detail, current) {
  const li = document.createElement('li'); li.className = 'pf-row pf-session'
  const icon = document.createElement('span'); icon.className = 'pf-session-icon'; icon.setAttribute('aria-hidden', 'true'); icon.append(deviceIcon())
  const text = document.createElement('div'); text.className = 'pf-control pf-control-wide'
  const title = document.createElement('p'); title.className = 'pf-strong'; title.textContent = name
  if (current) { const badge = document.createElement('span'); badge.className = 'pf-badge'; badge.textContent = t('This device'); title.append(' ', badge) }
  text.append(title)
  if (detail) { const sub = document.createElement('p'); sub.className = 'pf-text'; sub.textContent = detail; text.append(sub) }
  li.append(icon, text)
  return li
}
// "By continuing…" under the sign-in and sign-up forms. One sentence per language,
// so the links are placed into the translated text, never glued from fragments.
function legalLink(path, label) {
  const link = document.createElement('a'); link.href = localizedMarketingPath(path, localeState.locale.tag); link.target = '_blank'; link.rel = 'noopener'; link.textContent = t(label)
  return link
}
function renderLegalNote() {
  const sentence = t('By continuing, you agree to Radovar’s {terms} and acknowledge its {privacy}.')
  const parts = sentence.split(/(\{terms\}|\{privacy\})/)
  $('legal-note').replaceChildren(...parts.filter(Boolean).map(part => part === '{terms}' ? legalLink('/terms.html', 'Terms') : part === '{privacy}' ? legalLink('/privacy.html', 'Privacy Policy') : document.createTextNode(part)))
}
// Desktop app link that follows the visitor's computer. The download page stays
// the single honest source for whether the installer is public yet.
// Icons are built as SVG nodes: the account page never renders HTML strings.
function svgIcon(viewBox, size, paths, attributes = {}) {
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg')
  for (const [name, value] of Object.entries({ viewBox, width: size, height: size, 'aria-hidden': 'true', ...attributes })) svg.setAttribute(name, value)
  for (const d of paths) { const path = document.createElementNS(ns, 'path'); path.setAttribute('d', d); svg.append(path) }
  return svg
}
const windowsIcon = () => svgIcon('0 0 16 16', 14, ['M0 2.3 6.5 1.4v6.2H0zM7.3 1.3 16 0v7.6H7.3zM0 8.4h6.5v6.2L0 13.7zM7.3 8.4H16V16l-8.7-1.2z'], { fill: 'currentColor' })
const deviceIcon = () => svgIcon('0 0 24 24', 18, ['M5 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M8 20h8M12 16v4'], { fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })
function downloadLink(className) {
  const link = document.createElement('a'); link.className = className; link.href = localizedMarketingPath('/download/', localeState.locale.tag)
  const linux = desktopPlatform(navigator) === 'linux'
  link.append(...(linux ? [] : [windowsIcon()]), document.createTextNode(t(linux ? 'Download for Linux' : 'Download for Windows')))
  return link
}
function renderDesktopDownload() {
  const platform = desktopPlatform(navigator)
  const box = $('desktop-download'), row = $('profile-download')
  // The desktop app's own sign-in (authorization_id) needs no download link.
  if (platform === 'mobile' || authorizationId) { box.hidden = true; $('pf-desktop').hidden = true; return }
  const pill = downloadLink('cr-desktop-link')
  if (platform === 'mac') {
    const note = document.createElement('span'); note.className = 'cr-desktop-note'; note.textContent = t('The Mac version comes after launch.')
    box.replaceChildren(note, pill)
  } else box.replaceChildren(pill)
  box.hidden = false
  const text = document.createElement('div'); text.className = 'pf-control pf-control-wide'
  const title = document.createElement('p'); title.className = 'pf-strong'; title.textContent = t(platform === 'linux' ? 'Codevalanche for Linux' : 'Codevalanche for Windows')
  const sub = document.createElement('p'); sub.className = 'pf-text'; sub.textContent = t(platform === 'mac' ? 'The Mac version comes after launch.' : 'Sign in to the app with this account.')
  text.append(title, sub)
  row.replaceChildren(text, downloadLink('cr-btn cr-btn-secondary pf-action'))
  $('pf-desktop').hidden = false
}
// Benefits beside the sign-in form: a calm rotation that pauses while the visitor
// points at or focuses it, stops when the tab is hidden, and never moves on its
// own when reduced motion is preferred.
function startBenefits() {
  const slides = [...document.querySelectorAll('.cr-slide')], dots = [...document.querySelectorAll('.cr-dot')]
  if (!slides.length) return
  let index = 0, timer = null, paused = false
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const show = next => {
    index = (next + slides.length) % slides.length
    slides.forEach((slide, i) => { slide.classList.toggle('is-active', i === index); slide.setAttribute('aria-hidden', String(i !== index)); slide.inert = i !== index })
    dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)))
  }
  const schedule = () => { clearInterval(timer); timer = null; if (!reduced && !paused && !document.hidden) timer = setInterval(() => show(index + 1), 6500) }
  dots.forEach((dot, i) => dot.addEventListener('click', () => { show(i); schedule() }))
  const region = $('benefits')
  region.addEventListener('pointerenter', () => { paused = true; schedule() }); region.addEventListener('pointerleave', () => { paused = false; schedule() })
  region.addEventListener('focusin', () => { paused = true; schedule() }); region.addEventListener('focusout', () => { paused = false; schedule() })
  document.addEventListener('visibilitychange', schedule)
  show(0); schedule()
}
function applyControls() {
  [...document.querySelectorAll('button')].filter(button => !button.closest('[data-owned-consent]')).forEach(button => { button.disabled = busy || cleanupPending })
  document.querySelectorAll('#profile input, #profile textarea, #profile button').forEach(control => { control.disabled = busy || accountStatus !== 'ready' })
  $('account-state-retry').disabled = busy || cleanupPending || accountStatus === 'loading'
  for (const id of ['authenticator-add', 'authenticator-restart', 'mfa-step-up']) if ($(id)) $(id).disabled = busy || cleanupPending || !nativeAuthenticatorAllowed()
  updateOperatorSteps()
  if ($('mfa-remove')) $('mfa-remove').disabled = busy || cleanupPending || accountStatus !== 'ready' || !v2
  if (mode === 'update') $('auth-submit').disabled = busy || cleanupPending || accountStatus !== 'ready'
}
function setAccountStatus(next) {
  if (next !== 'ready') accountAnalytics.suspend()
  if (next !== 'ready') { operatorConsent = null; if (!v2) clearNativeAuthenticator() }
  accountStatus = next
  const gated = ['loading', 'suspended', 'deletion-pending', 'unavailable', 'signing-out', 'logout-failed'].includes(next)
  $('auth').hidden = (gated && next !== 'logout-failed') || (Boolean(user) && !recovery) || (recovery && user && next !== 'ready')
  $('profile').hidden = next !== 'ready' || Boolean(authorizationId) || recovery
  $('account-state').hidden = !gated
  // Opening or signing out shows only a quiet spinner; the title and the Try
  // again / Sign out buttons appear only when the account really cannot open.
  const opening = next === 'loading' || next === 'signing-out'
  $('account-state').classList.toggle('is-opening', opening)
  $('opening').hidden = !opening
  $('opening').lastElementChild.textContent = t(next === 'signing-out' ? 'Signing out…' : 'Opening your account…')
  if (!opening) delete document.documentElement.dataset.accountOpening
  $('consent').hidden = true; $('account-choice').hidden = true
  clearOperatorFailure()
  updateAuthenticatorPanel()
  // The sign-in second step is shown only by render(), after this reset.
  $('mfa-challenge').hidden = true
  if ($('account-state-cancel')) $('account-state-cancel').hidden = next !== 'deletion-pending'
  if ($('operator-reauth')) $('operator-reauth').hidden = true
  $('account-state-retry').hidden = false; $('account-state-logout').hidden = false
  $('stage').classList.toggle('signed-in', Boolean(user) && !recovery)
  const content = next === 'signing-out' ? ['Signing out', 'Finishing local session cleanup…']
    : next === 'logout-failed' ? ['Sign-out incomplete', 'Your account view is closed. Try again to finish signing out, or sign in explicitly.']
      : next === 'suspended' ? ['Account suspended', 'Your account access is blocked. Contact support. You can still sign out.']
      : next === 'deletion-pending' ? ['Account deletion pending', 'Sign in again and verify any enrolled authenticator to cancel before deletion starts. Local projects are preserved.']
    : next === 'loading' ? ['Opening your account', 'Checking account access…']
      : ['Account temporarily unavailable', 'Your saved session is preserved. Try again or sign out.']
  $('account-state-title').textContent = t(content[0]); $('account-state-description').textContent = t(content[1])
  applyControls()
}
function invalidateAccountView() {
  operatorConsent = null; clearNativeAuthenticator()
  pendingRecoveryEnrollment = null
  freshUserId = null
  renderGeneration++
  currentSession = null; user = null
  setAccountStatus('signed-out'); setMode('signin')
}
function handleAccountRefusal(error) {
  if (error?.code === 'account_request_superseded') return
  if (error?.code === 'session_not_found') {
    void cleanUpLocalSession().catch(() => undefined)
  } else if (error?.code === 'account_suspended') setAccountStatus('suspended')
  else if (error?.code === 'account_deletion_pending') setAccountStatus('deletion-pending')
  else if (['account_service_unavailable', 'account_forbidden', 'account_operation_unknown', 'operation_conflict'].includes(error?.code)) setAccountStatus('unavailable')
}
function cleanUpLocalSession() {
  if (cleanupPromise) return cleanupPromise
  lifecycle.setLogoutIntent('pending')
  invalidateAccountView()
  cleanupPending = true; setAccountStatus('signing-out')
  let complete = false
  const operation = Promise.resolve().then(async () => {
    const { error } = await client.auth.signOut({ scope: 'local' })
    if (error) throw error
    complete = true; lifecycle.setLogoutIntent('complete')
  }).finally(() => {
    cleanupPromise = null; cleanupPending = false
    setAccountStatus(complete ? 'signed-out' : 'logout-failed')
    if (!complete) notice('Sign-out could not be completed. Your account view stays closed. Try again.', true)
  })
  cleanupPromise = operation
  return operation
}
function sdkSessionError(error) {
  const definitive = ['invalid_grant', 'refresh_token_not_found', 'refresh_token_already_used', 'session_not_found', 'invalid_refresh_token']
  if (error?.status === 401 || definitive.includes(error?.code)) return { code: 'session_not_found' }
  if (error?.code === 'user_banned') return { code: 'account_suspended' }
  return { code: 'account_service_unavailable' }
}
async function readCurrentSession() {
  const generation = renderGeneration
  if (lifecycle.logoutIntent()) { invalidateAccountView(); setAccountStatus(lifecycle.logoutIntent() === 'pending' ? 'logout-failed' : 'signed-out'); return }
  setAccountStatus('loading')
  const { data, error } = await client.auth.getSession()
  if (generation !== renderGeneration) return
  if (error) { const refusal = sdkSessionError(error); handleAccountRefusal(refusal); notice(safeError(refusal), true); return }
  await render(data.session)
}
async function completeExplicitSignin(work, unprotected = false) {
  if (cleanupPromise) await cleanupPromise
  ownedSignin = true
  try {
    const result = await (unprotected ? lifecycle.writeUnprotectedSdkSession(work) : work())
    if (result.error) throw result.error
    if (result.data?.session) { lifecycle.setLogoutIntent(null); stopAwaiting(); freshUserId = result.data.session.user?.id || null; await render(result.data.session) }
    return result
  } finally { ownedSignin = false }
}
function setMode(next) {
  mode = next
  const reset = next === 'reset', signup = next === 'signup', update = next === 'update'
  $('auth-title').textContent = t(reset ? 'Reset password' : signup ? 'Create your account' : update ? (invite ? 'Set your password' : 'Choose a new password') : 'Sign in')
  $('auth-submit').textContent = t(reset ? 'Send reset link' : signup ? 'Create account' : update ? 'Save password' : 'Sign in')
  $('auth-description').textContent = reset ? t('We’ll email you a link to choose a new password.') : signup ? t(`Your Codevalanche account. Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`) : update ? t(`Choose a password with at least ${MIN_PASSWORD_LENGTH} characters.`) : operatorContext() ? t('Sign in with your Codevalanche account to connect it.') : t('Welcome back to Codevalanche.')
  void showCaptcha('captcha', captchaModes.has(next))
  $('social-auth').hidden = reset || update
  $('legal-note').hidden = reset || update
  $('forgot-row').hidden = next !== 'signin'; $('signup-prompt').hidden = next !== 'signin'
  $('password').type = 'password'; $('password-toggle').setAttribute('aria-label', t('Show password')); $('password-toggle').setAttribute('aria-pressed', 'false')
  $('name-field').hidden = !signup; $('email-field').hidden = update; $('email').required = !update
  $('password-field').hidden = reset; $('password').required = !reset; $('password').autocomplete = signup || update ? 'new-password' : 'current-password'
  // Only new passwords need the minimum; accounts created under an older minimum still sign in.
  if (signup || update) $('password').minLength = MIN_PASSWORD_LENGTH; else $('password').removeAttribute('minlength')
  document.querySelectorAll('[data-mode]').forEach(button => button.hidden = update || (next === 'signin' ? button.dataset.mode === 'signin' : button.dataset.mode !== 'signin'))
  $('resend').hidden = true; $('password').value = ''
}
// A new account whose email link was opened anywhere, even on the phone: this
// page signs in with what the person typed here and carries on. The link itself
// never connects this computer. Off with a CAPTCHA, whose token needs a person.
const CONFIRM_POLL_MS = 15000, CONFIRM_WAIT_MS = 10 * 60 * 1000
function stopAwaiting() { if (awaiting) { clearInterval(awaiting.timer); awaiting = null } }
function awaitConfirmation(email, password) {
  stopAwaiting()
  if (siteKey) return
  const waiting = { email, password, until: Date.now() + CONFIRM_WAIT_MS, checking: false, last: 0, timer: 0 }
  waiting.timer = setInterval(() => void checkConfirmation(), CONFIRM_POLL_MS)
  awaiting = waiting
}
async function checkConfirmation() {
  const waiting = awaiting
  if (!waiting || waiting.checking || busy || cleanupPending) return
  if (Date.now() > waiting.until) { stopAwaiting(); return }
  if (Date.now() - waiting.last < 3000) return
  waiting.checking = true; waiting.last = Date.now()
  try { await completeExplicitSignin(() => client.auth.signInWithPassword({ email: waiting.email, password: waiting.password }), true) }
  // Not confirmed yet, or no answer: ask again. Any other refusal ends the wait quietly.
  catch (error) { if (awaiting === waiting && Number(error?.status) >= 400 && Number(error?.status) < 500 && !['email_not_confirmed', 'over_request_rate_limit'].includes(error?.code)) stopAwaiting() }
  finally { waiting.checking = false }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) void checkConfirmation() })
window.addEventListener('focus', () => void checkConfirmation())
$('choice-continue').addEventListener('click', () => void action(async () => { accountChosen = true; await readCurrentSession() }))
$('choice-new').addEventListener('click', () => void action(async () => { await cleanUpLocalSession(); setMode('signup'); $('name').focus() }))
async function api(action, data = {}) {
  const generation = renderGeneration, expected = currentSession
  // v1 keeps its legacy action list; only this authorization's operator preflight
  // and a backend-classified approval may use the canonical contract.
  const operatorAction = operatorContext() && (action === 'operator.oauth.details' || (action === 'operator.oauth.approve' && operatorConsent === true))
  if (!v2 && !V1_ACCOUNT_ACTIONS.includes(action) && !operatorAction) throw { code: 'feature_unavailable' }
  // A recovery code is redeemed from the sign-in second step, before the account opens.
  if (action !== 'get-account' && action !== 'mfa-recovery-redeem' && accountStatus !== 'ready' && !(action === 'cancel-deletion' && accountStatus === 'deletion-pending')) throw { code: user ? 'account_service_unavailable' : 'session_not_found' }
  const { data: { session }, error } = await client.auth.getSession()
  if (generation !== renderGeneration) throw { code: 'account_request_superseded' }
  if (error) throw { code: error.status === 401 ? 'session_not_found' : 'account_service_unavailable' }
  if (!session) throw { code: 'session_not_found' }
  if (!expected || session.user?.id !== expected.user?.id || session.access_token !== expected.access_token) throw { code: 'account_request_superseded' }
  let response
  try { response = await fetch(`${config.supabaseUrl}/functions/v1/codevalanche-account`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: config.supabasePublishableKey, Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ action, ...data }), signal: AbortSignal.timeout(8000) }) }
  catch { if (generation !== renderGeneration) throw { code: 'account_request_superseded' }; throw { code: 'account_service_unavailable' } }
  const result = await response.json().catch(() => ({}))
  if (generation !== renderGeneration) throw { code: 'account_request_superseded' }
  if (!response.ok) throw normalizeAccountError(result, response.status)
  if (action === 'get-account' && (!result.user || !Array.isArray(result.sessions))) throw { code: 'account_service_unavailable' }
  if (action === 'get-account' && [result.id, result.userId, result.sub, result.user.id].some(id => id !== undefined && id !== session.user.id)) throw { code: 'account_service_unavailable' }
  return result
}
async function apiV2(operation, fields = {}) {
  const result = await api(operation, { apiVersion: 2, requestId: crypto.randomUUID(), ...fields })
  if (result.apiVersion !== 2 || result.ok !== true) throw { code: 'account_service_unavailable' }
  return result.data
}
async function action(work) {
  if (busy || cleanupPending) return
  busy = true; [...document.querySelectorAll('button')].filter(button => !button.closest('[data-owned-consent]')).forEach(b => b.disabled = true); notice()
  try { await work() } catch (error) { if (error?.code !== 'account_request_superseded') { handleAccountRefusal(error); notice(safeError(error), true) } }
  finally { busy = false; applyControls() }
}
// Sign-in second step (Supabase Auth MFA, TOTP): true when this session still has
// to pass the authenticator (aal1 -> aal2). Works with the v1 server too: it is
// Supabase Auth only. Recovery codes need the v2 account function.
async function needsMfa() {
  try { const { data, error } = await client.auth.mfa.getAuthenticatorAssuranceLevel(); return !error && data?.nextLevel === 'aal2' && data?.currentLevel !== 'aal2' } catch { return false }
}
function showMfaChallenge() {
  $('auth').hidden = true; $('profile').hidden = true; $('consent').hidden = true; $('account-state').hidden = true
  $('stage').classList.remove('signed-in')
  $('mfa-challenge').hidden = false; $('mfa-recovery-form').hidden = true; $('mfa-use-recovery').hidden = !v2
  $('mfa-challenge-code').value = ''; $('mfa-recovery-code').value = ''; $('mfa-challenge-code').focus()
  updateOperatorSteps()
}
function clearMfaPanels() {
  pendingFactorId = null; mfaFactors = []; pendingRecoveryEnrollment = null
  $('mfa-enroll').hidden = true; $('mfa-qr').removeAttribute('src'); $('mfa-secret').textContent = ''; $('mfa-enroll-code').value = ''
  $('mfa-codes').replaceChildren(); $('mfa-codes-panel').hidden = true
}
function renderMfa(state) {
  // Recovery codes and turning it off need the v2 account function; the v1 server sends no mfa state.
  if (!v2 || !state || typeof state.enabled !== 'boolean') { $('mfa-section').hidden = true; return }
  mfaFactors = Array.isArray(state.factors) ? state.factors : []
  $('mfa-section').hidden = false
  $('mfa-state').textContent = state.enabled ? T('stateOn', { n: Number(state.recoveryCodesRemaining) || 0 }) : T('stateOff')
  $('mfa-enable').hidden = state.enabled || pendingFactorId !== null; $('mfa-regenerate').hidden = !state.enabled; $('mfa-disable').hidden = !state.enabled
}
function showRecoveryCodes(codes) {
  $('mfa-codes').replaceChildren(...codes.map(code => { const li = document.createElement('li'); li.textContent = code; return li }))
  $('mfa-codes-panel').hidden = false
}
function mfaFailure(error, wrongCodeKey) {
  if (error?.code === 'mfa_required') return T('reverify')
  if (error?.status === 400) return T(wrongCodeKey)
  if (error?.status === 429) return safeError({ code: 'over_request_rate_limit' })
  return safeError(error)
}
function list(id, values) { $(id).replaceChildren(...values.map(value => { const li = document.createElement('li'); li.textContent = value; return li })) }
async function render(session) {
  if (currentSession?.user?.id !== session?.user?.id) { clearNativeAuthenticator(); clearMfaPanels() }
  const generation = ++renderGeneration
  currentSession = session || null
  user = session?.user || null
  setAccountStatus(user ? 'loading' : 'signed-out')
  if (!user) { setMode(started?.mode === 'signup' && !recovery ? 'signup' : 'signin'); return }
  // Two-step verification comes before the account, the desktop consent and a password change.
  if (await needsMfa()) { if (generation === renderGeneration) showMfaChallenge(); return }
  if (generation !== renderGeneration) return
  try {
    const account = await api('get-account')
    if (generation !== renderGeneration || !user || user.id !== session.user.id) return
    setAccountStatus('ready')
    if (account.policy?.status === 'deletion_pending' && !recovery) { setAccountStatus('deletion-pending'); return }
    if (authorizationId && !recovery) {
      // "Create account" in the app, in a browser that already has an account: the person says which.
      // Asked before the request is read, because reading it ties it to this account.
      if (started?.mode === 'signup' && freshUserId !== user.id && !accountChosen) {
        $('account-choice-text').textContent = t('This browser is signed in as {email}.', { email: user.email || '' })
        $('account-choice').hidden = false; return
      }
      await showConsent(generation); return
    }
    if (recovery) { setMode('update'); return }
    $('profile-email').textContent = user.email || ''
    list('methods', identityLabels(user.identities).map(label => t(label)))
    $('display-name').value = account.user?.displayName || ''; $('bio').value = account.user?.bio || ''; $('cancel-deletion').hidden = !account.deletion
    savedProfile = { displayName: $('display-name').value, bio: $('bio').value }; updateProfileDirty()
    $('profile-avatar').textContent = initials(savedProfile.displayName || user.email)
    resetEmailChange()
    void showCaptcha('profile-captcha', true)
    renderMfa(account.mfa)
    if (v2 && $('analytics-consent')) $('analytics-consent').checked = account.analyticsConsent === true
    void accountAnalytics.update({ session, account })
    renderSessions(account.sessions)
    if (account.deletion?.scheduledFor) {
      const date = new Intl.DateTimeFormat(localeState.locale.tag).format(new Date(account.deletion.scheduledFor))
      noticeTranslated(t('Account deletion requested for {date}.', { date }))
    }
  } catch (error) {
    if (generation !== renderGeneration) return
    if (error?.code === 'account_request_superseded') { void readCurrentSession(); return }
    // The account function asks for the authenticator first (aal2).
    if (error?.code === 'mfa_required' && error.status === 401) { showMfaChallenge(); return }
    handleAccountRefusal(error)
    if (user && accountStatus === 'loading') setAccountStatus('unavailable')
    notice(safeError(error), true)
  }
}
renderLegalNote(); renderDesktopDownload(); startBenefits()
for (const id of ['display-name', 'bio']) $(id).addEventListener('input', updateProfileDirty)
$('profile-cancel').addEventListener('click', () => { $('display-name').value = savedProfile.displayName; $('bio').value = savedProfile.bio; updateProfileDirty() })
$('new-email').addEventListener('input', updateEmailDirty)
$('email-change-cancel').addEventListener('click', resetEmailChange)
$('password-toggle').addEventListener('click', () => {
  const show = $('password').type === 'password'; $('password').type = show ? 'text' : 'password'
  $('password-toggle').setAttribute('aria-label', t(show ? 'Hide password' : 'Show password')); $('password-toggle').setAttribute('aria-pressed', String(show))
})
$('google-signin').addEventListener('click', () => void action(async () => {
  const response = await accountAuthFetch(`${config.supabaseUrl}/auth/v1/settings`, { headers: { apikey: config.supabasePublishableKey } })
  const settings = response.ok ? await response.json() : null
  if (!settings?.external?.google) { notice('Google sign-in is not available yet. Use email to continue.', true); return }
  const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: redirectTo.href } })
  if (error) throw error
}))
document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => { notice(); setMode(button.dataset.mode); if (!user) window.CodevalancheAnalytics?.track(mode === 'signup' ? 'signup_started' : mode === 'reset' ? 'password_reset_requested_ui' : 'login_started', mode === 'reset' ? {entry_point:'password_reset'} : {entry_point:mode === 'signup' ? 'signup' : 'signin',provider_kind:'email'}) }))
$('auth-form').addEventListener('submit', event => { if (!user && ['signin','signup'].includes(mode)) window.CodevalancheAnalytics?.track(mode === 'signup' ? 'signup_form_submitted' : 'login_form_submitted', {provider_kind:'email'}); event.preventDefault(); void action(async () => {
  const email = $('email').value.trim(), password = $('password').value, displayName = $('name').value.trim()
  const problem = passwordProblem(password, mode)
  if (problem) { notice(problem, true); $('password').focus(); return }
  const authIntentGeneration = renderGeneration
  const captchaMode = mode
  const captchaToken = captchaModes.has(mode) ? captchaFor('captcha') : undefined
  if (authIntentGeneration !== renderGeneration) throw { code: 'account_request_superseded' }
  let result
  if (mode === 'update' && accountStatus !== 'ready') return
  try {
    if (mode === 'signin') result = await completeExplicitSignin(() => client.auth.signInWithPassword({ email, password, options: { captchaToken } }), true)
    if (mode === 'signup') { validateNewPassword(password); normalizeAccountProfile({ displayName }); result = await completeExplicitSignin(() => client.auth.signUp({ email, password, options: { captchaToken, emailRedirectTo: confirmTo.href, data: { display_name: displayName, locale: emailLocale() } } }), true) }
    if (mode === 'reset') result = await client.auth.resetPasswordForEmail(email, { captchaToken, redirectTo: recoveryRedirect.href })
    if (mode === 'update') { validateNewPassword(password); result = await client.auth.updateUser({ password }) }
  } finally { if (captchaModes.has(captchaMode)) resetCaptcha('captcha') }
  if (result.error) { if (result.error.code === 'email_not_confirmed') $('resend').hidden = false; throw result.error }
  $('password').value = ''
  if (mode === 'signup' && !result.data.session) { notice(siteKey ? 'Check your email to confirm your account, then return here to sign in. If this email already has an account, no new email is sent: sign in or reset your password.' : 'Open the link we sent to your email. This page then continues by itself. If this email already has an account, no new email is sent: sign in or reset your password.'); $('resend').hidden = false; awaitConfirmation(email, password) }
  else if (mode === 'reset') notice(recoveryNotice())
  else if (mode === 'update') { const invited = invite; recovery = false; invite = false; history.replaceState(null, '', redirectTo.pathname + redirectTo.search); await cleanUpLocalSession(); notice(invited ? 'Your account is ready. Sign in with your new password.' : 'Password updated. Sign in again to continue.') }
}) })
$('resend').addEventListener('click', () => void action(async () => {
  const email = $('email').value.trim(), captchaToken = captchaFor('captcha')
  let result
  try { result = await client.auth.resend({ type: 'signup', email, options: { emailRedirectTo: confirmTo.href, captchaToken } }) } finally { resetCaptcha('captcha') }
  if (result.error) throw result.error
  notice('If confirmation is needed, a new email is on its way.')
}))
$('profile-form').addEventListener('focusin', () => { accountAnalytics.startProfileEdit() })
$('profile-form').addEventListener('submit', event => { event.preventDefault(); void action(async () => { const requestId = crypto.randomUUID(); const changes = normalizeAccountProfile({ displayName: $('display-name').value.trim(), bio: $('bio').value.trim() }); accountAnalytics.track('profile_save_submitted', { operation_id: requestId }); if (v2) await apiV2('profile.update', { requestId, ...changes }); else await api('update-profile', changes); savedProfile = { displayName: $('display-name').value, bio: $('bio').value }; updateProfileDirty(); $('profile-avatar').textContent = initials(savedProfile.displayName || user?.email); notice('Profile saved.') }) })
// Secure email change: Supabase sends a link to the current and to the new
// address (double_confirm_changes); the address changes after both are opened.
$('email-change-form').addEventListener('submit', event => { event.preventDefault(); void action(async () => {
  const email = $('new-email').value.trim()
  if (!email || email.toLowerCase() === String(user?.email || '').toLowerCase()) { notice('Enter a different email address.', true); $('new-email').focus(); return }
  // The SDK applies the request to its own current session; the USER_UPDATED
  // event that follows re-reads the account, so no render generation is compared.
  const { error } = await client.auth.updateUser({ email }, { emailRedirectTo: redirectTo.href })
  if (error) throw ['email_exists', 'email_address_invalid', 'validation_failed'].includes(error.code) ? { code: 'email_change_unavailable' } : error
  resetEmailChange()
  notice('Check both inboxes. Open the link sent to your current address and the one sent to the new address to finish the change.')
}) })
// Logout immediately fences the optional queue and receipt. It must not wait
// for a collector; logout-click analytics therefore stays explicitly unmeasured.
async function signOut() { await cleanUpLocalSession(); notice('Signed out.') }
$('logout').addEventListener('click', () => void action(signOut))
$('account-state-logout').addEventListener('click', () => void action(signOut))
$('operator-reauth')?.addEventListener('click', () => void action(async () => {
  // Explicit local cleanup preserves authorization_id and the existing
  // credential-lock/logout fences. The next sign-in is user initiated.
  await cleanUpLocalSession(); setMode('signin')
  notice('Sign in again with the same account, then verify your authenticator to continue connecting Company OS.')
  $('email').focus()
}))
$('account-state-retry').addEventListener('click', () => void action(async () => { if (lifecycle.logoutIntent() === 'pending') await cleanUpLocalSession(); else await readCurrentSession() }))
$('operator-restart')?.addEventListener('click', () => void action(async () => {
  clearOperatorFailure()
  if (operatorRestartSignsOut) { await cleanUpLocalSession(); setMode('signin') } else await readCurrentSession()
}))
$('logout-others').addEventListener('click', () => void action(async () => { await api('sign-out-others'); await render((await client.auth.getSession()).data.session); notice('Other sessions signed out. Existing access tokens may remain valid until they expire.') }))
$('change-password').addEventListener('click', () => void action(async () => {
  const generation = renderGeneration
  const captchaToken = captchaFor('profile-captcha')
  let result
  try { result = await client.auth.resetPasswordForEmail(user.email, { redirectTo: recoveryRedirect.href, captchaToken }) }
  catch (error) { if (generation !== renderGeneration) throw { code: 'account_request_superseded' }; throw error }
  finally { resetCaptcha('profile-captcha') }
  if (generation !== renderGeneration) throw { code: 'account_request_superseded' }
  if (result.error) throw result.error
  notice(recoveryNotice())
}))
$('delete-form').addEventListener('submit', event => { event.preventDefault(); if ($('delete-confirm').value !== 'DELETE') return; void action(async () => {
  let result
  try { result = await api('request-deletion', { confirmation: 'DELETE' }) }
  catch (error) { if (error?.code === 'account_service_unavailable') throw { code: 'account_operation_unknown' }; throw error }
  if (!v2) {
    // v1 records the request and answers its scheduled date; the account stays usable until then.
    if (result.ok !== true || result.deletion?.status !== 'pending' || !Number.isFinite(Date.parse(result.deletion?.scheduledFor))) throw { code: 'account_operation_unknown' }
    $('delete-confirm').value = ''; $('cancel-deletion').hidden = false
    const date = new Intl.DateTimeFormat(localeState.locale.tag).format(new Date(result.deletion.scheduledFor))
    noticeTranslated(t('Account deletion requested for {date}.', { date }))
    return
  }
  if (result.ok !== true || typeof result.jobId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(result.jobId)
    || !['queued', 'purging'].includes(result.state) || !Number.isFinite(Date.parse(result.dueAt)) || result.deletion?.status !== 'pending') throw { code: 'account_operation_unknown' }
  $('delete-confirm').value = ''
  setAccountStatus('deletion-pending')
  notice('Your account deletion request is pending. Local projects are preserved.')
}) })
window.addEventListener('storage', () => {
  if (!cleanupPending && lifecycle.logoutIntent()) void readCurrentSession()
})
client.auth.onAuthStateChange((event, session) => {
  if (event === 'PASSWORD_RECOVERY' && ownedSignin) recovery = true
  if (['SIGNED_IN', 'SIGNED_OUT', 'PASSWORD_RECOVERY', 'USER_UPDATED', 'TOKEN_REFRESHED'].includes(event)) {
    if (ownedSignin || cleanupPending) return
    // The email link was opened in another tab of this browser: that tab finishes the sign-in.
    if (awaiting && event === 'SIGNED_IN') { stopAwaiting(); if (authorizationId) { location.replace('/account/signed-in/'); return } }
    if (lifecycle.logoutIntent()) { void readCurrentSession(); return }
    const generation = ++renderGeneration
    $('profile').hidden = true; $('consent').hidden = true
    setAccountStatus('loading')
    setTimeout(() => { if (generation === renderGeneration) void readCurrentSession() }, 0)
  }
})
if (started) { $('desktop-note').hidden = false; $('auth-description').hidden = true }
const initialGeneration = renderGeneration
try {
  // Auth material is removed from the address bar before anything else runs.
  // A fragment from an older link is never adopted as a session.
  const fragment = emailLinkFragment(location.hash)
  if (location.hash) history.replaceState(null, '', location.pathname + location.search)
  const callbackUrl = new URL(location.href)
  let emailChange = null
  if (callbackUrl.searchParams.has('token_hash')) {
    const callback = emailLinkCallback(location.href, { allowLoopback: true })
    history.replaceState(null, '', callback.cleanUrl)
    if (callback.type === 'email_change') {
      await completeExplicitSignin(async () => { emailChange = await exchangeEmailLink(client, 'email_change', callback.tokenHash); return { data: emailChange.data, error: null } }, true)
      // First of the two confirmations: no session and nothing to update yet.
      if (emailChange.state === 'pending') await readCurrentSession()
    } else {
      recovery = true; invite = callback.type === 'invite'
      await completeExplicitSignin(async () => ({ data: (await exchangeEmailLink(client, callback.type, callback.tokenHash)).data, error: null }), true)
    }
  }
  const callbackParams = new URL(location.href).searchParams
  const callbackCode = callbackParams.get('code'), returned = providerReturnNotice(callbackParams)
  const confirming = callbackParams.has('confirm') && !recovery
  if (callbackCode) {
    const completedCallback = new URL(redirectTo)
    let unfinished = ''
    try { await completeExplicitSignin(() => client.auth.exchangeCodeForSession(callbackCode)) }
    catch (error) {
      // The provider answered, but this browser did not start the request: an
      // email link opened on the phone or in the default browser. The email is
      // confirmed all the same, so the person signs in here instead.
      unfinished = unfinishedLinkNotice(error, recovery)
      if (!unfinished) throw error
      // A new account confirmed on the phone or in another browser. This device did not
      // start the sign-in, so it lets go of the app's request; the first page carries on.
      if (confirming) { location.replace('/account/?confirmed=1'); await new Promise(() => {}) }
      history.replaceState(null, '', completedCallback.pathname + completedCallback.search)
      const reset = recovery; recovery = false
      await readCurrentSession()
      if (reset && !user) setMode('reset')
      if (!user) notice(unfinished, reset)
    }
    if (!unfinished) {
      if (recovery) completedCallback.searchParams.set('flow', 'recovery')
      history.replaceState(null, '', completedCallback.pathname + completedCallback.search)
    }
  }
  else if (initialGeneration === renderGeneration) { notice(); await readCurrentSession() }
  if (returned && confirming && authorizationId) { location.replace('/account/?confirmed=0'); await new Promise(() => {}) }
  if (returned) { history.replaceState(null, '', redirectTo.pathname + redirectTo.search); notice(returned, true) }
  else if (callbackParams.has('confirmed')) {
    history.replaceState(null, '', '/account/')
    if (callbackParams.get('confirmed') === '0') notice(EMAIL_LINK_SPENT, true)
    else notice('Your email is confirmed. Go back to the page where you created your account: it continues by itself.')
  }
  else if (fragment === 'invalid') notice(EMAIL_LINK_SPENT, true)
  else if (fragment === 'outdated') notice(safeError({ code: 'email_link_outdated' }), true)
  else if (emailChange?.state === 'pending' || fragment === 'pending') notice('Confirmed. Now open the link sent to your other email address to finish the change.')
  else if (emailChange?.state === 'session') notice('Your email address is updated.')
} catch (error) { if (initialGeneration === renderGeneration) { if(['recovery_invalid_or_expired','email_link_invalid_or_expired'].includes(error?.code)){if(error.stored)await cleanUpLocalSession().catch(()=>undefined);setAccountStatus('signed-out');notice(safeError(error),true)}else{handleAccountRefusal(sdkSessionError(error)); notice(safeError(sdkSessionError(error)), true)} } }

async function cancelAccountDeletion() {
  const expected = currentSession
  let result
  try { result = await api('cancel-deletion') }
  catch (error) { if (error?.code === 'account_service_unavailable') throw { code: 'account_operation_unknown' }; throw error }
  // v1 answers { ok: true }; v2 also confirms the cancelled erasure job.
  if (result.ok !== true || (v2 && result.state !== 'cancelled')) throw { code: 'account_operation_unknown' }
  await readCurrentSession()
  if (!currentSession || currentSession.user?.id !== expected?.user?.id || currentSession.access_token !== expected?.access_token) throw { code: 'account_request_superseded' }
  if (accountStatus === 'ready') notice(v2 ? 'Account deletion cancelled. Earlier remote approvals stay withdrawn.' : 'Account deletion cancelled.')
}
$('cancel-deletion').addEventListener('click', () => void action(cancelAccountDeletion))
async function showConsent(generation) {
  operatorConsent = null
  updateAuthenticatorPanel()
  try {
    // Observe operator autoapproval under the primary session before any provider
    // SDK call can release a code. Errors are never evidence of a Desktop request.
    const prepared = operatorContext() ? await apiV2('operator.oauth.details', { authorizationId }) : { operator: false }
    if (generation !== renderGeneration || accountStatus !== 'ready') return
    if (!prepared || typeof prepared.operator !== 'boolean' || (prepared.parentMfaRequired !== undefined && typeof prepared.parentMfaRequired !== 'boolean') || (prepared.parentMfaRequired === true && !prepared.operator)) throw { code: 'account_service_unavailable' }
    operatorConsent = prepared.operator === true
    updateAuthenticatorPanel(); applyControls()
    if (prepared.parentMfaRequired === true) { $('consent').hidden = true; updateAuthenticatorPanel(); return }
    let data = prepared
    if (!operatorConsent) { const result = await client.auth.oauth.getAuthorizationDetails(authorizationId); if (result.error) throw result.error; data = result.data }
    if (generation !== renderGeneration || accountStatus !== 'ready') return
    if (data.redirect_url) { location.assign(data.redirect_url); return }
    if (continuesWithoutAsking({ started, freshUserId, userId: user.id, details: data })) {
      const approved = await client.auth.oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
      if (generation !== renderGeneration) return
      if (approved.error) throw approved.error
      if (!isDesktopCallback(approved.data?.redirect_url)) throw { code: 'account_service_unavailable' }
      location.assign(approved.data.redirect_url); return
    }
    const clientName = data.client?.name || t('This application'), access = accessSummary(data.scope)
    $('consent').querySelector('.cr-page-title').textContent = t('Connect {client}', { client: clientName })
    $('consent-client').textContent = t(access.sentence, { client: clientName })
    $('consent-scope').textContent = access.other.length ? t('It also asks for: {scope}', { scope: access.other.join(', ') }) : ''
    $('consent-scope').hidden = !access.other.length
    $('consent').hidden = false
    updateAuthenticatorPanel()
  } catch (error) { if (generation === renderGeneration && accountStatus === 'ready') {
    operatorConsent = null; clearNativeAuthenticator(); updateAuthenticatorPanel(); $('consent').hidden = true
    if (error?.code === 'reauthentication_required') {
      setAccountStatus('unavailable')
      // One action: sign in again. The request is kept, so retry or sign-out would only lead back here.
      if ($('operator-reauth')) { $('operator-reauth').hidden = false; $('account-state-retry').hidden = true; $('account-state-logout').hidden = true; $('account-state-title').textContent = t('Sign in again to connect Company OS'); $('account-state-description').textContent = t('Your security settings changed. Sign in again with the same account, then verify your authenticator. This connection request will be kept.') }
    }
    // A refused role starts again from a fresh sign-in; anything else re-reads this same request.
    else if (error?.code === 'account_forbidden') showOperatorFailure(t('This account cannot connect here. Start again and sign in with an administrator account.'), true)
    else showOperatorFailure(t(started ? 'This sign-in took too long. Go back to the app and choose Sign in: your account is ready.' : 'This connection request has expired or is no longer valid. Go back to the app and start connecting again.'))
  } }
}
for (const decision of ['approve','deny']) $(decision).addEventListener('click', () => void action(async () => {
  if (decision === 'approve' && accountStatus !== 'ready') return
  if (decision === 'approve' && operatorContext() && operatorConsent === null) throw { code: 'account_service_unavailable' }
  const generation = renderGeneration
  if (decision === 'approve') await api('get-account')
  if (generation !== renderGeneration) throw { code: 'account_request_superseded' }
  const method = decision === 'approve' ? 'approveAuthorization' : 'denyAuthorization'
  const { data, error } = operatorContext() && decision === 'approve' && operatorConsent === true
    ? { data: await apiV2('operator.oauth.approve', { authorizationId }), error: null }
    : await client.auth.oauth[method](authorizationId, { skipBrowserRedirect: true })
  if (generation !== renderGeneration) throw { code: 'account_request_superseded' }
  if (error) throw error
  if (data.parentMfaRequired === true) { await showConsent(generation); return }
  if (data.redirect_url) location.assign(data.redirect_url)
}))

async function startNativeEnrollment() {
  if (!nativeAuthenticatorAllowed()) return
  clearNativePresentation()
  const factor = await nativeAuthenticatorRequest(() => security.enroll({replacePending:true}))
  $('authenticator-secret').textContent = factor.totp?.secret || ''
  const qr = authenticatorQrSource(factor.totp?.qr_code)
  if (qr) $('authenticator-qr').src = qr
  $('authenticator-qr').hidden = !qr
  $('authenticator-setup').hidden = false; $('authenticator-start').hidden = true
  $('authenticator-restart').hidden = false; $('authenticator-qr-error').hidden = Boolean(qr)
  $('authenticator-verify').hidden = false; $('mfa-factor-id').value = factor.id
  $('mfa-code').value = ''; $('mfa-code').focus({preventScroll:true})
}
for (const id of ['authenticator-add', 'authenticator-restart']) $(id)?.addEventListener('click', () => void action(startNativeEnrollment))
$('authenticator-qr')?.addEventListener('error', () => { if ($('authenticator-qr').hasAttribute('src') && !$('authenticator-setup').hidden) { $('authenticator-qr').hidden = true; $('authenticator-qr-error').hidden = false } })
$('mfa-step-up')?.addEventListener('click', () => void action(async () => {
  if (!nativeAuthenticatorAllowed()) return
  const factors = await nativeAuthenticatorRequest(() => security.factors())
  if (!factors.length) { notice('Add an authenticator first.', true); return }
  clearNativePresentation(); $('authenticator-start').hidden = true
  $('native-mfa-code-title').textContent = T('challengeTitle')
  $('mfa-factor-id').value = factors[0].id; $('authenticator-verify').hidden = false
  $('mfa-code').focus()
}))
$('mfa-form')?.addEventListener('submit', event => { event.preventDefault(); void action(async () => {
  if (!nativeAuthenticatorAllowed()) return
  const factorId = $('mfa-factor-id').value
  const code = totpCodeFrom($('mfa-code').value)
  if (!code) { noticeTranslated(T('codeInvalid'), true); return }
  await nativeAuthenticatorRequest(() => security.verify(code, factorId))
  clearNativePresentation()
  const needsFreshVerification=security.state().requiresFreshVerification
  await readCurrentSession()
  if (authorizationId && accountStatus !== 'ready') {
    if (needsFreshVerification && $('operator-reauth') && !$('operator-reauth').hidden) $('account-state-description').textContent = t('Your authenticator is ready. Sign in again to finish connecting Company OS.')
    return
  }
  if (pendingRecoveryEnrollment?.userId === currentSession?.user?.id && pendingRecoveryEnrollment.factorId === factorId && accountStatus === 'ready') {
    try {
      const { codes } = await api('mfa-recovery-codes')
      pendingRecoveryEnrollment = null
      showRecoveryCodes(codes); await readCurrentSession(); noticeTranslated(T('enabled'))
    } catch (error) {
      if (error?.code !== 'reauthentication_required') throw error
      promptInitialRecoveryVerification()
    }
    return
  }
  notice(needsFreshVerification?'Authenticator verified and added. Verify again with a new code before sensitive access.':'Authenticator verified. Sensitive operations still verify your current account access.')
}) })
$('mfa-cancel')?.addEventListener('click', () => void action(async () => { if (!nativeAuthenticatorAllowed()) return; clearNativePresentation(); await nativeAuthenticatorRequest(() => security.cancel()); pendingRecoveryEnrollment = null }))
$('mfa-remove')?.addEventListener('click', () => void action(async () => { if (!v2 || recovery || accountStatus !== 'ready') return; const factors = await security.factors(); if (!factors.length) { notice('No verified authenticator is enrolled.'); return }; await security.remove(factors[0].id); notice('Authenticator removed. Earlier remote approvals have been withdrawn.'); await readCurrentSession() }))
$('analytics-save')?.addEventListener('click', () => void action(async () => { accountAnalytics.suspend(); const result = await apiV2('analytics.consent', { analytics: $('analytics-consent').checked }); void accountAnalytics.update({ session: currentSession, account: result }); notice(result.analyticsConsent ? 'Account activity analytics accepted.' : 'Account activity analytics stopped. Queued events from earlier consent are refused.'); }))
$('activity-load')?.addEventListener('click', () => void action(async () => { const result = await apiV2('security.activity', { limit: 20 }); list('security-activity', result.events.map(e => `${new Intl.DateTimeFormat(localeState.locale.tag, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(e.occurredAt))} · ${e.eventName} · ${e.outcome} · ${e.source}`)); $('activity-coverage').textContent = t(result.coverage.status === 'qualified' ? 'Configured sources are current.' : 'Some provider sources are missing or delayed. An empty list does not establish zero attempts.') }))
$('account-state-cancel')?.addEventListener('click', () => void action(cancelAccountDeletion))

// Two-step verification (integration). The authenticator is Supabase Auth MFA
// (TOTP); the sign-in challenge works on both servers. Recovery codes, the
// recovery-code sign-in and turning it off go through the v2 account function,
// so they are reachable only when config.accountServer is "v2".
$('mfa-challenge-form').addEventListener('submit', event => { event.preventDefault(); void action(async () => {
  const code = totpCodeFrom($('mfa-challenge-code').value)
  if (!code) { noticeTranslated(T('codeInvalid'), true); return }
  const { data, error } = await client.auth.mfa.listFactors()
  const factor = !error && (data?.totp || []).find(f => f.status === 'verified')
  if (!factor) throw { code: 'mfa_unavailable' }
  const verified = await client.auth.mfa.challengeAndVerify({ factorId: factor.id, code })
  if (verified.error) { $('mfa-challenge-code').value = ''; noticeTranslated(T('codeWrong'), true); return }
  await readCurrentSession()
}) })
$('mfa-use-recovery').addEventListener('click', () => { if (!v2) return; $('mfa-recovery-form').hidden = false; $('mfa-use-recovery').hidden = true; $('mfa-recovery-code').focus() })
$('mfa-recovery-form').addEventListener('submit', event => { event.preventDefault(); if (!v2) return; void action(async () => {
  try { await api('mfa-recovery-redeem', { code: $('mfa-recovery-code').value }) } catch (error) { noticeTranslated(mfaFailure(error, 'recoveryInvalid'), true); return }
  $('mfa-recovery-code').value = ''
  await client.auth.refreshSession(); await readCurrentSession(); noticeTranslated(T('recovered'))
}) })
$('mfa-challenge-signout').addEventListener('click', () => void action(signOut))
$('mfa-enable').addEventListener('click', () => void action(async () => {
  if (!v2) return
  // An enrolment left unfinished earlier would block a new one: remove it first.
  const listed = await client.auth.mfa.listFactors()
  for (const factor of (listed.data?.all || []).filter(f => f.factor_type === 'totp' && f.status !== 'verified')) await client.auth.mfa.unenroll({ factorId: factor.id })
  const { data, error } = await client.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Codevalanche ${Math.random().toString(36).slice(2, 8)}` })
  if (error) throw error
  pendingFactorId = data.id
  $('mfa-qr').src = data.totp?.qr_code || ''; $('mfa-secret').textContent = data.totp?.secret || ''
  $('mfa-enroll').hidden = false; $('mfa-enable').hidden = true; $('mfa-enroll-code').value = ''; $('mfa-enroll-code').focus()
}))
function closeEnrollment() { pendingFactorId = null; $('mfa-enroll').hidden = true; $('mfa-qr').removeAttribute('src'); $('mfa-secret').textContent = ''; $('mfa-enroll-code').value = '' }
function promptInitialRecoveryVerification() {
  if (!pendingRecoveryEnrollment || pendingRecoveryEnrollment.userId !== currentSession?.user?.id || accountStatus !== 'ready') return
  clearNativePresentation(); $('authenticator-start').hidden = true; $('native-mfa-code-title').textContent = T('challengeTitle')
  $('mfa-factor-id').value = pendingRecoveryEnrollment.factorId
  $('authenticator-secret').textContent = ''; $('mfa-code').value = ''; $('authenticator-verify').hidden = false
  notice('Authenticator verified and added. Verify again with a new code before sensitive access.')
  $('mfa-code').focus()
}
$('mfa-enroll-cancel').addEventListener('click', () => void action(async () => {
  const factorId = pendingFactorId; closeEnrollment(); $('mfa-enable').hidden = false
  if (factorId) await client.auth.mfa.unenroll({ factorId })
}))
$('mfa-enroll-form').addEventListener('submit', event => { event.preventDefault(); void action(async () => {
  const code = totpCodeFrom($('mfa-enroll-code').value)
  if (!code || !pendingFactorId) { noticeTranslated(T('codeInvalid'), true); return }
  const factorId = pendingFactorId, ownerId = currentSession?.user?.id
  const verified = await client.auth.mfa.challengeAndVerify({ factorId, code })
  if (verified.error) { $('mfa-enroll-code').value = ''; noticeTranslated(T('codeWrong'), true); return }
  closeEnrollment()
  // Enrollment changes the credential stamp after the whole-second MFA claim.
  // Preserve that fence: ask explicitly for a new verification before backups.
  await readCurrentSession()
  if (!ownerId || ownerId !== currentSession?.user?.id || accountStatus !== 'ready') return
  pendingRecoveryEnrollment = { userId: ownerId, factorId }
  promptInitialRecoveryVerification()
}) })
$('mfa-regenerate').addEventListener('click', () => void action(async () => {
  try { const { codes } = await api('mfa-recovery-codes'); showRecoveryCodes(codes); await readCurrentSession(); noticeTranslated(T('codesRegenerated')) } catch (error) { noticeTranslated(mfaFailure(error, 'reverify'), true) }
}))
$('mfa-codes-done').addEventListener('click', () => void action(async () => { $('mfa-codes').replaceChildren(); $('mfa-codes-panel').hidden = true; await readCurrentSession() }))
$('mfa-disable').addEventListener('click', () => void action(async () => {
  const factor = mfaFactors[0]
  if (!factor || !window.confirm(T('disableConfirm'))) return
  try { await api('mfa-disable', { factorId: factor.id }) } catch (error) { noticeTranslated(mfaFailure(error, 'reverify'), true); return }
  $('mfa-codes').replaceChildren(); $('mfa-codes-panel').hidden = true
  await client.auth.refreshSession(); await readCurrentSession(); noticeTranslated(T('disabled'))
}))
