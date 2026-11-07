# Salon and spa pack

For hair salons, barbers, spas, nail studios, beauty and skin clinics (non-medical), from a single chair to a chain.

## Variants
Single salon · chain with branches · home-service beauty (staff travel to the customer) · spa with rooms and packages.

## Core modules used
- **Booking → appointments.** The resources are **staff and chairs or rooms**, and one booking can need both. Durations vary by service. Optional deposit.
- **Service → the service menu** (haircut, colour, facial), each with a duration, price, and the staff who can do it.
- **Physical → retail products** (shampoo, skincare), sold online and at the counter.
- **Subscription → memberships and packages** (monthly blowouts, 5-facial package as credits).

## Extra tables
`branch`, `staff_profile` (skills, working hours, commission rule), `service_category`, `service` (duration, buffer, price, allowed staff), `resource` (chair or room), `appointment` (customer, staff, resource, services, start, end, status, deposit), `appointment_service`, `staff_shift`, `time_off`, `package` and `package_credit_ledger`, `client_note` (allergies, colour formula; private), `consent_form` (for treatments), `tip`, `commission_ledger`, `pos_sale`, `gift_card`.

## Features
**Must-have:** online booking with real availability (staff shifts, time off, buffers, resource conflicts prevented in the database); reminders and confirm-or-cancel links; deposits or no-show fees; walk-in queue at the counter; checkout with services, products, tips and split payment; client history with private notes (colour formulas, allergies); staff calendar; commissions; daily cash-up report.
**Nice-to-have:** packages and memberships, gift cards, loyalty, before-and-after photos with consent, waitlist for fully-booked days, online consultation forms, home-service routing.

## Roles and permissions
Owner (super admin) · branch manager (admin, branch-scoped) · receptionist (`appointments:*`, `clients:view`, `pos:sell`) · stylist or therapist (`appointments:view_own`, `clients:view_own`, `notes:edit_own`) · accountant. Staff see only their own appointments and clients. Client notes and photos are never in exports.

## Admin sections and dashboard tiles
Calendar (day view by staff), Appointments, Clients, Services, Staff and shifts, Packages, POS, Gift cards, Reports. Tiles: bookings today, utilisation per staff, no-shows, revenue (services vs retail), rebooking rate, top services.

## Customer side
Book (service, then staff or "anyone", then time), manage and reschedule within the window, deposits, packages and credits, history, receipts, gift card purchase.

## Integrations
WhatsApp and SMS reminders (official API), payment gateway for deposits, optional Google Business booking link.

## Industry risks
Double-booked staff or room (exclusion constraint on staff and resource time ranges) · no-shows (deposit or card hold, clear policy) · private notes visible to other staff (scope by assignment) · treatment liability (consent forms stored and versioned) · tips and commissions disputes (ledger, not editable totals).

## Demo data recipe
"Glow Studio", Dhaka: 2 branches, 8 staff, 25 services, 300 clients, 6 weeks of appointments at 70% utilisation, 40 retail products, 10% no-shows, demo logins for owner, receptionist and stylist.

## Blueprint starter
Public: Home, Services, Book, Staff, Gift cards. Customer: My bookings, Packages. Admin: Calendar, Appointment, Clients, Client profile, Services, Staff, Shifts, POS, Reports. Actions: Book, Reschedule, Cancel, Check in, Checkout, Add note, Sell package, Redeem credit.
