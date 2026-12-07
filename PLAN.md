# University Attendance Management System — Implementation Plan

**Plan date:** December 7, 2026  
**Pitch demo target:** December 21, 2026 (two weeks)  
**Product target:** University-wide attendance management, with a working seeded demo first.

## 1. Product decisions

### Pitch demo

- Student and lecturer mobile experiences for iOS and Android, plus a hosted web dashboard for lecturers and department heads.
- Next.js API routes and PostgreSQL serve both the mobile app and web dashboard.
- Seeded demo records include students, course registrations, lecturers, department heads, classroom locations, and reference faces from volunteers who explicitly consent.
- The demo has real camera input, a real on-device face comparison, GPS checking, session management, push notifications, attendance history, reports, and CSV export. It does not connect to the university API or claim population-level face accuracy.
- Use private development/test builds, not public App Store or Play Store releases.

### Intended production behavior

- The university API is the authority for students, lecturers, courses, registrations, and reference faces. Sync these records hourly into the product database and use the synced copy during attendance.
- Department heads administer only their own department. Once the university API is authoritative, master-record changes must go through the university system unless it provides a write-back interface.
- Target scale stated in the interview: up to one million students, around 500 lecturers, and around 400 simultaneous sign-ins. The pitch demo does not prove that scale.

## 2. Architecture and stack

- **Mobile:** React Native with Expo SDK 58, targeting the SDK’s React Native 0.88 and React 19.3 baseline. Use Expo development builds for camera/model native dependencies and remote push notifications; Expo Go is insufficient for the push flow on Android.
- **Web and API:** Next.js 16.4.x, using Node.js Route Handlers in the App Router. Keep database-backed routes on the Node runtime, not Edge. The API owns authorization, session state, roster checks, attendance writes, exports, sync status, and audit records.
- **Database:** Neon is the selected managed PostgreSQL provider. Use PostgreSQL 18 (Neon’s default for new projects); Neon currently runs 18.7 and applies newer minor releases automatically. Use the pooled connection string for Next.js runtime traffic and a direct connection for schema migrations. Keep migrations and stable external IDs so university API data can be upserted safely.
- **Device features:** `expo-camera` ~58.0.14 for capture, `expo-location` ~58.0.24 for foreground location, and `expo-notifications` ~58.1.11 for push registration and receipt. Install SDK packages with `npx expo install` so compatible patch versions are selected together.
- **Face inference candidate:** `onnxruntime-react-native` with a compact, permissively licensed face embedding model. This is a candidate, not a final model selection. The first implementation gate is to verify that the chosen model, camera flow, liveness challenge, and Expo native builds work on physical iOS and Android devices.
- **Face reference storage:** keep face metadata and private object-storage keys in PostgreSQL; keep image bytes in private object storage. Fetch a reference only for a check, process it on-device, then discard the local copy. Keep live frames/video in memory or temporary cache only and delete them immediately after the check. Never upload the live capture.
- **Background work:** run the hourly roster sync and scheduled session-close checks as protected scheduled jobs in the same deployment. The hosting provider must support scheduled requests/jobs and managed PostgreSQL connections.
- **Live updates:** use foreground polling for open sessions and lecturer rosters in the demo. Stop polling when the screen is backgrounded or the session closes. Push is a notification; the API remains the source of truth.
- **Hosting:** Neon is selected for PostgreSQL. Select a managed Node-compatible Next.js host and scheduled-job mechanism on Day 1; budget and provider are still open. Choose a private object-storage provider for face reference images. Maintain local development and a hosted demo environment; production is a later deployment.

## 3. Core data model

- `departments`: department identifier and name.
- `students`: unique matric number, name, department, programme, level, external university ID, and active status.
- `face_references`: student ID, private image key, source, consent/seed metadata, and replacement/deletion timestamps. No live capture is stored.
- `lecturers`: external ID, name, email, department, active status, and demo credential hash where applicable.
- `courses` and `course_offerings`: course code/title plus academic year, semester, and section where applicable. The example supplied was `CSC 301, 2026/27`.
- `lecturer_assignments` and `enrollments`: course offering to lecturer/student relationships, keyed by stable external IDs.
- `classrooms`: name, latitude, longitude, configurable radius, and GPS accuracy requirement.
- `attendance_sessions`: course offering, lecturer, selected classroom/location snapshot, planned end, opened/closed timestamps, and state.
- `attendance_records`: unique `(session_id, student_id)`, status (`present`, `late`, or `absent`), check timestamps, and result metadata. Do not store face images or precise long-term location history.
- `attendance_audit_events`: actor, target record, old/new values, reason, and timestamp for lecturer corrections.
- `sync_runs`: start/end, result, record counts, and error summary for each university API sync.
- `push_tokens` and `admin_alerts`: per-device push registration and visible sync/operation alerts.

