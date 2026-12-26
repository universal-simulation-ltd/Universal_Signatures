import { useEffect, useRef, useState } from 'react'
import { useScrollHint, useUniversal } from '@unisim/sdk'
import { useSigStore } from '../../stores/sigStore'
import type { StudioMode } from '../../lib/types'
import type { StoredSignField } from '../../lib/pdf'
import { sha256Bytes, trimToInk } from '../../lib/signature'
import {
  beginSigning,
  certificateLink,
  declineSigning,
  loadSigning,
  requestSigningCode,
  submitSigned,
  verifySigningCode,
} from '../../lib/signRequests'
import SignaturePad from './SignaturePad'
import TypeSignature from './TypeSignature'
import PhoneSignPanel from './PhoneSignPanel'
import { CONTAINER } from '../../lib/layout'
import { useT, type MessageKey } from '../../i18n'
import { btnDangerSm, btnPrimary, btnQuietSm, btnSecondarySm, btnSoft, Key, PenIcon } from '../ui'

const loadPdf = () => import('../../lib/pdf')
const loadPdfjs = () => import('../../lib/pdfjs')
const loadQr = () => import('../../lib/qr')

// Pages rendered for reading. A longer document can still be downloaded whole.
const PAGE_LIMIT = 30
const UUID_RE = /^[0-9a-f-]{36}$/i

type Phase =
  | { kind: 'starting' }
  | { kind: 'failed'; message: MessageKey; retry?: boolean }
  | { kind: 'done-before' }
  | { kind: 'verify'; maskedEmail: string | null }
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'signed'; certId: string | null; completed: boolean }
  | { kind: 'declined' }

interface Doc {
  name: string
  bytes: ArrayBuffer
  fields: StoredSignField[]
  /** Places other signers have still to sign. */
  others: StoredSignField[]
  /** The fingerprint of the copy opened. */
  sha256: string
  pageCount: number
  certId: string | null
  pages: { src: string; width: number; height: number }[]
}

const MODES: { id: StudioMode; label: MessageKey }[] = [
  { id: 'draw', label: 'send.mode_draw' },
  { id: 'type', label: 'send.mode_type' },
  { id: 'phone', label: 'send.mode_phone' },
]

// Where to sign when a request carries no field (one minted by another app):
// bottom right of the last page.
const DEFAULT_FIELD: StoredSignField = { page: -1, xPct: 0.75, yPct: 0.88, widthPct: 25 }

// A key, not text: a bad link fails on the very first render, before the
// reader's language has loaded, so the words are looked up when shown.
// The server's own words are English, so an unknown code gets the general message.
function messageFor(code: string | undefined): MessageKey {
  switch (code) {
    case 'invalid_token': return 'send.req_invalid_token'
    case 'expired': return 'send.req_expired'
    case 'deleted': return 'send.req_deleted'
    case 'completed': return 'send.req_completed'
    case 'already_signed': return 'send.req_already_signed'
    case 'declined': return 'send.req_declined'
    case 'network': return 'send.req_network'
    case 'verification_expired': return 'send.req_verification_expired'
    default: return 'send.req_generic'
  }
}

/**
 * The signer's page for a "Send to be signed" request (`?signdoc=<token>`).
 * No account: the link is the key — plus, if the sender asked, a code emailed
 * to the address they sent it to. The signer reads the document, signs where
 * it's marked (drawn, typed or on their phone), and it goes back signed, with a
 * verification code on it, to the certificate both of them can open.
 */
