// The pages fit a phone in every language: nothing runs off the side.
//
// On 2026-12-24 the main page was up to 118px too wide at 360px in every
// language but English: a tab row that would not shrink stretched its whole
// column. The rows scroll now, with a fade where there is more.
//
//   npm run build && npx vite preview --port 5186 --strictPort
//   npm run test:phone-width

import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:5186/signatures/'

// Sibling repos that carry a Playwright install — this app has none of its own.
// Launch a probe rather than trusting the first import that resolves: an
// install with no downloaded browser imports fine and fails at launch.
const PLAYWRIGHT_CANDIDATES = [
  '../../Universal_Video/node_modules/playwright/index.js',
  '../../Universal_Exports/node_modules/playwright/index.js',
  '../../Universal_PDF/node_modules/playwright/index.js',
  '../node_modules/playwright/index.js',
]

async function loadPlaywright() {
  const problems = []
  for (const rel of PLAYWRIGHT_CANDIDATES) {
    let mod
    try {
      mod = (await import(pathToFileURL(join(HERE, rel)).href)).default
    } catch {
      continue
    }
    try {
      const probe = await mod.chromium.launch()
      await probe.close()
      return mod
    } catch (err) {
      problems.push(`  ${rel}\n    ${String(err).split('\n')[0]}`)
    }
  }
  console.error(
    'No usable Playwright found. Candidates that imported but could not launch:\n' +
      (problems.join('\n') || '  (none imported at all)') +
      '\n\nInstall it in a sibling Universal app, or run:\n' +
      '  npm i -D playwright && npx playwright install chromium',
  )
  process.exit(2)
}

const { chromium } = await loadPlaywright()
const browser = await chromium.launch()
const failures = []
const LANGUAGES = ['en-GB', 'de-DE', 'es-ES', 'fr-FR', 'it-IT', 'pt-BR', 'pt-PT', 'tr-TR']
const PAGES = [
  { name: 'main', query: '', ready: 'canvas.sig-pad' },
  { name: 'phone', query: '?sign=00000000-0000-4000-8000-000000000000', ready: 'main canvas' },
]

for (const locale of LANGUAGES) {
  for (const { name, query, ready } of PAGES) {
    const context = await browser.newContext({ locale, viewport: { width: 360, height: 780 } })
    const page = await context.newPage()
    page.on('pageerror', (e) => failures.push(`${locale} ${name}: page error: ${e.message}`))
    await page.goto(BASE + query)
    await page.locator(ready).first().waitFor()
    await page.evaluate(() => document.fonts.ready)
    const seen = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      cut: [...document.querySelectorAll('main button')]
        .filter((b) => b.offsetWidth && b.scrollWidth > b.clientWidth + 1)
        .map((b) => b.textContent.trim()),
    }))
    const ok = seen.wide <= 0 && seen.cut.length === 0
    if (!ok) failures.push(`${locale} ${name}: ${seen.wide}px too wide, cut off: ${seen.cut.join(', ') || 'none'}`)
    console.log(`${ok ? '✓' : '✗'} ${locale} ${name} (${seen.lang})`)
    await context.close()
  }
}

// A bad signing link fails on the very first render, before the language has
// loaded: the message used to be fixed in English there and then.
const said = new Map()
for (const locale of LANGUAGES) {
  const context = await browser.newContext({ locale, viewport: { width: 360, height: 780 } })
  const page = await context.newPage()
  await page.goto(BASE + '?signdoc=not-a-link')
  await page.locator('[role="alert"]').waitFor()
  await page.waitForTimeout(500)
  const text = (await page.locator('[role="alert"]').innerText()).trim()
  if (said.has(text)) failures.push(`${locale} bad link: same words as ${said.get(text)}: ${text}`)
  else console.log(`✓ ${locale} bad link: ${text}`)
  said.set(text, locale)
  await context.close()
}

await browser.close()
if (failures.length) {
  console.error('\n' + failures.join('\n'))
  process.exit(1)
}
console.log('\nEvery page fits, and a bad link speaks the reader’s language.')
