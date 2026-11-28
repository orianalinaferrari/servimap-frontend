# Cierre local: números públicos y fotos — 28/11/2026

Base de trabajo verificada: `integration/cierre-frontend-servimap`, HEAD `9ed6dfd`,
árbol limpio. Se trabaja sobre esa misma rama, sin fetch/merge de otras ramas,
push, PR, despliegues, backend ni instalación de dependencias.

El equipo confirmó que las nueve mejoras están integradas en backend develop y
que las migraciones fueron aplicadas. Esto resuelve las definiciones pendientes
de #4/#5/#9 del informe del 26/11. **No acredita los contratos de producción**:
Valen coordinará el despliegue conjunto después de revisar el frontend.

## Cambios

- `numero` se muestra como **Número de cuenta**, **Número de solicitud** y
  **Número de cliente** en perfiles, listas, actividad y detalles pertinentes.
  Solo se presenta un entero seguro recibido de API, sin convertir strings o UUID.
  Las respuestas antiguas muestran **No disponible**. Las operaciones conservan
  UUID `id` y permisos; el registro excluye campos de solo lectura del body.
- `FotoCuenta` reutiliza autenticación/apiRequest en ambos perfiles, con selección,
  subida, reemplazo, eliminación, bloqueo de duplicados, mensajes accesibles y
  limpieza de selección. No anticipa una foto guardada mediante una vista previa.
- PUT `/api/auth/me/foto`: Bearer, `Content-Type` detectado y **File binario directo**;
  sin JSON ni FormData. Se comprueban JPG/PNG/WebP por firma y MIME, archivo no vacío
  y máximo 2 MiB. La validación no afirma que el frontend sustituya la inspección
  del archivo en backend. Solo acepta una respuesta con URL HTTP(S) sin credenciales.
- DELETE `/api/auth/me/foto`: sin body, solo confirma `{fotoPerfil:null}`. Un 404
  no se convierte en éxito. Se manejan 400/401/403/404/413 y fallos de red/servidor
  con mensajes propios sin reflejar contenido privado de errores de almacenamiento.
- GET/PATCH `/api/auth/me` incluyen `fotoPerfil`; la foto de cuenta es autoridad,
  incluso cuando vale null. El prestador conserva el respaldo del perfil privado
  para respuestas antiguas que no traen ese campo y los eventos del formulario URL.
  Se sincronizan encabezado y perfiles, invalidando GET anteriores y descartando
  respuestas de otra sesión. Nombre/foto simultáneos no se pisan. No se guardan
  Blob tokens, archivos ni URLs nuevas en localStorage/sessionStorage.
- Manual y FAQs actualizados; se mantienen diez FAQs, tooltips y sus limitaciones.
  No se modifica ni integra el Centro de consultas opcional.

Revisión puntual, sin auditoría completa: backend
`src/routes/authRouter.js` (blob Git `c21099b`), `src/controllers/fotosController.js`
(`b547086`) y `src/services/authService.js` (`3f414d4`) en develop confirman lectura
raw con límite `2mb`, firmas/MIME y foto del usuario/prestador en GET/PATCH de cuenta.
No se hicieron llamadas de escritura ni pruebas autenticadas contra esa API.

## Pruebas

`NumerosFotosCuenta.test.jsx` cubre números de registro/login/GET y solo lectura,
listado/detalle/UUID para operar, ambos roles, MIME y firmas, límite exacto y exceso,
body binario, confirmaciones malformadas, errores HTTP, duplicados, recarga simulada,
sesión sustituida, GET tardío, nombre concurrente y ausencia de almacenamiento extra.
Se mantienen los casos anteriores, afinando consultas de formularios por nombre
ahora que el perfil tiene un formulario adicional. El test de foto de CLIENTE se
actualiza al contrato confirmado y el de FAQs al texto vigente.

