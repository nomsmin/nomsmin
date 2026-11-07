# Gym pack

For gyms, fitness studios, CrossFit boxes, yoga and dance studios, martial arts schools and personal-training businesses, from one location to a multi-branch chain.

## Variants

| Variant | What changes |
| --- | --- |
| Open gym (pay monthly, come anytime) | Memberships and door check-in matter most; classes are optional |
| Class studio (yoga, CrossFit, dance) | Class schedule, capacity, waitlists and class credits matter most |
| Personal-training business | PT packages, trainer calendars, session logging, commissions |
| Chain (several branches) | Branch-scoped staff, cross-branch access rules, per-branch reports |
| Women-only or family gym | Access rules by member type, family plans, extra privacy for photos |

Ask which variant(s) apply in Phase 0 and build only those parts.

## Core modules used

- **Subscription → memberships.** Plans have a duration (monthly, quarterly, yearly), an access rule (hours, branches, class credits) and a price. Renewal is either automatic (card, or a gateway agreement where supported) or manual: a reminder plus a payment link (bKash or SSLCommerz), which is common in Bangladesh.
- **Booking → classes, PT sessions and facility slots** (court, sauna). Capacity, waitlist and cancellation window.
- **Service → PT packages** sold as session credits (10 sessions, valid 60 days).
- **Physical → supplements, drinks and merch**, sold online and at the front desk (POS).
- **Course → programs and challenges** (a 30-day transformation, a beginner's program) with progress.

## Extra tables

- `branch`: name, address, opening hours, timezone
- `membership_plan`: duration, price, access rule (JSON: hours, branch ids, weekly class credits), freeze allowance (days per year), joining fee
- `membership`: member, plan, start, end, status (`active`, `frozen`, `expired`, `cancelled`, `pending_payment`), auto-renew flag, freeze days used
- `membership_freeze`: membership, from, to, reason, approved_by
- `access_credential`: member, type (`qr`, `rfid`, `pin`), secret hash, issued_at, revoked_at
- `check_in`: member, branch, method, at (UTC), by_staff (manual check-ins), result (`allowed` or `denied`, with a reason)
- `class_type`, `class_session`: type, trainer, room, branch, start, end, capacity
- `class_booking`: session, member, status (`booked`, `waitlisted`, `attended`, `no_show`, `cancelled`, `late_cancel`), waitlist position
- `trainer_profile`: user, specialities, bio, photo, commission rule
- `pt_package`, `pt_credit_ledger` (append-only: purchase +10, session -1, expiry), `pt_session`: trainer, member, time, status, notes
- `body_metric`: member, date, weight, body fat, measurements; `progress_photo` (private storage, consent flag)
- `workout_plan`, `workout_assignment`, `workout_log`; `diet_plan` (optional)
- `lead`: name, phone, source, interest, status, assigned_to; `trial_pass`: lead, valid_from, valid_to, used_at
- `group_membership`: family or corporate group, payer, members, discount
- `locker`, `locker_rental`; `equipment`, `maintenance_log`
- `pos_sale`, `pos_sale_item`, with stock taken from the core `inventory`
- `commission_ledger`: trainer, source (PT session, membership sale), amount, period, paid_at

## Features

**Must-have**
1. **Member check-in.** The member shows a QR code in their account or member app. The QR **rotates every 30 seconds** (a TOTP-style code), so a screenshot can't be shared. An RFID card, or manual check-in by front desk, also works. Each check-in shows a green or red result with the reason (expired, frozen, outside plan hours, wrong branch) and records it.
2. **Front-desk screen** (tablet mode): scan or search, see the member's photo, plan, expiry, dues and alerts, then check in, renew, sell, book. Built for speed: one hand, big targets, works with a USB QR scanner.
3. **Memberships:** sell, renew, upgrade or downgrade (prorated), freeze within the allowance (with a minimum notice), cancel at period end, grace period, dues tracking. The joining fee is charged once.
4. **Renewal reminders** at 7, 3 and 1 days before expiry and on the day, by email, SMS or WhatsApp (official API, with consent), including a one-tap payment link.
5. **Class schedule:** a weekly timetable, booking with capacity enforced in the database, an automatic waitlist that promotes the next member when someone cancels, a cancellation window, and late-cancel or no-show rules (lose the credit, or pay a fee).
6. **PT packages:** credits are deducted when the trainer marks a session done, never at booking. Packages expire, and the trainer's calendar shows availability.
7. **Trainer view:** today's sessions and classes, assigned clients, session notes, progress entry, and their own commission so far.
8. **Leads and trials:** capture a lead (walk-in, Facebook, website form), give a trial pass, follow up, convert to a member. Report conversion by source.
9. **Reports:** active members, new and lost members, revenue by plan, check-ins by hour (peak-time heatmap), class fill rate, no-shows, trainer commissions, dues outstanding.

**Nice-to-have (Phase 9)**
- Member progress: weight and measurement charts, private progress photos (member-controlled sharing with their trainer).
- Workout and diet plans assigned by trainers, with a workout log in the member app.
- Churn-risk list (no visit in 14 days), with a win-back message.
- Family and corporate plans, referral rewards, loyalty points.
- Lockers, equipment maintenance schedule, branch transfer.
- Hardware turnstile or door control (see Integrations).
- Member app as a PWA: QR pass, book classes, renew, progress.

## Roles and permissions

| Role | Built on | Typical permissions |
| --- | --- | --- |
| Owner | super admin | everything, all branches |
| Branch manager | admin, **scoped to branches** | members, memberships, classes, staff (non-admin) and reports for their branches only |
| Front desk | moderator | `checkins:create`, `members:view`, `members:create`, `memberships:sell`, `memberships:freeze`, `pos:sell`, `classes:book_for_member` |
| Trainer | moderator | `classes:view_own`, `pt:view_own`, `pt:complete_session`, `members:view_assigned`, `metrics:edit_assigned`, `plans:assign` |
| Accountant | moderator | `payments:view`, `reports:view`, `commissions:view`, `commissions:mark_paid` |

New catalogue entries: `checkins:*`, `memberships:*`, `classes:*`, `pt:*`, `metrics:*`, `plans:*`, `leads:*`, `pos:*`, `commissions:*`, `branches:manage`.

**Branch scoping:** a `user_branch` table lists which branches a staff member covers. Every staff query filters by those branches in the data access layer, including search, reports and exports. Trainers see only their assigned members. Progress photos are visible only to the member and the trainer they share with, never to front desk. Test both rules.

## Admin sections and dashboard tiles

Sections: Front desk, Members, Memberships and plans, Classes and schedule, Personal training, Trainers, Leads and trials, POS and products, Payments and dues, Reports, Branches, Settings.

Dashboard tiles: checked in right now and today, active members, expiring in 7 days, dues outstanding, revenue today and this month, class fill rate this week, no-shows, new leads, churn-risk count. Each tile is filtered by the viewer's branches.

## Customer side

Member account (or PWA): QR pass, membership status and renewal, freeze request, class booking and waitlist, PT sessions and remaining credits, invoices, progress (if enabled), workout plan, referral link. The public site has plans and prices, the class timetable, trainers, a trial signup form, and branch pages with hours and a map.

## Integrations

- **Door and turnstile controllers** (ZKTeco and similar devices are common): a small local "bridge" on the gym's network talks to the device and calls the site's check-in API with a signed request. The site decides allowed or denied, and the bridge opens the door. If the internet drops, the bridge caches today's allowed credentials and syncs check-ins later.
- **Messaging:** WhatsApp Business Platform (official API, approved templates) and a local SMS gateway for reminders, both through the outbox.
- **Payments:** the core gateways. Auto-renew only where the gateway supports stored agreements or cards; otherwise use payment links.

## Industry risks

| Risk | Guard |
| --- | --- |
| Members share QR screenshots | Rotating QR (30 s), one check-in per member per N minutes, photo shown at the front desk |
| Class overbooking under load | Capacity enforced in the database (count with a row lock, or a constraint via a seats table), not only in the UI |
| Freeze abuse | Allowance per year, minimum notice, manager approval above a threshold, all audit-logged |
| Trainer sees other trainers' clients | Assigned-members scope in queries, tested |
| Progress photos leak | Private bucket, signed URLs, explicit consent, never in staff search or exports |
| Front desk can't work when internet drops | Cache today's member list and credentials on the front-desk device, queue check-ins, sync with conflict rules |
| Credits charged at booking, then a no-show dispute | Deduct on completion; rules for no-shows written in the policy and shown at booking |
| "Today" wrong across branches | Each branch has a timezone; reports use it (time rules in `architecture.md`) |

## Demo data recipe

Iron Temple Fitness, Dhaka, with 2 branches (Gulshan and Dhanmondi):
- 240 members with Bangla and English names and `+8801…` phones. 70% active, 10% frozen, 20% expired; 12 expiring this week.
- 4 plans (monthly ৳3,500, quarterly ৳9,500, yearly ৳32,000, off-peak monthly ৳2,500), plus a ৳2,000 joining fee.
- 6 trainers. 18 classes a week (yoga, HIIT, Zumba, strength) at 60–100% fill, with waitlists on the popular ones.
- 3 months of check-ins with realistic peaks (6–9 am, 6–10 pm, quieter Fridays), and a live "checked in now" count.
- Payments: 60% bKash, 30% cash, 10% card. 18 members with dues.
- 35 leads from Facebook, walk-in and referral; 9 on trial passes.
- Demo logins: owner, Gulshan branch manager, front desk, trainer, member.

## Blueprint starter

Pages:
- **Public:** Home, Plans, Timetable, Trainers, Branch, Free trial.
- **Member:** My membership, QR pass, Book a class, My PT, Progress, Invoices.
- **Admin:** Front desk, Members, Member profile, Plans, Schedule, Class session, PT calendar, Trainers, Leads, POS, Dues, Reports, Branches, Settings.

Key actions: Check in member, Sell membership, Renew, Freeze, Book class, Join waitlist, Cancel booking, Mark attendance, Complete PT session, Convert lead, POS sale, Mark commission paid. Events: `membership.expiring`, `membership.renewed`, `checkin.denied`, `class.spot_opened`, `pt.session_completed`.
