// Send to be signed with several signers, end to end in a real browser against
// the production build, with every call to the backend answered here (nothing
// reaches the real project).
//
//   npm run build && npx vite preview --port 5186 --strictPort
//   node e2e/multi-signer.e2e.mjs
//
// What it pins:
//   1. The sender adds a second signer: one request, two recipient parties,
//      one email and one link each, and the PDF says whose place is whose.
//   2. Each signer's page shows only their own place; after one signs, the
//      other's place is still marked on the copy that went back.
//   3. A signer whose copy moved on while open is told and gets the new one.
//   4. The sent list shows who has signed, and reminds those who haven't.
//   5. A signer can decline, asked twice; that ends it for everybody, and the
//      sender's list says who declined.

import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const local = new URL(process.env.E2E_BASE_URL ?? 'http://localhost:5186/signatures/')
// The session cookie is scoped to .unisim.co.uk, so the preview is visited
// under a name in that domain, answered from this machine.
const HOST = 'e2e.unisim.co.uk'
const BASE = `https://${HOST}${local.pathname}`
const REF = 'rygfxgalojojppxmhddo'
const SUPA = `https://${REF}.supabase.co`

const PLAYWRIGHT_CANDIDATES = [
  '../node_modules/playwright/index.js',
  '../../Universal_Video/node_modules/playwright/index.js',
  '../../Universal_Beam/node_modules/playwright/index.js',
  '../../Universal_PDF/node_modules/playwright/index.js',
]
async function loadPlaywright() {
  for (const rel of PLAYWRIGHT_CANDIDATES) {
    try {
      return (await import(pathToFileURL(join(HERE, rel)).href)).default
    } catch {
      /* next */
    }
  }
  console.error('No usable Playwright found.')
  process.exit(2)
}

const failures = []
function check(label, condition, detail) {
  if (condition) console.log(`  ok   ${label}`)
  else {
    console.log(`  FAIL ${label}${detail ? `: ${detail}` : ''}`)
    failures.push(label)
  }
}

// ── A pretend backend ────────────────────────────────────────────────────────
const db = { requests: [], parties: [], emails: [], files: [], submits: [] }
const sha = (b) => createHash('sha256').update(b).digest('hex')
const user = {
  id: '11111111-1111-4111-8111-111111111111', aud: 'authenticated', role: 'authenticated', is_anonymous: false,
  email: 'sender@example.invalid', email_confirmed_at: '2026-01-01T00:00:00Z', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z',
}
const b64url = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const exp = Math.floor(Date.now() / 1000) + 3600
const session = {
  access_token: `${b64url({ alg: 'HS256' })}.${b64url({ sub: user.id, exp, role: 'authenticated', aal: 'aal1', email: user.email })}.x`,
  refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: exp, user,
}

function pdfIn(buffer) {
  const start = buffer.indexOf('%PDF-')
  const end = buffer.lastIndexOf('%%EOF')
  return start >= 0 && end > start ? buffer.subarray(start, end + 5) : null
}

