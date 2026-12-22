import test from 'node:test'
import assert from 'node:assert/strict'
import { DESKTOP_CLIENT_ID, START_KEY, START_LIFETIME_MS, continuesWithoutAsking, desktopSignin, desktopStart, isDesktopCallback } from '../src/account/desktopSignin.js'

const provider = 'https://provider.test', callback = 'http://127.0.0.1:43121/codevalanche/oidc/callback'
const request = (changes = {}) => {
  const url = new URL('https://codevalanche.com/account/start/')
  const params = { client_id: DESKTOP_CLIENT_ID, redirect_uri: callback, response_type: 'code', scope: 'openid profile email offline_access', state: 's', nonce: 'n', code_challenge: 'c', code_challenge_method: 'S256', start: 'signup', ...changes }
  for (const [key, value] of Object.entries(params)) if (value !== null) url.searchParams.set(key, value)
  return url
}
class Store { getItem(k) { return Object.hasOwn(this, k) ? this[k] : null } setItem(k, v) { this[k] = String(v) } removeItem(k) { delete this[k] } }

test('the start page carries exactly the app request to the provider and nothing else', () => {
  const start = desktopStart(request().href, provider), url = new URL(start.url)
  assert.equal(start.mode, 'signup')
  assert.equal(url.origin + url.pathname, provider + '/auth/v1/oauth/authorize')
  assert.equal(url.searchParams.has('start'), false)
  for (const key of ['client_id', 'redirect_uri', 'response_type', 'scope', 'state', 'nonce', 'code_challenge', 'code_challenge_method']) assert.equal(url.searchParams.get(key), request().searchParams.get(key))
})
test('a request that is not the app, or answers anywhere but this computer, is refused', () => {
  const other = '11111111-1111-4111-8111-111111111111'
  for (const changes of [{ client_id: other }, { redirect_uri: 'https://evil.test/codevalanche/oidc/callback' }, { redirect_uri: 'http://127.0.0.1.evil.test:1/codevalanche/oidc/callback' }, { redirect_uri: 'http://localhost:43121/codevalanche/oidc/callback' }, { redirect_uri: callback + '?next=https://evil.test' }, { redirect_uri: 'http://a@127.0.0.1:43121/codevalanche/oidc/callback' }, { response_type: 'token' }, { code_challenge_method: 'plain' }, { code_challenge: null }, { state: null }, { scope: 'openid admin' }, { start: 'google' }, { extra: '1' }, { prompt: 'none' }]) assert.equal(desktopStart(request(changes).href, provider), null, JSON.stringify(changes))
  const twice = request(); twice.searchParams.append('redirect_uri', 'https://evil.test/')
  assert.equal(desktopStart(twice.href, provider), null)
})
test('the mark belongs to one request, survives in another tab and ends with it', () => {
  const session = new Store(), local = new Store(), now = 1e12
  assert.equal(desktopSignin('a', { session, local, now }), null)
  session.setItem(START_KEY, JSON.stringify({ mode: 'signup', at: now }))
  assert.equal(desktopSignin('a', { session, local, now }).mode, 'signup')
  assert.equal(desktopSignin('b', { session, local, now }), null, 'a second request does not inherit it')
  assert.equal(desktopSignin('a', { session: new Store(), local, now }).mode, 'signup')
  assert.equal(desktopSignin('a', { session: new Store(), local, now: now + START_LIFETIME_MS }), null)
  assert.equal(desktopSignin(null, { session, local, now }), null)
})
test('the approval page is skipped only for the real app, the person who just signed in, and an answer on this computer', () => {
  const details = { client: { id: DESKTOP_CLIENT_ID, name: 'x' }, redirect_uri: callback, scope: 'openid email' }
  const good = { started: { mode: 'signin' }, freshUserId: 'u', userId: 'u', details }
  assert.equal(continuesWithoutAsking(good), true)
  for (const bad of [{ started: null }, { freshUserId: null }, { freshUserId: 'other' }, { userId: undefined, freshUserId: undefined }, { details: undefined },
    { details: { ...details, client: { id: 'foreign', name: 'Codevalanche Desktop' } } }, { details: { ...details, redirect_uri: 'https://evil.test/codevalanche/oidc/callback' } }, { details: { ...details, scope: 'openid admin' } }]) assert.equal(continuesWithoutAsking({ ...good, ...bad }), false, JSON.stringify(bad))
  assert.equal(isDesktopCallback(callback + '?code=x&state=y'), true)
})
