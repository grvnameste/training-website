import { NextResponse } from 'next/server'
import {
  formatCertificateDate,
  generateCertificatePDF,
} from '@/lib/certificates/generatePdf'
import { getCertificateVerificationUrl } from '@/lib/certificates/tokens'
import { getAuthContext } from '@/lib/auth/server'
import { getIssuedCertificate } from '@/lib/services/certificate-service'

export async function GET(req: Request) {
  const context = await getAuthContext()
  if (!context) {
    return new NextResponse('Unauthorized', { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const courseId = searchParams.get('courseId')

  if (!courseId) {
    return new NextResponse('Missing courseId', { status: 400 })
  }

  const certificate = await getIssuedCertificate(context.profile.id, courseId)
  if (!certificate) {
    return new NextResponse('Not issued', { status: 403 })
  }

  const verificationUrl = getCertificateVerificationUrl(certificate.verificationToken)

  const pdfBuffer = await generateCertificatePDF({
    studentName: certificate.studentName,
    courseName: certificate.courseName,
    issueDate: formatCertificateDate(certificate.issuedAt),
    serial: certificate.serial,
    verificationUrl,
  })

  return new NextResponse(new Uint8Array(pdfBuffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename=certificate-${certificate.serial}.pdf`,
      'Cache-Control': 'no-store',
    },
  })
}
