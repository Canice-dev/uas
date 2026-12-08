import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

const createdAt = () =>
  timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())

export const attendanceStatus = pgEnum('attendance_status', [
  'present',
  'late',
  'absent',
])
export const sessionStatus = pgEnum('session_status', ['open', 'closed'])
export const syncStatus = pgEnum('sync_status', [
  'running',
  'succeeded',
  'failed',
])
export const alertSeverity = pgEnum('alert_severity', [
  'info',
  'warning',
  'error',
])
export const devicePlatform = pgEnum('device_platform', [
  'ios',
  'android',
  'web',
])
export const alertActorType = pgEnum('alert_actor_type', [
  'lecturer',
  'department_admin',
  'system',
])

export const faculties = pgTable('faculties', {
  id: uuid('id').defaultRandom().primaryKey(),
  externalId: varchar('external_id', { length: 160 }).unique(),
  name: varchar('name', { length: 200 }).notNull().unique(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const departments = pgTable(
  'departments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    externalId: varchar('external_id', { length: 160 }).unique(),
    name: varchar('name', { length: 200 }).notNull(),
    facultyId: uuid('faculty_id')
      .notNull()
      .references(() => faculties.id),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('departments_faculty_name_unique').on(
      table.facultyId,
      table.name,
    ),
  ],
)

export const students = pgTable(
  'students',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    externalId: varchar('external_id', { length: 160 }).unique(),
    matricNumber: varchar('matric_number', { length: 80 }).notNull(),
    fullName: varchar('full_name', { length: 200 }).notNull(),
    departmentId: uuid('department_id')
      .notNull()
      .references(() => departments.id),
    programme: varchar('programme', { length: 200 }).notNull(),
    level: integer('level'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('students_matric_number_unique').on(table.matricNumber),
    index('students_department_id_idx').on(table.departmentId),
  ],
)

export const faceReferences = pgTable(
  'face_references',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id),
    storageKey: text('storage_key').notNull(),
    source: varchar('source', { length: 80 }).notNull(),
    consentRecordedAt: timestamp('consent_recorded_at', {
      withTimezone: true,
    }).notNull(),
    consentRecordKey: text('consent_record_key'),
    replacedAt: timestamp('replaced_at', { withTimezone: true }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex('face_references_storage_key_unique').on(table.storageKey),
    index('face_references_student_id_idx').on(table.studentId),
  ],
)

export const lecturers = pgTable(
  'lecturers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    externalId: varchar('external_id', { length: 160 }).unique(),
    fullName: varchar('full_name', { length: 200 }).notNull(),
    email: varchar('email', { length: 320 }).notNull().unique(),
    departmentId: uuid('department_id')
      .notNull()
      .references(() => departments.id),
    passwordHash: text('password_hash'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('lecturers_department_id_idx').on(table.departmentId)],
)

export const departmentAdmins = pgTable(
  'department_admins',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    fullName: varchar('full_name', { length: 200 }).notNull(),
    email: varchar('email', { length: 320 }).notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    departmentId: uuid('department_id')
      .notNull()
      .references(() => departments.id),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('department_admins_department_id_idx').on(table.departmentId),
  ],
)

