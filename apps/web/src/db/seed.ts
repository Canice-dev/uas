import "dotenv/config";

import { randomBytes, scrypt as scryptCallback } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

const accounts = {
  admin: {
    email: "caniceaba@gmail.com",
    fullName: "Computer Science Department Admin",
    password: process.env.SEED_ADMIN_PASSWORD,
  },
  lecturers: [
    {
      externalId: "demo-lecturer-1",
      email: "ceecanice@gmail.com",
      fullName: "Demo Lecturer One",
      password: process.env.SEED_LECTURER_ONE_PASSWORD,
    },
    {
      externalId: "demo-lecturer-2",
      email: "canice404@gmail.com",
      fullName: "Demo Lecturer Two",
      password: process.env.SEED_LECTURER_TWO_PASSWORD,
    },
  ],
};

function requirePassword(name: string, value: string | undefined) {
  if (!value || value.length < 12) {
    throw new Error(
      `${name} must be set to a password of at least 12 characters.`,
    );
  }

  return value;
}

function hashPassword(password: string) {
  const salt = randomBytes(16);

  return new Promise<string>((resolve, reject) => {
    scryptCallback(password, salt, 64, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(`scrypt$${salt.toString("hex")}$${derivedKey.toString("hex")}`);
    });
  });
}

async function seed() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL must be set before running the demo seed.");
  }

  const adminPassword = requirePassword(
    "SEED_ADMIN_PASSWORD",
    accounts.admin.password,
  );
  const lecturerPasswords = accounts.lecturers.map((lecturer, index) =>
    requirePassword(
      `SEED_LECTURER_${index === 0 ? "ONE" : "TWO"}_PASSWORD`,
      lecturer.password,
    ),
  );
  const adminPasswordHash = await hashPassword(adminPassword);

  const sql = neon(connectionString);
  const db = drizzle({ client: sql });

  const [faculty] = await db
    .insert(schema.faculties)
    .values({ externalId: "demo-faculty", name: "Faculty of Physical science" })
    .onConflictDoUpdate({
      target: schema.faculties.externalId,
      set: { name: "Faculty of Physical science", updatedAt: new Date() },
    })
    .returning({ id: schema.faculties.id });

  const [department] = await db
    .insert(schema.departments)
    .values({
      externalId: "demo-department",
      name: "Demo Computer Science Department",
      facultyId: faculty.id,
    })
    .onConflictDoUpdate({
      target: schema.departments.externalId,
      set: {
        name: "Demo Computer Science Department",
        facultyId: faculty.id,
        updatedAt: new Date(),
      },
    })
    .returning({ id: schema.departments.id });

  await db
    .insert(schema.departmentAdmins)
    .values({
      fullName: accounts.admin.fullName,
      email: accounts.admin.email,
      passwordHash: adminPasswordHash,
      departmentId: department.id,
    })
    .onConflictDoUpdate({
      target: schema.departmentAdmins.email,
      set: {
        fullName: accounts.admin.fullName,
        passwordHash: adminPasswordHash,
        departmentId: department.id,
        isActive: true,
        updatedAt: new Date(),
      },
    });

  for (const [index, lecturer] of accounts.lecturers.entries()) {
    const passwordHash = await hashPassword(lecturerPasswords[index]);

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
      });
  }

  console.info("Demo accounts seeded:");
  console.info(`  Department admin: ${accounts.admin.email}`);
  for (const lecturer of accounts.lecturers) {
    console.info(`  Lecturer: ${lecturer.email}`);
  }
}

seed().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Demo seed failed.");
  process.exitCode = 1;
});
