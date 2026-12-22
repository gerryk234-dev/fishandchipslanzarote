# Cambio de WordPress a la nueva web de Tickets Direct

El dominio previsto es https://excursionsticketsdirect.com/ y se mantiene el inglés en la raíz y el español en `/es/`. GitHub Actions publica solo en cPanel temporal. Las posiciones dependen de Google y pueden variar durante el cambio.

## Control previo

- Guardar copia de WordPress, base de datos, archivos, reglas del servidor y DNS. Conservar una vía de vuelta al alojamiento anterior. Validar en un entorno aislado que se pueden restaurar.
- Actualizar los mapas de Yoast y las páginas principales de Search Console si ha cambiado el catálogo. Cruzar con `src/data/migration/yoast-paths.json`, `old-urls.json` y los registros de acceso. Los datos privados de rendimiento se guardan fuera del repositorio.
- El inventario del 14 de diciembre de 2026 contiene 449 direcciones de Yoast. Se conservan 404 y se redirigen 45. Hay 340 imágenes conocidas, 108 en su dirección original y 232 con destino optimizado. El mapa de 301 incluye también variantes históricas y los XML de Yoast.
- Confirmar la continuidad de las cuentas, afiliados, lista de deseos, clientes GSIM y enlaces de reservas existentes. Las páginas de ayuda marcadas con noindex no sustituyen esos servicios. Comprobar el flujo de reserva, depósitos, cobros y confirmaciones antes de retirar WordPress.
- Verificar Google Tag Manager, CookieYes o la solución de consentimiento elegida, GA4 y los eventos de reserva. No enviar datos de pruebas a producción. La compilación de producción incluye los dos metadatos públicos de verificación de Google de la portada original. Comprobar los propietarios de Search Console.

## Ensayo de continuidad sin cambiar el dominio

Ejecutar desde `ticketsdirect` con PHP 8 y Node instalados. Solo se generan archivos locales.

```sh
node build.mjs
node scripts/check-seo.mjs
php scripts/check-quotes.php
node scripts/prepare-continuity.mjs
```

La opción ensayada mantiene WordPress en el mismo alojamiento y dominio. El bloque de `.cache/continuity/before-wordpress.conf` se revisa en una copia aislada antes de cualquier intervención. Necesita Apache 2.4, HTTPS reconocido por el servidor, mod_rewrite y PHP. La carpeta `_td-release` de esa copia contiene el contenido de `dist` sin su `.htaccess`. El bloque precede a WordPress y a las reglas de caché. Conservar el resto de la configuración y desactivar la caché de página durante el ensayo. No usar la sincronización de cPanel temporal en la raíz de WordPress.

El bloque conserva 26 rutas de servicio en WordPress y aplica 394 redirecciones. Las ocho rutas de carrito, pago, formulario de e-ticket y segunda fecha mantienen su función original. Los POST de WordPress, API, enlaces con parámetros privados y rutas desconocidas continúan en el sistema existente. Probar también el flujo de afiliación, los enlaces firmados y las notificaciones de pago en la copia aislada. Para volver atrás, retirar el bloque y la carpeta de la nueva versión, restaurar las reglas guardadas y purgar las cachés. Conservar las solicitudes registradas y verificar también el service worker en navegadores que ya visitaron la versión anterior.

La captura de solicitudes de la nueva web necesita su propia base de datos y configuración en `_td-release/api/config.php`. Revisar `api/README.md`. Solo se emite `generate_lead` al confirmar el guardado. La emisión de `purchase` sigue reservada a pagos efectivamente confirmados. CookieYes se carga únicamente en producción. La analítica requiere una elección afirmativa. Validar en un contenedor y una propiedad de pruebas los eventos y su atribución antes de activar la medición real.

Antes del cambio, renovar los calendarios y validar en WordPress las relaciones entre paquetes y categorías. Los valores comerciales siguen la ficha inglesa, conservando las claves de cada traducción. La disponibilidad es una instantánea y se vuelve a confirmar manualmente.

## Compilación y publicación

1. Desde `ticketsdirect` ejecutar `node build.mjs`, `node scripts/redirect-map.mjs` y `node scripts/check-seo.mjs`. Dejar sin definir `DEPLOY_PREVIEW` y `CANONICAL_ORIGIN` para producción. Revisar `docs/migration/redirect-map.csv`. El generador separa la URL canónica del origen temporal.
2. En la temporal se usa `DEPLOY_PREVIEW=1`. Tanto el HTML como la cabecera indican noindex. Se permite el rastreo para que el buscador lea la directiva. El fichero de producción es `dist/.htaccess`. No copiar el bloque de reglas de la temporal ni su cabecera de noindex a producción. Conservar la configuración propia de cPanel y proteger las credenciales de la API. Excluir las muestras, el esquema SQL y la documentación de la raíz pública.
3. Probar la versión definitiva sin cambiar el DNS, con el nombre y HTTPS reales en un entorno de prueba. Verificar las variantes www, HTTP, barra final, parámetros de campañas, redirecciones 301, archivos de imagen, cabeceras, 404 reales y canonical. Probar en móvil y escritorio. Comparar LCP, INP y CLS con los datos anteriores cuando haya muestra suficiente.
4. Tras la autorización del cambio, contrastar las URL antiguas con los destinos publicados, el sitemap y el informe de Search Console. El sitemap previsto contiene 496 URL. Las traducciones alemanas parciales, las páginas auxiliares y la reserva se excluyen. Si fallan las reservas, hay errores masivos o aparece noindex general, volver al alojamiento anterior y revisar el despliegue.

## Seguimiento

Enviar `https://excursionsticketsdirect.com/sitemap.xml` a Search Console al publicar y revisar las URL de mayor tráfico con Inspección de URL. Comprobar errores y conversiones durante las primeras 48 horas. Comparar semanalmente clics, impresiones, consultas, páginas y posiciones con periodos equivalentes. Mantener las redirecciones al menos un año y de forma indefinida cuando sigan llegando visitas.

Referencias de Google sobre [migraciones](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes?hl=es) y [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing?hl=es).
