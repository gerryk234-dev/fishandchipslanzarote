# E-tickets anteriores y segunda fecha

Las cuatro rutas históricas se sirven en la web nueva con `noindex`. No dependen del carrito. El archivo interno exige la sesión del superadministrador. Un cliente sin enlace privado puede contactar con la agencia desde la página antigua. La versión de pruebas solo trabaja con ejemplos.

## Prueba sin datos personales

1. Abrir **E-tickets → Archivo y segunda fecha** en el panel o entrar por el enlace de personal en `/es/formulario-e-ticket/`.
2. En la simulación, crear un ejemplo. Buscar su número de reserva y descargar el PDF de prueba.
3. Generar un enlace privado. Abrirlo en otra sesión, elegir una fecha y solicitarla. Los dos idiomas comparten una única solicitud.
4. Volver a abrir el archivo y comprobar la fecha solicitada. El envío del enlace es manual. No se envían correos ni se cobra o modifica una reserva. La agencia debe comprobar el cupo y confirmar por su canal habitual.
5. Sustituir un enlace invalida el anterior. Revocar un enlace no borra una solicitud ya recibida. Los enlaces caducan a las 72 horas. La fecha elegida no se puede sustituir desde el cliente.

Ejecutar `php scripts/check-previous.php` para probar el importador, los siete packs y los cambios de estado en un entorno aislado.

## Preparación del histórico

Obtener un export autorizado y vigente, incluidas las anulaciones. Mantenerlo en un directorio privado fuera de la raíz pública, las ramas Git y las pruebas de cPanel. Conservar la copia original. El fichero `history.json` contiene una lista de objetos. Usar solo los campos necesarios, sin correos ni teléfonos. El importador admite dos tipos de fila.

- El tipo `ticket` usa los campos del historial `id`, `ticket_number`, `booking_id`, `external_reference`, `trip_title`, `status`, `cancelled` y `revision`. Se admiten los estados `generated`, `updated`, `sent`, `mail_failed` y `cancelled`. Para cada billete vigente incluir el PDF original `<id>-r<revision>.pdf` y su `sha256` hexadecimal verificado contra el origen. Máximo 12 MiB por PDF. No se usan enlaces de descarga del sitio anterior.
- El tipo `pack` corresponde a una línea de reserva verificada sin billete emitido. Usar un identificador de línea estable y positivo, el número de reserva, título, revisión, el estado `verified` o `cancelled` y la marca de anulación. Se genera una referencia interna `PACK-<id>`. No se crea un PDF. Registrar la segunda fecha en una sola fila por reserva y pack.

La propiedad `second` es opcional en el billete y necesaria en un pack vigente. Incluye el ID maestro del pack, la primera fecha y solo los días expresamente autorizados por el proveedor. Los siete ID admitidos son 5759, 5761, 5668, 5766, 5780, 5793 y 5789. Para 5793 se valida lunes a miércoles o jueves a sábado. Se excluyen opciones de hoy y anteriores según la hora canaria. No se deduce el cupo de un calendario general.

Ejemplo ficticio de una línea sin billete

```json
[{"kind":"pack","id":101,"booking_id":555,"trip_title":"Ejemplo de dos excursiones","status":"verified","revision":1,"cancelled":false,"second":{"pack":5761,"first":"2030-07-01","dates":["2030-07-03","2030-07-04"]}}]
```

El comando `php scripts/import-previous.php --validate CARPETA_PRIVADA` comprueba el lote en memoria sin importar en el panel. Las filas repetidas en el mismo lote o los documentos ausentes revierten el lote. Volver a importar una revisión idéntica no genera copias. Un cambio requiere una revisión superior, salvo la cancelación, que también se admite para la misma revisión. Revisar manualmente las colisiones y las solicitudes existentes. Las ausencias en un lote no significan cancelación.

## Antes de autorizar el cambio

El importador de escritura solo funciona desde consola con el entorno definitivo autorizado. Debe residir en la carpeta privada del panel, junto a `src/lib` y `local/datos`. No está publicado en la web. Asegurar la disponibilidad de PDO SQLite y la copia restaurable de los datos. Comparar totales, revisiones y anulaciones, verificar PDF de muestra y actualizar los últimos cambios antes de habilitar los accesos. Mantener separadas las bases `previous-demo.sqlite` y `previous-live.sqlite`.

El plan de continuidad anterior reserva algunas rutas al sistema antiguo. Antes del corte, comprobar que el alojamiento autorizado entrega estas cuatro rutas, el controlador de `/admin/` y los archivos estáticos correctos. Los antiguos enlaces sin código necesitan verificación de identidad y un enlace nuevo. Probar las dos versiones de idioma y la vuelta al servicio anterior sin cambiar DNS ni pagos durante las pruebas.
