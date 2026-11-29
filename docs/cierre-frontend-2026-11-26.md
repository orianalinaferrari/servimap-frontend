# Cierre local de frontend — 26/11/2026

**Informe histórico:** las definiciones de #4/#5/#9 y las migraciones que estaban
pendientes se confirmaron el 28/11. Números públicos y fotos binarias ya están
implementados en esta rama; ver [actualización vigente](cierre-frontend-2026-11-28.md).
No reutilizar el mensaje de backend del final como una lista de preguntas pendientes
actuales. La integración real y la coordinación de despliegue siguen por verificar.

Entrega objetivo: 30/11/2026. Esta integración local no certifica el despliegue ni
la integración autenticada real. No se publican cambios, PR ni producción.

## Integración y trazabilidad

Base: `origin/main` = `306bb4f4aeaf5c21d3136594a6bd28c72e8b3016`.
Rama: `integration/cierre-frontend-servimap`. Se usan merges locales sin reescribir
las ramas publicadas; los commits originales quedan como ancestros, sin cherry-picks duplicados.

| Rama original | HEAD incorporado | Merge local |
| --- | --- | --- |
| fix/contrato-paginacion-prestadores | 44fe5a9 | be4bc83 |
| feature/filtros-remotos-prestadores | 8dadab7 | afbd897 |
| feature/edicion-nombre-usuario | 6fb7999 | 7a9af6b |
| feature/cambio-contrasena-usuario | ac024ef | dd73a0c |

Conflictos resueltos en README, integración backend, authService, AuthContext y
ambos perfiles: se conservaron los dos PATCH de cuenta, ambos editores, paginación
y filtros. `claveSesion` se comparte; no se duplican incrementos de login/logout.
Un contador separado de sesión evita que cambiar nombre invalide la confirmación
de una contraseña enviada a la vez. El contador original sigue invalidando GET
de sesión anteriores al cambio de nombre. Se conservan todas las pruebas originales.

Centro de ayuda `feature/centro-ayuda-consultas` en `9356aa0` **no incorporado**.
Los PR frontend #43–46 están abiertos en borrador; #44 apunta a la rama de #43.
El PR #42 está abierto y la API de GitHub indica `draft: false`: se informa este
estado real, sin modificarlo ni cerrarlo. PR #29 hacia develop continúa abierto;
no se usa como base ni se incorpora a esta rama.

Commits nuevos de implementación y pruebas:

- `6acc577`: fechas de aceptación/finalización sin inferencias.
- `8837646`: convivencia de operaciones de cuenta.
- `f25e475`: mapa independiente, marcadores estables y revalidación de reputación.
- `b6d4209`: fotos y retiro de UUID de textos visibles.
- `101ed05`: regresiones de integración y recorridos QA adaptados.

Archivos principales: `CamposDetalleSolicitud.jsx`, `AuthContext.jsx`,
`BuscadorPrestadores.jsx`, `FichaPrestadorRemota.jsx`, `PanelAdministracion.jsx`,
`PerfilPrestador.jsx`, `prestadoresService.js`, `hooks/useRevisionAlVolver.js`,
`FotoPrestador.jsx`, `ModeracionComentarios.jsx`, ambos listados de solicitudes y
`PanelPrestador.jsx`. Se agregan 32 pruebas de cierre y se mantienen/adaptan pruebas
previas y recorridos; contratos y plan se actualizan solo en documentación frontend.

## Estado de las nueve correcciones

