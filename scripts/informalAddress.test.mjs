// The German and Spanish in this app say du and tú, never Sie and usted, except
// in what a business contact reads: that is always Sie and usted.
//
// Run: node --test scripts/informalAddress.test.mjs

import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

// ── The detector ─────────────────────────────────────────────────────────────
// This app says "du" in German and "tú" in Spanish (James, 2026-12-23). The
// detector finds the formal forms that cannot mean anything else:
//
// - German: a capital Sie/Ihr…/Ihnen inside a sentence (lower case there would
//   be she/they/her/their), one that opens a sentence with a verb a "they"
//   sentence here never uses ("Sie können"), and any Ihr… that opens one. The
//   few real "their" sentences are on the allow list.
// - Spanish: usted, the usted imperatives at the start of a clause ("Elija",
//   "o seleccione"), and their forms with a pronoun ("Guárdelo").
//
// It cannot see a formal "puede", "su" or "le" in Spanish: those also mean
// he/she/it/their, so they still need reading.

const DE_VERBS = 'können|müssen|dürfen|sollten|möchten|wollen|haben|brauchen|sehen|finden|erhalten|bekommen|wählen'
const DE = [
  // Mid-sentence: something other than sentence-ending punctuation before it.
  /(?:(?<![.!?:][*“»’]*)[\p{L}\p{N},;%)*“»’]\s+|[–—]\s+|[(/])[*„«]*(?:Sie|Ihr(?:e[nmrs]?)?|Ihnen)(?!\p{L})/gu,
  new RegExp(`(?<!\\p{L})Sie (?:${DE_VERBS})(?!\\p{L})`, 'gu'),
  /(?<!\p{L})(?:Ihr(?:e[nmrs]?)?|Ihnen)(?!\p{L})/gu,
]

const ES_IMPERATIVES =
  'abra|active|actualice|añada|apunte|arrastre|borre|busque|cambie|cierre|compruebe|comparta|conecte|confirme|consulte|continúe|copie|cree|deje|desactive|descargue|desconfíe|deslice|elija|elimine|envíe|escanee|escriba|espere|exporte|genere|guarde|haga|imprima|inicie|instale|introduzca|lea|lleve|mantenga|marque|mire|muestre|ofrezca|olvide|pegue|permita|pida|ponga|proponga|pruebe|pulse|quite|respete|revise|seleccione|toque|use|utilice|vaya|vea|vuelva|calcule|conserve|dibuje|firme|inserte|piense|suelte|tire|trate'
const ES_WITH_PRONOUN =
  'ábra|actíve|actualíce|añáda|asegúre|bórre|búsque|cámbie|ciérre|compárta|compruébe|conécte|confírme|consérve|consúlte|cópie|dé|déje|desactíve|descárgue|deslíce|deténga|elíja|elimíne|envíe|escanée|escríba|expórte|fíje|guárde|hága|inície|inténte|introdúzca|léa|lléve|márque|manténga|muéstre|pégue|permíta|pída|pónga|pruébe|púlse|quíte|revíse|seleccióne|sincroníce|suélte|tóque|tráte|úse|utilíce|vuélva|arrástre|calcúle|fírme'
const ES = [
  /(?<!\p{L})usted(?:es)?(?!\p{L})/giu,
  // The start of a clause. "que", "para que" or "cuando" before it would make
  // it an ordinary subjunctive, so only these openings count.
  // Alone on its line it is a noun ("## Cierre").
  new RegExp(`(?:^|[.:;!?)] |, |[(¡«"'\`]|\\*\\*|[—–] |^\\s*(?:[-*]|#+|\\d+\\.) |, (?:o|y|e) |(?<=\\p{L}) (?:o|y luego|y después) |(?:así que|pero|luego|después) )(?:no )?(?:${ES_IMPERATIVES})(?![\\p{L}_]|\\s*$)`, 'giu'),
  // Guárdelo, introdúzcala, inténtelo, deténgase…
  new RegExp(`(?<!\\p{L})(?:${ES_WITH_PRONOUN})(?:me|l[aeo]s?|se)(?:l[ao]s?)?(?!\\p{L})`, 'giu'),
]

const RULES = { de: DE, es: ES }

/** The formal address in one string, each with a little of what is around it. */
function formalAddress(text, lang) {
  const found = []
  for (const line of text.split(/\\n|\n/)) {
    for (const rule of RULES[lang]) {
      for (const m of line.matchAll(rule)) {
        found.push(line.slice(Math.max(0, m.index - 20), m.index + m[0].length + 40).trim())
      }
    }
  }
  return found
}

/** A source file without its comment lines, which may well name the old forms. */
const read = (path) => readFileSync(join(ROOT, path), 'utf8').split('\n').filter((l) => !/^\s*(?:\/\/|\/?\*(?!\*))/.test(l)).join('\n')

// The other way round, for what must stay formal or address nobody.
const INFORMAL = {
  de: [/(?<!\p{L})(?:du|dich|dir|dein(?:e[mnrs]?)?|euch|eure?[mnrs]?)(?!\p{L})/giu],
  es: [
    /(?<!\p{L})(?:tú|tus?|te|ti|contigo|tienes|puedes|has|eres|quieres|necesitas|prefieres)(?!\p{L})/giu,
    // tú imperatives that open a clause. "firma" is left out: it is also the noun.
    /(?:^|[.:;!?] |, | y )(?:abre|añade|apunta|comprueba|confirma|descarga|dibuja|elige|escanea|escribe|espera|inserta|introduce|lee|marca|pega|pide|prueba|pulsa|suelta|toca|usa|vuelve)(?!\p{L})/giu,
    /(?<!\p{L})(?:ábre|añáde|bórra|compruéba|cópia|descárga|escanéa|introdúce|inténta|lée)l[aeo]s?(?!\p{L})/giu,
  ],
}
const matches = (text, rules) => rules.flatMap((rule) => [...text.matchAll(rule)].map((m) => m[0]))

