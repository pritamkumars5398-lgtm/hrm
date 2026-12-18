import { siGoogle, siJira, siQuickbooks, siRazorpay, siWhatsapp, siZapier, siZoho } from 'simple-icons'
import { FingerprintPattern } from 'lucide-react'

/**
 * Real brand marks for the Integrations page.
 * Most come from simple-icons (official paths and colours). Slack and Microsoft
 * asked simple-icons to remove theirs, so those two are drawn here from their
 * published four-colour marks. Brand colours are the brands' own, so they are
 * applied as SVG fills, not theme classes.
 */
export type Brand =
  | 'slack' | 'microsoft' | 'google' | 'zoho' | 'tally' | 'quickbooks'
  | 'razorpay' | 'whatsapp' | 'zapier' | 'biometric' | 'jira'

const SIMPLE = {
  google: siGoogle,
  zoho: siZoho,
  quickbooks: siQuickbooks,
  razorpay: siRazorpay,
  whatsapp: siWhatsapp,
  zapier: siZapier,
  jira: siJira,
} as const

function Slack({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 122.8 122.8" aria-hidden="true">
      <path fill="#E01E5A" d="M25.8 77.6c0 7.1-5.8 12.9-12.9 12.9S0 84.7 0 77.6s5.8-12.9 12.9-12.9h12.9v12.9zm6.5 0c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9v32.3c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V77.6z" />
      <path fill="#36C5F0" d="M45.2 25.8c-7.1 0-12.9-5.8-12.9-12.9S38.1 0 45.2 0s12.9 5.8 12.9 12.9v12.9H45.2zm0 6.5c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H12.9C5.8 58.1 0 52.3 0 45.2s5.8-12.9 12.9-12.9h32.3z" />
      <path fill="#2EB67D" d="M97 45.2c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9-5.8 12.9-12.9 12.9H97V45.2zm-6.5 0c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V12.9C64.7 5.8 70.5 0 77.6 0s12.9 5.8 12.9 12.9v32.3z" />
      <path fill="#ECB22E" d="M77.6 97c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9-12.9-5.8-12.9-12.9V97h12.9zm0-6.5c-7.1 0-12.9-5.8-12.9-12.9s5.8-12.9 12.9-12.9h32.3c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H77.6z" />
    </svg>
  )
}

function Microsoft({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 23 23" aria-hidden="true">
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="12" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="12" width="10" height="10" fill="#00A4EF" />
      <rect x="12" y="12" width="10" height="10" fill="#FFB900" />
    </svg>
  )
}

export default function BrandLogo({ brand, size = 24 }: { brand: Brand; size?: number }) {
  if (brand === 'slack') return <Slack size={size} />
  if (brand === 'microsoft') return <Microsoft size={size} />
  if (brand === 'biometric') return <FingerprintPattern size={size} strokeWidth={1.75} className="text-ink" aria-hidden="true" />
  if (brand === 'tally') {
    return (
      <span
        aria-hidden="true"
        className="flex items-center justify-center rounded-md bg-ink font-semibold text-white"
        style={{ width: size, height: size, fontSize: size * 0.55 }}
      >
        T
      </span>
    )
  }
  const icon = SIMPLE[brand]
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={icon.path} fill={`#${icon.hex}`} />
    </svg>
  )
}
