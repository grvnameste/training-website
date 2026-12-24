import { NextResponse } from 'next/server'
import { toErrorResponse } from '@/lib/http/errors'
import { getPublicCertificateByToken } from '@/lib/services/certificate-service'

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params
    const certificate = await getPublicCertificateByToken(token)

    if (!certificate) {
      return NextResponse.json(
        { error: 'Certificate not found', code: 'NOT_FOUND' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } }
      )
    }

    return NextResponse.json(
      { certificate },
      { headers: { 'Cache-Control': 'no-store' } }
    )
  } catch (error) {
    return toErrorResponse(error)
  }
}
