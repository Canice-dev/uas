import { v2 as cloudinary } from 'cloudinary'
import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import { NextResponse } from 'next/server'

import { db } from '@/db'
import { faceReferences, students } from '@/db/schema'

export const runtime = 'nodejs'

const privateCloudinary = cloudinary
privateCloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export async function POST(request: Request) {
  let matricNumber: unknown
  try {
    const body = (await request.json()) as { matricNumber?: unknown }
    matricNumber = body.matricNumber
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }

  if (typeof matricNumber !== 'string' || matricNumber.trim().length < 4) {
    return NextResponse.json({ error: 'Enter a valid matric number.' }, { status: 400 })
  }

  const normalizedMatric = matricNumber.trim().toUpperCase()
  const [reference] = await db
    .select({ storageKey: faceReferences.storageKey })
    .from(students)
    .innerJoin(faceReferences, eq(faceReferences.studentId, students.id))
    .where(
      and(
        sql`upper(${students.matricNumber}) = ${normalizedMatric}`,
        eq(students.isActive, true),
        isNull(faceReferences.replacedAt),
        isNull(faceReferences.deletedAt),
      ),
    )
    .orderBy(desc(faceReferences.createdAt))
    .limit(1)

  if (!reference) {
    return NextResponse.json(
      { error: 'No active face reference is registered for this matric number.' },
      { status: 404 },
    )
  }

  try {
    const resource = await privateCloudinary.api.resource(reference.storageKey, {
      resource_type: 'image',
      type: 'authenticated',
    })
    if (typeof resource.format !== 'string' || !resource.format) {
      throw new Error('The stored face reference has no image format.')
    }
    const expiresAt = Math.floor(Date.now() / 1000) + 60
    const referenceUrl = privateCloudinary.utils.private_download_url(
      reference.storageKey,
      resource.format,
      {
        resource_type: 'image',
        type: 'authenticated',
        expires_at: expiresAt,
      },
    )

    return NextResponse.json(
      { referenceUrl, expiresAt },
      { headers: { 'Cache-Control': 'no-store, private' } },
    )
  } catch {
    return NextResponse.json(
      { error: 'The face reference is temporarily unavailable.' },
      { status: 503 },
    )
  }
}
