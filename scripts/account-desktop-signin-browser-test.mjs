// The desktop app's sign-in in a real browser, against a synthetic provider:
// how many clicks each path takes, and that nobody but the app gets through unasked.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
const provider = (await readFile(new URL('../src/config.js', import.meta.url), 'utf8')).match(/supabaseUrl: "([^"]+)"/)[1], shots = process.env.ACCOUNT_DESKTOP_SHOTS || ''
if (shots) await mkdir(shots, { recursive: true })
const server = createServer(async (req, res) => { try { let name = new URL(req.url, 'http://x').pathname; if (name.endsWith('/')) name += 'index.html'; const data = await readFile(path.join(process.cwd(), 'dist', name)); res.setHeader('Content-Type', name.endsWith('.js') ? 'text/javascript' : name.endsWith('.css') ? 'text/css' : name.endsWith('.json') ? 'application/json' : name.endsWith('.svg') ? 'image/svg+xml' : 'text/html'); res.end(data) } catch { res.statusCode = 404; res.end() } }).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const origin = `http://127.0.0.1:${server.address().port}`, browser = await chromium.launch(), errors = []
const APP = 'dbc345e9-8821-43a3-b912-93ab74f8b548', CALLBACK = 'http://127.0.0.1:43121/codevalanche/oidc/callback'
const appUrl = start => `${origin}/account/start/?` + new URLSearchParams({ client_id: APP, redirect_uri: CALLBACK, response_type: 'code', scope: 'openid profile email offline_access', state: 'app-state', nonce: 'n', code_challenge: 'c', code_challenge_method: 'S256', start })
const PASSWORD = 'a-long-password-123', EMAIL = 'new@example.test'
// One provider shared by every browser of a scenario; accounts keyed by email.
function world({ client = APP, redirect = CALLBACK } = {}) {
  const w = { confirmed: false, consented: false, boundTo: null, approvals: 0, passwordTries: 0, authorize: null, delivered: [], id: `auth-${Math.random().toString(36).slice(2, 10)}` }
  const user = email => ({ id: email === EMAIL ? '11111111-1111-4111-8111-111111111111' : '22222222-2222-4222-8222-222222222222', aud: 'authenticated', role: 'authenticated', email, app_metadata: { provider: 'email' }, user_metadata: {}, identities: [{ provider: 'email' }], created_at: new Date().toISOString() })
  const session = email => ({ access_token: `access-${email}`, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: user(email) })
  w.session = session
  w.wire = async context => {
    context.on('page', page => page.on('pageerror', e => errors.push(e.message)))
    // The app's own listener on this computer.
    await context.route('http://127.0.0.1:43121/**', route => { w.delivered.push(route.request().url()); return route.fulfill({ status: 200, contentType: 'text/html', body: '<title>app</title>' }) })
    await context.route('https://evil.test/**', route => { w.delivered.push(route.request().url()); return route.fulfill({ status: 200, body: '' }) })
    await context.route(provider + '/**', async route => {
      const request = route.request(), url = new URL(request.url()), p = url.pathname
      const body = request.postData() ? request.postDataJSON() : {}
      const reply = (data, status = 200) => route.fulfill({ status, contentType: 'application/json', headers: { 'x-supabase-api-version': '2024-01-01', 'access-control-allow-origin': '*' }, body: JSON.stringify(data) })
      const who = (request.headers().authorization || '').replace('Bearer access-', '')
      if (p.endsWith('/oauth/authorize')) { w.authorize = url; return route.fulfill({ status: 302, headers: { location: `${origin}/account/authorize/?authorization_id=${w.id}` } }) }
      if (p.endsWith('/signup')) { w.confirmLink = url.searchParams.get('redirect_to'); return reply(user(body.email)) }
      if (p.endsWith('/token')) {
        if (url.searchParams.get('grant_type') === 'pkce') return reply(session(EMAIL))
        w.passwordTries++
        if (body.password !== PASSWORD) return reply({ code: 'invalid_credentials', msg: 'x' }, 400)
        return body.email === EMAIL && !w.confirmed ? reply({ code: 'email_not_confirmed', msg: 'x' }, 400) : reply(session(body.email))
      }
      if (p.endsWith('/settings')) return reply({ external: { google: true } })
      if (p === '/auth/v1/authorize') return route.fulfill({ status: 302, headers: { location: `${url.searchParams.get('redirect_to')}&code=google-code` } })
      if (p.endsWith('/logout')) return route.fulfill({ status: 204, body: '' })
      if (p.includes('/oauth/authorizations/')) {
        if (w.boundTo && w.boundTo !== who) return reply({ code: 'oauth_authorization_not_found', msg: 'x' }, 404)
        w.boundTo = who
        const answer = new URL(redirect); answer.searchParams.set('code', 'app-code'); answer.searchParams.set('state', 'app-state')
        if (p.endsWith('/consent')) { if (body.action === 'approve') w.approvals++; return reply({ redirect_url: answer.href }) }
        return reply(w.consented ? { redirect_url: answer.href } : { authorization_id: w.id, client: { id: client, name: client === APP ? 'Codevalanche Desktop' : 'Codevalanche Desktop' }, redirect_uri: redirect, scope: 'openid profile email', user: { id: 'u', email: who } })
      }
      if (p.includes('/functions/')) return reply(body.action === 'operator.oauth.details' ? { apiVersion: 2, ok: true, requestId: body.requestId, data: { operator: false } } : { user: { displayName: 'N', bio: '' }, sessions: [], deletion: null })
      if (p.endsWith('/user')) return reply(user(who || EMAIL))
      return reply({})
    })
  }
  return w
}
async function person(w, signedInAs) {
  const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1280, height: 900 } })
  await w.wire(context)
  if (signedInAs) await context.addInitScript(([key, value]) => { if (location.protocol !== 'http:') return; if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem(key, value) } }, [`sb-${new URL(provider).hostname.split('.')[0]}-auth-token`, JSON.stringify(w.session(signedInAs))])
  const page = await context.newPage(); page.setDefaultTimeout(8000)
  return { context, page, clicks: 0, async click(locator) { this.clicks++; await locator.click() } }
}
const button = (page, name) => page.getByRole('button', { name, exact: true })
const arrives = page => page.waitForURL(url => url.href.startsWith(CALLBACK))
const report = []
try {
  { // Create account from the app: the form is already the right one; the link is opened on a phone.
    const w = world(), pc = await person(w)
    await pc.page.goto(appUrl('signup'))
    await pc.page.getByRole('heading', { name: 'Create your account' }).waitFor()
    assert.equal(w.authorize.searchParams.get('state'), 'app-state'); assert.equal(w.authorize.searchParams.has('start'), false)
    await pc.page.getByText('This connects the Codevalanche app on this computer.', { exact: false }).waitFor()
    assert.equal(await pc.page.locator('#operator-steps').isVisible(), false)
    if (shots) await pc.page.screenshot({ path: path.join(shots, 'signup.png') })
    await pc.page.locator('#name').fill('New'); await pc.page.locator('#email').fill(EMAIL); await pc.page.locator('#password').fill(PASSWORD)
    await pc.click(button(pc.page, 'Create account'))
    await pc.page.getByText('Open the link we sent to your email.', { exact: false }).waitFor()
    if (shots) await pc.page.screenshot({ path: path.join(shots, 'signup-wait.png') })
    assert.equal(w.approvals, 0)
    w.confirmed = true
    const phone = await person(w)
    await phone.page.goto(w.confirmLink + '&code=signup-code')
    await phone.page.getByText('Your email is confirmed. Go back to the page where you created your account: it continues by itself.', { exact: true }).waitFor()
    assert.equal(phone.page.url(), origin + '/account/', 'the phone lets go of the app request')
    assert.equal(w.approvals, 0, 'the phone alone never connects the computer'); assert.equal(w.boundTo, null)
    if (shots) await phone.page.screenshot({ path: path.join(shots, 'phone.png') })
    await pc.page.waitForTimeout(3100)
    await pc.page.evaluate(() => window.dispatchEvent(new Event('focus')))
    await arrives(pc.page)
    assert.deepEqual([w.approvals, w.delivered.length, pc.clicks], [1, 1, 1])
    report.push(['new account, email confirmed on the phone', pc.clicks])
    await pc.context.close(); await phone.context.close()
  }
  { // The same, with the link opened in another tab of the same browser: that tab finishes, the first one lets go.
    const w = world(), pc = await person(w)
    await pc.page.goto(appUrl('signup')); await pc.page.locator('#name').waitFor()
    await pc.page.locator('#name').fill('New'); await pc.page.locator('#email').fill(EMAIL); await pc.page.locator('#password').fill(PASSWORD)
    await pc.click(button(pc.page, 'Create account')); await pc.page.getByText('Open the link we sent', { exact: false }).waitFor()
    w.confirmed = true
    const tab = await pc.context.newPage(); await tab.goto(w.confirmLink + '&code=signup-code').catch(() => {}); await arrives(tab)
    await pc.page.waitForURL(origin + '/account/signed-in/')
    assert.deepEqual([w.approvals, w.delivered.length, pc.clicks], [1, 1, 1])
    report.push(['new account, email confirmed on this computer', pc.clicks]); await pc.context.close()
  }
  { // Sign in with email, first time.
    const w = world(), pc = await person(w)
    await pc.page.goto(appUrl('signin')); await pc.page.getByRole('heading', { name: 'Sign in', exact: true }).waitFor()
    await pc.page.getByText('This connects the Codevalanche app on this computer.', { exact: false }).waitFor()
    if (shots) await pc.page.screenshot({ path: path.join(shots, 'signin.png') })
    await pc.page.locator('#email').fill('old@example.test'); await pc.page.locator('#password').fill(PASSWORD)
    await pc.click(button(pc.page, 'Sign in')); await arrives(pc.page)
    assert.deepEqual([w.approvals, pc.clicks], [1, 1]); report.push(['sign in with email', pc.clicks]); await pc.context.close()
  }
  for (const start of ['signin', 'signup']) { // Google, for an account that exists or not.
    const w = world(), pc = await person(w)
    await pc.page.goto(appUrl(start)); await pc.click(button(pc.page, 'Continue with Google')); await arrives(pc.page)
    assert.deepEqual([w.approvals, pc.clicks], [1, 1]); report.push([`${start} with Google`, pc.clicks]); await pc.context.close()
  }
  { // Reconnect: this browser already said yes once.
    const w = world(); w.consented = true
    const pc = await person(w, 'old@example.test')
    await pc.page.goto(appUrl('signin')).catch(() => {}); await arrives(pc.page)
    assert.equal(pc.clicks, 0); report.push(['reconnect', pc.clicks]); await pc.context.close()
  }
  { // A browser that is already signed in on the site is asked once, with the account named.
    const w = world(), pc = await person(w, 'old@example.test')
    await pc.page.goto(appUrl('signin')); await pc.page.locator('#consent').waitFor()
    assert.equal(w.approvals, 0)
    await pc.click(button(pc.page, 'Allow access')); await arrives(pc.page); assert.equal(pc.clicks, 1); await pc.context.close()
  }
  { // Create account in a browser that has another account: the person says which, before the request is tied to one.
    const w = world(), pc = await person(w, 'old@example.test')
    await pc.page.goto(appUrl('signup')); await pc.page.getByText('This browser is signed in as old@example.test.', { exact: true }).waitFor()
    assert.equal(w.boundTo, null)
    if (shots) await pc.page.screenshot({ path: path.join(shots, 'choice.png') })
    await pc.click(button(pc.page, 'Create another account')); await pc.page.getByRole('heading', { name: 'Create your account' }).waitFor()
    await pc.page.locator('#name').fill('New'); await pc.page.locator('#email').fill(EMAIL); await pc.page.locator('#password').fill(PASSWORD)
    w.confirmed = true
    await pc.click(button(pc.page, 'Create account')); await pc.page.getByText('Open the link we sent', { exact: false }).waitFor()
    await pc.page.evaluate(() => window.dispatchEvent(new Event('focus'))); await arrives(pc.page)
    assert.equal(w.boundTo, EMAIL); assert.equal(w.approvals, 1); await pc.context.close()
  }
  // ATTACKS. Nobody but the app gets an answer without the person's click.
  for (const [name, options, viaStart] of [
    ['another program under the app name', { client: '99999999-9999-4999-8999-999999999999' }, true],
    ['an answer that would leave this computer', { redirect: 'https://evil.test/codevalanche/oidc/callback' }, true],
    ['the app identity, without the page that says what is being connected', {}, false],
  ]) {
    const w = world(options), pc = await person(w)
    // The mark of a real start is planted, then the browser is sent to the attacker's own request.
    await pc.page.goto(viaStart ? appUrl('signin') : `${origin}/account/authorize/?authorization_id=${w.id}`)
    await pc.page.locator('#email').fill('old@example.test'); await pc.page.locator('#password').fill(PASSWORD)
    await button(pc.page, 'Sign in').click(); await pc.page.locator('#consent').waitFor()
    await pc.page.waitForTimeout(300)
    assert.deepEqual([w.approvals, w.delivered.length], [0, 0], name)
    await pc.context.close()
  }
  { // A changed start address goes nowhere.
    const w = world(), pc = await person(w)
    await pc.page.goto(appUrl('signin').replace(encodeURIComponent(CALLBACK), encodeURIComponent('https://evil.test/codevalanche/oidc/callback')))
    await pc.page.getByRole('heading', { name: 'Opening sign-in' }).waitFor(); await pc.page.waitForTimeout(300)
    assert.equal(w.authorize, null); assert.equal(new URL(pc.page.url()).search, ''); await pc.context.close()
  }
  { // A wrong password ends the wait, so the page never keeps trying one.
    const w = world(), pc = await person(w)
    await pc.page.goto(appUrl('signup')); await pc.page.locator('#name').waitFor()
    await pc.page.locator('#name').fill('X'); await pc.page.locator('#email').fill('old@example.test'); await pc.page.locator('#password').fill('not-that-password')
    await button(pc.page, 'Create account').click(); await pc.page.getByText('Open the link we sent', { exact: false }).waitFor()
    for (let i = 0; i < 2; i++) { await pc.page.evaluate(() => window.dispatchEvent(new Event('focus'))); await pc.page.waitForTimeout(i ? 300 : 3200) }
    assert.equal(w.passwordTries, 1); await pc.context.close()
  }
  assert.deepEqual(errors, [])
  console.log('PASS desktop sign-in: clicks on the site ' + report.map(([name, clicks]) => `${name}: ${clicks}`).join('; ') + '; foreign programs, foreign addresses and unmarked requests are always asked')
} finally { await browser.close(); server.close() }
