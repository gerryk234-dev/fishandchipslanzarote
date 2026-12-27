# Pagos y reservas de Tickets Direct

## Uso del panel

En **Pagos** abre **Configurar Stripe** o **Configurar PayPal**. Cada pasarela admite simulación sin conexión, credenciales de prueba verificadas por el proveedor o desactivación. La casilla de WordPress selecciona la referencia que se usará en el servidor definitivo. Las copias locales bloquean los cobros reales.

- **Importe a cobrar** permite usar el anticipo de cada ficha, el total o dar a elegir al cliente. El valor inicial es el anticipo. Las operaciones se registran en euros. Un carrito sin anticipo se cobra por completo.
- En **Tarifas y anticipos** revisa cada importe. En **Calendario** asigna el cupo de esta web por modalidad, día y horario. Introduce el cupo inicial asignado. El sistema resta los pagos en curso y las ventas confirmadas. No descuentes esas reservas dos veces.
- **Movimientos de pago** muestra las últimas 500 operaciones. La referencia abre la reserva tras su confirmación. **Verificar** consulta con la pasarela una operación de prueba conectada. La simulación se identifica en el panel y en el recibo.
- En simulación, añade una excursión al carrito y completa los datos ficticios. Elige tarjeta o PayPal y confirma con **Simular pago**. Prueba también a cancelar. No se envían correos, no hay dinero real ni se generan tickets de un proveedor.

## Sitio temporal de cPanel

En el dominio temporal HTTPS, el checkout muestra datos ficticios de solo lectura y las dos pasarelas simuladas. El servidor valida el carrito y conserva las últimas cinco operaciones de demostración en la sesión del navegador, con referencias DEMO. No accede a las bases de datos, al correo ni a las pasarelas reales. El panel de administración continúa siendo privado. Las simulaciones de este dominio no figuran en la base de las copias locales.

## Pruebas y almacenamiento

Configurar Stripe en pruebas requiere una clave de prueba con acceso a Checkout. PayPal Sandbox requiere el Client ID y el secreto de una aplicación de prueba. Guardar en esos modos intenta verificar la conexión. Un servidor en 127.0.0.1 no recibe notificaciones externas. Para verificar el recorrido local de pruebas se consulta la operación en la API al volver desde la pasarela. Usa solo clientes y medios de pago de prueba.

El administrador exige contraseña. Los datos se guardan fuera de dist en local/datos. Las credenciales de prueba se cifran en pagos.json con una clave local en .test-vault. Protege ambos archivos y la cuenta de Windows. La base reservas.sqlite, las sesiones, los registros y las credenciales de prueba son independientes en cada proyecto. No se publican ni se copian entre proyectos. El archivo wordpress-pagos.json contiene referencias SHA-256 calculadas en el WordPress de origen. No contiene las claves de cobro. Si cambian las credenciales de WordPress habrá que renovar esas referencias.

Para validar sin contactar con las pasarelas ejecuta php scripts/check-payments.php después de generar dist. Las pruebas usan SQLite en memoria y respuestas ficticias. Para validar las tarifas ejecuta php scripts/check-quotes.php.

## Antes de activar en el servidor

El código preparado no activa por sí solo el servicio. Falta comprobar la infraestructura de producción y la conexión real de las cuentas. No subas el panel local ni el directorio local. Mantén WordPress y sus webhooks actuales intactos durante la transición.

1. Confirma los cupos exclusivos por salida o integra la disponibilidad en tiempo real del proveedor. En producción solo se ofrecen fechas con cupo asignado explícitamente en el calendario. La disponibilidad importada por sí sola no acredita plazas exclusivas. No hay sincronización de ventas con otras tiendas ni con WordPress.
2. Prepara PHP 8.1 o superior con cURL, mbstring y PDO MySQL, la base InnoDB de api/schema.sql y el archivo privado api/config.php del servidor con los datos de conexión y correo. El backend crea td_payments, td_slots y td_lock con CREATE TABLE IF NOT EXISTS. Revisa permisos, copias de seguridad y entrega de correo. El panel de desarrollo consulta SQLite. El acceso administrativo a los datos del servidor definitivo requiere su propio despliegue privado.
3. En **Pagos** vincula las pasarelas deseadas y pulsa **Exportar configuración**. Revisa los métodos y el importe. El archivo exportado pagos.json contiene solo la política y los estados live u off. Un método desactivado o desvinculado se exporta como off. Guarda ese archivo y la referencia wordpress-pagos.json en un directorio restringido fuera de la raíz pública indicado en TD_PAY_PRIVATE. Nunca uses el pagos.json interno de pruebas para el servidor.
4. Si el servidor comparte alojamiento con WordPress, TD_WP_LOAD debe señalar al archivo wp-load.php de la instalación correcta. El código consulta en lectura la opción wp_travel_engine_settings. En un servidor separado configura TD_STRIPE_SECRET, TD_PAYPAL_CLIENT_ID y TD_PAYPAL_SECRET mediante el gestor de secretos del alojamiento. La verificación exige que coincidan con las referencias del WordPress de origen.
5. Registra endpoints propios en las mismas cuentas. Para [Stripe Checkout](https://docs.stripe.com/checkout/fulfillment) usa https://excursionsticketsdirect.com/api/book.php?webhook=stripe con checkout.session.completed, checkout.session.expired y checkout.session.async_payment_succeeded. Guarda el secreto de firma nuevo en TD_STRIPE_WEBHOOK. Para [PayPal Orders](https://developer.paypal.com/docs/api/orders/v2/) usa https://excursionsticketsdirect.com/api/book.php?webhook=paypal con CHECKOUT.ORDER.APPROVED y PAYMENT.CAPTURE.COMPLETED. Guarda el [identificador del webhook](https://developer.paypal.com/docs/api/webhooks/v1/) en TD_PAYPAL_WEBHOOK_ID.
6. Verifica las rutas de retorno en los tres idiomas, HTTPS, las firmas, los permisos, los avisos por correo y los pagos de prueba en un entorno autorizado. Excluye la API de la caché. El interruptor TD_PAY_LIVE=yes requiere el dominio exacto excursionsticketsdirect.com por HTTPS. Mantén desactivado el cobro real hasta autorizar la puesta en marcha.

## Qué sucede después del pago

Se recalculan precios, cantidades y cupo antes de abrir el pago. El intento retiene plazas durante 35 minutos. Las capturas PayPal que siguen sin resolverse conservan el bloqueo hasta su conciliación. Al volver o al recibir una notificación firmada el servidor consulta la pasarela y comprueba referencia, moneda, estado e importe. Un pago válido crea una única reserva confirmada. La confirmación por correo se intenta solo en producción. La devolución del navegador por sí sola nunca confirma una reserva.

Un pago verificado tras expirar el bloqueo pasa a revisión. Comprueba el cobro y la disponibilidad antes de resolverlo. Cancelar una reserva libera el cupo. Los reembolsos, disputas y ajustes del proveedor se tramitan por separado en la pasarela. No hay devolución automática, emisión de billetes externos ni conciliación programada.
