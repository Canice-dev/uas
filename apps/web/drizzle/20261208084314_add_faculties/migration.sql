CREATE TABLE "faculties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"external_id" varchar(160) UNIQUE,
	"name" varchar(200) NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "departments" ADD COLUMN "faculty_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "sync_runs" ADD COLUMN "faculties_processed" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "departments_faculty_name_unique" ON "departments" ("faculty_id","name");--> statement-breakpoint
ALTER TABLE "departments" ADD CONSTRAINT "departments_faculty_id_faculties_id_fkey" FOREIGN KEY ("faculty_id") REFERENCES "faculties"("id");