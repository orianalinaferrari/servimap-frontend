# Cuenta y solicitudes — manual actualizado al 28/11/2026

Estas funciones están preparadas en la rama de integración, publicada en el PR #47.
La revalidación del 29/11 está en el [informe de cierre](cierre-frontend-2026-11-28.md#cierre-de-entrega--29112026). Su disponibilidad
real depende de la publicación coordinada por Valen; este manual no afirma que la
API de producción ya esté actualizada. Las consultas opcionales del Centro de ayuda
quedan fuera de la entrega. Las diez preguntas frecuentes existentes siguen disponibles.

## Números de cuenta y solicitud

- Iniciá sesión y entrá a **Mi perfil** desde tu panel o avatar. Allí aparece el
  **Número de cuenta** que asignó el servidor, tanto para CLIENTE como PRESTADOR.
- En las solicitudes se muestran **Número de solicitud** y **Número de cliente**.
  Abrí **Ver detalle** para consultar los mismos números y las fechas de creación,
  aceptación y finalización disponibles. La actividad reciente del prestador
  también muestra los números recibidos.
- Son referencias de solo lectura: no se pueden elegir ni editar. No son DNI,
  números de teléfono ni UUID. Si una respuesta anterior no los incluye, se indica
  **No disponible**; no se asignan números nuevos desde el navegador.
- Cancelar, aceptar, rechazar, finalizar o calificar mantiene los controles y las
  confirmaciones habituales. La aplicación conserva internamente los IDs de API
  para esas operaciones, sin reemplazarlos por el número visible.

## Nombre y contraseña

- **Editar nombre** modifica únicamente nombre y apellido; email, DNI, rol y número
  permanecen intactos. El nombre no puede quedar vacío y admite hasta 100 caracteres
  después de quitar espacios al principio y al final.
- En **Seguridad de la cuenta**, usá **Cambiar contraseña**. Completá la actual,
  una nueva de al menos ocho caracteres y distinta de la actual, y su confirmación.
  Los espacios forman parte de las contraseñas y no se eliminan automáticamente.
  Este cambio no promete cerrar otras sesiones.
- Esperá la confirmación del servidor. Un error no equivale a un guardado.

## Foto de perfil para CLIENTE y PRESTADOR

1. Desde **Mi perfil**, buscá **Foto de perfil** y seleccioná **Archivo de foto**.
2. Elegí JPG, PNG o WebP de hasta **2 MB (2.097.152 bytes)**. Se comprueban tamaño,
   MIME y firma del contenido; cambiar solo la extensión de un archivo no lo valida.
3. Presioná **Subir foto** o **Reemplazar foto**. Seleccionar el archivo no lo sube
   ni cambia el avatar; esperá **Foto actualizada en el servidor**.
4. Para quitar una foto existente, usá **Eliminar foto** y esperá **Foto eliminada
   en el servidor**. El encabezado y el perfil vuelven a las iniciales/ícono.
5. **Limpiar selección** descarta el archivo elegido, sin modificar la foto guardada.

Durante el envío se bloquean las operaciones repetidas. El prestador termina o
cancela la edición de sus datos profesionales antes de subir otra foto, para evitar
dos escrituras simultáneas sobre la referencia. Se conservan las fotos por URL
anteriores y el formulario profesional compatible; no se agrega edición por URL
al perfil del cliente. En conexiones HTTPS, una imagen HTTP puede usar el respaldo.

Si el formato o el tamaño no son válidos, seleccioná otro archivo. Un 401 requiere
iniciar sesión otra vez; un 403 informa falta de permiso. Si DELETE devuelve 404,
el servidor informa que no había foto: no se anuncia una eliminación exitosa y
hay que volver a consultar el perfil. Una ruta de carga no disponible puede indicar
que ese servidor todavía no expone el contrato nuevo. Los fallos de red o respuestas
inválidas requieren verificar el perfil antes de reintentar, porque el backend pudo
haber procesado el pedido. Una imagen que no carga conserva el avatar de respaldo.

No se almacenan archivos ni nuevas referencias de foto en almacenamiento del
navegador; la sesión conserva el JWT habitual y recupera los datos desde la API.
No se solicita ni muestra un token privado de Vercel Blob.
