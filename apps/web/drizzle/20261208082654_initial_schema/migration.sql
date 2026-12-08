CREATE TYPE "alert_actor_type" AS ENUM('lecturer', 'department_admin', 'system');--> statement-breakpoint
CREATE TYPE "alert_severity" AS ENUM('info', 'warning', 'error');--> statement-breakpoint
CREATE TYPE "attendance_status" AS ENUM('present', 'late', 'absent');--> statement-breakpoint
CREATE TYPE "device_platform" AS ENUM('ios', 'android', 'web');--> statement-breakpoint
CREATE TYPE "session_status" AS ENUM('open', 'closed');--> statement-breakpoint
CREATE TYPE "sync_status" AS ENUM('running', 'succeeded', 'failed');--> statement-breakpoint
CREATE TABLE "admin_alerts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"department_id" uuid,
	"severity" "alert_severity" DEFAULT 'info'::"alert_severity" NOT NULL,
	"title" varchar(200) NOT NULL,
	"message" text NOT NULL,
	"source" varchar(100),
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance_audit_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"attendance_record_id" uuid NOT NULL,
	"actor_type" "alert_actor_type" NOT NULL,
	"lecturer_id" uuid,
	"department_admin_id" uuid,
	"previous_status" "attendance_status",
	"new_status" "attendance_status" NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"session_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"status" "attendance_status" NOT NULL,
	"checked_in_at" timestamp with time zone,
	"face_verified" boolean DEFAULT false NOT NULL,
	"location_verified" boolean DEFAULT false NOT NULL,
	"result_metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "attendance_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"course_offering_id" uuid NOT NULL,
	"lecturer_id" uuid NOT NULL,
	"classroom_id" uuid,
	"classroom_name_snapshot" varchar(160),
	"latitude_snapshot" real,
	"longitude_snapshot" real,
	"radius_meters_snapshot" integer,
	"planned_end_at" timestamp with time zone NOT NULL,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	"status" "session_status" DEFAULT 'open'::"session_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "classrooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"external_id" varchar(160) UNIQUE,
	"name" varchar(160) NOT NULL,
	"latitude" real NOT NULL,
	"longitude" real NOT NULL,
	"radius_meters" integer NOT NULL,
	"required_accuracy_meters" integer DEFAULT 50 NOT NULL,
	"department_id" uuid,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "course_offerings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"external_id" varchar(160) UNIQUE,
	"course_id" uuid NOT NULL,
	"academic_year" varchar(20) NOT NULL,
	"semester" varchar(40) NOT NULL,
	"section" varchar(40) DEFAULT 'A' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "courses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"external_id" varchar(160) UNIQUE,
	"code" varchar(40) NOT NULL,
	"title" varchar(240) NOT NULL,
	"department_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "department_admins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"full_name" varchar(200) NOT NULL,
	"email" varchar(320) NOT NULL UNIQUE,
	"password_hash" text NOT NULL,
	"department_id" uuid NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "departments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"external_id" varchar(160) UNIQUE,
	"name" varchar(200) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enrollments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"external_id" varchar(160) UNIQUE,
	"course_offering_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "face_references" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"student_id" uuid NOT NULL,
	"storage_key" text NOT NULL,
	"source" varchar(80) NOT NULL,
	"consent_recorded_at" timestamp with time zone NOT NULL,
	"consent_record_key" text,
	"replaced_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lecturer_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"external_id" varchar(160) UNIQUE,
	"course_offering_id" uuid NOT NULL,
	"lecturer_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "lecturers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"external_id" varchar(160) UNIQUE,
	"full_name" varchar(200) NOT NULL,
	"email" varchar(320) NOT NULL UNIQUE,
	"department_id" uuid NOT NULL,
	"password_hash" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "push_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"token" text NOT NULL UNIQUE,
	"platform" "device_platform" NOT NULL,
	"student_id" uuid,
	"lecturer_id" uuid,
	"department_admin_id" uuid,
	"last_used_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "students" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"external_id" varchar(160) UNIQUE,
	"matric_number" varchar(80) NOT NULL,
	"full_name" varchar(200) NOT NULL,
	"department_id" uuid NOT NULL,
	"programme" varchar(200) NOT NULL,
	"level" integer,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sync_runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"status" "sync_status" DEFAULT 'running'::"sync_status" NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"departments_processed" integer DEFAULT 0 NOT NULL,
	"students_processed" integer DEFAULT 0 NOT NULL,
	"lecturers_processed" integer DEFAULT 0 NOT NULL,
	"courses_processed" integer DEFAULT 0 NOT NULL,
	"enrollments_processed" integer DEFAULT 0 NOT NULL,
	"error_summary" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "admin_alerts_department_id_idx" ON "admin_alerts" ("department_id");--> statement-breakpoint
