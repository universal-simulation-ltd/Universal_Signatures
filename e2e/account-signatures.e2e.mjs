// Two accounts in one browser: each one's saved signatures are its own, and are
// there again when it comes back. See src/lib/deviceOwner.ts.
//
//   npm run build && npx vite preview --port 5186 --strictPort
//   npm run test:accounts             # in another terminal
//
// The accounts are made up and every address but this machine is refused. A
// switch is what the SDK's is: the other session in storage, and a reload.
//
// What is pinned: one saved signed out shows for everybody; another account's
// is not listed, not loaded by itself, and not pushed out by the cap of six;
// it comes back with its account; after a sign-out it does not stay in use.

import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:5186/signatures/'

// This app has no Playwright of its own; borrow a sibling's (as test:modal does).
async function loadPlaywright() {
  for (const app of ['../../Universal_Beam', '../../Universal_Video', '../../Universal_PDF', '..']) {
    try {
      const mod = (await import(pathToFileURL(join(HERE, `${app}/node_modules/playwright/index.js`)).href)).default
      await (await mod.chromium.launch()).close()
      return mod
    } catch {
      /* next */
    }
  }
  console.error('No usable Playwright found. Install it in a sibling Universal app (e.g. Universal_Beam).')
  process.exit(2)
}

const failures = []
function check(label, got, want) {
  const pass = JSON.stringify(got) === JSON.stringify(want)
  console.log(`  ${pass ? '✓' : '✗'} ${label}${pass ? '' : `: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`}`)
  if (!pass) failures.push(label)
}

const session = (n) => {
  const exp = Math.floor(Date.now() / 1000) + 36000
  const part = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const user = {
    id: `${n}0000000-0000-4000-8000-000000000001`, aud: 'authenticated', role: 'authenticated',
    email: `person${n}@example.com`, app_metadata: {}, user_metadata: {}, identities: [], created_at: '2026-01-01T00:00:00Z',
  }
  return {
    access_token: `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub: user.id, role: 'authenticated', aal: 'aal1', exp })}.c2ln`,
    refresh_token: `r${n}`, token_type: 'bearer', expires_in: 36000, expires_at: exp, user,
  }
}
const A = session(1)
const B = session(2)

const { chromium } = await loadPlaywright()
const browser = await chromium.launch()
const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } })
await context.route((u) => !['localhost', '127.0.0.1'].includes(u.hostname) && /^https?:$/.test(u.protocol), (route) => {
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }
  const url = route.request().url()
  if (/\/auth\/v1\/logout/.test(url)) return route.fulfill({ status: 204, headers })
  if (/supabase\.co|gotrue\.test/.test(url)) return route.fulfill({ status: 200, headers, contentType: 'application/json', body: /\/rpc\//.test(url) ? 'null' : '[]' })
  return route.abort()
})
const page = await context.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))

const openPanel = async () => {
  await page.getByRole('button', { name: 'Save your signature' }).click()
  await page.getByTestId('signature-file').waitFor()
  await page.waitForTimeout(400)
}
const become = async (s) => {
  await page.evaluate((v) => { if (v) localStorage.setItem('universal-suite-auth', v); else localStorage.removeItem('universal-suite-auth') }, s && JSON.stringify(s))
  page.once('dialog', (d) => void d.accept())
  await page.reload({ waitUntil: 'load' })
  await openPanel()
}
const draw = async (n) => {
  const pad = page.locator('canvas[aria-label^="Signature pad"]').first()
  await page.evaluate(() => window.scrollTo(0, 0)) // else the nav bar can sit over it
  const box = await pad.boundingBox()
  await page.mouse.move(box.x + 40, box.y + 30 + n * 6)
  await page.mouse.down()
  await page.mouse.move(box.x + 160 + n * 9, box.y + 70, { steps: 6 })
  await page.mouse.up()
  await page.waitForTimeout(250)
}
const save = async (name, n) => {
  const clear = page.getByRole('button', { name: /^Clear$/ })
  if (await clear.count()) await clear.first().click().catch(() => {})
  await draw(n)
  await page.getByPlaceholder('Name this signature (optional)').fill(name)
  await page.getByRole('button', { name: 'Save to this device' }).click()
  await page.waitForTimeout(200)
}
const names = () => page.locator('ul li button[title="Rename"]').allInnerTexts()
const inUse = async () => {
  const row = page.locator('ul li', { hasText: 'In use' })
  return (await row.count()) ? (await row.first().locator('button[title]').innerText()) : null
}

console.log('\nSigned out')
await page.goto(BASE, { waitUntil: 'load' })
await openPanel()
await save('Shared', 1)
check('saved', await names(), ['Shared'])

console.log('\nThe first account')
await become(A)
check('sees the one saved signed out', [await names(), await inUse()], [['Shared'], 'Shared'])
await save('First', 2)
check('and its own, newest first', await names(), ['First', 'Shared'])

console.log('\nThe second account')
await become(B)
check('does not see it, and it is not loaded by itself', [await names(), await inUse()], [['Shared'], 'Shared'])
for (let i = 0; i < 7; i++) await save(`Second ${i}`, 3 + i)
check('keeps six of its own beside the shared one', (await names()).length, 7)

console.log('\nThe first again')
await become(A)
check('its own is still there, and the one in use', [await names(), await inUse()], [['First', 'Shared'], 'First'])

console.log('\nSigning out, with no reload')
// As it reaches this tab from another one, over the sign-in client's channel.
await page.evaluate(() => {
  localStorage.removeItem('universal-suite-auth')
  new BroadcastChannel('universal-suite-auth').postMessage({ event: 'SIGNED_OUT', session: null })
})
await page.waitForTimeout(800)
check('the list is the signed-out one, and the first account’s is no longer in use', [await names(), await inUse()], [['Shared'], null])

check('no errors on the page', errors, [])
if (process.env.E2E_SHOTS) await page.screenshot({ path: join(process.env.E2E_SHOTS, 'signatures-signed-out.png') })
await browser.close()
console.log(failures.length ? `\n${failures.length} failed` : '\nall passed')
process.exit(failures.length ? 1 : 0)