async function backend(route) {
  const req = route.request()
  const url = new URL(req.url())
  const cors = {
    'access-control-allow-origin': req.headers().origin ?? '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,HEAD,OPTIONS',
    'access-control-allow-credentials': 'true',
    'access-control-expose-headers': '*',
  }
  const reply = (body, status = 200) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) })
  if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
  const path = url.pathname
  const json = () => { try { return req.postDataJSON() } catch { return null } }
  const one = (rows) => (req.headers().accept?.includes('vnd.pgrst.object') ? rows[0] ?? null : rows)

  if (path === '/auth/v1/user') return reply(user)
  if (path.startsWith('/auth/')) return reply(session)
  if (path === '/rest/v1/pdf_sign_requests') {
    if (req.method() === 'POST') {
      const row = { id: `req-${db.requests.length + 1}`, cert_id: 'CERT0001', status: 'pending', created_at: new Date().toISOString(), expires_at: new Date(Date.now() + 864e5).toISOString(), org_id: null, created_by_id: user.id, ...json() }
      db.requests.push(row)
      return reply(one([row]), 201)
    }
    return reply(one(db.requests))
  }
  if (path === '/rest/v1/pdf_sign_parties') {
    if (req.method() === 'POST') {
      const rows = [json()].flat().map((r, i) => ({ status: 'pending', party_token: `00000000-0000-4000-8000-00000000000${i}`, ...r }))
      db.parties.push(...rows)
      return reply(one(rows), 201)
    }
    return reply(one(db.parties))
  }
  if (path === '/rest/v1/rpc/hosted_consume_and_record') return reply({ ok: true, upload_id: 'up-1' })
  if (path.startsWith('/storage/v1/object/')) {
    const body = req.postDataBuffer()
    const pdf = body && pdfIn(body)
    if (pdf) db.files.push(Buffer.from(pdf))
    return reply({ Key: 'x' })
  }
  if (path === '/functions/v1/send-sign-request') {
    db.emails.push(json())
    return reply({ ok: true })
  }
  if (path === '/functions/v1/pdf-sign-request') {
    const body = json()
    const party = db.parties.find((p) => p.party_token === body.token)
    const latest = db.files[db.files.length - 1]
    const over = db.requests[0].status === 'declined'
    if (body.action === 'begin') return reply({ ok: true, docName: 'doc.pdf', requireVerification: false, alreadySigned: party?.status === 'signed', declined: over })
    if (over) return reply({ ok: false, code: 'declined' }, 409)
    if (body.action === 'decline') {
      if (db.failDecline) { db.failDecline = false; return reply({ ok: false, error: 'x' }, 500) }
      party.status = 'declined'
      db.requests[0].status = 'declined'
      return reply({ ok: true })
    }
    if (body.action === 'load') return reply({ ok: true, docName: 'doc.pdf', signedUrl: `${SUPA}/latest.pdf?v=${db.files.length}`, certId: 'CERT0001' })
    if (body.action === 'submit') {
      db.submits.push(body)
      if (body.baseSha256 !== sha(latest)) return reply({ ok: false, code: 'stale_version' }, 409)
      db.files.push(Buffer.from(body.pdfBase64, 'base64'))
      party.status = 'signed'
      return reply({ ok: true, completed: db.parties.every((p) => p.status === 'signed'), cert_id: 'CERT0001' })
    }
    return reply({ ok: false }, 400)
  }
  if (path === '/latest.pdf') {
    return route.fulfill({ status: 200, headers: cors, contentType: 'application/pdf', body: db.files[db.files.length - 1] })
  }
  if (path.startsWith('/rest/v1/rpc/')) return reply(null)
  return reply(one([]))
}

const { chromium } = await loadPlaywright()
const browser = await chromium.launch()
const errors = []
async function newPage(signedIn, width = 1280) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, acceptDownloads: true, serviceWorkers: 'block' })
  // Pages under that name are fetched from the local preview and handed back.
  await context.route(`https://${HOST}/**`, async (route) => {
    const url = route.request().url().replace(`https://${HOST}`, local.origin)
    await route.fulfill({ response: await route.fetch({ url, headers: { ...route.request().headers(), host: local.host } }) })
  })
  await context.route(`${SUPA}/**`, backend)
  await context.routeWebSocket(/supabase\.co/, () => {})
  if (signedIn) {
    await context.addCookies([{ name: 'universal-suite-auth', value: encodeURIComponent(JSON.stringify(session)), domain: '.unisim.co.uk', path: '/' }])
  }
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => { if (process.env.E2E_LOG && m.type() !== 'log') console.log('console', m.text()) })
  return page
}

