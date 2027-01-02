import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { RadioGroup, SignInDialog, useLeaveWarning, useOrg, useOrgRole, useSignRequests, useUniversal, useUser, type SignRequest } from '@unisim/sdk'
import ErrorBoundary from '../ErrorBoundary'
import type { Anchor, PlacePoint } from '../../lib/pdf'
import {
  certificateLink,
  createSignatureRequest,
  emailSignRequest,
  remindSigner,
  revokeSignatureRequest,
  sentParties,
  signerLink,
  type SentParty,
  type SignField,
} from '../../lib/signRequests'
import { intlLocale, useT, type MessageKey } from '../../i18n'
import { btnDanger, btnDangerSm, btnPrimary, btnQuiet, btnQuietSm, btnSecondarySm, Key, SendIcon } from '../ui'

const PositionPicker = lazy(() => import('./PositionPicker'))
const loadPdf = () => import('../../lib/pdf')

// Only its origin is used, by the in-app sign-in's "manage your account" link.
// Sign-in itself happens in <SignInDialog /> right here: linking to the hub's
// /login navigated away from the signature (and PDF) being worked on, and the
// hub then sent a newcomer on to the Assess portal, not back here.
const SIGNUP_URL = 'https://app.unisim.co.uk/login'
const HUB_URL = 'https://app.unisim.co.uk/'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const ANCHORS: { id: Anchor; label: MessageKey }[] = [
  { id: 'top-left', label: 'send.anchor_top_left' }, { id: 'top-center', label: 'send.anchor_top_center' }, { id: 'top-right', label: 'send.anchor_top_right' },
  { id: 'mid-left', label: 'send.anchor_mid_left' }, { id: 'mid-center', label: 'send.anchor_mid_center' }, { id: 'mid-right', label: 'send.anchor_mid_right' },
  { id: 'bottom-left', label: 'send.anchor_bottom_left' }, { id: 'bottom-center', label: 'send.anchor_bottom_center' }, { id: 'bottom-right', label: 'send.anchor_bottom_right' },
]

// One place to sign, as the sender sets it up.
interface Spot { page: number; widthPct: number; anchor: Anchor; pos: PlacePoint | null; signer: number }
const FIRST_SPOT: Spot = { page: -1, widthPct: 25, anchor: 'bottom-right', pos: null, signer: 0 }
// Matches MAX_SIGN_FIELDS in lib/pdf.ts (not imported: that module loads on demand).
const MAX_SPOTS = 10
const MAX_SIGNERS = 5

// A new place starts in the first corner nothing else on that page is in.
const CORNERS: Anchor[] = ['bottom-right', 'bottom-left', 'bottom-center', 'mid-right', 'mid-left', 'mid-center', 'top-right', 'top-left', 'top-center']
const freeAnchor = (spots: Spot[], page: number): Anchor =>
  CORNERS.find((a) => !spots.some((s) => s.page === page && !s.pos && s.anchor === a)) ?? 'bottom-right'

interface SentResult { to: string; link: string; emailed: 'sent' | 'draft' | 'failed' | 'link'; note?: string }

// The 9-grid as a centre point, for a box `widthPct` wide and about a third as
// tall. Close enough: the stamp is clamped onto the page whatever the shape.
function anchorPoint(a: Anchor, widthPct: number): PlacePoint {
  const [v, h] = a.split('-')
  const w = widthPct / 100
  const margin = 0.04
  const xPct = h === 'left' ? margin + w / 2 : h === 'right' ? 1 - margin - w / 2 : 0.5
  const hh = (w * 0.71) / 3 // a third of the width, on an A4-ish page
  const yPct = v === 'top' ? margin + hh / 2 : v === 'bottom' ? 1 - margin - hh / 2 : 0.5
  return { xPct, yPct }
}

