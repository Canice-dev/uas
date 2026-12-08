import 'dotenv/config'

import { randomBytes, scrypt as scryptCallback } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { basename, extname, resolve } from 'node:path'
import { neon } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-http'

import * as schema from './schema'

const demoAccounts = {
  admin: {
    email: 'admin@demo.uas.test',
    fullName: 'Demo Department Admin',
    password: process.env.SEED_ADMIN_PASSWORD,
  },
  lecturers: [
    {
      externalId: 'demo-lecturer-1',
      email: 'lecturer.one@demo.uas.test',
      fullName: 'Demo Lecturer One',
      password: process.env.SEED_LECTURER_ONE_PASSWORD,
    },
    {
      externalId: 'demo-lecturer-2',
      email: 'lecturer.two@demo.uas.test',
      fullName: 'Demo Lecturer Two',
      password: process.env.SEED_LECTURER_TWO_PASSWORD,
    },
  ],
}

const student = {
  externalId: process.env.SEED_STUDENT_EXTERNAL_ID ?? 'demo-student-1',
  matricNumber: process.env.SEED_STUDENT_MATRIC_NUMBER ?? 'DEMO-0001',
  fullName: process.env.SEED_STUDENT_NAME ?? 'Demo Student',
  programme: process.env.SEED_STUDENT_PROGRAMME ?? 'Computer Science',
  level: Number(process.env.SEED_STUDENT_LEVEL ?? '300'),
  referenceImagePath: process.env.SEED_STUDENT_REFERENCE_IMAGE,
}

const cloudinary = {
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
}

const maximumReferenceImageBytes = 10 * 1024 * 1024
const allowedImageTypes: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
}

function requirePassword(name: string, value: string | undefined) {
  if (!value || value.length < 12) {
    throw new Error(`${name} must be set to a password of at least 12 characters.`)
  }

  return value
}

function hashPassword(password: string) {
  const salt = randomBytes(16)

  return new Promise<string>((resolveHash, reject) => {
    scryptCallback(password, salt, 64, (error, derivedKey) => {
      if (error) {
        reject(error)
        return
      }

      resolveHash(`scrypt$${salt.toString('hex')}$${derivedKey.toString('hex')}`)
    })
  })
}

async function loadReferenceImage() {
  if (!student.referenceImagePath) {
    throw new Error('SEED_STUDENT_REFERENCE_IMAGE must point to your face photo.')
  }

  const filePath = resolve(student.referenceImagePath)
  const contentType = allowedImageTypes[extname(filePath).toLowerCase()]
  if (!contentType) {
    throw new Error('The face reference must be a JPEG, PNG, or WebP image.')
  }

  const bytes = await readFile(filePath)
  if (bytes.byteLength === 0 || bytes.byteLength > maximumReferenceImageBytes) {
    throw new Error('The face reference must be non-empty and no larger than 10 MB.')
  }

  return { bytes, contentType, fileName: basename(filePath) }
}

async function uploadAuthenticatedReference(
  publicId: string,
  image: Awaited<ReturnType<typeof loadReferenceImage>>,
) {
  const { cloudName, apiKey, apiSecret } = cloudinary
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET before seeding the student.',
    )
  }

  const form = new FormData()
  form.set(
    'file',
    new Blob([new Uint8Array(image.bytes)], { type: image.contentType }),
    image.fileName,
  )
  form.set('public_id', publicId)
  form.set('type', 'authenticated')
  form.set('overwrite', 'true')

  const authorization = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
    {
      method: 'POST',
      headers: { Authorization: `Basic ${authorization}` },
      body: form,
    },
  )

  if (!response.ok) {
    throw new Error(`Cloudinary upload failed with HTTP ${response.status}.`)
  }

  const result = (await response.json()) as { public_id?: unknown }
  if (result.public_id !== publicId) {
    throw new Error('Cloudinary returned an unexpected asset ID.')
  }

  return publicId
}

