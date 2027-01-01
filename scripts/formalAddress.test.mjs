// The German and Spanish in this app say Sie and usted, never du and tú, like
// the rest of the suite (owner's decision, 2027-01-01; before that this app
// said du and tú to its own user and this test enforced the opposite).
//
// Run: node --test scripts/formalAddress.test.mjs

import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

// ── The detector: the informal address ───────────────────────────────────────
// - German: du, dich, dir, dein…, euch, euer…; the du forms of the common
//   verbs ("kannst", "hast"); and a du imperative that opens a clause
//   ("Wähle eine Datei"), which the Sie form never is ("Wählen Sie").
// - Spanish: tú, tu, tus, te, ti, contigo; the tú forms of the common verbs
//   ("puedes", "tienes"); a tú imperative that opens a clause ("Elige un
//   archivo"); and one with a pronoun on it ("Guárdalo").
//
// ⚠️ A Spanish tú imperative is spelt like "he, she or it does" ("Elige" is
// also "it chooses"), so a sentence that opens with such a verb is reworded
// ("Se elige…", "La aplicación crea…") or goes on the allow list with its
// reason. "firma" is left out: it is also the noun.

const DE_IMPERATIVES =
  'Behandle|Benenne|Bestätige|Bewahre|Bitte jemand|Blättere|Denk|Entferne|Erstelle|Füge|Gib|Halte|Hole|Kläre|Klicke|Kopiere|Lade|Lass|Lege|Markiere|Melde|Nutze|Öffne|Prüfe|Richte|Scanne|Sende|Speichere|Teile|Tippe|Unterschreibe|Verschiebe|Versuche|Verwende|Wähle|Zeichne|Ziehe'
const INFORMAL = {
  de: [
    /(?<!\p{L})(?:du|dich|dir|dein(?:e[mnrs]?)?|euch|eure?[mnrs]?)(?!\p{L})/giu,
    /(?<!\p{L})(?:kannst|hast|bist|möchtest|brauchst|willst|musst|sollst|darfst|erhältst|bekommst|findest|siehst)(?!\p{L})/giu,
    // Case matters here: a sentence opens with a capital. Not before "Sie".
    new RegExp(`(?:^|[.:;!?] |^\\s*(?:[-*]|#+|\\d+\\.) |\\*\\*)(?:${DE_IMPERATIVES})(?!\\p{L})(?! Sie)`, 'gu'),
  ],
  es: [
    /(?<!\p{L})(?:tú|tus?|te|ti|contigo|tienes|puedes|has|eres|quieres|necesitas|prefieres|podrás|obtendrás|obtienes|decides|piensas)(?!\p{L})/giu,
    // tú imperatives that open a clause.
    /(?:^|[.:;!?] |, |^\s*(?:[-*]|#+|\d+\.) |\*\*|[¡«])(?:abre|añade|apunta|cambia|comprueba|configura|confirma|conserva|consulta|copia|crea|da|deja|descarga|desliza|dibuja|elige|envía|escanea|escribe|espera|guarda|haz|inicia|inserta|introduce|lee|marca|pega|pide|piensa|prueba|pulsa|quita|selecciona|suelta|toca|trata|usa|vuelve)(?!\p{L})/giu,
    /(?<!\p{L})(?:ábre|añáde|arrástra|bórra|compruéba|cópia|descárga|envía|escanéa|guárda|introdúce|inténta|lée|quíta|suélta|tóca)l[aeo]s?(?!\p{L})/giu,
  ],
}

// ── And the formal one, to show the text does address its reader ─────────────
const FORMAL = {
  de: [/(?<!\p{L})(?:Sie|Ihr(?:e[nmrs]?)?|Ihnen)(?!\p{L})/gu],
  es: [
    /(?<!\p{L})(?:usted|su|sus|le)(?!\p{L})/giu,
    /(?:^|[.:;!?] |, )(?:abra|añada|cree|dibuje|elija|envíe|firme|guarde|haga|inicie|introduzca|pida|quite|seleccione|suelte|use|vuelva)(?!\p{L})/giu,
  ],
}

const hits = (text, rules) =>
  text.split(/\\n|\n/).flatMap((line) => rules.flatMap((rule) => [...line.matchAll(rule)].map((m) =>
    line.slice(Math.max(0, m.index - 20), m.index + m[0].length + 30).trim())))

/** A source file without its comment lines, which may well name the old forms. */
const read = (path) => readFileSync(join(ROOT, path), 'utf8').split('\n').filter((l) => !/^\s*(?:\/\/|\/?\*(?!\*))/.test(l)).join('\n')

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

// Real exceptions, each with the reason, as "<where>: <enough of the sentence
// that a new informal one cannot hide behind it>".
const ALLOWED = {
  de: [],
  es: [
    // "it checks": the badge does, on every page view. Not an instruction.
    'verify.badge_desc_live: Comprueba',
    // The noun: "signed copy".
    'verify.hash_note_signed: copia firmada',
  ],
}

const informalIn = (lang, entries) =>
  entries.flatMap(([where, text]) => hits(text, INFORMAL[lang]).map((hit) => `${where}: ${hit}`))
    .filter((hit) => !ALLOWED[lang].some((ok) => hit.startsWith(ok.split(': ')[0]) && hit.includes(ok.split(': ')[1])))

const PLANTED = {
  de: ['Bitte prüfe deine Angaben.', 'Bist du es?', 'Wähle eine Datei.', 'Das kannst du ändern.', '- Öffne die Datei.', 'Das gehört dir.', 'Ihr bekommt beide eins, also euch.'],
  es: ['Comprueba los datos.', 'Aquí va tu firma.', 'Léelo y luego guárdalo.', 'Elige un archivo.', 'Siempre puedes borrarla.', '- Usa el control de tamaño.', 'Lo decides tú.'],
}
const FINE = {
  de: ['Wählen Sie eine Datei.', 'Wo Ihr Gerät steht', 'Sie können das ändern.', 'Das gehört Ihnen.', 'Die Datei ist klein. Sie braucht eine Spalte.', 'Bitte versuchen Sie es erneut.', 'Zeichnen', 'Teile der Seite bleiben sichtbar.'.replace('Teile', 'Einige Teile')],
  es: ['Elija un archivo.', 'Abra la app y seleccione uno.', 'Guárdelo aquí.', 'Lo decide usted.', 'para que nadie abra el enlace', 'Su PIN está en su ventana.', 'Firme con un trazo firme.', 'La aplicación crea una copia.'],
}

for (const lang of ['de', 'es']) {
  const all = strings(lang)

  test(`${lang}: nothing in the app or its guides uses the informal address`, () => {
    assert.ok(all.length > 300, 'the strings were read')
    assert.ok(guide(lang).length > 10000, 'the guides were read')
    assert.deepEqual(informalIn(lang, [...all, ['guides', guide(lang)]]), [])
  })

  test(`${lang}: the app does address its reader, formally`, () => {
    const formal = all.filter(([, text]) => hits(text, FORMAL[lang]).length > 0)
    assert.ok(formal.length > 80, `only ${formal.length} formal strings`)
    assert.ok(hits(guide(lang), FORMAL[lang]).length > 60, 'the guides say Sie / usted')
  })

  test(`${lang}: a planted informal sentence is caught, a formal or ordinary one is not`, () => {
    for (const s of PLANTED[lang]) assert.notDeepEqual(hits(s, INFORMAL[lang]), [], s)
    for (const s of FINE[lang]) assert.deepEqual(hits(s, INFORMAL[lang]), [], s)
  })
}
