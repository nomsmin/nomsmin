# Clinic pack

For doctor's chambers, multi-specialty clinics, dental clinics, physiotherapy and diagnostic centres. **Health data is the most sensitive data a site can hold.** This pack raises the security bar, and the owner must confirm the legal rules for their country (for example HIPAA in the US, GDPR health data in the EU, and local medical-records rules in Bangladesh).

## Variants
Single doctor · multi-doctor clinic · dental (chairs, treatment plans) · diagnostic centre (tests, sample collection, reports) · telemedicine add-on.

## Core modules used
- **Booking → appointments** with doctors (slots, serial numbers, which is a common pattern in Bangladesh) and rooms or chairs.
- **Service → consultations, procedures and tests**, each with a price, duration and the doctors who can do it.
- Optional **subscription → care plans** (monthly physio).

## Extra tables
`doctor_profile` (speciality, chambers, fee, schedule), `chamber` or `branch`, `slot_template`, `appointment` (patient, doctor, time or serial, status, visit type), `patient_profile` (date of birth, blood group, emergency contact), `visit` (vitals, notes, diagnosis), `prescription` and `prescription_item`, `test_order`, `test_result` (file plus values), `consent`, `record_access_log` (who viewed which record, when).

## Features
**Must-have:** doctor directory and online booking (slot or serial), queue display for the waiting room, patient registration, visit notes and prescriptions (printable, with clinic branding), test orders and result upload with patient download, billing and receipts, follow-up reminders, and a **record access log**: every view of a patient record is logged.
**Nice-to-have:** telemedicine (video link per appointment), lab integration, e-prescription QR verification, family accounts, insurance or corporate billing.

## Roles and permissions
Owner/admin · doctor (`records:view_own_patients`, `prescriptions:create`) · nurse or assistant (`vitals:edit`, `appointments:manage`) · receptionist (`appointments:*`, `patients:register`, `billing:*`, **no clinical notes**) · lab staff (`results:upload`). A doctor sees only their own patients unless the patient is referred. Receptionists never see diagnoses. Exports of clinical data need super admin plus step-up 2FA.

## Admin sections and dashboard tiles
Today's queue, Appointments, Patients, Patient chart, Doctors and schedules, Tests and results, Billing, Reports, Access log. Tiles: appointments today per doctor, waiting now, revenue, pending results, no-shows.

## Customer side
Find a doctor, book, get a serial or time, reminders, download prescriptions and results (signed links, which expire), visit history, pay online.

## Integrations
SMS and WhatsApp reminders (templates must not contain diagnoses), payment gateway, optional video provider, lab machine exports (CSV or HL7, if needed).

## Industry risks
Health data leak (encrypt sensitive columns, private storage, access log, least privilege, short sessions) · wrong patient record (confirm identity with two identifiers) · messages revealing health information (generic templates) · legal retention rules (soft delete only, retention settings) · unverified doctors (verification workflow before a profile goes public).

## Demo data recipe
"CarePoint Clinic", Dhaka: 6 doctors in 4 specialities, 400 synthetic patients (**never real data**), 2 weeks of appointments, 120 prescriptions, 60 test results (fake PDFs), and demo logins for doctor, receptionist and patient.

## Blueprint starter
Public: Home, Doctors, Doctor profile, Book. Patient: My appointments, Prescriptions, Results. Admin: Queue, Appointments, Patients, Patient chart, Doctors, Schedules, Tests, Billing, Access log. Actions: Book, Check in, Call next, Save visit, Write prescription, Order test, Upload result, Bill visit.