async function seed() {
  const studentOnly = process.argv[2] === 'student'
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL must be set before running the demo seed.')
  }

  if (!Number.isInteger(student.level) || student.level < 1) {
    throw new Error('SEED_STUDENT_LEVEL must be a positive integer.')
  }

  // Validate the image and Cloudinary credentials before writing any database rows.
  const image = await loadReferenceImage()
  if (!cloudinary.cloudName || !cloudinary.apiKey || !cloudinary.apiSecret) {
    throw new Error(
      'Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET before seeding the student.',
    )
  }

  let adminPasswordHash: string | undefined
  let lecturerPasswordHashes: string[] = []
  if (!studentOnly) {
    const adminPassword = requirePassword(
      'SEED_ADMIN_PASSWORD',
      demoAccounts.admin.password,
    )
    const lecturerPasswords = demoAccounts.lecturers.map((lecturer, index) =>
      requirePassword(
        `SEED_LECTURER_${index === 0 ? 'ONE' : 'TWO'}_PASSWORD`,
        lecturer.password,
      ),
    )

    adminPasswordHash = await hashPassword(adminPassword)
    lecturerPasswordHashes = await Promise.all(lecturerPasswords.map(hashPassword))
  }

  const sql = neon(connectionString)
  const db = drizzle({ client: sql })

  const [faculty] = await db
    .insert(schema.faculties)
    .values({ externalId: 'demo-faculty', name: 'Demo Faculty of Computing' })
    .onConflictDoUpdate({
      target: schema.faculties.externalId,
      set: { name: 'Demo Faculty of Computing', updatedAt: new Date() },
    })
    .returning({ id: schema.faculties.id })

  const [department] = await db
    .insert(schema.departments)
    .values({
      externalId: 'demo-department',
      name: 'Demo Computer Science Department',
      facultyId: faculty.id,
    })
    .onConflictDoUpdate({
      target: schema.departments.externalId,
      set: {
        name: 'Demo Computer Science Department',
        facultyId: faculty.id,
        updatedAt: new Date(),
      },
    })
    .returning({ id: schema.departments.id })

  if (!studentOnly && adminPasswordHash) {
    await db
      .insert(schema.departmentAdmins)
      .values({
        fullName: demoAccounts.admin.fullName,
        email: demoAccounts.admin.email,
        passwordHash: adminPasswordHash,
        departmentId: department.id,
      })
      .onConflictDoUpdate({
        target: schema.departmentAdmins.email,
        set: {
          fullName: demoAccounts.admin.fullName,
          passwordHash: adminPasswordHash,
          departmentId: department.id,
          isActive: true,
          updatedAt: new Date(),
        },
      })

    for (const [index, lecturer] of demoAccounts.lecturers.entries()) {
      const passwordHash = lecturerPasswordHashes[index]

      await db
        .insert(schema.lecturers)
        .values({
          externalId: lecturer.externalId,
          fullName: lecturer.fullName,
          email: lecturer.email,
          departmentId: department.id,
          passwordHash,
        })
        .onConflictDoUpdate({
          target: schema.lecturers.externalId,
          set: {
            fullName: lecturer.fullName,
            email: lecturer.email,
            departmentId: department.id,
            passwordHash,
            isActive: true,
            updatedAt: new Date(),
          },
        })
    }
  }

  const [seededStudent] = await db
    .insert(schema.students)
    .values({
      externalId: student.externalId,
      matricNumber: student.matricNumber,
      fullName: student.fullName,
      departmentId: department.id,
      programme: student.programme,
      level: student.level,
    })
    .onConflictDoUpdate({
      target: schema.students.externalId,
      set: {
        matricNumber: student.matricNumber,
        fullName: student.fullName,
        departmentId: department.id,
        programme: student.programme,
        level: student.level,
        isActive: true,
        updatedAt: new Date(),
      },
    })
    .returning({ id: schema.students.id })

  const publicId = `uas-demo/face-references/${seededStudent.id}/reference`
  const storageKey = await uploadAuthenticatedReference(publicId, image)

  await db
    .insert(schema.faceReferences)
    .values({
      studentId: seededStudent.id,
      storageKey,
      source: 'cloudinary_authenticated',
      consentRecordedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: schema.faceReferences.storageKey,
      set: {
        studentId: seededStudent.id,
        source: 'cloudinary_authenticated',
        replacedAt: new Date(),
        deletedAt: null,
      },
    })

  console.info(`Seeded one student: ${student.matricNumber} (${student.fullName})`)
  console.info('Uploaded and linked one authenticated Cloudinary face reference.')
  if (!studentOnly) {
    console.info(`Department admin: ${demoAccounts.admin.email}`)
    for (const lecturer of demoAccounts.lecturers) {
      console.info(`Lecturer: ${lecturer.email}`)
    }
  }
}

seed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Demo seed failed.')
  process.exitCode = 1
})