## 4. Product flows and business rules

### Student

1. Enter matric number; show only the registered course list.
2. To view attendance history, complete a face check. Do not expose history before that check.
3. For an active course session, request foreground camera and location permission, show the randomized liveness prompt, capture a short live sequence, and perform face comparison locally.
4. Retry face verification up to three times per minute while the session remains open. A failed face check cannot be overridden by a lecturer.
5. Obtain a sufficiently accurate GPS fix and check it against the session classroom radius. Allow retry while the session is open; if location never meets the accuracy/radius rule, do not submit attendance.
6. Submit online to the API. The API confirms the session is open and the student is enrolled, then creates one record. Show a success/failure result and prevent duplicate records.

### Lecturer and department head

- Lecturer sign-in uses a seeded email/password account in the demo. Production uses university sign-in if the university supports it.
- A lecturer can manage sessions only for assigned offerings. Opening a session selects course offering, classroom (with an allowed location change), and planned end time. A lecturer can close it early.
- The active roster updates automatically. At session close, create `absent` records for enrolled students without a submitted record. Corrections require a reason and write a complete audit event.
- Department heads can manage demo student, lecturer, and course records and see department reports. Scope every query and mutation to the administrator’s department.
- Export reports to CSV. Push all enrolled students when a session opens with the course code and “attendance is open.” If notification permission is denied, the session still appears in-app.

### Timing decision required before implementing session states

The interview contains conflicting session-end requirements. The user said students who arrive after the session’s planned end should still be able to sign, then later confirmed both a planned end and lecturer close. The latest explicit selection implies automatic closure at the planned end, which would prevent those late sign-ins. **Resolve whether planned end closes signing or starts a late-signing period that ends only when the lecturer closes.** Until resolved, do not finalize the session state machine or absence timing.

## 5. University API sync

- Demo: seed all data locally; no university API access is assumed.
- Production: build an adapter for the university API, with the API as source of truth. Keep API credentials server-side.
- Sync hourly, use stable external IDs and idempotent upserts, log each run, and retain the last good local roster on transient failure.
- If the last successful sync is more than 24 hours old, block new attendance sign-ins and show/raise an administrator alert. Do not silently delete local rows on partial API responses.
- Before implementation, obtain API documentation, authentication method, rate limits, pagination behavior, field mapping, face-reference access rules, and update/delete semantics. Until then, isolate the adapter behind an interface and use seeded data.

## 6. Two-week delivery sequence

The sequence assumes ten working days, one shared developer/workstream, timely access to physical iOS and Android devices, Apple signing, hosted infrastructure, and consenting volunteers.

| Days | Milestone                       | Work and exit condition                                                                                                                                                                                                                                                                                                                            |
| ---- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1–2  | Risk spikes and foundation      | Resolve session timing; provision Neon PostgreSQL and API hosting; create Expo, Next.js, and migration foundations; build physical-device camera/location shells; benchmark candidate ONNX face model and liveness prompt. **Exit:** face model loads on both platforms, or immediately replace it with a viable on-device option and record the limitation. |
| 3–4  | Data and access                 | Implement schema/migrations, seeded demo data, student matric lookup, staff email/password login, role/department/course authorization, and private reference-image retrieval. **Exit:** seed data renders correctly for all roles and users cannot cross department/course boundaries.                                                            |
| 5–6  | Lecturer/admin web              | Implement course/session management, classroom editing, scheduled end/early close, live roster, admin CRUD, correction audit, attendance reports, and CSV export. **Exit:** lecturer/admin workflow works against the API and database.                                                                                                            |
| 7–8  | Student mobile and verification | Implement course list/history gates, camera prompt and on-device comparison, GPS retry/radius checks, one-record submission, confirmations, and active-session polling. **Exit:** real volunteer match and different-face rejection are demonstrated on both iOS and Android; live captures are not retained.                                      |
| 9    | Push and reliability            | Add Expo push token registration and session-open notifications; absent-record generation; hourly sync adapter stub/status for demo; 24-hour stale-data block and admin alert; permission-denied and network-error states. **Exit:** notification opt-out leaves in-app attendance usable and session close is idempotent.                         |
| 10   | Hosted pitch rehearsal          | Publish hosted demo, build private iOS/Android packages, load final consenting seed data, and walk through student, lecturer, and department-head scenarios on real devices. **Exit:** full demonstration completes from session open through attendance, closure, history, and CSV export.                                                        |

## 7. Demo acceptance walkthrough

