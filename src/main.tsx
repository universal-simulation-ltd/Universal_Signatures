// Practice mode (SDK 0.274.0+): must run before anything reads storage.
import '@unisim/sdk/practice-boot'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { UniversalProvider, installBoxStyles, installButtonStyles, installTabStyles } from '@unisim/sdk'
import type { ProductCode } from '@unisim/sdk'
import { useDeviceOwner } from './hooks/useDeviceOwner'
import App from './App'
import { UsageTracker } from '@unisim/sdk'
import { I18nRoot } from './i18n'
import './index.css'

console.log(`build: ${import.meta.env.VITE_BUILD_SHA}`)

// Universal Signatures: the signature studio + sign-a-PDF flow run entirely
// client-side (documents never leave the browser), and saved signatures stay
// in the browser or a file (lib/signatureFile.ts). The Universal ID session
// (cookie SSO on .unisim.co.uk) is used only by the two shared features — the
// signing certificate and Send to be signed — which ask for it when chosen.
// No `noAccounts`: those two need it (Docs_UNI_SIM/login-free-plan.md).
//
// The fallback is the REAL public suite project (publishable anon key — safe to
// ship; RLS is the security boundary). A placeholder fallback left the SDK on a
// dead project when the build lacked VITE_PLATFORM_SUPABASE_* env, so the suite
// session never resolved and the navbar showed no profile/avatar. Env overrides.
const universalConfig = {
  supabaseUrl: import.meta.env.VITE_PLATFORM_SUPABASE_URL || 'https://rygfxgalojojppxmhddo.supabase.co',
  supabaseAnonKey: import.meta.env.VITE_PLATFORM_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ5Z2Z4Z2Fsb2pvanBweG1oZGRvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg3NTY4MjUsImV4cCI6MjA5NDMzMjgyNX0.hLy_vt9vY_rdPKF3nL32yAuMCD604E3CH5VM7D7CaNE',
  // 'signatures' is added to the SDK ProductCode union in this same change but
  // isn't in the published package yet — cast until the SDK is republished
  // (mirrors how QR shipped).
  product: 'signatures' as unknown as ProductCode,
  // The SDK's anonymous daily open count (0.187.0: once a day, product +
  // platform, no identifier), set explicitly. Web only — there is no phone
  // build. Described in PRIVACY.md and the privacy-and-storage article.
  openCount: true,
  // The SDK's free Universal ID card after two minutes: not for somebody on a signing link
  // or checking a certificate.
  guestPrompt: () => !/[?&](sign|signdoc)=/.test(window.location.search) && !/\/verify\//.test(window.location.pathname),
  cookieDomain: import.meta.env.PROD ? '.unisim.co.uk' : undefined,
  // Local dev runs against an offline "dummy account" by default so the
  // signed-in surfaces (navbar profile, signing certificate, verify) work with no
  // network — sign in as demo@example.invalid / offline-demo. Set VITE_REAL_AUTH=1 to
  // talk to the real Supabase project instead. Never active in prod (the SDK
  // also hard-guards this off whenever cookieDomain is set).
  mockAuth: import.meta.env.DEV && import.meta.env.VITE_REAL_AUTH !== '1',
}

// The suite's key buttons and tray tabs, used as class strings (components/ui.tsx).
installButtonStyles()
installTabStyles()
// The suite's box marks (BRANDING.md → Boxes), also as class strings
// (u-box u-box--orbit / --key / --frame): the sheet goes in once.
installBoxStyles()

// Whose saved signatures are shown.
function DeviceOwner() {
  useDeviceOwner()
  return null
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <UniversalProvider config={universalConfig}>
      <UsageTracker />
      <DeviceOwner />
      {/* The app's own strings follow the SDK's language — see src/i18n. */}
      <I18nRoot>
        <App />
      </I18nRoot>
    </UniversalProvider>
  </React.StrictMode>
)
