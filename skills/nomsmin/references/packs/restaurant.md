# Restaurant pack

For restaurants, cafes, bakeries and cloud kitchens: online ordering, table reservations and in-house orders.

## Variants
Dine-in with reservations · delivery and pickup ordering · cloud kitchen with several brands · cafe with QR menu ordering at the table · catering and pre-orders.

## Core modules used
- **Physical → menu items** with **modifiers** (size, spice level, add-ons). Inventory at ingredient level is optional.
- **Booking → table reservations** (party size, time, table or zone).
- **Orders and payments** from core, plus **cash on delivery** and **pay at counter**.

## Extra tables
`branch` (hours, delivery zones, prep time), `menu`, `menu_category`, `menu_item` (availability windows, such as a breakfast menu), `modifier_group` and `modifier`, `table` and `zone`, `reservation`, `order_channel` (web, QR table, phone, aggregator), `kitchen_ticket` (status: new, preparing, ready, served or picked up), `delivery` (rider, status, ETA), `delivery_zone` (polygon or area list with fee and minimum order), `daily_special`, `ingredient` and `recipe` (optional, for stock).

## Features
**Must-have:** menu with modifiers and availability, online ordering (delivery and pickup) with zone-based fees and minimum order, live order tracking, a **kitchen display** (tickets move through statuses in real time), QR table ordering, reservations with confirmations, order and kitchen sound alerts, opening hours with "closed now" handling, and daily sales reports.
**Nice-to-have:** loyalty and coupons, scheduled orders, several brands from one kitchen, rider app view, ingredient stock and low-stock alerts, aggregator order import, reviews.

## Roles and permissions
Owner/admin · branch manager · cashier (`orders:create`, `orders:take_payment`) · kitchen (`tickets:update`, no prices or customer data beyond the order) · rider (`deliveries:view_assigned`, `deliveries:update_assigned`) · menu editor (`menu:edit`). Riders see only their assigned deliveries' address and phone, and only until delivered.

## Admin sections and dashboard tiles
Live orders, Kitchen display, Reservations, Menu, Modifiers, Tables, Delivery zones, Riders, Customers, Coupons, Reports. Tiles: orders now by status, average prep time, revenue today by channel, reservations tonight, top items, cancelled orders.

## Customer side
Menu, cart with modifiers, delivery or pickup, address and zone check, pay (online or cash on delivery), live tracking, reorder, reservation booking, QR table menu.

## Integrations
Payment gateway, SMS and WhatsApp order updates, receipt and kitchen printers (through a local print bridge or a cloud print service), maps for zones and ETA.

## Industry risks
Orders placed while closed or out of zone (server-side checks on hours and zone) · price changes mid-order (snapshot prices on the order) · kitchen overload (pause ordering or extend ETA automatically) · fake cash-on-delivery orders (phone verification, limits, blocklist) · rider privacy (address hidden after delivery).

## Demo data recipe
"Spice Route Kitchen", Dhaka: 2 branches, 60 menu items in 8 categories with modifiers, 12 tables, 3 delivery zones, 1,200 orders over 4 weeks (lunch and dinner peaks), 40 reservations, 5 riders, and demo logins for owner, cashier, kitchen and rider.

## Blueprint starter
Public: Home, Menu, Item, Cart, Checkout, Track order, Reserve, QR table menu. Admin: Live orders, Kitchen display, Reservations, Menu, Item editor, Tables, Zones, Riders, Reports. Actions: Place order, Accept order, Update ticket, Assign rider, Mark delivered, Reserve table, Seat party, Toggle item availability.