QA específico `node src/tests/qa-numeros-fotos.mjs`: **15 verificaciones por rol**,
Chrome local, 1365/768/390/320 px. Comprueba bytes exactos y MIME en el servidor
simulado, subir/reemplazar/eliminar, imagen decodificada en header/perfil, recarga
real del navegador contra fixture, números de solicitudes y ausencia de UUID visible.
Primer intento: el runner cambiaba ruta SPA sin ejecutar el script de sesión de
prueba; se corrigió la navegación del runner. Recorrido posterior aprobado para
ambos roles, sin excepciones JavaScript. No es integración con backend real.

Node local: 26.13.0. Suite completa: **1123 tests aprobados en 88 archivos**, con
**66 casos nuevos**. Lint, build y git diff --check aprobados; build conserva la
advertencia conocida de chunk MapLibre >500 kB. La suite sin recorridos QA cubre
72,59 % líneas y 84,36 % ramas globales (incluye scripts de navegador no ejecutados
por unitarias). Los siete recorridos generales aprobaron: navegador 107 controles,
artefacto SPA 16 rutas, FAQs 55, cliente 50, prestador 67, lecturas HTTP contra
fixture y navegador público 65. La fusión final también aprobó: **96,37 % líneas
y 91,14 % ramas**, sobre 110 fuentes, conservando los denominadores unitarios.
No hubo excepciones JavaScript; persisten advertencias de filtros cartográficos
MapLibre con valores null en los fixtures.
Se actualizaron aserciones históricas del recorrido prestador que prohibían el
input de archivos o asumían que no quedaría ningún formulario en el perfil:
ahora comprueban calificaciones conservadas, tipos admitidos, carga bloqueada
durante edición profesional y cierre de ese editor, sin confundirlo con el de foto.
Los siete recorridos aprobaron; la primera fusión detectó que la referencia
unitaria correspondía a una versión anterior del runner (denominador distinto).
Se conservó esa comprobación y se regeneró la referencia antes de fusionar.
No se eliminaron casos ni se relajó el control de cobertura.
Node 24 y CI/Sonar de esta rama siguen pendientes de publicación
autorizada. No se atribuyen checks remotos anteriores a estos commits locales.

## Checklist de integración real y despliegue coordinado

- [ ] Valen confirma release/commit y origen actualizado de pruebas; no asumir que
      el dominio productivo ya expone las mejoras integradas en develop.
- [ ] Preview/revisión con Node 24 y CI/Sonar sobre estos commits; revisar assets,
      rutas SPA y errores de consola. Autorizar publicación y PR por separado.
- [ ] Cuentas aisladas CLIENTE/PRESTADOR y CORS del origen exacto: GET/POST/PATCH/
      PUT/DELETE y headers Authorization/Content-Type. Blob token solo en backend.
- [ ] Números únicos del servidor en registro/login/GET, perfil, solicitudes y
      cliente.numero; no editables, sin reemplazar UUID de rutas ni mostrarlo.
- [ ] Subir JPG/PNG/WebP, reemplazar y eliminar; revisar archivo raw y MIME en red,
      ausencia de multipart, errores 400/401/403/404/413, límite y archivos falsos.
- [ ] Avatar/header, ambos perfiles y ficha/listado público de prestador actualizados;
      URL accesible por HTTPS, recarga y nuevo login conservan resultado real.
- [ ] DELETE sin foto devuelve 404 y no produce éxito ficticio; respuesta inválida
      o red fallida se resuelve consultando el estado real antes de reintentar.
- [ ] Login/logout y cambio de usuario durante subida no afectan la otra cuenta;
      nombre, contraseña, fechas, paginación/filtros, mapa y calificaciones siguen bien.
- [ ] Mantener filtros #57 apagados hasta confirmar release/origen y totales reales;
      activar solo mediante decisión de despliegue, sin usar el sobre paginado como prueba.
- [ ] Valen coordina publicación backend/frontend con aprobación explícita. Conservar
      release frontend/backend compatibles y respaldo; rollback al par compatible,
      sin reset/force push ni revertir migraciones aplicadas a ciegas.

Validaciones locales finales aprobadas: listo para publicar una rama de revisión
cuando se autorice. La autorización de despliegue requiere completar la checklist;
no hay una definición funcional pendiente de #4/#5/#9 con el contrato ahora confirmado.