export const courses = pgTable('courses', {
  id: uuid('id').defaultRandom().primaryKey(),
  externalId: varchar('external_id', { length: 160 }).unique(),
  code: varchar('code', { length: 40 }).notNull(),
  title: varchar('title', { length: 240 }).notNull(),
  departmentId: uuid('department_id')
    .notNull()
    .references(() => departments.id),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const courseOfferings = pgTable(
  'course_offerings',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    externalId: varchar('external_id', { length: 160 }).unique(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id),
    academicYear: varchar('academic_year', { length: 20 }).notNull(),
    semester: varchar('semester', { length: 40 }).notNull(),
    section: varchar('section', { length: 40 }).notNull().default('A'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('course_offerings_term_unique').on(
      table.courseId,
      table.academicYear,
      table.semester,
      table.section,
    ),
    index('course_offerings_course_id_idx').on(table.courseId),
  ],
)

export const lecturerAssignments = pgTable(
  'lecturer_assignments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    externalId: varchar('external_id', { length: 160 }).unique(),
    courseOfferingId: uuid('course_offering_id')
      .notNull()
      .references(() => courseOfferings.id),
    lecturerId: uuid('lecturer_id')
      .notNull()
      .references(() => lecturers.id),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex('lecturer_assignments_offering_lecturer_unique').on(
      table.courseOfferingId,
      table.lecturerId,
    ),
    index('lecturer_assignments_lecturer_id_idx').on(table.lecturerId),
  ],
)

export const enrollments = pgTable(
  'enrollments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    externalId: varchar('external_id', { length: 160 }).unique(),
    courseOfferingId: uuid('course_offering_id')
      .notNull()
      .references(() => courseOfferings.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex('enrollments_offering_student_unique').on(
      table.courseOfferingId,
      table.studentId,
    ),
    index('enrollments_student_id_idx').on(table.studentId),
  ],
)

export const classrooms = pgTable('classrooms', {
  id: uuid('id').defaultRandom().primaryKey(),
  externalId: varchar('external_id', { length: 160 }).unique(),
  name: varchar('name', { length: 160 }).notNull(),
  latitude: real('latitude').notNull(),
  longitude: real('longitude').notNull(),
  radiusMeters: integer('radius_meters').notNull(),
  requiredAccuracyMeters: integer('required_accuracy_meters')
    .notNull()
    .default(50),
  departmentId: uuid('department_id').references(() => departments.id),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const attendanceSessions = pgTable(
  'attendance_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    courseOfferingId: uuid('course_offering_id')
      .notNull()
      .references(() => courseOfferings.id),
    lecturerId: uuid('lecturer_id')
      .notNull()
      .references(() => lecturers.id),
    classroomId: uuid('classroom_id').references(() => classrooms.id),
    classroomNameSnapshot: varchar('classroom_name_snapshot', { length: 160 }),
    latitudeSnapshot: real('latitude_snapshot'),
    longitudeSnapshot: real('longitude_snapshot'),
    radiusMetersSnapshot: integer('radius_meters_snapshot'),
    plannedEndAt: timestamp('planned_end_at', { withTimezone: true }).notNull(),
    openedAt: timestamp('opened_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    closedAt: timestamp('closed_at', { withTimezone: true }),
    status: sessionStatus('status').notNull().default('open'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('attendance_sessions_offering_status_idx').on(
      table.courseOfferingId,
      table.status,
    ),
    index('attendance_sessions_lecturer_id_idx').on(table.lecturerId),
  ],
)

export const attendanceRecords = pgTable(
  'attendance_records',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => attendanceSessions.id),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id),
    status: attendanceStatus('status').notNull(),
    checkedInAt: timestamp('checked_in_at', { withTimezone: true }),
    faceVerified: boolean('face_verified').notNull().default(false),
    locationVerified: boolean('location_verified').notNull().default(false),
    resultMetadata: jsonb('result_metadata').$type<Record<string, unknown>>(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('attendance_records_session_student_unique').on(
      table.sessionId,
      table.studentId,
    ),
    index('attendance_records_student_id_idx').on(table.studentId),
  ],
)

export const attendanceAuditEvents = pgTable(
  'attendance_audit_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    attendanceRecordId: uuid('attendance_record_id')
      .notNull()
      .references(() => attendanceRecords.id),
    actorType: alertActorType('actor_type').notNull(),
    lecturerId: uuid('lecturer_id').references(() => lecturers.id),
    departmentAdminId: uuid('department_admin_id').references(
      () => departmentAdmins.id,
    ),
    previousStatus: attendanceStatus('previous_status'),
    newStatus: attendanceStatus('new_status').notNull(),
    reason: text('reason').notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index('attendance_audit_record_id_idx').on(table.attendanceRecordId),
    index('attendance_audit_created_at_idx').on(table.createdAt),
  ],
)

export const syncRuns = pgTable(
  'sync_runs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    status: syncStatus('status').notNull().default('running'),
    startedAt: timestamp('started_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    departmentsProcessed: integer('departments_processed')
      .notNull()
      .default(0),
    facultiesProcessed: integer('faculties_processed').notNull().default(0),
    studentsProcessed: integer('students_processed').notNull().default(0),
    lecturersProcessed: integer('lecturers_processed').notNull().default(0),
    coursesProcessed: integer('courses_processed').notNull().default(0),
    enrollmentsProcessed: integer('enrollments_processed')
      .notNull()
      .default(0),
    errorSummary: text('error_summary'),
    createdAt: createdAt(),
  },
  (table) => [index('sync_runs_started_at_idx').on(table.startedAt)],
)

export const pushTokens = pgTable(
  'push_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    token: text('token').notNull().unique(),
    platform: devicePlatform('platform').notNull(),
    studentId: uuid('student_id').references(() => students.id),
    lecturerId: uuid('lecturer_id').references(() => lecturers.id),
    departmentAdminId: uuid('department_admin_id').references(
      () => departmentAdmins.id,
    ),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: createdAt(),
  },
  (table) => [
    index('push_tokens_student_id_idx').on(table.studentId),
    index('push_tokens_lecturer_id_idx').on(table.lecturerId),
  ],
)

export const adminAlerts = pgTable(
  'admin_alerts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    departmentId: uuid('department_id').references(() => departments.id),
    severity: alertSeverity('severity').notNull().default('info'),
    title: varchar('title', { length: 200 }).notNull(),
    message: text('message').notNull(),
    source: varchar('source', { length: 100 }),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [
    index('admin_alerts_department_id_idx').on(table.departmentId),
    index('admin_alerts_created_at_idx').on(table.createdAt),
  ],
)
