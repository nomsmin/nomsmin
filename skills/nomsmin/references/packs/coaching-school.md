# Coaching centre and school pack

For coaching centres, tutoring businesses, language schools, skill academies, small private schools and online course creators.

## Variants
Batch-based coaching (fixed batches, monthly fees) · online courses (self-paced) · live online classes · small school (classes, sections, terms) · one-to-one tutoring marketplace.

## Core modules used
- **Course → courses, lessons, drip schedule, progress and certificates** (already in core).
- **Subscription → monthly tuition fees** per batch, with dues tracking.
- **Booking → tutoring sessions** and live-class seats.

## Extra tables
`batch` (course, teacher, schedule, capacity, room or meeting link), `enrollment` (student, batch, status, fee plan), `guardian` (parent contact, linked students), `attendance` (session, student, status), `class_session`, `assignment`, `submission` (file, grade, feedback), `exam`, `exam_result`, `fee_invoice` (monthly, per student), `scholarship_or_discount`, `notice` (announcements by batch).

## Features
**Must-have:** admissions (online form, documents, approval), batches and timetables, attendance (teacher marks it on a phone), monthly fee invoices with dues, reminders and online payment, notices to batches, exam results and report cards, guardian access (see attendance, results and dues), and course pages for marketing.
**Nice-to-have:** self-paced video courses with progress and certificates, assignments with grading, live class links with attendance from the meeting tool, quizzes, leaderboard, alumni and referral.

## Roles and permissions
Owner/admin · branch manager · teacher (`batches:view_own`, `attendance:mark_own`, `results:enter_own`, `assignments:grade_own`) · accountant (`fees:*`) · student · guardian (sees only linked students). Teachers see only their batches. Guardians only their children. Student contact details are hidden from other students.

## Admin sections and dashboard tiles
Admissions, Students, Guardians, Courses, Batches, Timetable, Attendance, Exams and results, Fees and dues, Notices, Teachers, Reports. Tiles: active students, attendance today, dues this month, admissions pending, results pending, seats left per batch.

## Customer side
Course catalogue, admission form, student portal (timetable, attendance, results, assignments, course player, certificates, fee payment), guardian portal.

## Integrations
SMS and WhatsApp notices and dues reminders, payment gateway, video hosting for lessons (signed playback), meeting tool links.

## Industry risks
Minors' data (guardian consent, minimal data, no public student lists) · fee disputes (invoice ledger, receipts, audit) · leaked paid videos (signed, expiring playback URLs; watermark with the student ID) · grade tampering (results locked after publish, changes audit-logged) · overbooked batches (capacity in the database).

## Demo data recipe
"Brightpath Academy", Dhaka: 3 courses (SSC Science, IELTS, Spoken English), 9 batches, 6 teachers, 320 students with guardians, 2 months of attendance, 2 exams with results, 15% with dues, and demo logins for admin, teacher, student and guardian.

## Blueprint starter
Public: Home, Courses, Course, Admission. Student: Dashboard, Timetable, Results, Fees, Course player. Guardian: Children, Attendance, Results, Dues. Admin: Admissions, Students, Batches, Timetable, Attendance, Exams, Fees, Notices, Teachers, Reports. Actions: Submit admission, Approve, Enroll, Mark attendance, Enter results, Publish results, Generate invoices, Pay fee, Send notice.
