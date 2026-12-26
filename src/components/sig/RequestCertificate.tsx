import { useState, type ReactNode } from 'react'
import { useUniversal } from '@unisim/sdk'
import type { RequestCertResult } from '../../lib/types'
import { certificateDownload } from '../../lib/signRequests'
import BadgeEmbed from './BadgeEmbed'
import Row from './Row'
import { intlLocale, useT, type MessageKey } from '../../i18n'
import { btnPrimarySm } from '../ui'

// Activity-log actions → their label's key (translated at render).
const ACTIONS: Record<string, MessageKey> = {
  opened: 'verify.action_opened',
  verified: 'verify.action_verified',
  signature: 'verify.action_signature',
  annotation: 'verify.action_annotation',
  highlight: 'verify.action_highlight',
  text: 'verify.action_text',
  other: 'verify.action_other',
  completed: 'verify.action_completed',
  declined: 'verify.action_declined',
}

function formatDay(iso: string | null, locale: string): string | null {
  if (!iso) return null
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  try { return d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) } catch { return d.toISOString().slice(0, 10) }
}

/**
 * The certificate for a document sent to be signed: who it went to, whether
 * and when they signed, the fingerprints of the original and of the signed
 * copy, the activity log, and the signed copy to download. Everything here
 * comes from the public verify_pdf_sign_cert function — no secrets, and only
 * the country of each IP address.
 */
export default function RequestCertificate({
  data,
  fmt,
  checkPdf,
}: {
  data: RequestCertResult
  fmt: (iso: string) => string
  checkPdf: (original: string, signed: string | null) => ReactNode
}) {
  const t = useT()
  const { supabase } = useUniversal()
  const done = data.status === 'completed' || data.status === 'signed'
  const [downloading, setDownloading] = useState(false)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  // The 7-year retention (platform 0262), as a date: the time of day it falls
  // on means nothing to a reader.
  const keptUntil = formatDay(data.retain_until, intlLocale(t.lang))

  async function onDownload() {
    setDownloading(true)
    setDownloadError(null)
    const r = await certificateDownload(supabase, data.cert_id)
    setDownloading(false)
    if (!r.ok || !r.signedUrl) {
      setDownloadError(r.code === 'deleted' ? t('verify.download_deleted') : t('verify.download_failed'))
      return
    }
    window.location.href = r.signedUrl
  }

  return (
    <div className="mt-6" data-testid="request-certificate">
      {done ? (
        <div className="flex items-center gap-2 rounded-lg bg-good-soft px-4 py-3">
          <span className="text-lg" aria-hidden="true">✓</span>
          <span className="text-sm font-semibold text-good-strong">{t('verify.verified_request')}</span>
        </div>
      ) : data.status === 'declined' ? (
        <div className="flex items-center gap-2 rounded-lg bg-bad-soft px-4 py-3">
          <span className="text-lg" aria-hidden="true">✗</span>
          <span className="text-sm font-semibold text-bad-strong">{t('verify.request_declined')}</span>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg bg-warn-soft px-4 py-3">
          <span className="text-lg" aria-hidden="true">…</span>
          <span className="text-sm font-semibold text-warn-strong">{t('verify.request_waiting')}</span>
        </div>
      )}
      {/* The record itself: the suite's Key box (BRANDING.md → Boxes, C). */}
      <div className="u-box u-box--key mt-6 px-4 pb-1 pt-3 text-sm">
        <span className="u-box__key">{t('send.certificate')} · SHA-256</span>
        <dl className="divide-y divide-line-soft">
          <Row k={t('verify.row_document')} v={data.doc_name} />
          <Row k={t('verify.row_sent')} v={fmt(data.created_at)} />
          {data.parties.map((p, i) => (
            <Row
              key={i}
              k={t(p.status === 'signed' ? 'verify.row_signed_by' : p.status === 'declined' ? 'verify.row_declined_by' : data.status === 'declined' ? 'verify.row_not_signed_by' : 'verify.row_waiting_for')}
              v={`${p.email ?? '—'}${p.signed_at ? ` · ${fmt(p.signed_at)}` : ''}`}
            />
          ))}
          {data.original_sha256 && <Row k={t('verify.row_sent_hash')} v={data.original_sha256} mono />}
          {done && data.latest_sha256 && <Row k={t('verify.row_signed_hash')} v={data.latest_sha256} mono />}
          {done && keptUntil && <Row k={t('verify.row_kept_until')} v={keptUntil} />}
        </dl>
      </div>
      {done && keptUntil && <p className="mt-2 text-xs text-muted">{t('verify.kept_until_note')}</p>}

      {data.events.length > 0 && (
        <div className="mt-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{t('verify.activity')}</h2>
          <ol className="mt-2 space-y-1 text-xs text-soft">
            {data.events.map((e, i) => (
              <li key={i} className="flex flex-wrap gap-x-2">
                <span className="tabular-nums text-faint">{fmt(e.occurred_at)}</span>
                <span className="font-medium text-ink-2">{Object.prototype.hasOwnProperty.call(ACTIONS, e.action) ? t(ACTIONS[e.action]) : e.action}</span>
                {e.actor_email && <span>{e.actor_email}</span>}
                {e.ip_country && <span className="text-faint">({e.ip_country})</span>}
              </li>
            ))}
          </ol>
        </div>
      )}

      {done && data.bytes_available && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onDownload}
            disabled={downloading}
            className={btnPrimarySm}
          >
            {downloading ? t('verify.download_busy') : t('verify.download_button')}
          </button>
          {downloadError && <p role="alert" className="mt-1 text-xs text-bad">{downloadError}</p>}
        </div>
      )}

      {(data.original_sha256 || (done && data.latest_sha256)) && checkPdf(data.original_sha256 ?? '', done ? data.latest_sha256 : null)}
      {done && <BadgeEmbed certId={data.cert_id.toLowerCase()} />}
    </div>
  )
}