// ── What it reads ────────────────────────────────────────────────────────────

/** Every string of a language as [namespace.key, text]. */
const strings = (lang) =>
  readdirSync(join(ROOT, 'src/i18n', lang))
    .filter((f) => f !== 'index.ts')
    .flatMap((f) => {
      const src = read(`src/i18n/${lang}/${f}`)
      const found = [...src.matchAll(/^ {2}'(\w+)': '((?:[^'\\]|\\.)*)',/gm)]
      // A string written another way would go unread, so it is an error.
      assert.equal(found.length, (src.match(/^ {2}\S+:/gm) ?? []).length, `${lang}/${f}: a string was not read`)
      return found.map((m) => [`${f.replace(/\.ts$/, '')}.${m[1]}`, m[2]])
    })

const guide = (lang) => read(`src/knowledge/${lang}.ts`)

// What somebody the user asked to sign reads: the email, the signing page its
// link opens, and the certificate page. They are business contacts, so it is
// Sie and usted (James, 2026-12-24).
const TO_OTHERS = /^(?:send\.(?:mail_|req_|gate_|doc_|signed_(?!out_))|verify\.)/
// The signature box, its tabs, Sign on phone and the phone's own page serve
// both the user and that contact, so these address nobody.
const BOTH_SIDES = /^create\.(?:pad|type|phone|mobile)_/

// Real exceptions, each with the reason. Match on enough of the sentence that
// a new formal one cannot hide behind it.
const ALLOWED = { de: [], es: [] }
const ALLOWED_INFORMAL = {
  de: [],
  es: [
    // "it checks": the badge does, on every page view. Not an instruction.
    'verify.badge_desc_live: Comprueba',
  ],
}

const check = (lang, entries) =>
  entries.flatMap(([where, text]) =>
    formalAddress(text, lang)
      .filter((hit) => !ALLOWED[lang].some((ok) => hit.includes(ok)))
      .map((hit) => `${where}: ${hit}`),
  )
const informalIn = (lang, entries) =>
  entries.flatMap(([where, text]) => matches(text, INFORMAL[lang]).map((hit) => `${where}: ${hit}`))
    .filter((hit) => !ALLOWED_INFORMAL[lang].includes(hit))

const PLANTED = {
  de: ['Wählen Sie eine Datei.', 'Wo Ihr Gerät steht', 'Sie können das ändern.', 'Das gehört Ihnen.', 'Ihre Daten bleiben hier.'],
  es: ['Elija un archivo.', 'Abra la app y seleccione uno.', 'Guárdelo aquí.', 'Lo decide usted.', 'No comparta el enlace.', '## Piense en el nombre', 'Firme con un trazo firme.'],
}
const FINE = {
  de: ['Die Datei ist klein. Sie braucht eine Spalte.', 'Prüfe sie und ihren Namen.', '**Die PIN.** Sie wird nie gesendet.', 'Du bist dran.'],
  es: ['Elige un archivo.', 'Guárdalo aquí y ábrelo luego.', 'para que nadie abra el enlace', 'Su PIN está en su ventana.', 'Escríbela otra vez', 'Firma con un trazo firme.'],
}
const PLANTED_INFORMAL = {
  de: ['Bitte prüfe deine Angaben.', 'Bist du es?'],
  es: ['Comprueba los datos.', 'Aquí va tu firma.', 'Léelo y luego fírmalo.'],
}

for (const lang of ['de', 'es']) {
  const all = strings(lang)

  test(`${lang}: the app's own screens and guides never use the formal address`, () => {
    assert.ok(all.length > 300, 'the strings were read')
    assert.ok(guide(lang).length > 10000, 'the guides were read')
    const own = all.filter(([key]) => !TO_OTHERS.test(key))
    assert.deepEqual(check(lang, [...own, ['guides', guide(lang)]]), [])
  })

  test(`${lang}: what the person asked to sign reads is formal`, () => {
    const theirs = all.filter(([key]) => TO_OTHERS.test(key))
    assert.ok(theirs.length > 80, 'the signer strings were found')
    assert.deepEqual(informalIn(lang, theirs), [])
    // And it does address them: these say Sie / usted outright.
    const formal = theirs.filter(([, text]) => formalAddress(text, lang).length > 0)
    assert.ok(formal.length > 15, `only ${formal.length} formal strings`)
  })

  test(`${lang}: the signature box and the phone page address nobody`, () => {
    const shared = all.filter(([key]) => BOTH_SIDES.test(key))
    assert.ok(shared.length > 40, 'the shared strings were found')
    assert.deepEqual([...check(lang, shared), ...informalIn(lang, shared)], [])
  })

  test(`${lang}: a planted sentence is caught, an ordinary one is not`, () => {
    for (const s of PLANTED[lang]) assert.notDeepEqual(formalAddress(s, lang), [], s)
    for (const s of FINE[lang]) assert.deepEqual(formalAddress(s, lang), [], s)
    for (const s of PLANTED_INFORMAL[lang]) assert.notDeepEqual(matches(s, INFORMAL[lang]), [], s)
  })
}