export default function SignRequestPage({ token }: { token: string }) {
  const t = useT()
  const { supabase } = useUniversal()
  const [phase, setPhase] = useState<Phase>({ kind: 'starting' })
  const [session, setSession] = useState<string | undefined>(undefined)
  const [doc, setDoc] = useState<Doc | null>(null)
  const [attempt, setAttempt] = useState(0)
  // Another signer's copy landed while this one was open: say so on the reload.
  const [movedOn, setMovedOn] = useState(false)

  // 1) What sort of link is this? (Inert on the server.)
  useEffect(() => {
    let cancelled = false
    if (!UUID_RE.test(token)) { setPhase({ kind: 'failed', message: messageFor('invalid_token') }); return }
    setPhase({ kind: 'starting' })
    beginSigning(supabase, token).then((b) => {
      if (cancelled) return
      if (!b.ok) { setPhase({ kind: 'failed', message: messageFor(b.code), retry: b.code === 'network' }); return }
      if (b.declined) { setPhase({ kind: 'failed', message: messageFor('declined') }); return }
      if (b.alreadySigned || b.completed) { setPhase({ kind: 'done-before' }); return }
      if (b.requireVerification) { setPhase({ kind: 'verify', maskedEmail: b.maskedEmail ?? null }); return }
      setPhase({ kind: 'loading' })
    })
    return () => { cancelled = true }
  }, [supabase, token, attempt])

  // 2) Fetch the document (once allowed), read where to sign, render the pages.
  useEffect(() => {
    if (phase.kind !== 'loading') return
    let cancelled = false
    ;(async () => {
      const l = await loadSigning(supabase, token, session)
      if (cancelled) return
      if (!l.ok || !l.signedUrl) {
        if (l.code === 'verification_required' || l.code === 'verification_expired') {
          setSession(undefined)
          setPhase({ kind: 'verify', maskedEmail: null })
          return
        }
        setPhase({ kind: 'failed', message: messageFor(l.code), retry: l.code === 'network' })
        return
      }
      if (l.alreadySigned) { setPhase({ kind: 'done-before' }); return }
      try {
        const res = await fetch(l.signedUrl)
        if (!res.ok) throw new Error(String(res.status))
        const bytes = await res.arrayBuffer()
        const sha256 = await sha256Bytes(bytes.slice(0))
        const [{ readSignFields, splitSignFields }, { renderPages }] = await Promise.all([loadPdf(), loadPdfjs()])
        const { fields, pages: pageCount } = await readSignFields(bytes)
        const { mine, others } = await splitSignFields(fields, token)
        const { pages } = await renderPages(bytes, 760, PAGE_LIMIT)
        if (cancelled) return
        setDoc({ name: l.docName ?? 'document.pdf', bytes, fields: mine.length ? mine : [DEFAULT_FIELD], others, sha256, pageCount, certId: l.certId ?? null, pages })
        setPhase({ kind: 'ready' })
      } catch {
        if (!cancelled) setPhase({ kind: 'failed', message: 'send.req_open_failed', retry: true })
      }
    })()
    return () => { cancelled = true }
  }, [phase.kind, supabase, token, session])

  return (
    // Room under the last button on a phone: the bottom bar and the corner ribbon sit over the page there.
    <div className={`${CONTAINER} pt-6 pb-36 sm:pb-6`}>
      <div className="mx-auto max-w-3xl">
        {phase.kind === 'starting' || phase.kind === 'loading' ? (
          <div className="flex items-center gap-2 rounded-xl border border-line bg-surface p-6 text-sm text-muted">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-orange-500" />
            {phase.kind === 'starting' ? t('send.req_opening_link') : t('send.req_opening_doc')}
          </div>
        ) : phase.kind === 'failed' ? (
          <div role="alert" className="rounded-xl border border-bad-line bg-bad-soft p-6 text-sm text-bad-strong">
            {t(phase.message)}
            {phase.retry && (
              <button type="button" onClick={() => setAttempt((n) => n + 1)} className={`${btnSecondarySm} mt-3`}>
                {t('send.req_try_again')}
              </button>
            )}
          </div>
        ) : phase.kind === 'done-before' ? (
          <div className="rounded-xl border border-good-line bg-good-soft p-6 text-sm text-good-strong">
            {t('send.req_done_before')}
          </div>
        ) : phase.kind === 'verify' ? (
          <VerifyGate
            token={token}
            maskedEmail={phase.maskedEmail}
            onVerified={(s) => { setSession(s); setPhase({ kind: 'loading' }) }}
          />
        ) : phase.kind === 'signed' ? (
          <Signed phase={phase} />
        ) : phase.kind === 'declined' ? (
          <div role="status" className="rounded-xl border border-line bg-surface p-6" data-testid="declined">
            <h1 className="text-lg font-bold text-ink">{t('send.doc_declined_title')}</h1>
            <p className="mt-1 text-sm text-soft">{t('send.doc_declined_body')}</p>
          </div>
        ) : doc ? (
          <>
          {movedOn && <p role="status" className="mb-4 rounded-xl border border-warn-line bg-warn-soft p-4 text-sm text-warn-strong">{t('send.req_moved_on')}</p>}
          <SignDocument
            key={doc.sha256}
            doc={doc}
            onSigned={async (bytes, pages) => {
              const r = await submitSigned(supabase, token, bytes, pages, session, doc.sha256)
              if (!r.ok && r.code === 'stale_version') {
                setMovedOn(true)
                setPhase({ kind: 'loading' })
                return null
              }
              // Ended while this copy was open: there is nothing left to sign.
              if (!r.ok && r.code === 'declined') { setPhase({ kind: 'failed', message: messageFor('declined') }); return null }
              if (!r.ok) return t(messageFor(r.code))
              setMovedOn(false)
              setPhase({ kind: 'signed', certId: r.cert_id ?? doc.certId, completed: !!r.completed })
              // The signer keeps exactly what was sent back.
              download(bytes, doc.name.replace(/\.pdf$/i, '') + '-signed.pdf')
              return null
            }}
            onDecline={async () => {
              const r = await declineSigning(supabase, token, session)
              if (r.ok) { setPhase({ kind: 'declined' }); return true }
              if (r.code === 'verification_required' || r.code === 'verification_expired') {
                setSession(undefined)
                setPhase({ kind: 'verify', maskedEmail: null })
                return true
              }
              // Already over (signed by all, declined, withdrawn, expired): say which.
              if (messageFor(r.code) !== 'send.req_generic' && r.code !== 'network') { setPhase({ kind: 'failed', message: messageFor(r.code) }); return true }
              return false
            }}
          />
          </>
        ) : null}
      </div>
    </div>
  )
}