CREATE INDEX "admin_alerts_created_at_idx" ON "admin_alerts" ("created_at");--> statement-breakpoint
CREATE INDEX "attendance_audit_record_id_idx" ON "attendance_audit_events" ("attendance_record_id");--> statement-breakpoint
CREATE INDEX "attendance_audit_created_at_idx" ON "attendance_audit_events" ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "attendance_records_session_student_unique" ON "attendance_records" ("session_id","student_id");--> statement-breakpoint
CREATE INDEX "attendance_records_student_id_idx" ON "attendance_records" ("student_id");--> statement-breakpoint
CREATE INDEX "attendance_sessions_offering_status_idx" ON "attendance_sessions" ("course_offering_id","status");--> statement-breakpoint
CREATE INDEX "attendance_sessions_lecturer_id_idx" ON "attendance_sessions" ("lecturer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "course_offerings_term_unique" ON "course_offerings" ("course_id","academic_year","semester","section");--> statement-breakpoint
CREATE INDEX "course_offerings_course_id_idx" ON "course_offerings" ("course_id");--> statement-breakpoint
CREATE INDEX "department_admins_department_id_idx" ON "department_admins" ("department_id");--> statement-breakpoint
CREATE UNIQUE INDEX "enrollments_offering_student_unique" ON "enrollments" ("course_offering_id","student_id");--> statement-breakpoint
CREATE INDEX "enrollments_student_id_idx" ON "enrollments" ("student_id");--> statement-breakpoint
CREATE INDEX "face_references_student_id_idx" ON "face_references" ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "lecturer_assignments_offering_lecturer_unique" ON "lecturer_assignments" ("course_offering_id","lecturer_id");--> statement-breakpoint
CREATE INDEX "lecturer_assignments_lecturer_id_idx" ON "lecturer_assignments" ("lecturer_id");--> statement-breakpoint
CREATE INDEX "lecturers_department_id_idx" ON "lecturers" ("department_id");--> statement-breakpoint
CREATE INDEX "push_tokens_student_id_idx" ON "push_tokens" ("student_id");--> statement-breakpoint
CREATE INDEX "push_tokens_lecturer_id_idx" ON "push_tokens" ("lecturer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "students_matric_number_unique" ON "students" ("matric_number");--> statement-breakpoint
CREATE INDEX "students_department_id_idx" ON "students" ("department_id");--> statement-breakpoint
CREATE INDEX "sync_runs_started_at_idx" ON "sync_runs" ("started_at");--> statement-breakpoint
ALTER TABLE "admin_alerts" ADD CONSTRAINT "admin_alerts_department_id_departments_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id");--> statement-breakpoint
ALTER TABLE "attendance_audit_events" ADD CONSTRAINT "attendance_audit_events_gcndjCkyVrai_fkey" FOREIGN KEY ("attendance_record_id") REFERENCES "attendance_records"("id");--> statement-breakpoint
ALTER TABLE "attendance_audit_events" ADD CONSTRAINT "attendance_audit_events_lecturer_id_lecturers_id_fkey" FOREIGN KEY ("lecturer_id") REFERENCES "lecturers"("id");--> statement-breakpoint
ALTER TABLE "attendance_audit_events" ADD CONSTRAINT "attendance_audit_events_jdK7IAMygYOc_fkey" FOREIGN KEY ("department_admin_id") REFERENCES "department_admins"("id");--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_session_id_attendance_sessions_id_fkey" FOREIGN KEY ("session_id") REFERENCES "attendance_sessions"("id");--> statement-breakpoint
ALTER TABLE "attendance_records" ADD CONSTRAINT "attendance_records_student_id_students_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id");--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_course_offering_id_course_offerings_id_fkey" FOREIGN KEY ("course_offering_id") REFERENCES "course_offerings"("id");--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_lecturer_id_lecturers_id_fkey" FOREIGN KEY ("lecturer_id") REFERENCES "lecturers"("id");--> statement-breakpoint
ALTER TABLE "attendance_sessions" ADD CONSTRAINT "attendance_sessions_classroom_id_classrooms_id_fkey" FOREIGN KEY ("classroom_id") REFERENCES "classrooms"("id");--> statement-breakpoint
ALTER TABLE "classrooms" ADD CONSTRAINT "classrooms_department_id_departments_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id");--> statement-breakpoint
ALTER TABLE "course_offerings" ADD CONSTRAINT "course_offerings_course_id_courses_id_fkey" FOREIGN KEY ("course_id") REFERENCES "courses"("id");--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_department_id_departments_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id");--> statement-breakpoint
ALTER TABLE "department_admins" ADD CONSTRAINT "department_admins_department_id_departments_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id");--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_course_offering_id_course_offerings_id_fkey" FOREIGN KEY ("course_offering_id") REFERENCES "course_offerings"("id");--> statement-breakpoint
ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_student_id_students_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id");--> statement-breakpoint
ALTER TABLE "face_references" ADD CONSTRAINT "face_references_student_id_students_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id");--> statement-breakpoint
ALTER TABLE "lecturer_assignments" ADD CONSTRAINT "lecturer_assignments_i0zQpdv83mXy_fkey" FOREIGN KEY ("course_offering_id") REFERENCES "course_offerings"("id");--> statement-breakpoint
ALTER TABLE "lecturer_assignments" ADD CONSTRAINT "lecturer_assignments_lecturer_id_lecturers_id_fkey" FOREIGN KEY ("lecturer_id") REFERENCES "lecturers"("id");--> statement-breakpoint
ALTER TABLE "lecturers" ADD CONSTRAINT "lecturers_department_id_departments_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id");--> statement-breakpoint
ALTER TABLE "push_tokens" ADD CONSTRAINT "push_tokens_student_id_students_id_fkey" FOREIGN KEY ("student_id") REFERENCES "students"("id");--> statement-breakpoint
ALTER TABLE "push_tokens" ADD CONSTRAINT "push_tokens_lecturer_id_lecturers_id_fkey" FOREIGN KEY ("lecturer_id") REFERENCES "lecturers"("id");--> statement-breakpoint
ALTER TABLE "push_tokens" ADD CONSTRAINT "push_tokens_department_admin_id_department_admins_id_fkey" FOREIGN KEY ("department_admin_id") REFERENCES "department_admins"("id");--> statement-breakpoint
ALTER TABLE "students" ADD CONSTRAINT "students_department_id_departments_id_fkey" FOREIGN KEY ("department_id") REFERENCES "departments"("id");