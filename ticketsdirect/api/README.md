# Booking backend (PHP + MySQL, cPanel)

See [PAGOS.md](../PAGOS.md) for Stripe Checkout, PayPal Orders, test environments and the activation checklist.
Production requires private payment settings, HTTPS, a verified inventory allocation and provider webhooks.

Files (deployed to `/api/` on the site):
- `book.php` handles payment attempts, status, cancellation, availability and signed events.
- `payments.php` holds seats and records confirmed bookings. `gateways.php` handles the provider APIs.
- `quote.php` verifies dates, prices and traveller counts.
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

## Confirmation

A start request holds seats. The server verifies payment against the provider before saving one confirmed booking. A cancelled or expired checkout does not create a request. Preview uses isolated SQLite and disables mail.

The optional token in config.php requires the X-TD-Token header from a trusted reverse proxy for browser POSTs. Keep it out of client code. Webhooks use provider authentication. Never commit config.php.
