# Booking backend (PHP + MySQL, cPanel)

Stores every booking in MySQL and sends the customer + staff emails automatically.
Runs on the cPanel hosting (PHP + MySQL + mail are built in — no external services).

Files (deployed to `/api/` on the site):
- `book.php` — the endpoint the checkout POSTs to (saves booking, sends emails).
- `lib.php` — DB connection + email builders.
- `schema.sql` — the `bookings` table.
- `config.sample.php` — template for credentials. **The real `config.php` is created on the server and is NOT in the repo.**

## One-time setup in cPanel

1. **Create the database & user** — cPanel → *MySQL® Databases*:
   - New database, e.g. `fishandchipslanz_bookings`.
   - New user + password; **Add user to the database** with **All Privileges**.
2. **Create the table** — cPanel → *phpMyAdmin* → pick the database → *Import* → upload `api/schema.sql`.
3. **Create the config** — in *File Manager*, go to the site's `api/` folder, copy `config.sample.php` → `config.php`, and fill in the DB name/user/password and the staff/from email addresses.
4. **Email deliverability (recommended):** set the `from_email` to an address on your own domain, and make sure the domain's **SPF/DKIM** are set in cPanel → *Email Deliverability* so confirmations don't go to spam.

## How it behaves

- The site checkout POSTs the booking JSON to `/api/book.php`.
- It saves the booking as **`pending`** (request-and-confirm) and emails:
  - the **customer** — confirmation in their language (EN/ES/DE) saying the e-ticket follows,
  - **staff** (`staff_email`) — a "new booking" notice with all the details.
- It returns the reference `TD-YYYYMMDD-XXXX`.
- **If the backend isn't deployed/configured yet, the site still works** — the checkout falls back to the WhatsApp / email / downloadable-JSON hand-off, so nothing breaks.

## Later (Part 2 — real-time connector)
The `supplier` column and `status` field are already in the schema so the partner connector (FareHarbor External API etc., see `docs/audit/11-fareharbor-connectivity-study.md`) can mark API bookings `confirmed` automatically, while the rest stay `pending` for staff.

## Security notes
- Inputs are validated and inserted with prepared statements; totals are recomputed server-side.
- Optional `token` in config requires the site to send `X-TD-Token` (set it if you want to lock the endpoint to your site).
- Never commit `config.php` (it holds the DB password).