- A seeded student enters a matric number and sees only their registered courses; another matric number does not reveal the first student’s attendance history.
- A volunteer’s live face passes for their seeded reference; a different face is rejected. The demo demonstrates behavior only and makes no numeric accuracy claim.
- Face retry limits, no lecturer override on face failure, location retry, classroom radius, no-network behavior, duplicate prevention, and closed-session rejection behave as specified.
- An assigned lecturer opens/closes a session; an unassigned lecturer cannot. Enrolled students receive the notification or can still find the session in-app.
- Session close marks non-signers absent once. Lecturer correction records preserve old/new values, actor, reason, and timestamp.
- Department heads see only their department’s data; report filters and CSV export work.
- A simulated sync failure preserves the last good roster, shows sync age, alerts administrators, and blocks sign-ins after 24 hours.

## 8. Security, privacy, and operational guardrails

- Keep staff secrets, university API credentials, push credentials, and database credentials server-side. Hash demo staff passwords; use secure sessions for the web and revocable tokens for mobile staff sessions.
- Store the student matric number as an identifier, not a secret. Matric-only course lookup is an accepted product decision; limit the response to the course list and rate-limit enumeration.
- Matric-only access also creates a biometric-reference exposure risk: a person can enter another student’s matric number before the face check. The demo uses consenting volunteers only. Do not load real student face references in production until reference retrieval is protected by a stronger identity/enrollment mechanism.
- Treat face references and embeddings as sensitive biometric data. Encrypt transport and storage, restrict reference access, record volunteer consent, support reference deletion/replacement, and never log images, embeddings, or raw GPS coordinates.
- A client-side face result can be modified by a compromised client. The pitch can demonstrate local matching, but production anti-fraud claims require a security review and a trusted way to attest the check or move verification to a trusted service. This must be reconciled with the on-device-only requirement before production.
- GPS can be inaccurate indoors and can be spoofed. Require a fresh fix within the configured classroom radius, show the user the retry/error reason, and test radii at representative rooms before university rollout.
- Keep attendance records grouped by semester with no automatic deletion in the demo. Define production retention after the university supplies policy.
- Log authentication outcomes, session transitions, sync health, attendance submissions, and audited corrections without recording biometric media or precise location trails.

## 9. Decisions still open

1. Session end versus late-sign window (blocking state-machine implementation).
2. Face model, model license/provenance, liveness logic, supported device floor, and measured latency. Expo SDK 58’s OS floor is Android 7 and iOS 16.4, but the model may require newer devices/OS versions.
3. University API contract, authentication, field mapping, limits, and whether it exposes reference faces.
4. University biometric/privacy policy and attendance retention duration.
5. Next.js hosting and scheduled-job provider, object-storage provider, recurring budget, Apple Developer account/signing readiness, and push service credentials. Neon is selected for PostgreSQL.
6. Production capacity validation and numeric performance targets for one million students / 400 concurrent sign-ins.
7. Whether production department heads may edit master data through university write-back or only manage attendance-related records.
8. How production face-reference retrieval can be protected when students authenticate initially with only a matric number.

## 10. Version baseline and documentation checked

Version references were checked against official documentation on December 7, 2026. Pin exact patch versions in lockfiles when scaffolding; use `npx expo install` for Expo-managed native packages.

- Expo SDK reference: SDK 58 maps to React Native 0.88, React 19.3, and requires Node.js 22.13 or newer; minimum OS listed as Android 7 and iOS 16.4. [Expo SDK versions](https://docs.expo.dev/versions/latest/)
- Expo camera package: `expo-camera` ~58.0.14. [Expo Camera](https://docs.expo.dev/versions/v58.0.0/sdk/camera/)
- Expo location package: `expo-location` ~58.0.24. [Expo Location](https://docs.expo.dev/versions/v58.0.0/sdk/location/)
- Expo notifications package: `expo-notifications` ~58.1.11. Remote push needs a development build; Android remote push is unavailable in Expo Go. [Expo Notifications](https://docs.expo.dev/versions/v58.0.0/sdk/notifications/)
- Next.js 16.4 is the latest stable release found; Next.js 16.x is Active LTS. Pin the current 16.4 patch at project start. [Next.js release notes](https://nextjs.org/blog) · [Next.js support policy](https://nextjs.org/support-policy)
- Neon is the selected PostgreSQL provider. Use PostgreSQL 18, which Neon lists as the default for new projects; Neon automatically applies the latest minor release (18.7 is listed as of November 2026). Neon also supports PostgreSQL 19, but 18 is selected as the stable baseline for this demo. [Neon PostgreSQL version support](https://neon.com/docs/postgresql/postgres-version-support)
- Use Neon’s pooled connection string for the Next.js app and a direct connection for schema migrations, backups, and other work requiring a continuous session. [Neon connection pooling](https://neon.com/docs/connect/connection-pooling)
- ONNX Runtime has an official React Native package and documents mobile model inference, but the face model and licensing must be selected and validated separately. [ONNX Runtime React Native](https://onnxruntime.ai/docs/get-started/with-javascript/react-native.html) · [ONNX Runtime Mobile](https://onnxruntime.ai/docs/tutorials/mobile/)
