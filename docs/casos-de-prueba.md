# Casos de prueba – Frontend ServiMap (F-26)

## Actualización 29/11/2026 — compatibilidad del verificador QA

Seis casos nuevos en `LecturasQa.test.js`: página válida y ficha, página incorrecta,
total negativo, totalPaginas incoherente, datos privados y registros duplicados.
Se conserva la lectura del array anterior. Suite completa: 1129 tests en 88 archivos.
Las lecturas públicas reales y las pruebas autenticadas simuladas se distinguen en
el [cierre de entrega](cierre-frontend-2026-11-28.md#cierre-de-entrega--29112026).

## Actualización 28/11/2026 — números y fotos

`NumerosFotosCuenta.test.jsx`: 66 casos nuevos; registro/login/GET, números
inmutables y UUID para operar; ambos roles, archivos binarios/MIME/firmas, tamaño
exacto y exceso, respuestas inválidas y HTTP 400/401/403/404/413, recarga simulada,
sesiones y respuestas tardías, duplicados, nombre concurrente y almacenamiento.
QA `qa-numeros-fotos.mjs`: 15 verificaciones por rol y cuatro anchos, con recarga
del navegador contra API simulada. Suite/QA generales y cobertura finales están en
[cierre del 28/11](cierre-frontend-2026-11-28.md). No acredita backend real.

## Regresión de cierre local — 26/11/2026

| Caso | Evidencia automatizada | Resultado local |
| --- | --- | --- |
| Fechas nuevas/históricas y null, ambos roles | CierreFrontend + TransicionesBackendQA | Aprobado con HTTP simulado |
| Nombre y contraseña simultáneos sin cambiar sesión | CierreFrontend; QA cuenta `--con-nombre` | Aprobado; recarga simulada, no backend real |
| Oficio remoto y promedio local del mapa; DTO inválido, errores y respuestas tardías | CierreFrontend; MapaPrestadoresUI | Aprobado |
| Paginación, filtros remotos apagados/activados por contrato y PE-01 | PaginacionPrestadores; FiltrosRemotosPrestadores; BusquedaZonaNula | Aprobado |
| Recuperar reputación al volver a vista y moderación confirmada | CierreFrontend; BackendCalificaciones | Aprobado |
| Oficio 409 sin duplicar ni perder borrador | CierreFrontend | Aprobado en alta y edición |
| Foto fallida/nueva URL, credenciales, contenido activo y HTTPS | CierreFrontend; FotoPrestador | Aprobado |
| UUID ausentes en textos y operaciones conservadas | TransicionesBackendQA; SolicitudesVariantes; QA navegador | Ver resultados finales en cierre |

Suite final y cobertura documentadas en [cierre](cierre-frontend-2026-11-26.md).
No se eliminan los casos históricos que siguen a continuación.

> Evidencia histórica del prototipo del 26/10; sus nombres y cantidades son fixtures, no datos actuales de la API. La aceptación vigente y sus límites están en [entrega final](entrega-final.md).

Responsable: Joaquim Oliveira
Fecha de ejecución: 26/10/2026
Entorno: navegador Chrome, `npm run dev` (http://localhost:5173), sin backend conectado (datos mock)

Resultado: ✅ Pasa · ❌ Falla

| ID | Funcionalidad | Pasos | Resultado esperado | Resultado |
|---|---|---|---|---|
| CP-01 | Búsqueda por oficio | Escribir "plom" en "Buscar prestador" | Aparecen Carlos Gómez y Martín Rodríguez | ✅ |
| CP-02 | Búsqueda sin acentos | Escribir "nunez" | Aparecen Lucía Fernández y Valeria Núñez | ✅ |
| CP-03 | Búsqueda sin resultados | Escribir "xyz" | Mensaje "No se encontraron prestadores con los criterios seleccionados." | ✅ |
| CP-04 | Filtro por calificación | Elegir "4,5 estrellas o más" | Aparecen Carlos Gómez, Lucía Fernández y Diego Álvarez | ✅ |
| CP-05 | Filtro solo disponibles | Marcar "Solo prestadores disponibles" | Aparecen 6 prestadores (no aparece Martín Rodríguez) | ✅ |
| CP-06 | Limpiar filtros | Aplicar filtros y hacer clic en "Limpiar filtros" | Vuelven a aparecer los 7 prestadores | ✅ |
| CP-07 | Precio máximo negativo | Escribir "-5000" en "Precio máximo" | Mensaje "El precio máximo no puede ser negativo." (DEF-04) | ✅ |
| CP-08 | Detalle del prestador | Hacer clic en "Carlos Gómez" | Se ve la ficha con datos, reputación, 2 comentarios y contacto | ✅ |
| CP-09 | Volver conserva la búsqueda | Filtrar por zona, abrir un prestador y hacer clic en "Volver" | La lista vuelve con el mismo filtro | ✅ |
| CP-10 | Prestador no disponible | Abrir "Martín Rodríguez" | Dice "No disponible" en rojo y "Solicitar servicio" está deshabilitado | ✅ |
| CP-11 | Prestador sin calificaciones | Abrir "Javier López" | Dice "Sin calificaciones" y "Todavía no hay comentarios" | ✅ |
| CP-12 | Ruta protegida sin sesión | Entrar a http://localhost:5173/admin | Redirige a la página de inicio de sesión | ✅ |
| CP-13 | Validación del login | En /login, hacer clic en "Iniciar sesión" sin completar | Mensajes "El email es obligatorio" y "La contraseña es obligatoria" | ✅ |
| CP-14 | Validación del registro | En /registro, hacer clic en "Crear cuenta" sin completar | Aparece un mensaje de error en cada campo obligatorio | ✅ |
| CP-15 | Página no encontrada | Entrar a http://localhost:5173/abc | Mensaje "Página no encontrada" y enlace "Volver al inicio" (DEF-03) | ✅ |
| CP-16 | Responsive: inicio | Ver el inicio en modo celular (iPhone SE) y en computadora | 1 columna de tarjetas en celular, 3 en computadora, sin barra horizontal | ✅ |
| CP-17 | Responsive: login | Ver /login en modo celular | Formulario dentro de una tarjeta, sin salirse de la pantalla (DEF-01) | ✅ |
| CP-18 | Responsive: registro | Ver /registro en un celular de 320px de ancho | El formulario no se sale de la pantalla (DEF-02) | ✅ |

**Resumen:** 18 casos ejecutados · 18 pasan · 0 fallan

## Pruebas automáticas

La corrección #2 agrega casos automatizados de paginación y regresión en
`src/tests/PaginacionPrestadores.test.jsx`. El contrato, compatibilidad con arrays,
límites del mapa/filtros y validación pendiente en preview están en
[paginación de prestadores](paginacion-prestadores-backend.md). Estos casos usan
HTTP simulado y no modifican los resultados manuales históricos anteriores.

Además de estas pruebas manuales, se ejecutaron **322 tests automáticos** (Vitest + Testing Library) al integrar temporalmente F-26 con la rama `develop`. Los 322 tests pasaron correctamente.
La moderación de comentarios y el panel de administración necesitan una sesión de Administrador, así que se prueban con tests automáticos (`ModeracionComentarios.test.jsx`, `PanelAdministracion.test.jsx`) hasta que el backend esté conectado.