async function placesOn(page) {
  await page.getByTestId('sign-field').first().waitFor({ timeout: 20000 })
  return page.getByTestId('sign-field').count()
}
async function sign(page) {
  await page.getByRole('button', { name: 'Type', exact: true }).click()
  await page.getByRole('textbox').first().fill('Sam Example')
  await page.getByRole('checkbox').check()
  const send = page.getByRole('button', { name: 'Sign and send back' })
  await send.waitFor()
  await page.waitForFunction(() => ![...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Sign and send back'))?.disabled)
  await send.click()
}

// The Send tab's drop circle opens the system's file chooser.
async function openSend(page, fixture, name) {
  await page.getByRole('button', { name: 'Send to be signed' }).click()
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: /PDF/ }).first().click()])
  await chooser.setFiles({ name, mimeType: 'application/pdf', buffer: await readFile(join(HERE, `fixtures/${fixture}`)) })
  await page.getByTestId('send-for-signing').waitFor({ timeout: 20000 }).catch(async (e) => {
    await page.screenshot({ path: `${process.env.E2E_SHOT}-debug.png`, fullPage: true })
    throw e
  })
}

try {
  console.log('Sender: two signers')
  const sender = await newPage(true)
  await sender.goto(BASE, { waitUntil: 'domcontentloaded' })
  await openSend(sender, 'three-pages.pdf', 'doc.pdf')
  await sender.locator('#send-email').fill('a@example.invalid')
  await sender.getByTestId('add-signer').click()
  await sender.locator('#send-email-1').fill('a@example.invalid')
  const sendButton = sender.getByTestId('send-for-signing').getByRole('button', { name: 'Send for signing' })
  check('the same address twice cannot be sent', await sendButton.isDisabled())
  await sender.locator('#send-email-1').fill('b@example.invalid')
  await sender.getByTestId('send-for-signing').screenshot({ path: process.env.E2E_SHOT ? `${process.env.E2E_SHOT}-send.png` : undefined })
  await sendButton.click()
  await sender.getByTestId('send-result').waitFor({ timeout: 20000 }).catch(async (e) => {
    console.log(await sender.getByTestId('send-for-signing').innerText())
    throw e
  })
  check('one request', db.requests.length === 1)
  check('two recipient parties with different links', db.parties.length === 2 && db.parties.every((p) => p.role === 'recipient') && db.parties[0].party_token !== db.parties[1].party_token)
  check('an email each', db.emails.length === 2 && db.emails[0].to !== db.emails[1].to && db.emails[0].link !== db.emails[1].link)
  check('a link each on screen', (await sender.getByTestId('send-result').locator('input').count()) === 2)

  console.log('Signers')
  const [a, b] = [await newPage(false), await newPage(false, 375)]
  await a.goto(`${BASE}?signdoc=${db.parties[0].party_token}`)
  await b.goto(`${BASE}?signdoc=${db.parties[1].party_token}`)
  check('the first signer sees one place', (await placesOn(a)) === 1)
  check('the second signer sees one place', (await placesOn(b)) === 1)
  await sign(a)
  await a.getByTestId('signed').waitFor({ timeout: 20000 })
  check('the first signature went back', db.parties[0].status === 'signed' && db.parties[1].status === 'pending')
  await sign(b)
  await b.getByText('Someone else signed while you had this open', { exact: false }).waitFor({ timeout: 20000 })
  check('a stale copy is refused and said', db.parties[1].status === 'pending')
  check('the new copy still marks the second place', (await placesOn(b)) === 1)
  if (process.env.E2E_SHOT) await b.screenshot({ path: `${process.env.E2E_SHOT}-signer.png` })
  await sign(b)
  await b.getByTestId('signed').waitFor({ timeout: 20000 })
  check('both have signed', db.parties.every((p) => p.status === 'signed'))
  check('the finished copy has no place left marked', !db.files[db.files.length - 1].includes('UnisimSignFields'))

  console.log('Sent list')
  db.parties[1].status = 'pending'
  db.requests[0].status = 'partially_signed'
  await sender.reload()
  await openSend(sender, 'sample.pdf', 'doc.pdf')
  await sender.getByTestId('sent-signers').waitFor({ timeout: 20000 })
  check('the list counts who has signed', (await sender.getByTestId('sent-list').innerText()).includes('1 of 2 signed'))
  const before = db.emails.length
  await sender.getByTestId('remind-signer').click()
  await sender.getByText('Reminder sent').waitFor({ timeout: 10000 })
  check('one Remind for the whole request', db.emails.length === before + 1 && db.emails[before].action === 'remind' && db.emails[before].requestId === db.requests[0].id)
  if (process.env.E2E_SHOT) await sender.getByTestId('sent-list').screenshot({ path: `${process.env.E2E_SHOT}-list.png` })

  console.log('Declining')
  db.parties[0].status = 'pending'
  const [c, d] = [await newPage(false, 375), await newPage(false)]
  await c.goto(`${BASE}?signdoc=${db.parties[1].party_token}`)
  await d.goto(`${BASE}?signdoc=${db.parties[0].party_token}`)
  await d.getByTestId('decline').waitFor({ timeout: 20000 })
  // Mid-screen: scrolled to the very top it sits under the page's fixed header.
  const ask = async () => {
    await c.getByTestId('decline').evaluate((el) => el.scrollIntoView({ block: 'center' }), null, { timeout: 20000 })
    await c.getByTestId('decline').click()
  }
  await ask()
  await c.waitForTimeout(800)
  if (process.env.E2E_SHOT) await c.screenshot({ path: `${process.env.E2E_SHOT}-decline.png` })
  check('the question opens clear of the bottom bar', await c.evaluate(() => document.querySelector('[data-testid=decline-confirm]').getBoundingClientRect().bottom <= document.querySelector('header').getBoundingClientRect().top))
  check('nothing is sent on the first tap', db.requests[0].status !== 'declined')
  await c.getByRole('button', { name: 'Go back' }).click()
  check('Go back puts the question away', (await c.getByTestId('decline-confirm').count()) === 0)
  await ask()
  db.failDecline = true
  const confirm = c.getByTestId('decline-confirm').getByRole('button', { name: 'Decline to sign' })
  await confirm.click()
  await c.getByText('That couldn’t be sent').waitFor({ timeout: 10000 })
  check('a failed try says so and can be tried again', await confirm.isEnabled())
  await confirm.click()
  await c.getByTestId('declined').waitFor({ timeout: 10000 })
  check('the decline went back', db.parties[1].status === 'declined')
  if (process.env.E2E_SHOT) await c.screenshot({ path: `${process.env.E2E_SHOT}-declined.png` })
  await c.reload()
  await c.getByText('Someone declined to sign this document').waitFor({ timeout: 20000 })
  check('the link then says it is over', (await c.getByTestId('sign-field').count()) === 0)
  await sign(d)
  await d.getByText('Someone declined to sign this document').waitFor({ timeout: 20000 })
  check('the other signer is told, and nothing is signed', db.parties[0].status === 'pending')
  await sender.reload()
  await openSend(sender, 'sample.pdf', 'doc.pdf')
  await sender.getByTestId('sent-signers').waitFor({ timeout: 20000 })
  const list = await sender.getByTestId('sent-list').innerText()
  check('the list says who declined', list.includes('Declined') && list.includes('Not signed'), list)
  check('no reminder once declined', (await sender.getByTestId('remind-signer').count()) === 0)
  check('it can still be withdrawn', (await sender.getByRole('button', { name: 'Withdraw' }).count()) === 1)
  if (process.env.E2E_SHOT) await sender.getByTestId('sent-list').screenshot({ path: `${process.env.E2E_SHOT}-declined-list.png` })
  check('no page errors', errors.length === 0, errors.join(' | '))
} catch (err) {
  check('the run finished', false, err.message)
} finally {
  // A file still on its way when the browser closes is not a failure.
  for (const context of browser.contexts()) await context.unrouteAll({ behavior: 'ignoreErrors' })
  await browser.close()
}
process.exit(failures.length ? 1 : 0)