| # | Estado frontend y evidencia | Dependencia |
| --- | --- | --- |
| 1 Fechas | CamposDetalleSolicitud presenta creación, aceptación y finalización con formatearFechaArgentina, compartido por ambos roles. Null/ausente/inválido → No disponible. | Backend #56 abierto: desplegar campos y acordar migración histórica. |
| 2 Paginación | Integrada completa; 41 pruebas específicas conservadas, incluidos PE-01, carreras y reintento con aserciones explícitas. Orden lo determina backend: nombre e id. | Backend #55 abierto, coordinar despliegue. |
| 3 Nombre | Integrado para ambos roles con PATCH /api/auth/me, sesión/avatar/perfil y datos protegidos. | #54 abierto, persistencia real pendiente. |
| 4 Sin enunciado | No se inventa funcionalidad ni contrato. | Definición de profesora. |
| 5 Identificadores | Requisito no definido; se retiran UUID de textos de solicitudes y respaldos de identidad en moderación. Se mantienen IDs de API para operar, sin generar números públicos. | Aclarar identity de solicitud versus identificador público de cliente. |
| 6 Oficios duplicados | UI conserva catálogo y borrador tras 409; se prueba alta y edición, incluso nombres con distinto casing. Backend es autoridad. | Corrección existente en develop backend (#53); confirmar release/migración desplegada. |
| 7 Moderadas | Promedio/cantidad exclusivamente de API, sin recalcular. Revalida ficha, listado, mapa, perfil recibido y administración al recuperar foco/visibilidad; listado/mapa al volver de ficha. Moderación malformada no se anuncia como éxito. | Corrección existente en develop backend (#52); certificar integración real. |
| 8 Contraseña | Integrada, sin trim, sin persistir claves, con limpieza y protección de sesión. Convive con nombre, incluso peticiones simultáneas. | #54; no revoca JWT ni cierra otras sesiones. |
| 9 Fotos | URL de prestador y respaldo existente; URL con credenciales/contenido activo se descarta, error de carga usa avatar y nueva URL se recupera. No se envía referente. En HTTPS no se carga imagen HTTP. | Profesora define si URL cumple o exige archivos/foto de CLIENTE. No hay contrato de subida. |

## Mapa y filtros remotos

Se conserva activación **deshabilitada por defecto** de filtros #57, con contrato
`zona-presupuesto-v1` y origen exacto. Un sobre paginado de #55 no prueba soporte
de zona/presupuesto. No se cambian `.env.local`, `.env.production` ni Vercel.
Ver [activación y riesgo de declaración incorrecta](filtros-remotos-prestadores.md).

Código backend leído en `develop` = `8fc810f076ed64422a06956ecd9b975be19c85b3`:
[mapaService](https://github.com/valenbalda/servimap-backend/blob/8fc810f076ed64422a06956ecd9b975be19c85b3/src/services/mapaService.js),
[calificacionesService](https://github.com/valenbalda/servimap-backend/blob/8fc810f076ed64422a06956ecd9b975be19c85b3/src/services/calificacionesService.js),
[oficiosService](https://github.com/valenbalda/servimap-backend/blob/8fc810f076ed64422a06956ecd9b975be19c85b3/src/services/oficiosService.js).

Mapa: GET `/api/prestadores/mapa`, solo `oficioId`; sin page/limit ni otros filtros
en esa ruta. Hasta 200 activos/disponibles con coordenadas aproximadas. DTO real:
`id,nombre,latitud,longitud,oficioPrincipal,promedio`. El filtro por oficio se
consulta en backend: oficioPrincipal no permite inferir todos los oficios. El
promedio finito permite calificación mínima local; null no alcanza el umbral.
No se cruza con IDs de la página. Se mantienen controles y referencia manual/GPS.
El popup no se destruye al actualizar resultados equivalentes del listado.

No se aplican texto, zona ni presupuesto al mapa. Faltan `zonaCobertura`,
`precioMin` y todos los oficios para reproducirlos fielmente; el texto del listado
también puede buscar por zona/oficios y no solo nombre. La UI explica el alcance.
Si se exige sincronía completa, backend debe acordar esos campos o filtros
remotos; no se inventa soporte ni se considera catálogo completo el límite 200.
Las coordenadas nulas/invalidas siguen sin generar marcadores (utilidad existente).
Errores del mapa se muestran por separado y pueden reintentarse sin borrar listado.

## Fechas históricas y privacidad

Backend #56 propone `fechaAceptacion = fechaActualizacion` para ACEPTADAS previas,
y `fechaFinalizacion = fechaActualizacion` para FINALIZADAS previas; estas últimas
pueden conservar aceptación null. Son **aproximaciones de migración**, no hechos
reconstruidos por frontend. No se usa creación/actualización/finalización para
rellenar aceptación. Las fechas se presentan en Argentina, incluso si el instante
UTC pertenece al día anterior allí. Falta acordar y aplicar la migración en backend.

No se exhiben UUID en títulos/textos de solicitudes o actividad del panel; tarjetas
usan servicio, contraparte y descripción para distinguirse. Moderación sin nombre
usa Cliente/Prestador; no sustituye un nombre por UUID. Los identificadores siguen
en contratos y rutas autenticadas para operar: no se altera autorización ni la
base de datos. Esto no implementa un identificador público nuevo ni cierra #5.

## Pruebas y evidencia

Pruebas HTTP siempre simuladas. `CierreFrontend.test.jsx` cubre fechas históricas y
nuevas, ambos perfiles con operaciones simultáneas, filtros/carreras/error del
mapa, revalidación de reputación, 409 de oficios y fotos seguras. Se adaptan
aserciones históricas a las fechas visibles y al retiro de UUID; no se borran casos.
Los recorridos QA seleccionan solicitudes por datos de trabajo de la fixture,
sin depender de mostrar IDs internos.

Validaciones locales: Node 26.13.0, sin instalar dependencias ni modificar lockfile.
Lint/build aprobados; tamaño de chunk MapLibre >500 kB es advertencia existente.
QA de cuenta con `node src/tests/qa-cambio-contrasena.mjs --con-nombre` aprobado:
15 verificaciones por rol a 1365, 768, 390 y 320 px; nombre recuperado al recargar
la API simulada, campos sensibles limpios. No acredita persistencia real.
Suite completa final: **1057/1057 tests, 87 archivos**, incluidos 32 casos nuevos
de cierre. Lint y build aprobados. Cobertura sin QA de navegador: 71,82 % líneas
y 84,12 % ramas globales (incluye scripts que las unitarias no ejecutan).
El primer recorrido general de QA se detuvo por un selector histórico que
esperaba el UUID en el rótulo de moderación; cero errores JavaScript. Se adaptó
ese selector al rótulo de privacidad. El segundo recorrido detectó desaparición
temporal de marcadores durante revalidación; se corrigió preservando los confirmados
del mismo oficio, conservando referencias equivalentes y agregando una regresión.
Se repitieron pruebas, lint y build; no se eliminaron verificaciones.

`npm.cmd run test:coverage:qa` final: **siete recorridos aprobados**, general (107
verificaciones), SPA (16 rutas), FAQs/tooltips (55), cliente (50), prestador (67),
lecturas del fixture y navegador público (65). Cero errores JavaScript en recorridos.
Advertencias de estilos MapLibre por valores null, sin fallo. Cobertura fusionada
global: **96,37 % líneas, 91,21 % ramas** (106 fuentes). El QA específico de cuenta
se ejecutó aparte y no se sumó artificialmente a esta cobertura.

`git diff --check` aprobado. Revisión de archivos y patrones de secretos: sin
coincidencias de claves/tokens reales; los valores de pruebas son ficticios.
Sin cambios nuevos de dependencias, lockfile, CI, Vercel o variables de producción.

El CI existente de la rama de contraseña (#46, ac024ef) responde success al
consultarlo, pero **no corresponde a esta integración**. El PR #43 tenía CI y
Sonar aprobados según evidencia previa. Esta rama local no tiene CI/Sonar propios.
Node 24/preview remoto y pruebas autenticadas reales de integración siguen pendientes.

## Dependencias definitivas de backend

1. Informar release/commit y origen de pruebas que integre #54, #55, #56 y #57
   (siguen abiertos al revisar); no alcanza con una descripción de PR. Mantener
   las correcciones #52/#53 ya presentes en develop.
2. Aplicar migraciones: fechas históricas acordadas y unicidad case-insensitive
   de oficios. Revisar/unificar duplicados antes del índice LOWER(nombre) de #53;
   no corresponde que frontend cambie datos de base ni ejecute estas migraciones.
3. Proveer entorno/base aislados y cuentas de prueba CLIENTE/PRESTADOR/ADMINISTRADOR,
   por canal seguro. Autorizar CORS para los orígenes exactos, incluido PATCH.
4. Probar backend real: paginación estable, filtros antes de paginar, ceros/null,
   400/401/403/409/500, edición y persistencia tras recargar/relogin, contraseña
   actual errónea/nueva válida, fechas en transiciones e históricas, moderación y
   mapa consistentes. No usar producción para generar registros de prueba.
5. Solo si se exige filtrar mapa por texto/zona/presupuesto: acordar datos/filtros
   faltantes descritos arriba. No hacen falta endpoints nuevos para #6/#7.
6. Archivos de fotos, identidad pública y consultas opcionales requieren definición
   antes de pedir contratos nuevos. La ausencia de revocación de JWT está
   confirmada en el contrato auditado; no se vuelve a pedir ese dato como duda.

## Definición única para la profesora

¿Cuál es el enunciado y criterio de aceptación exacto de #4 y #5 (en particular,
si identity identifica una solicitud o un cliente), y en #9 se acepta la URL
HTTPS del prestador con iniciales del cliente o se exige subir archivos para ambos?

## Centro de ayuda

Se recomienda excluir las consultas opcionales de esta entrega hasta aprobación
y contrato. Rama/PR #42 intactos y sin incorporar. Las diez FAQs/tooltips existentes
siguen operativas; no se agregan envíos ficticios ni operaciones de pago/reembolso.
Documento conservado en esa rama: `docs/centro-ayuda-consultas-backend.md`.
Propone, sin confirmar: POST `/api/consultas`, GET `/api/consultas/mias`, GET
`/api/consultas/{id}`, GET `/api/admin/consultas`, PATCH
`/api/admin/consultas/{id}/respuesta` y `/cerrar`. No son requisitos activos.

## Plan seguro y rollback (sin ejecutar)

1. Revisar esta rama local y autorizar publicación posterior. No cerrar ni cambiar
   los PR actuales durante este trabajo. Para integraciones individuales, orden
   #43 → #44 (retarget a main después de integrar #43), luego #45/#46 resolviendo
   los conflictos compartidos como aquí. Alternativa: un PR de integración
   autorizado que reemplace ese recorrido; elegir una sola ruta, sin duplicar commits.
2. Validar con Node 24 y CI/Sonar sobre el resultado combinado, no sumar los checks
   de ramas distintas como si certificaran esta integración. Revisar calidad y
   seguridad antes de aprobar cualquier merge.
3. Coordinar backend en entorno de pruebas con migraciones y copias de respaldo.
   Publicar preview frontend contra ese origen con CORS y filtros remotos apagados.
   Probar rutas SPA/assets/mapa y toda la matriz autenticada con cuentas aisladas.
4. Activar #57 solo después de comprobar release y origen exacto, resultados de
   zona/presupuesto antes de paginar y sus totales. Nuevo build de preview; repetir
   regresión. El sobre #55 no sirve para deducir soporte.
5. Obtener aprobación para merges y producción. Backend primero con el frontend
   compatible listo, luego frontend; vigilar fallos de listados/PATCH y CORS.
   Nunca activar Centro de ayuda sin aprobación/contrato.
6. Rollback: conservar deployments/commits conocidos y copia de la base previa a
   migraciones. Volver al frontend compatible anterior y dejar filtros remotos
   deshabilitados (requiere rebuild); coordinar backend compatible. No volver a
   un frontend que solo acepte arrays si el backend sigue paginado. No revertir
   migraciones de datos a ciegas ni usar reset/force push sobre ramas publicadas.

Riesgos prioritarios: release backend no verificado y pruebas reales ausentes
(altos); #4/#5 y alcance de fotos sin definir (aceptación); decisión de migración
histórica y unicidad de oficios (datos); mapa parcial (limitación explícita);
Node 24/CI/Sonar de esta integración pendientes (calidad). No se declara terminado
el proyecto mientras esos bloqueos sigan abiertos.

## Mensaje único para Delfi y Valen (listo para WhatsApp; no enviado)

Hola Delfi y Valen. Dejé una integración local de paginación, zona/presupuesto
remotos apagados por defecto, edición de nombre y contraseña para ambos roles,
fechas de solicitudes y ajustes de mapa/revalidación. No publiqué ni desplegué.
Los contratos de #54–57 están claros y sus PR siguen abiertos; en develop
8fc810f ya están las correcciones de moderadas (#52) y oficios duplicados (#53).
Necesitamos coordinar la release/commit y URL de pruebas que incluya #54–57,
conservar #52/#53 y aplicar las migraciones. Acordemos el backfill de fechas:
usa fechaActualizacion como aproximación y las FINALIZADAS históricas pueden
tener aceptación null. Para el índice de oficios hace falta revisar duplicados
antes de aplicar la migración. Necesito entorno/base aislados, cuentas de los
tres roles por canal seguro y CORS del origen de preview, con PATCH, para probar
persistencia de nombre/contraseña, transiciones/fechas, paginación/filtros y
moderación real. No se usaron cuentas ni escrituras productivas. El mapa mantiene
oficioId y promedio, es independiente y limitado a 200; para exigir también texto,
zona y presupuesto le faltan zonaCobertura, precioMin y todos los oficios (o un
contrato de filtros equivalente). Si no se exige esa sincronía, no hace falta
ampliarlo. No hay revocación de JWT tras cambiar contraseña y la UI no la promete.
Quedan con la profesora #4/#5 y si fotos por URL cumple #9; no inventé identidad
pública ni subida de archivos. Centro de consultas opcional sigue separado:
sus seis endpoints propuestos no están confirmados y no se activarán. Cuando
coordinemos release y entorno, verificamos integración real y recién después
activamos #57 por versión/origen y acordamos la publicación conjunta.
