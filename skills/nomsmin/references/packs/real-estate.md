# Real estate pack

For property listing sites, agencies, developers selling projects, and rental managers.

## Variants
Agency listings (sale and rent) · developer project site (units, floor plans, booking money) · rental manager (tenants, rent, maintenance) · marketplace where many agents list.

## Core modules used
- **Content and composer → listings and project pages** (rich media, SEO).
- **Booking → property viewings** (agent calendar).
- **Subscription → agent or owner listing plans** (marketplace variant).
- **Payments → booking money or rent** (rental variant).

## Extra tables
`property` (type, purpose (sale or rent), price, area in sq ft, beds, baths, floor, facing, address, geo point, status), `property_media` (photos, video, floor plan, 360 link), `amenity` and `property_amenity`, `project` and `unit` (developer variant), `agent_profile`, `agency`, `inquiry` (lead: property, name, phone, message, source), `viewing` (property, agent, time, status), `saved_search` and `favorite`, `lease` and `rent_invoice` and `maintenance_request` (rental variant), `listing_plan` and `listing_credit` (marketplace variant).

## Features
**Must-have:** listing search with filters (area, price, size, type, purpose) and map view, property detail with gallery and floor plans, inquiry and WhatsApp contact, viewing booking, lead management (assign, follow up, status pipeline), agent profiles, listing editor with drafts and approval, featured listings, and SEO-friendly URLs for every area and listing.
**Nice-to-have:** saved searches with alerts, comparison, mortgage or EMI calculator, developer unit availability grid, booking-money payment, rental management (leases, rent invoices, maintenance tickets), marketplace listing plans.

## Roles and permissions
Owner/admin · listing moderator (`listings:approve`) · agent (`listings:edit_own`, `leads:view_assigned`, `viewings:manage_own`) · agency manager (an agency's agents and leads) · tenant or owner (rental portal). Agents see only their own leads. A lead's phone number is hidden from other agents.

## Admin sections and dashboard tiles
Listings, Listing approval, Projects and units, Leads pipeline, Viewings calendar, Agents, Agencies, Featured slots, Reports. Tiles: new leads today, response time, viewings this week, listings pending approval, top areas searched, conversion by source.

## Customer side
Search, map, listing page, inquiry, book a viewing, favourites and saved searches, compare, account (inquiries, viewings), and a rental portal (rent, invoices, maintenance requests) in the rental variant.

## Integrations
Maps (search by area, map pins), WhatsApp click-to-chat and official API notifications, image CDN with resizing, payment gateway (booking money, rent), SMS alerts.

## Industry risks
Fake or duplicate listings (approval queue, duplicate detection by address and photos) · scraped contact numbers (reveal on click, rate-limited, bot protection) · stale listings (auto-expire, owner reminders) · price or area typos (validation ranges, preview before publish) · lead poaching between agents (assignment rules, scoped visibility).

## Demo data recipe
"Nest Homes BD": 180 listings across 12 Dhaka areas (Gulshan, Banani, Bashundhara, Dhanmondi, Uttara…), sale and rent with ৳ prices and sq ft, 3 developer projects with unit grids, 15 agents in 3 agencies, 260 leads with pipeline statuses, 40 viewings, and demo logins for admin, agent and customer.

## Blueprint starter
Public: Home, Search, Map, Listing, Project, Area page, Agent profile. Customer: Favourites, Saved searches, My inquiries. Admin: Listings, Listing editor, Approval queue, Projects, Leads, Lead detail, Viewings, Agents, Reports. Actions: Search, Send inquiry, Book viewing, Save listing, Submit listing, Approve listing, Assign lead, Update lead status, Feature listing.
