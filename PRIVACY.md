# What Universal Signatures does with your signature and your PDF

You landed here from the word **Guaranteed**, so this page owes you something
better than a privacy policy. It is written to be checked: every claim below
names the file in this repository that makes it true, and you are welcome to
go and read it.

The short version: **your signature is drawn, and your PDF is signed, by your
own browser.** The PDF you sign is never uploaded — not to be rendered, not to
be stamped, not at all. There are three things in this app that *can* send
something out, all of them optional, and this page names all three, because
this is an app about trust and a vague privacy page would be self-defeating.
The third — sending a document to **someone else** to sign — is the only one
that uploads a PDF, because the other person has to be able to open it.

**None of it needs an account except the two features that involve somebody
else** (a certificate others can check, and sending a document to be signed).
Those ask you to sign in at the moment you choose them, and not before.

---

## What happens when you sign a PDF

| Step | Where it happens | The code |
|---|---|---|
| Drawing or typing your signature | your browser's canvas | [`src/components/sig/SignaturePad.tsx`](src/components/sig/SignaturePad.tsx), [`src/components/sig/TypeSignature.tsx`](src/components/sig/TypeSignature.tsx) |
| Reading the PDF and showing the pages | your browser, via Mozilla's PDF.js | [`src/lib/pdfjs.ts`](src/lib/pdfjs.ts) |
| Stamping the signature onto the page | your browser, via pdf-lib | [`src/lib/pdf.ts`](src/lib/pdf.ts), [`src/components/sig/ApplyToPdf.tsx`](src/components/sig/ApplyToPdf.tsx) |
| Saving the signed PDF | your browser's download | [`src/lib/pdf.ts`](src/lib/pdf.ts) |

**A PDF you sign yourself never leaves your device, in any of the flows below.**
Even when you make a verifiable record (see below), what is sent is a fingerprint
of the document, never the document.

**Signatures saved "on this device" really are.** They live in your browser's
localStorage and no account is needed — see
[`src/lib/localSignatures.ts`](src/lib/localSignatures.ts). If you are signed in
when you save one, it shows only while that account is signed in; one saved
signed out shows to everybody who uses the browser. Clearing your browser data
deletes them.

**"Save to a file" / "Open a file"** is how you take saved signatures to another
browser or device. The file is made in your browser and downloaded; nothing is
uploaded. It holds each saved signature's image, its name and label, whether it
was drawn or typed, and the date, in the suite's transfer-file format. With a
password, those are encrypted in your browser (PBKDF2-SHA256, 600 000
iterations, then AES-256-GCM); without one, anyone who has the file can see
them. Opening a file checks everything in it — only real PNG/JPEG images
within size limits, short plain-text names — and adds copies; it never
replaces what is already saved. See
[`src/lib/signatureFile.ts`](src/lib/signatureFile.ts) and `transfer.ts` in
`@unisim/sdk`.

