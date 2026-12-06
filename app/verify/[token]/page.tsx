import type { Metadata } from 'next'
import Link from 'next/link'
import { BadgeCheck, ShieldAlert, ShieldX } from 'lucide-react'
import { getPublicCertificateByToken } from '@/lib/services/certificate-service'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Certificate verification | ReadNRevise',
  description: 'Verify a ReadNRevise course certificate.',
  robots: { index: false, follow: false },
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function formatIssueDate(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return isoDate
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const certificate = await getPublicCertificateByToken(token)

  if (!certificate) {
    return (
      <Shell>
        <div className="flex items-center gap-3">
          <ShieldX className="h-8 w-8 text-slate-400" />
          <div>
            <h1 className="text-xl font-bold text-slate-900">Certificate not found</h1>
            <p className="text-sm text-slate-500">
              We could not match this verification link to an issued certificate.
            </p>
          </div>
        </div>
        <p className="mt-6 text-sm text-slate-600">
          Check that the link was copied completely. If the problem continues, contact the institute
          that issued the certificate.
        </p>
      </Shell>
    )
  }

  const revoked = certificate.status === 'revoked'
  const issueDate = formatIssueDate(certificate.issuedAt)

  return (
    <Shell>
      <div className="flex items-start gap-3">
        {revoked ? (
          <ShieldAlert className="mt-1 h-8 w-8 text-red-500" />
        ) : (
          <BadgeCheck className="mt-1 h-8 w-8 text-emerald-600" />
        )}
        <div>
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              revoked ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {revoked ? 'Revoked' : 'Valid'}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            {revoked ? 'This certificate has been revoked' : 'Certificate verified'}
          </h1>
          <p className="text-sm text-slate-500">
            {revoked
              ? 'The certificate was issued by ReadNRevise but is no longer valid.'
              : 'This certificate was issued by ReadNRevise.'}
          </p>
        </div>
      </div>

      <dl className="mt-8 divide-y divide-slate-100 rounded-2xl border border-slate-200">
        <Row label="Name" value={certificate.studentName} />
        <Row label="Course" value={certificate.courseName} />
        <Row label="Issue date" value={issueDate} />
        <Row label="Status" value={revoked ? 'Revoked' : 'Valid'} />
      </dl>

      <p className="mt-6 text-xs text-slate-400">Certificate serial: {certificate.serial}</p>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center bg-slate-50 px-6 py-16">
      <div className="w-full max-w-xl">
        <Link href="/" className="mb-8 block text-lg font-black tracking-tight text-slate-900">
          ReadNRevise
        </Link>
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">{children}</div>
      </div>
    </main>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <dt className="text-xs font-bold uppercase tracking-widest text-slate-400">{label}</dt>
      <dd className="text-sm font-semibold text-slate-900">{value}</dd>
    </div>
  )
}
