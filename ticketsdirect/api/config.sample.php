<?php
// Copy this file to config.php on the server and fill in the real values.
// config.php is NOT in the repository (it holds secrets). Never commit it.
return [
  // MySQL database you created in cPanel (usually prefixed with your account name).
  'db_host'     => 'localhost',
  'db_name'     => 'fishandchipslanz_bookings',
  'db_user'     => 'fishandchipslanz_book',
  'db_pass'     => 'CHANGE_ME',

  // Where staff get the "new booking" notification, and the From address for customer emails.
  'staff_email' => 'info@excursionsticketsdirect.com',
  'from_email'  => 'no-reply@excursionsticketsdirect.com',
  'from_name'   => 'Tickets Direct',

  // Optional shared secret: if set, the site must send the same value in the X-TD-Token
  // header. Leave '' to accept any same-origin POST.
  'token'       => '',
];
