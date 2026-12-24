import { randomBytes } from 'node:crypto'

const DEFAULT_APP_URL = 'https://readnrevise.com'

/**
 * Random, URL-safe token used as the public verification identifier.
 * 24 bytes -> 32 characters of base64url, unguessable but short enough for a QR code.
 */
export function createVerificationToken(): string {
  return randomBytes(24).toString('base64url')
}

/** Human-readable certificate serial, e.g. RNR-2026-4F9A2C1B. */
export function createCertificateSerial(issuedAt: Date = new Date()): string {
  const year = issuedAt.getUTCFullYear()
  const suffix = randomBytes(4).toString('hex').toUpperCase()
  return `RNR-${year}-${suffix}`
}

function resolveAppBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.APP_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL.trim()}` : '')
  return (configured || DEFAULT_APP_URL).replace(/\/+$/, '')
}

export function getCertificateVerificationUrl(token: string): string {
  return `${resolveAppBaseUrl()}/verify/${encodeURIComponent(token)}`
}
