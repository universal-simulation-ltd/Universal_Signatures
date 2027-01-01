// Deleting a fully signed request early, in a real browser against the
// production build, with every call to the backend answered here (nothing
// reaches the real project).
//
//   npm run build && npx vite preview --port 5186 --strictPort
//   node e2e/delete-signed.e2e.mjs
//
// What it pins:
//   1. An owner or admin of the company sees Delete on a signed request, is
//      warned first (Keep is the safe answer), and only then is it deleted.
//   2. The browser never asks storage to remove a signed copy: the platform
//      does that. The original upload and its ledger row still go.
//   3. A plain member sees no Delete. If their list is out of date and they
//      withdraw a request that has been signed since, it stays, and they are
//      told in the app's own words.
//   4. A refusal from the platform (Postgres 42501) shows the app's sentence,
//      never the database's.
//   5. The sender of a personal request (no company) sees Delete on their own.
//   6. Withdraw on an unfinished request works as before.
//   7. If the delete removes no row and the request cannot be read back, its
//      original upload is left alone and the person is told it could not be done.
//   8. Enter in the warning means Keep.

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
const ORG = '22222222-2222-4222-8222-222222222222'
const DB_SENTENCE = 'This document is fully signed and is kept with its certificate. Only an owner or admin of the company can delete it early.'
const REFUSAL = 'Only an owner or admin of the company can delete a signed document.'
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

let db
function request(id, status, over = {}) {
  return {
    id, org_id: ORG, upload_id: `up-${id}`, created_by_id: user.id, recipient_email: `${id}@example.invalid`, sender_email: user.email,
    doc_name: `${id}.pdf`, status, cert_id: `CERT-${id}`, original_sha256: null, latest_sha256: null,
    signed_at: status === 'completed' ? '2026-12-30T10:00:00Z' : null, expires_at: new Date(Date.now() + 864e5).toISOString(), created_at: '2026-12-29T10:00:00Z',
    ...over,
  }
}
/** A fresh pretend platform: `role` null means a person with no company. */
function reset(role, requests) {
  db = { role, requests, deletes: [], storageRemoves: [], refunds: [], refuseDelete: false, deleteNothing: false, failRead: false }
}
const uploadPath = (uploadId) => `${ORG}/pdf_sign/${uploadId}-doc.pdf`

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
  const q = url.searchParams
  const json = () => { try { return req.postDataJSON() } catch { return null } }
  const one = (rows) => (req.headers().accept?.includes('vnd.pgrst.object') ? rows[0] ?? null : rows)
  const eq = (name) => q.get(name)?.replace(/^eq\./, '')

  if (path === '/auth/v1/user') return reply(user)
  if (path.startsWith('/auth/')) return reply(session)
  if (path === '/rest/v1/org_members') {
    if (!db.role) return reply(one([]))
    const select = q.get('select') ?? ''
    if (select.startsWith('organisations')) return reply([{ organisations: { id: ORG, name: 'Example Ltd', slug: 'example' } }])
    if (select === 'role') return reply(one([{ role: db.role }]))
    return reply(one([{ org_id: ORG }]))
  }
  if (path === '/rest/v1/pdf_sign_requests') {
    const id = eq('id')
    if (req.method() === 'DELETE') {
      const guarded = (q.get('status') ?? '').startsWith('not.in.')
      db.deletes.push({ id, guarded })
      const row = db.requests.find((r) => r.id === id)
      const signed = row && (row.status === 'completed' || row.status === 'signed')
      // The platform's rule: a signed request goes only for an owner or admin
      // of its company, or the sender of a personal one.
      const allowed = row && (row.org_id ? db.role === 'owner' || db.role === 'admin' : row.created_by_id === user.id)
      if (signed && !guarded && (db.refuseDelete || !allowed)) return reply({ code: '42501', details: null, hint: null, message: DB_SENTENCE }, 403)
      if (!row || (signed && guarded) || db.deleteNothing) return reply([])
      db.requests = db.requests.filter((r) => r.id !== id)
      return reply([{ id }])
    }
    if (id && db.failRead) return reply({ code: 'XX000', details: null, hint: null, message: 'the read failed' }, 500)
    return reply(one(id ? db.requests.filter((r) => r.id === id) : db.requests))
  }
  if (path === '/rest/v1/hosted_uploads') return reply(one([{ storage_path: uploadPath(eq('id')) }]))
  if (path === '/rest/v1/rpc/hosted_refund_and_delete') {
    db.refunds.push(json())
    return reply({ ok: true })
  }
  if (path.startsWith('/storage/v1/object/')) {
    if (req.method() === 'DELETE') db.storageRemoves.push(...(json()?.prefixes ?? []))
    return reply([])
  }
  if (path.startsWith('/rest/v1/rpc/')) return reply(null)
  return reply(one([]))
}