function download(bytes: Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ── Confirm the address first (when the sender asked) ───────────────────────
function VerifyGate({ token, maskedEmail, onVerified }: { token: string; maskedEmail: string | null; onVerified: (session: string) => void }) {
  const t = useT()
  const { supabase } = useUniversal()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function sendCode() {
    if (busy || !email.trim()) return
    setBusy(true); setError(null)
    const r = await requestSigningCode(supabase, token, email.trim())
    setBusy(false)
    if (!r.ok) {
      setError(r.code === 'email_mismatch'
        ? t('send.gate_err_mismatch')
        : r.code === 'too_soon'
          ? t.plural('send.gate_err_too_soon', r.retryAfter ?? 60)
          : r.code === 'too_many_sends'
            ? t('send.gate_err_too_many_sends')
            : t('send.gate_err_send'))
      return
    }
    setSentTo(r.maskedEmail ?? email.trim())
  }

  async function checkCode() {
    if (busy || code.replace(/\D/g, '').length < 6) return
    setBusy(true); setError(null)
    const r = await verifySigningCode(supabase, token, code.replace(/\D/g, ''))
    setBusy(false)
    if (!r.ok || !r.session) {
      setError(r.code === 'bad_credentials'
        ? (r.triesLeft ? t.plural('send.gate_err_tries_left', r.triesLeft) : t('send.gate_err_no_match'))
        : r.code === 'code_expired'
          ? t('send.gate_err_code_expired')
          : r.code === 'too_many_attempts'
            ? t('send.gate_err_too_many_attempts')
            : t('send.gate_err_check'))
      return
    }
    onVerified(r.session)
  }

  return (
    <div className="rounded-xl border border-line bg-surface p-6" data-testid="verify-gate">
      <h1 className="text-lg font-bold text-ink">{t('send.gate_title')}</h1>
      <p className="mt-1 text-sm text-soft">
        {maskedEmail
          ? t.rich('send.gate_intro_masked', { email: <span className="font-mono">{maskedEmail}</span> })
          : t('send.gate_intro')}
      </p>
      {!sentTo ? (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="gate-email" className="sr-only">{t('send.gate_email_label')}</label>
          <input
            id="gate-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void sendCode() }}
            placeholder={t('send.gate_email_placeholder')}
            className="min-w-0 flex-1 rounded-md border border-line-strong px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-accent-ring"
          />
          <button type="button" onClick={sendCode} disabled={busy || !email.trim()} className={btnPrimary}>
            {busy ? t('send.gate_sending') : t('send.gate_send_code')}
          </button>
        </div>
      ) : (
        <div className="mt-4">
          <p className="text-sm text-ink-2">{t.rich('send.gate_code_sent', { email: <span className="font-mono">{sentTo}</span> })}</p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="gate-code" className="sr-only">{t('send.gate_code_label')}</label>
            <input
              id="gate-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              onKeyDown={(e) => { if (e.key === 'Enter') void checkCode() }}
              placeholder="123456"
              className="w-40 rounded-md border border-line-strong px-3 py-2 text-sm tracking-widest outline-none focus:border-orange-500 focus:ring-2 focus:ring-accent-ring"
            />
            <button type="button" onClick={checkCode} disabled={busy || code.length < 6} className={btnPrimary}>
              {busy ? t('send.gate_checking') : t('send.gate_open')}
            </button>
          </div>
          <button type="button" onClick={() => { setSentTo(null); setCode('') }} className="mt-2 text-xs font-medium text-muted hover:text-accent">
            {t('send.gate_send_another')}
          </button>
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-bad">{error}</p>}
    </div>
  )
}

// ── Read and sign ───────────────────────────────────────────────────────────
function SignDocument({ doc, onSigned, onDecline }: {
  doc: Doc
  onSigned: (bytes: Uint8Array, pages: number[]) => Promise<string | null>
  /** False when it couldn't be sent. */
  onDecline: () => Promise<boolean>
}) {
  // The tab row scrolls when a language's words are wider than the phone.
  const tabsHint = useScrollHint<HTMLDivElement>()
  const t = useT()
  const mode = useSigStore((s) => s.mode)
  const setMode = useSigStore((s) => s.setMode)
  const sig = useSigStore((s) => s.baseImage())
  const [trimmed, setTrimmed] = useState<{ src: string; png: string } | null>(null)
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fieldRefs = useRef<(HTMLElement | null)[]>([])

  const stamp = sig && trimmed?.src === sig ? trimmed.png : null
  useEffect(() => {
    if (!sig) return
    let cancelled = false
    trimToInk(sig).then((png) => { if (!cancelled) setTrimmed({ src: sig, png }) }).catch(() => { if (!cancelled) setTrimmed({ src: sig, png: sig }) })
    return () => { cancelled = true }
  }, [sig])

  // Every marked place, on its real page. With more than one, each must be
  // tapped to put the signature there before it can be sent (2026-10-12) — a
  // place on a page not rendered for reading (past PAGE_LIMIT) can't be
  // tapped, so it counts as seen; the note under the pages names its page.
  const spots = doc.fields.map((f) => ({ ...f, pageIndex: f.page < 0 ? doc.pageCount - 1 : Math.min(f.page, doc.pageCount - 1) }))
  const many = spots.length > 1
  const [placed, setPlaced] = useState<boolean[]>(() => spots.map(() => false))
  const isDone = (i: number) => !many || placed[i] || spots[i].pageIndex >= doc.pages.length
  const doneCount = spots.filter((_, i) => isDone(i)).length
  const allDone = doneCount === spots.length
  const hiddenPages = [...new Set(spots.filter((sp) => sp.pageIndex >= doc.pages.length).map((sp) => sp.pageIndex + 1))]
  const firstPage = spots[0].pageIndex
  const scrollTo = (i: number) => fieldRefs.current[i]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  const nextOpen = spots.findIndex((_, i) => !isDone(i))

  async function sign() {
    if (!sig || !agree || !allDone || busy) return
    setBusy(true); setError(null)
    try {
      const { signPdf } = await loadPdf()
      const qrPng = doc.certId ? await (await loadQr()).makeQrPng(certificateLink(doc.certId)) : undefined
      const bytes = await signPdf(doc.bytes, stamp ?? await trimToInk(sig), {
        pageIndex: spots[0].pageIndex,
        anchor: 'bottom-right',
        widthPct: spots[0].widthPct,
        placements: spots.map((sp) => ({ pageIndex: sp.pageIndex, pos: { xPct: sp.xPct, yPct: sp.yPct }, widthPct: sp.widthPct })),
        qrPng,
        keepFields: doc.others,
      })
      const problem = await onSigned(bytes, spots.map((sp) => sp.pageIndex))
      if (problem) setError(problem)
    } catch {
      setError(t('send.doc_err_sign'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-line bg-surface p-5">
        <h1 className="text-lg font-bold text-ink">{t('send.doc_title', { name: doc.name })}</h1>
        <p className="mt-1 text-sm text-soft">
          {t.rich('send.doc_intro', {
            link: (
              <button type="button" onClick={() => scrollTo(0)} className="font-semibold text-accent hover:underline">
                {t('send.doc_intro_link', { page: firstPage + 1 })}
              </button>
            ),
          })}
        </p>
        {many && <p className="mt-1 text-sm text-soft">{t('send.doc_fields_many', { n: spots.length })}</p>}
        <button
          type="button"
          onClick={() => download(new Uint8Array(doc.bytes), doc.name)}
          className="mt-2 text-xs font-medium text-muted hover:text-accent"
        >
          {t('send.doc_download')}
        </button>
      </div>

      <div className="space-y-4" aria-label={t('send.doc_aria')}>
        {doc.pages.map((p, i) => (
          <div key={i} className="paper relative mx-auto overflow-hidden rounded-lg bg-surface shadow ring-1 ring-line" style={{ maxWidth: p.width }}>
            <img src={p.src} alt={t('send.doc_page_alt', { n: i + 1, total: doc.pageCount })} className="block w-full" draggable={false} />
            {spots.map((sp, j) => {
              if (sp.pageIndex !== i) return null
              const shown = isDone(j) && stamp
              const style = {
                left: `${sp.xPct * 100}%`,
                top: `${sp.yPct * 100}%`,
                width: `${sp.widthPct}%`,
                aspectRatio: '3',
                transform: 'translate(-50%, -50%)',
              }
              const face = shown ? (
                <img src={stamp} alt={t('send.doc_stamp_alt')} className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="text-[11px] font-bold text-accent-strong">{many && stamp ? t('send.doc_tap_to_sign') : t('send.sign_here')}</span>
              )
              const box = `absolute flex items-center justify-center rounded-md border-2 border-dashed ${isDone(j) && many ? 'border-emerald-500 bg-good-soft/50' : 'border-orange-500 bg-accent-soft/60'}`
              return many ? (
                <button
                  key={j}
                  type="button"
                  ref={(el) => { fieldRefs.current[j] = el }}
                  data-testid="sign-field"
                  disabled={!stamp}
                  onClick={() => setPlaced((p) => p.map((v, k) => (k === j ? true : v)))}
                  aria-label={t('send.doc_field_aria', { n: j + 1, total: spots.length })}
                  aria-pressed={isDone(j)}
                  className={`${box} ${stamp ? 'cursor-pointer hover:bg-orange-200/60' : 'cursor-default'}`}
                  style={style}
                >
                  {face}
                </button>
              ) : (
                <div key={j} ref={(el) => { fieldRefs.current[j] = el }} data-testid="sign-field" className={box} style={style}>
                  {face}
                </div>
              )
            })}
          </div>
        ))}
        {doc.pageCount > doc.pages.length && (
          <p className="text-center text-xs text-muted">
            {t('send.doc_showing_first', { shown: doc.pages.length, total: doc.pageCount })}
          </p>
        )}
        {hiddenPages.map((pg) => (
          <p key={pg} className="text-center text-xs text-muted">{t('send.doc_field_page', { page: pg })}</p>
        ))}
      </div>

      <div className="rounded-xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">{t('send.doc_your_signature')}</h2>
          <div ref={tabsHint.ref} style={tabsHint.style} className="u-tabs inline-flex max-w-full">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                aria-pressed={mode === m.id}
                className="u-tab"
              >
                {t(m.label)}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4">
          {mode === 'type' ? <TypeSignature /> : mode === 'phone' ? <PhoneSignPanel /> : <SignaturePad />}
        </div>

        <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-surface-2/60 p-3">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-orange-600" />
          <span className="text-xs text-ink-2">
            {t('send.doc_agree')}
          </span>
        </label>

        {error && <p role="alert" className="mt-3 text-sm text-bad">{error}</p>}

        {many && stamp && nextOpen >= 0 && (
          <button
            type="button"
            onClick={() => scrollTo(nextOpen)}
            className={`${btnSoft} mt-3 w-full`}
          >
            {t('send.doc_next_field', { done: doneCount, total: spots.length })}
          </button>
        )}

        <button
          type="button"
          onClick={sign}
          disabled={!sig || !agree || !allDone || busy}
          className={`${btnPrimary} mt-3 w-full justify-start`}
        >
          <Key><PenIcon /></Key>
          {busy ? t('send.doc_btn_signing') : !sig ? t('send.doc_btn_add_first') : !allDone ? t('send.doc_btn_fill_all', { done: doneCount, total: spots.length }) : !agree ? t('send.doc_btn_tick') : t('send.doc_btn_sign')}
        </button>
        <p className="mt-2 text-[11px] text-muted">
          {t('send.doc_privacy')}
        </p>
        <Decline busy={busy} onDecline={onDecline} />
      </div>
    </div>
  )
}

// ── Decline to sign ─────────────────────────────────────────────────────────
// Asked twice: it ends the request for everybody and can't be undone.
function Decline({ busy, onDecline }: { busy: boolean; onDecline: () => Promise<boolean> }) {
  const t = useT()
  const [asking, setAsking] = useState(false)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!asking) {
    return (
      <button type="button" disabled={busy} onClick={() => setAsking(true)} className={`${btnQuietSm} mt-3`} data-testid="decline">
        {t('send.doc_decline')}
      </button>
    )
  }
  return (
    <div className="mt-3 rounded-lg border border-line bg-surface-2 p-3" data-testid="decline-confirm" data-reveal-on-open>
      <p className="text-sm text-ink-2">{t('send.doc_decline_confirm')}</p>
      <div className="mt-2 flex flex-wrap justify-end gap-2 sm:justify-start">
        <button
          type="button"
          disabled={sending || busy}
          onClick={async () => {
            setSending(true); setFailed(false)
            if (!(await onDecline())) { setSending(false); setFailed(true) }
          }}
          className={btnDangerSm}
        >
          {sending ? t('send.doc_declining') : t('send.doc_decline')}
        </button>
        <button type="button" disabled={sending} onClick={() => { setAsking(false); setFailed(false) }} className={btnQuietSm}>
          {t('send.doc_decline_back')}
        </button>
      </div>
      {failed && <p role="alert" className="mt-2 text-sm text-bad">{t('send.doc_err_decline')}</p>}
    </div>
  )
}

function Signed({ phase }: { phase: { certId: string | null; completed: boolean } }) {
  const t = useT()
  return (
    <div className="rounded-xl border border-good-line bg-good-soft p-6" data-testid="signed">
      <h1 className="text-lg font-bold text-good-strong">{t('send.signed_title')}</h1>
      <p className="mt-1 text-sm text-good-strong">
        {phase.completed
          ? t('send.signed_completed')
          : t('send.signed_partial')}
      </p>
      {phase.certId && (
        <a href={certificateLink(phase.certId)} className={`${btnPrimary} mt-3`}>
          {t('send.signed_open_cert')}
        </a>
      )}
    </div>
  )
}