There is **no online copy** of your saved signatures. Until 20 October 2026
the app could also store a signature against your Universal ID; that was
removed, and the file replaced it. Certificate links for signatures stored
that way still verify. If you are signed in anyway and keep a main signature
on your Universal ID (saved on the UNI·SIM Hub's Me page), the studio reads it
so you can sign with it: [`src/lib/cloud.ts`](src/lib/cloud.ts)
(`useMainSignature`).

---

## The three things that *can* send something — all optional

### 1. "Sign on your phone"

This is the one people don't expect, and it is the reason this page exists.

Scanning the QR code to draw your signature on your phone means the signature
has to get from the phone back to the computer — and it does that over the
internet, through a relay, because the two devices have no other way to talk to
each other.

- The code: [`src/lib/mobileSign.ts`](src/lib/mobileSign.ts),
  [`src/components/sig/PhoneSignPanel.tsx`](src/components/sig/PhoneSignPanel.tsx)
- What travels: **the signature image you drew on the phone.** Not the PDF —
  the PDF stays on the computer the whole time.
- It is protected by a one-time token in the QR link plus a 6-digit PIN shown
  on the desktop; the desktop rejects a payload whose PIN doesn't match.
- ⚠️ **It is a live relay, not storage.** The message is a broadcast on a
  realtime channel and **no database rows are written** — which is why this
  works identically whether or not you have an account. That is stated at the
  top of [`src/lib/mobileSign.ts`](src/lib/mobileSign.ts), and it is checkable.
- **Signing from the UNI·SIM Hub phone app** instead of the browser: if the
  person signing is logged into a Universal ID whose email is confirmed, the
  Hub app records on our server that this account sent this signature image
  (a fingerprint of it, never the image, and a fingerprint of the one-time
  token), and sends that record's id along with the image. This computer then
  looks the id up — sending nothing but the id — and, only if the record
  matches the token and the image it actually received, shows "Signed by
  <their email> via Universal ID" and prints it, with a QR to check it, on the
  certificate page. The Hub app's own privacy notice covers the record; the
  code here is [`src/lib/phoneAttest.ts`](src/lib/phoneAttest.ts).

### 2. "Create a verifiable record" (the certificate page)

If you are signed in and tick this, the app creates a record that your
Universal ID signed a particular document at a particular time.

What the hashes cover, precisely: the record holds two SHA-256 fingerprints,
both taken in your browser.

- The **unsigned original**, taken before the signature, QR code and
  certificate page are added. Anyone holding **that original file** can confirm
  it is the document you signed.
- The **signed copy**, exactly as it downloads (records made since October 2026).
  Anyone you send the signed PDF to can confirm on the certificate page that it
  is byte for byte the copy that was produced — and if it doesn't match, that it
  has been changed since (even re-saving or printing it to PDF changes it).

- The code: [`src/components/sig/ApplyToPdf.tsx`](src/components/sig/ApplyToPdf.tsx)
  and the shared [`signingAudit.ts`](https://github.com/universal-simulation-ltd/universal-platform/blob/main/packages/sdk/src/signingAudit.ts)
- What travels: **SHA-256 hashes of the unsigned original and of the signed
  copy**, the **original filename**, and the **email address on your Universal ID**. A hash is a fingerprint — it
  cannot be turned back into the document, which is the entire point: it proves
  a file matches without anyone needing to hold the file.
- ⚠️ **The filename is real information and we are not going to pretend
  otherwise.** "Redundancy_letter_Sam.pdf" says something even when its
  contents don't travel. If that matters for a particular document, don't tick
  the box — the signature works exactly the same without it.
- The certificate page is deliberately careful about what it claims: it
  separates facts our server holds (the record's timestamp, your verified
  email) from facts your own machine reported (its clock, its timezone), and
  says so on the page, because presenting the second kind with the authority of
  the first would be a lie of layout. There is no geolocation.
- How long it is kept: for as long as your Universal ID exists (deleting the
  account deletes the record). A Universal ID is all you need for one; no
  company is required once the platform accepts records without one (until
  then, a Universal ID with no company is asked to set one up).

### 3. "Send to be signed"

If you are signed in (with a confirmed email address) and choose to send a PDF
to somebody else to sign, **the PDF is uploaded** — there is no other way for
them to open it. This is the only flow in the app that uploads a document.

- The code: [`src/lib/signRequests.ts`](src/lib/signRequests.ts),
  [`src/components/sig/SendForSigning.tsx`](src/components/sig/SendForSigning.tsx)
  (yours), [`src/components/sig/SignRequestPage.tsx`](src/components/sig/SignRequestPage.tsx)
  (theirs), and the platform's `send-sign-request` and `pdf-sign-request` functions.
- What travels and is kept: **the PDF**, with where to sign written into it,
  stored privately (not public; the signer opens it through a short-lived link
  their signing link unlocks); **the signer's email address** and **yours**;
  the email we send them (with the PDF attached, unless you asked for their
  address to be confirmed first); and, when they sign, **the signed copy**.
- About the signer, the server logs when they opened and signed it, **their IP
  address, its country and their browser**. The public certificate page shows
  the country only. The country comes from a short-lived token the signing
  page fetches from `opensource.unisim.co.uk/api/geo` (it names only the
  signer's own country) and hands to the server with each step —
  [`src/lib/geoToken.ts`](src/lib/geoToken.ts).
- The link is the key, like a password in a URL: whoever holds it can open the
  document. "Ask them to confirm their email address before it opens" closes
  that gap — the document then only opens for someone who can read a code sent
  to that address, and the PDF is not attached to the email.
- **Withdrawing** a request that hasn't been signed deletes the stored copy.
- **A signed request is kept for 7 years after it is signed, then deleted**:
  the stored PDF and every signed copy, both email addresses, the signer's IP
  address, country and browser, the provenance log and the certificate page
  (the platform's `pdf-sign-retention` job, migration 0262). The certificate
  page and the signing screen show the date. Download a copy to keep it longer.
- **Deleting a signed request sooner** is for an owner or admin of the company
  only (for a request with no company, the person who sent it), after a
  warning. The signing record goes at once, the certificate link stops working,
  and the signed copies are removed overnight.

The **verification badge** you can put on a website looks its certificate up
from the browser of whoever views that page, the same way the certificate page
does. It sends the certificate number and nothing else, and shows no email or
document name. See [`public/badge.js`](public/badge.js).

---

## What the app talks to a server for otherwise

- **Signing in.** Only if you choose a feature that needs it (the verifiable
  record, or sending a document to be signed). The app signs PDFs, and saves
  and moves your signatures, without an account.
- **"You opened the app".** When you are signed in, the app records one event
  saying the app was opened, so your account's activity page is accurate. It
  does not include anything about your document. See `<UsageTracker />`, from
  `@unisim/sdk`, mounted in [`src/main.tsx`](src/main.tsx).
- **"The app was opened today".** Once a day, the first time you open the app
  (after your first click or key press), it adds one to an anonymous count of
  how often it is opened. That message holds only the app's name and the
  platform field (always "web" here — this app has no phone or desktop build):
  no ID, no account, nothing about what you are working on. A "counted today"
  mark stays in your browser and is never sent; the totals identify nobody and
  are kept indefinitely. See `presence.ts` in `@unisim/sdk` and `openCount` in
  [`src/main.tsx`](src/main.tsx). There is no other usage count: the old "this
  app is in use" signal (a random install ID sent every 45 seconds) was retired
  in `@unisim/sdk` 0.187.0.
- **The changelog and update notice.**

**There is no third-party analytics, no tracking pixel, and no advertising
script.**

---

## How to prove it to yourself in about a minute

1. Open the app, then open your browser's developer tools (F12) on the
   **Network** tab.
2. Drop a PDF in, draw a signature, place it, and export the signed file —
   without touching phone signing, the verifiable record or sending it to be
   signed.
3. Watch the list. Your PDF is never in it.

Or, more conclusively: **turn off your Wi-Fi and sign a PDF.** It works. Only
the three optional features above need a connection, and each of them tells you
so by failing rather than by silently doing nothing.

---

## If you find this page is wrong

That is worth more to us than it costs. Open an issue on
[the repository](https://github.com/universal-simulation-ltd/Universal_Signatures/issues).
A claim nobody can correct isn't a guarantee either.