const { chromium } = await loadPlaywright()
const browser = await chromium.launch()
const errors = []
async function newPage(width = 1280) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' })
  // Pages under that name are fetched from the local preview and handed back.
  await context.route(`https://${HOST}/**`, async (route) => {
    const url = route.request().url().replace(`https://${HOST}`, local.origin)
    await route.fulfill({ response: await route.fetch({ url, headers: { ...route.request().headers(), host: local.host } }) })
  })
  await context.route(`${SUPA}/**`, backend)
  await context.routeWebSocket(/supabase\.co/, () => {})
  await context.addCookies([{ name: 'universal-suite-auth', value: encodeURIComponent(JSON.stringify(session)), domain: '.unisim.co.uk', path: '/' }])
  const page = await context.newPage()
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => { if (process.env.E2E_LOG && m.type() !== 'log') console.log('console', m.text()) })
  return page
}
async function openList(page) {
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Send to be signed' }).click()
  const list = page.getByTestId('sent-list')
  await list.locator('li').first().waitFor({ timeout: 20000 })
  return list
}
const shot = async (target, name) => {
  if (process.env.E2E_SHOT) await target.screenshot({ path: `${process.env.E2E_SHOT}-${name}.png` })
}
const rowOf = (list, name) => list.locator('ul > li').filter({ hasText: name })
const signedCopyAsked = () => db.storageRemoves.some((p) => /\/signed\//.test(p))

try {
  console.log('An admin of the company')
  reset('admin', [request('signed', 'completed'), request('waiting', 'pending')])
  const admin = await newPage()
  let list = await openList(admin)
  const del = rowOf(list, 'signed.pdf').getByTestId('delete-signed')
  await del.waitFor({ timeout: 10000 })
  check('Delete is offered on the signed request', (await del.innerText()) === 'Delete')
  check('and not on the one still waiting', (await rowOf(list, 'waiting.pdf').getByTestId('delete-signed').count()) === 0)
  check('Withdraw is not offered on the signed request', (await rowOf(list, 'signed.pdf').getByRole('button', { name: 'Withdraw' }).count()) === 0)
  await shot(list, 'admin-list')
  await del.click()
  const dialog = admin.getByTestId('delete-signed-dialog')
  await dialog.waitFor()
  const words = await dialog.innerText()
  check('the warning says what goes', words.includes('Delete this signed document?') && words.includes('removes the signed copies') && words.includes('cannot be undone'), words)
  check('Keep has the focus', await admin.evaluate(() => document.activeElement?.textContent === 'Keep'))
  check('nothing is deleted before the answer', db.deletes.length === 0)
  await shot(admin, 'admin-dialog')
  await dialog.getByRole('button', { name: 'Keep' }).click()
  check('Keep puts the question away and deletes nothing', (await dialog.count()) === 0 && db.deletes.length === 0 && db.requests.length === 2)
  await del.click()
  await admin.keyboard.press('Escape')
  check('Escape means Keep', (await dialog.count()) === 0 && db.deletes.length === 0)
  await del.click()
  await dialog.waitFor()
  await admin.keyboard.press('Enter')
  await admin.waitForTimeout(500)
  check('Enter means Keep', (await dialog.count()) === 0 && db.deletes.length === 0 && db.requests.length === 2)
  await del.click()
  await dialog.getByRole('button', { name: 'Delete' }).click()
  await rowOf(list, 'signed.pdf').waitFor({ state: 'detached', timeout: 10000 })
  check('one delete, asked for as a signed one', db.deletes.length === 1 && db.deletes[0].id === 'signed' && !db.deletes[0].guarded, JSON.stringify(db.deletes))
  check('the request is gone', !db.requests.some((r) => r.id === 'signed'))
  check('storage is not asked for a signed copy', !signedCopyAsked(), db.storageRemoves.join(' '))
  check('the original upload and its ledger row go', db.storageRemoves.includes(uploadPath('up-signed')) && db.refunds.length === 1, JSON.stringify([db.storageRemoves, db.refunds]))

  console.log('Withdraw, as before')
  await rowOf(list, 'waiting.pdf').getByRole('button', { name: 'Withdraw' }).click()
  check('it asks in the row, with no dialog', (await rowOf(list, 'waiting.pdf').innerText()).includes('Withdraw it?') && (await dialog.count()) === 0)
  await rowOf(list, 'waiting.pdf').getByRole('button', { name: 'Keep it' }).click()
  check('Keep it leaves it', db.requests.length === 1 && db.deletes.length === 1)
  await rowOf(list, 'waiting.pdf').getByRole('button', { name: 'Withdraw' }).click()
  await rowOf(list, 'waiting.pdf').getByRole('button', { name: 'Withdraw' }).click()
  await admin.getByText('Nothing sent yet.').waitFor({ timeout: 10000 })
  check('the waiting request is withdrawn', db.requests.length === 0 && db.deletes[1].id === 'waiting' && db.deletes[1].guarded)
  check('its original upload and ledger row go too', db.storageRemoves.includes(uploadPath('up-waiting')) && db.refunds.length === 2 && !signedCopyAsked())

  console.log('The admin, on a phone')
  reset('owner', [request('signed', 'completed')])
  const phone = await newPage(390)
  list = await openList(phone)
  await rowOf(list, 'signed.pdf').getByTestId('delete-signed').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await shot(phone, 'phone-list')
  await rowOf(list, 'signed.pdf').getByTestId('delete-signed').click()
  await phone.getByTestId('delete-signed-dialog').waitFor()
  const box = await phone.getByTestId('delete-signed-dialog').locator('.uni-modal-panel').boundingBox()
  check('the warning fits a 390 wide screen', box.x >= 0 && box.x + box.width <= 390 && box.y >= 0 && box.y + box.height <= 900, JSON.stringify(box))
  check('it is above the page bar', await phone.evaluate(() => {
    const b = [...document.querySelectorAll('[data-testid=delete-signed-dialog] button')].find((x) => x.textContent === 'Delete')
    const r = b.getBoundingClientRect()
    return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b
  }))
  await shot(phone, 'phone-dialog')

  console.log('A plain member')
  reset('member', [request('signed', 'completed'), request('waiting', 'pending')])
  const member = await newPage()
  list = await openList(member)
  await rowOf(list, 'waiting.pdf').getByRole('button', { name: 'Withdraw' }).waitFor({ timeout: 10000 })
  // Give the role its answer before saying there is no Delete.
  await member.waitForTimeout(1500)
  check('no Delete on the signed request', (await member.getByTestId('delete-signed').count()) === 0)
  check('its certificate link is still there', (await rowOf(list, 'signed.pdf').getByRole('link', { name: 'Certificate' }).count()) === 1)
  await shot(list, 'member-list')
  // Signed after the list was read: the row still says "waiting" on screen.
  db.requests[1].status = 'completed'
  await rowOf(list, 'waiting.pdf').getByRole('button', { name: 'Withdraw' }).click()
  await rowOf(list, 'waiting.pdf').getByRole('button', { name: 'Withdraw' }).click()
  await member.getByTestId('revoke-refused').waitFor({ timeout: 10000 })
  check('the out of date Withdraw is refused in the app’s words', (await member.getByTestId('revoke-refused').innerText()) === REFUSAL)
  check('the signed request is still there', db.requests.length === 2 && db.storageRemoves.length === 0 && db.refunds.length === 0)
  await rowOf(list, 'waiting.pdf').getByText('Signed', { exact: true }).waitFor({ timeout: 10000 })
  check('the list catches up, still with no Delete', (await member.getByTestId('delete-signed').count()) === 0)
  await shot(list, 'member-refused')
  await member.setViewportSize({ width: 390, height: 900 })
  await shot(list, 'member-refused-phone')

  console.log('The platform says no (42501)')
  reset('admin', [request('signed', 'completed')])
  db.refuseDelete = true
  const demoted = await newPage()
  list = await openList(demoted)
  await rowOf(list, 'signed.pdf').getByTestId('delete-signed').click()
  await demoted.getByTestId('delete-signed-dialog').getByRole('button', { name: 'Delete' }).click()
  await demoted.getByTestId('revoke-refused').waitFor({ timeout: 10000 })
  const page42501 = await demoted.locator('body').innerText()
  check('the app’s sentence is shown', (await demoted.getByTestId('revoke-refused').innerText()) === REFUSAL)
  check('the database’s sentence is not', !page42501.includes('kept with its certificate') && !page42501.includes('delete it early'))
  check('the warning is put away and the request stays', (await demoted.getByTestId('delete-signed-dialog').count()) === 0 && db.requests.length === 1 && db.storageRemoves.length === 0 && db.refunds.length === 0)
  await shot(list, 'refused-42501')

  console.log('No row went, and it cannot be read back')
  reset('admin', [request('signed', 'completed'), request('waiting', 'pending')])
  db.deleteNothing = true
  db.failRead = true
  const unsure = await newPage()
  list = await openList(unsure)
  await rowOf(list, 'waiting.pdf').getByRole('button', { name: 'Withdraw' }).click()
  await rowOf(list, 'waiting.pdf').getByRole('button', { name: 'Withdraw' }).click()
  await rowOf(list, 'waiting.pdf').getByTestId('revoke-refused').waitFor({ timeout: 10000 })
  check('Withdraw says it could not', (await rowOf(list, 'waiting.pdf').getByTestId('revoke-refused').innerText()) === 'Couldn’t withdraw it.')
  check('and nothing of its files is touched', db.deletes.length === 1 && db.storageRemoves.length === 0 && db.refunds.length === 0 && db.requests.length === 2, JSON.stringify([db.storageRemoves, db.refunds]))
  await rowOf(list, 'signed.pdf').getByTestId('delete-signed').click()
  await unsure.getByTestId('delete-signed-dialog').getByRole('button', { name: 'Delete' }).click()
  await rowOf(list, 'signed.pdf').getByTestId('revoke-refused').waitFor({ timeout: 10000 })
  check('Delete says it could not', (await rowOf(list, 'signed.pdf').getByTestId('revoke-refused').innerText()) === 'Couldn’t delete it.')
  check('and nothing of its files is touched either', db.deletes.length === 2 && db.storageRemoves.length === 0 && db.refunds.length === 0 && db.requests.length === 2)
  // The row is still there and readable, and still nothing went.
  db.failRead = false
  await rowOf(list, 'waiting.pdf').getByRole('button', { name: 'Withdraw' }).click()
  await rowOf(list, 'waiting.pdf').getByRole('button', { name: 'Withdraw' }).click()
  await unsure.waitForTimeout(800)
  check('a row that is still there keeps its files', db.deletes.length === 3 && db.storageRemoves.length === 0 && db.refunds.length === 0 && (await rowOf(list, 'waiting.pdf').getByTestId('revoke-refused').innerText()) === 'Couldn’t withdraw it.')

  console.log('A personal request (no company)')
  reset(null, [
    request('mine', 'completed', { org_id: null }),
    request('theirs', 'completed', { org_id: null, created_by_id: '33333333-3333-4333-8333-333333333333' }),
  ])
  const solo = await newPage()
  list = await openList(solo)
  await rowOf(list, 'mine.pdf').getByTestId('delete-signed').waitFor({ timeout: 10000 })
  check('the sender sees Delete on their own', true)
  check('and on nobody else’s', (await rowOf(list, 'theirs.pdf').getByTestId('delete-signed').count()) === 0)
  await shot(list, 'personal-list')
  await rowOf(list, 'mine.pdf').getByTestId('delete-signed').click()
  await solo.getByTestId('delete-signed-dialog').getByRole('button', { name: 'Delete' }).click()
  await rowOf(list, 'mine.pdf').waitFor({ state: 'detached', timeout: 10000 })
  check('and it is deleted', db.requests.length === 1 && db.requests[0].id === 'theirs' && !signedCopyAsked())

  check('no page errors', errors.length === 0, errors.join(' | '))
} catch (err) {
  check('the run finished', false, err.message)
} finally {
  for (const context of browser.contexts()) await context.unrouteAll({ behavior: 'ignoreErrors' })
  await browser.close()
}
process.exit(failures.length ? 1 : 0)