// The "Sign here" box shown in the position picker in place of a signature.
function signHereImage(label: string): string {
  const c = document.createElement('canvas')
  c.width = 600
  c.height = 200
  const ctx = c.getContext('2d')!
  ctx.fillStyle = 'rgba(255, 237, 213, 0.85)'
  ctx.strokeStyle = '#ea580c'
  ctx.lineWidth = 6
  ctx.setLineDash([18, 12])
  ctx.beginPath()
  ctx.roundRect(6, 6, 588, 188, 18)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#c2410c'
  ctx.font = 'bold 64px Helvetica, Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 300, 104)
  return c.toDataURL('image/png')
}

/**
 * "Send it to be signed": the two-party flow. The PDF in the drop circle is
 * stored for the signer with where to sign written into it, a one-signer
 * request is minted, and the link is emailed (or copied). The signer signs in
 * their browser, no account needed; both sides get the certificate.
 */
export default function SendForSigning({ file, pages }: { file: File | null; pages: number }) {
  const t = useT()
  const { supabase, session, activeOrgId } = useUniversal()
  const { user } = useUser()
  const { orgs, loading: orgsLoading, error: orgsError } = useOrg()
  const signedIn = !!session?.user && session.user.is_anonymous !== true
  const emailVerified = !!session?.user?.email_confirmed_at
  // No company is a normal state (0228): the request is then a personal one.
  // A failed or pending read is NOT "no company" — sending waits for the answer.
  const noCompany = !orgsLoading && !orgsError && orgs.length === 0
  const owner = noCompany && user?.id ? { userId: user.id } : activeOrgId ? { orgId: activeOrgId } : null

  // Every place the signer must sign (all of them, 2026-10-12); the controls
  // below edit the active one.
  const [spots, setSpots] = useState<Spot[]>([FIRST_SPOT])
  const [active, setActive] = useState(0)
  const cur = spots[Math.min(active, spots.length - 1)]
  const { page, widthPct, anchor, pos } = cur
  const update = (patch: Partial<Spot>) => setSpots((list) => list.map((s, i) => (i === active ? { ...s, ...patch } : s)))
  const setPage = (v: number) => update({ page: v })
  const setWidthPct = (v: number) => update({ widthPct: v })
  const setAnchor = (v: Anchor) => update({ anchor: v })
  const setPos = (v: PlacePoint | null) => update({ pos: v })
  function addSpot() {
    if (spots.length >= MAX_SPOTS) return
    const next: Spot = { page: cur.page, widthPct: cur.widthPct, anchor: freeAnchor(spots, cur.page), pos: null, signer: cur.signer }
    setSpots((list) => [...list, next])
    setActive(spots.length)
  }
  function removeSpot(i: number) {
    if (spots.length <= 1) return
    setSpots((list) => list.filter((_, j) => j !== i))
    setActive((a) => (a > i ? a - 1 : a === i ? Math.max(0, i - 1) : a))
  }
  const [pickerOpen, setPickerOpen] = useState(false)
  // One address per signer. A request is for one person unless more are added.
  const [signers, setSigners] = useState<string[]>([''])
  const setSigner = (i: number, v: string) => setSigners((list) => list.map((e, j) => (j === i ? v : e)))
  function addSigner() {
    if (signers.length >= MAX_SIGNERS || spots.length >= MAX_SPOTS) return
    // Each new signer gets a place of their own, selected so it can be moved.
    const next: Spot = { page: cur.page, widthPct: cur.widthPct, anchor: freeAnchor(spots, cur.page), pos: null, signer: signers.length }
    setSigners((list) => [...list, ''])
    setSpots((list) => [...list, next])
    setActive(spots.length)
  }
  function removeSigner(i: number) {
    if (signers.length <= 1) return
    setSigners((list) => list.filter((_, j) => j !== i))
    setSpots((list) => {
      const kept = list.filter((s) => s.signer !== i).map((s) => (s.signer > i ? { ...s, signer: s.signer - 1 } : s))
      return kept.length ? kept : [FIRST_SPOT]
    })
    setActive(0)
  }
  const [protect, setProtect] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<{ certId: string; results: SentResult[] } | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const signHereLabel = t('send.sign_here')
  const signHere = useMemo(() => signHereImage(signHereLabel), [signHereLabel])
  // Bumped after a send, so the list below re-reads.
  const [listVersion, setListVersion] = useState(0)
  const [signInOpen, setSignInOpen] = useState(false)
  // A request filled in and not sent: asked about before the tab closes, and
  // before switching between a personal and a work account (a reload). Not
  // while it sends: that can end by opening a mailto: draft, which a browser
  // may also treat as leaving.
  useLeaveWarning(!!file && !busy && !sent && (signers.some((e) => e.trim()) || spots.length > 1 || !!pos))

  if (!signedIn) {
    return (
      <div className="mt-4 rounded-lg bg-surface-2 p-4" data-testid="send-signed-out">
        <p className="text-sm text-ink-2">
          {t.rich('send.signed_out_intro', { id: <strong>Universal ID</strong> })}
        </p>
        <button type="button" onClick={() => setSignInOpen(true)} className={`${btnPrimary} mt-3`}>
          {t('send.signed_out_cta')}
        </button>
        <SignInDialog open={signInOpen} onClose={() => setSignInOpen(false)} hubLoginHref={SIGNUP_URL} initialMode="signup" />
      </div>
    )
  }

  if (!emailVerified) {
    return (
      <div className="mt-4 rounded-lg border border-warn-line bg-warn-soft p-4 text-sm text-warn-strong">
        {t.rich('send.unverified', { link: <a href={HUB_URL} className="font-semibold underline">{t('send.unverified_link')}</a> })}
      </div>
    )
  }

  const many = signers.length > 1
  const emails = signers.map((e) => e.trim())
  const validEmails = emails.every((e) => EMAIL_RE.test(e))
  const repeated = new Set(emails.map((e) => e.toLowerCase())).size < emails.length
  const everyoneHasPlace = signers.every((_, i) => spots.some((s) => s.signer === i))
  const ready = validEmails && !repeated && everyoneHasPlace

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(key)
      window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800)
    } catch {
      setError(t('send.err_copy'))
    }
  }

  async function onSend() {
    if (!file || !owner || !user?.email || busy) return
    if (!validEmails) { setError(t('send.err_no_email')); return }
    if (!ready) return
    setBusy(true)
    setError(null)
    setSent(null)
    try {
      const { partyKey, withSignFields } = await loadPdf()
      // With several signers each link's token is chosen here, so the PDF can
      // say which places are whose before it is stored.
      const tokens = many ? emails.map((email) => ({ email, token: crypto.randomUUID() })) : undefined
      const keys = tokens ? await Promise.all(tokens.map((s) => partyKey(s.token))) : null
      const fields: SignField[] = spots.map((s) => ({
        page: s.page,
        widthPct: s.widthPct,
        ...(s.pos ?? anchorPoint(s.anchor, s.widthPct)),
        ...(keys ? { who: keys[s.signer] } : {}),
      }))
      const bytes = await withSignFields(await file.arrayBuffer(), fields)
      const created = await createSignatureRequest(supabase, {
        owner, bytes, fileName: file.name, senderEmail: user.email, recipientEmail: emails[0], protect, signers: tokens,
      })
      if (!created.ok || !created.token || !created.certId) {
        if (created.error) console.warn('[send for signing]', created.error)
        setError(created.error === 'storage_full'
          ? t('send.err_storage_full')
          : t('send.err_create'))
        return
      }
      const results: SentResult[] = []
      for (const [i, to] of emails.entries()) {
        const link = signerLink(tokens ? tokens[i].token : created.token)
        const res = await emailSignRequest(supabase, {
          to, link, docName: file.name, senderName: user.email, bytes: protect ? undefined : bytes,
        })
        if (res.ok) {
          results.push({ to, link, emailed: 'sent' })
        } else if (res.code === 'not_configured' && !many) {
          // No email provider on the server: hand over a ready-made draft.
          const subject = t('send.mail_subject', { name: file.name })
          const body = t('send.mail_body', { name: file.name, link })
          window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
          results.push({ to, link, emailed: 'draft' })
        } else if (res.code === 'not_configured') {
          results.push({ to, link, emailed: 'link' })
        } else {
          results.push({ to, link, emailed: 'failed', note: res.code === 'rate_limited' ? t('send.err_rate_limited') : res.error })
        }
      }
      setSent({ certId: created.certId, results })
      setListVersion((v) => v + 1)
    } catch (err) {
      setError(err instanceof Error && err.name === 'EncryptedPdfError'
        ? t('send.err_encrypted', { name: file.name })
        : t('send.err_prepare'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-4" data-testid="send-for-signing">
      {file ? (
        <>
          {spots.length > 1 && (
            <div className="mb-3" data-testid="sign-spots">
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{t('send.spots_label')}</div>
              <div className="flex flex-wrap gap-1.5">
                {spots.map((s, i) => (
                  <span
                    key={i}
                    className={`inline-flex items-center rounded-full text-xs font-semibold ring-1 ${i === active ? 'bg-orange-600 text-white ring-orange-600' : 'bg-surface text-ink-2 ring-line-strong'}`}
                  >
                    <button type="button" onClick={() => setActive(i)} aria-pressed={i === active} className="py-1 pl-3 pr-1.5">
                      {t('send.spot_n', { n: i + 1 })} · {many ? `${t('send.signer_n', { n: s.signer + 1 })} · ` : ''}{s.page < 0 ? t('send.page_last') : t('send.page_n', { n: s.page + 1 })}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSpot(i)}
                      aria-label={t('send.spot_remove_aria', { n: i + 1 })}
                      title={t('send.spot_remove_aria', { n: i + 1 })}
                      className={`rounded-full py-1 pl-1 pr-2.5 ${i === active ? 'text-orange-100 hover:text-white' : 'text-faint hover:text-bad'}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
          {many && (
            <RadioGroup
              className="mb-3"
              label={t('send.who_label')}
              options={signers.map((_, i) => ({ value: String(i), label: t('send.signer_n', { n: i + 1 }) }))}
              value={String(cur.signer)}
              onChange={(v) => update({ signer: Number(v) })}
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="send-page" className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">{t('send.where_label')}</label>
              <select
                id="send-page"
                value={page}
                onChange={(e) => setPage(Number(e.target.value))}
                className="w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-sm outline-none"
              >
                <option value={-1}>{pages > 1 ? t('send.page_last_n', { n: pages }) : t('send.page_last')}</option>
                {pages > 1 && Array.from({ length: pages - 1 }).map((_, i) => <option key={i} value={i}>{t('send.page_n', { n: i + 1 })}</option>)}
              </select>
              <label htmlFor="send-size" className="mt-3 mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">{t('send.size_label', { pct: widthPct })}</label>
              <input id="send-size" type="range" min={8} max={50} value={widthPct} onChange={(e) => setWidthPct(Number(e.target.value))} className="w-full accent-orange-600" />
            </div>
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">{t('send.position_label')}</div>
              <div role="group" aria-label={t('send.position_group_aria')} className={`grid grid-cols-3 gap-1.5 transition ${pos ? 'opacity-40' : ''}`}>
                {ANCHORS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => { setPos(null); setAnchor(a.id) }}
                    aria-label={t(a.label)}
                    aria-pressed={!pos && anchor === a.id}
                    title={t(a.label)}
                    className={`h-9 rounded-md ring-1 transition ${!pos && anchor === a.id ? 'bg-orange-600 ring-orange-600' : 'bg-surface ring-line hover:bg-surface-2'}`}
                  >
                    <span className={`mx-auto block h-2 w-2 rounded-full ${!pos && anchor === a.id ? 'bg-surface' : 'bg-line-strong'}`} />
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className={`${btnSecondarySm} mt-2 w-full`}
              >
                {pos ? t('send.custom_position') : t('send.choose_on_page')}
              </button>
              {pos && (
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-good">
                  <span>{t('send.custom_set')}</span>
                  <button type="button" onClick={() => setPos(null)} className="font-medium text-muted hover:text-bad">{t('send.use_grid')}</button>
                </div>
              )}
            </div>
          </div>

          {pickerOpen && (
            <Suspense fallback={null}>
              <PositionPicker
                file={file}
                pageIndex={page}
                sigPng={signHere}
                widthPct={widthPct}
                onWidthChange={setWidthPct}
                initialPos={pos ?? anchorPoint(anchor, widthPct)}
                onConfirm={(p) => { setPos(p); setPickerOpen(false) }}
                onClose={() => setPickerOpen(false)}
              />
            </Suspense>
          )}

          {spots.length < MAX_SPOTS && (
            <button
              type="button"
              onClick={addSpot}
              data-testid="add-sign-spot"
              className="mt-3 text-xs font-semibold text-accent hover:underline"
            >
              {t('send.add_spot')}
            </button>
          )}

          {signers.map((value, i) => (
            <div key={i} className="mt-4">
              <label htmlFor={i === 0 ? 'send-email' : `send-email-${i}`} className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
                {many ? t('send.signer_email_n', { n: i + 1 }) : t('send.email_label')}
              </label>
              <div className="flex gap-2">
                <input
                  id={i === 0 ? 'send-email' : `send-email-${i}`}
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  value={value}
                  onChange={(e) => setSigner(i, e.target.value)}
                  placeholder={t('send.email_placeholder')}
                  className="min-w-0 flex-1 rounded-md border border-line-strong px-3 py-2 text-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-accent-ring"
                />
                {many && (
                  <button
                    type="button"
                    onClick={() => removeSigner(i)}
                    aria-label={t('send.signer_remove_aria', { n: i + 1 })}
                    title={t('send.signer_remove_aria', { n: i + 1 })}
                    className={btnQuietSm}
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          ))}
          {signers.length < MAX_SIGNERS && spots.length < MAX_SPOTS && (
            <button type="button" onClick={addSigner} data-testid="add-signer" className="mt-2 text-xs font-semibold text-accent hover:underline">
              {t('send.add_signer')}
            </button>
          )}
          {many && <p className="mt-1 text-[11px] text-muted">{t('send.signers_any_order')}</p>}
          {validEmails && repeated && <p role="alert" className="mt-2 text-sm text-bad">{t('send.err_same_email')}</p>}

          <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-surface-2/60 p-3">
            <input type="checkbox" checked={protect} onChange={(e) => setProtect(e.target.checked)} className="mt-0.5 h-4 w-4 accent-orange-600" />
            <span className="text-xs text-soft">
              {t.rich('send.protect_label', { title: <span className="font-semibold text-ink">{t('send.protect_title')}</span> })}
            </span>
          </label>

          <p className="mt-3 text-[11px] text-muted">
            {t('send.storage_note')}
          </p>

          {error && <p role="alert" className="mt-3 text-sm text-bad">{error}</p>}

          <button
            type="button"
            onClick={onSend}
            disabled={busy || !ready || !owner}
            className={`${btnPrimary} mt-3 w-full justify-start`}
          >
            <Key><SendIcon /></Key>
            {busy ? t('send.btn_sending') : !validEmails ? t('send.btn_enter_email') : !everyoneHasPlace ? t('send.btn_every_place') : t('send.btn_send')}
          </button>
        </>
      ) : (
        <p className="text-center text-xs text-muted">{t('send.drop_hint')}</p>
      )}

      <div role="status">
        {sent && (
          <div className={`mt-3 space-y-3 rounded-lg p-3 ${sent.results.some((r) => r.emailed === 'failed') ? 'bg-warn-soft' : 'bg-good-soft'}`} data-testid="send-result">
            {sent.results.map((r, i) => (
              <div key={r.link}>
                <p className={`text-xs font-semibold ${r.emailed === 'failed' ? 'text-warn-strong' : 'text-good-strong'}`}>
                  {r.emailed === 'sent'
                    ? t('send.result_sent', { email: r.to })
                    : r.emailed === 'draft'
                      ? t('send.result_draft', { email: r.to })
                      : r.emailed === 'link'
                        ? r.to
                        : t('send.result_failed', { email: r.to, note: r.note ?? '' })}
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <input readOnly value={r.link} aria-label={t('send.link_aria')} className="min-w-0 flex-1 rounded-md border border-line bg-surface px-2 py-1.5 text-[11px] text-ink-2" />
                  <button type="button" onClick={() => copy(r.link, `new-${i}`)} className={`${btnSecondarySm} shrink-0`}>
                    {copied === `new-${i}` ? t('send.copied') : t('send.copy_link')}
                  </button>
                </div>
              </div>
            ))}
            <a href={certificateLink(sent.certId)} target="_blank" rel="noreferrer" className="inline-block text-[11px] font-medium text-good-strong underline">
              {t('send.cert_page_link')}
            </a>
          </div>
        )}
      </div>

      <ErrorBoundary fallback={<p className="mt-5 text-xs text-faint">{t('send.list_load_error')}</p>}>
        <SentList
          version={listVersion}
          copied={copied}
          onCopy={async (r, party) => {
            const token = party?.party_token ?? (await sentParties(supabase, [r.id]))?.[0]?.party_token
            if (token) await copy(signerLink(token), party?.party_token ?? r.id)
            else setError(t('send.err_link_not_found'))
          }}
        />
      </ErrorBoundary>
    </div>
  )
}

function SentList({
  version, copied, onCopy,
}: {
  version: number
  copied: string | null
  onCopy: (r: SignRequest, party?: SentParty) => Promise<void>
}) {
  // The company's requests plus any personal ones, newest first — including
  // any sent from Universal PDF, which uses the same requests.
  const t = useT()
  const { requests, loading, refresh } = useSignRequests()
  useEffect(() => { if (version > 0) refresh() }, [version, refresh])
  const [confirming, setConfirming] = useState<string | null>(null)
  const [working, setWorking] = useState<string | null>(null)
  // Per request: what the last Remind said (kept until the list is left).
  const [reminders, setReminders] = useState<Record<string, { busy?: boolean; text?: string; ok?: boolean }>>({})
  const { supabase, session, activeOrgId } = useUniversal()
  const { role } = useOrgRole()
  const userId = session?.user?.id ?? null
  // A fully signed request is kept with its certificate. Only an owner or
  // admin of its company, or the sender of a personal one, may delete it
  // early; the platform refuses anybody else. A role not known yet (loading,
  // or the read failed) shows no Delete.
  const mayDeleteSigned = (r: SignRequest) =>
    r.org_id ? r.org_id === activeOrgId && (role === 'owner' || role === 'admin') : !!userId && r.created_by_id === userId
  // The signed request whose "Delete this signed document?" is open.
  const [deleting, setDeleting] = useState<SignRequest | null>(null)
  // Per request: why the last Withdraw or Delete did not happen.
  const [refusals, setRefusals] = useState<Record<string, string>>({})
  async function revoke(r: SignRequest, signed: boolean) {
    setWorking(r.id)
    setRefusals((m) => ({ ...m, [r.id]: '' }))
    const res = await revokeSignatureRequest(supabase, r, { signed })
    if (!res.ok) {
      // Always our own words, never the database's sentence.
      const text = res.code === 'forbidden'
        ? t('send.err_delete_forbidden')
        : res.code === 'now_signed'
          ? (mayDeleteSigned(r) ? t('send.now_signed') : t('send.err_delete_forbidden'))
          : t(signed ? 'send.err_delete' : 'send.err_withdraw')
      setRefusals((m) => ({ ...m, [r.id]: text }))
    }
    refresh()
    setWorking(null)
    setConfirming(null)
    setDeleting(null)
  }
  // Who has signed, for the requests with more than one signer.
  const [parties, setParties] = useState<SentParty[]>([])
  useEffect(() => {
    let cancelled = false
    sentParties(supabase, requests.map((r) => r.id)).then((rows) => { if (!cancelled && rows) setParties(rows) })
    return () => { cancelled = true }
  }, [supabase, requests])
  async function remind(r: SignRequest) {
    setReminders((m) => ({ ...m, [r.id]: { busy: true } }))
    const res = await remindSigner(supabase, r.id)
    const when = res.nextAt ? new Date(res.nextAt).toLocaleString(intlLocale(t.lang), { dateStyle: 'medium', timeStyle: 'short' }) : ''
    const text = res.ok
      ? t('send.reminded')
      : res.code === 'too_soon' && when
        ? t('send.remind_too_soon', { time: when })
        : res.code === 'no_recipient'
          ? t('send.remind_no_email')
          : res.code === 'rate_limited'
            ? t('send.err_rate_limited')
            : res.code === 'declined'
              ? t('send.status_declined')
              : t('send.remind_failed')
    setReminders((m) => ({ ...m, [r.id]: { text, ok: res.ok } }))
    if (res.code === 'completed' || res.code === 'declined' || res.code === 'expired') refresh()
  }
  return (
    <div className="mt-5 border-t border-line-soft pt-4" data-testid="sent-list">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">{t('send.list_title')}</h3>
      {loading && requests.length === 0 ? (
        <p className="mt-2 text-xs text-faint">{t('send.list_loading')}</p>
      ) : requests.length === 0 ? (
        // An empty state: nothing in frame (Boxes D · frame, empty).
        <p className="u-box u-box--frame u-box--empty mt-2 px-4 py-4 text-xs text-muted">{t('send.list_empty')}</p>
      ) : (
        <ul className="mt-2 space-y-2">
          {requests.map((r) => {
            const done = r.status === 'completed' || r.status === 'signed'
            // One signer declining ends it for everybody (platform 0413).
            const declined = r.status === 'declined'
            const expired = !done && !declined && new Date(r.expires_at).getTime() < Date.now()
            const people = parties.filter((p) => p.request_id === r.id)
            const several = people.length > 1
            return (
              <li key={r.id} className="rounded-lg border border-line bg-surface-2 p-2.5">
                <div className="flex items-start justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-ink" title={r.doc_name ?? ''}>{r.doc_name ?? 'document.pdf'}</span>
                    <span className="block truncate text-[11px] text-muted">
                      {several ? t('send.signed_count', { done: people.filter((p) => p.status === 'signed').length, total: people.length }) : r.recipient_email ?? '-'} · {new Date(r.created_at).toLocaleDateString(intlLocale(t.lang))}
                    </span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${done ? 'bg-good-chip text-good-strong' : declined ? 'bg-bad-soft text-bad-strong' : expired ? 'bg-surface-4 text-soft' : 'bg-warn-chip text-warn-strong'}`}>
                    {done ? t('send.status_signed') : declined ? t('send.status_declined') : expired ? t('send.status_expired') : t('send.status_waiting')}
                  </span>
                </div>
                {several && (
                  <ul className="mt-1.5 space-y-1" data-testid="sent-signers">
                    {people.map((p) => (
                      <li key={p.party_token} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="min-w-0 truncate text-ink-2">{p.email ?? '-'}</span>
                        <span className="shrink-0 font-medium">
                          {p.status === 'signed' ? (
                            <span className="text-good-strong">{t('send.status_signed')}</span>
                          ) : p.status === 'declined' ? (
                            <span className="text-bad-strong">{t('send.status_declined')}</span>
                          ) : declined ? (
                            <span className="text-muted">{t('send.status_not_signed')}</span>
                          ) : expired ? (
                            <span className="text-muted">{t('send.status_expired')}</span>
                          ) : (
                            <button type="button" onClick={() => void onCopy(r, p)} className="text-accent hover:underline">
                              {copied === p.party_token ? t('send.copied') : t('send.copy_link')}
                            </button>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {confirming === r.id ? (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="text-soft">{t('send.withdraw_confirm')}</span>
                    <button
                      type="button"
                      disabled={working === r.id}
                      onClick={() => void revoke(r, false)}
                      className={btnDangerSm}
                    >
                      {working === r.id ? t('send.withdrawing') : t('send.withdraw')}
                    </button>
                    <button type="button" onClick={() => setConfirming(null)} className={btnQuietSm}>
                      {t('send.keep_it')}
                    </button>
                  </div>
                ) : (
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-medium">
                    {done && r.cert_id && (
                      <a href={certificateLink(r.cert_id)} target="_blank" rel="noreferrer" className="text-accent hover:underline">{t('send.certificate')}</a>
                    )}
                    {!done && !declined && !expired && !several && (
                      <button type="button" onClick={() => void onCopy(r)} className="text-accent hover:underline">
                        {copied === r.id ? t('send.copied') : t('send.copy_link')}
                      </button>
                    )}
                    {/* Reaches everybody who hasn't signed yet. */}
                    {!done && !declined && !expired && (several ? people.some((p) => p.status === 'pending' && p.email) : r.recipient_email) && (
                      <button
                        type="button"
                        onClick={() => void remind(r)}
                        disabled={reminders[r.id]?.busy}
                        title={t(several ? 'send.remind_title_many' : 'send.remind_title')}
                        data-testid="remind-signer"
                        className="text-accent hover:underline disabled:opacity-50"
                      >
                        {reminders[r.id]?.busy ? t('send.reminding') : t('send.remind')}
                      </button>
                    )}
                    {/* A signed request is the proof behind its certificate: once
                        it is deleted the certificate page says "no record
                        found". So one still waiting, or declined, is withdrawn
                        by anybody who could send it, and a signed one is
                        deleted only by an owner or admin of the company (or
                        the sender of a personal one), knowingly, after the
                        warning below. */}
                    {!done && (
                      <button type="button" onClick={() => setConfirming(r.id)} className="text-muted hover:text-bad">
                        {t('send.withdraw')}
                      </button>
                    )}
                    {done && mayDeleteSigned(r) && (
                      <button type="button" onClick={() => setDeleting(r)} data-testid="delete-signed" className="text-muted hover:text-bad">
                        {t('send.delete_signed')}
                      </button>
                    )}
                  </div>
                )}
                {refusals[r.id] && (
                  <p role="alert" data-testid="revoke-refused" className="mt-1 text-[11px] text-bad">{refusals[r.id]}</p>
                )}
                {reminders[r.id]?.text && (
                  <p role="status" className={`mt-1 text-[11px] ${reminders[r.id]?.ok ? 'text-good' : 'text-warn-strong'}`}>
                    {reminders[r.id]?.text}
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {deleting && (
        <DeleteSignedDialog
          busy={working === deleting.id}
          onDelete={() => void revoke(deleting, true)}
          onKeep={() => setDeleting(null)}
        />
      )}
    </div>
  )
}

// "Delete this signed document?" Built from the app's own dialog classes (see
// `.uni-modal-*` in index.css). Keep is the safe answer: it has the focus, and
// Escape or a click outside means Keep.
function DeleteSignedDialog({ busy, onDelete, onKeep }: { busy: boolean; onDelete: () => void; onKeep: () => void }) {
  const t = useT()
  const keep = useRef<HTMLButtonElement>(null)
  useEffect(() => { keep.current?.focus() }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onKeep() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onKeep, busy])
  return createPortal(
    <div
      className="uni-modal-overlay"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-signed-title"
      aria-describedby="delete-signed-body"
      data-testid="delete-signed-dialog"
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onKeep() }}
    >
      <div className="uni-modal-panel w-full max-w-md rounded-xl bg-surface shadow-2xl">
        <div className="uni-modal-body px-5 py-4">
          <h2 id="delete-signed-title" className="text-sm font-bold text-ink">{t('send.delete_signed_title')}</h2>
          <p id="delete-signed-body" className="mt-2 text-sm text-ink-2">{t('send.delete_signed_body')}</p>
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t border-line-soft px-5 py-3">
          <button ref={keep} type="button" onClick={onKeep} disabled={busy} className={btnQuiet}>{t('send.delete_signed_keep')}</button>
          <button type="button" onClick={onDelete} disabled={busy} className={btnDanger}>
            {busy ? t('send.deleting') : t('send.delete_signed')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
