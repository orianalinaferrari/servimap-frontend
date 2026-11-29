# Registro de defectos – Frontend ServiMap (F-26)

## Cierre de entrega — 29/11/2026

QA-01: el verificador de GET reales rechazaba páginas válidas del directorio porque
exigía array. Corregido sin cambios funcionales: admite ambos contratos y conserva
validación de metadatos, duplicados, privacidad, CORS y ficha. Seis regresiones nuevas;
ver [evidencias y límites](cierre-frontend-2026-11-28.md#cierre-de-entrega--29112026).

## Integración local — 26/11/2026

| Defecto | Causa | Resolución y evidencia |
| --- | --- | --- |
| CIERRE-01: nombre invalida éxito de contraseña concurrente | Contador de revalidación compartido con identidad de sesión | versionSesion independiente para contraseña; CierreFrontend, ambos roles |
| CIERRE-02: popup se cierra al re-renderizar listado | Nueva referencia de marcadores filtrados equivalentes | Memoización por datos/filtro del mapa; MapaPrestadoresUI conserva popup |
| CIERRE-03: reputación puede quedar antigua al recuperar vista | No había revalidación al foco/visibilidad o retorno de ficha | Reconsulta sin polling; CierreFrontend verifica listado/ficha/mapa/moderación |
| CIERRE-04: textos muestran UUID internos sin contrato público | IDs usados como rótulos de negocio | Retiro de UUID visibles, operaciones intactas; TransicionesBackendQA |
| CIERRE-05: marcadores desaparecen durante revalidación | Se vaciaba el conjunto al cambiar revisión, aun con el mismo oficio | Conservar últimos confirmados durante carga y referencias equivalentes; CierreFrontend y QA final |

Estado: corregidos y probados localmente, no publicados. No atribuye CI/Sonar ni
integración real. PE-01 y sus protecciones originales se conservan. Ver [cierre](cierre-frontend-2026-11-26.md).

Responsable: Joaquim Oliveira
Fecha original: 26/10/2026. Estado revisado para la entrega: 29/10/2026.

Gravedad: Alta (impide usar una pantalla) · Media (afecta el uso) · Baja (detalle menor)

| ID | Descripción | Pantalla | Gravedad | Causa | Estado | Corrección |
|---|---|---|---|---|---|---|
| DEF-00 | El formulario de login aparecía junto con la búsqueda de prestadores | /login | Media | App.jsx mostraba las rutas y la pantalla principal al mismo tiempo | ✅ Corregido (Oriana Ferrari) | La búsqueda solo se muestra en la página de inicio |
| DEF-01 | El login se ve roto: título, texto, formulario y enlace aparecen uno al lado del otro y se salen de la pantalla en celular | /login | Alta | Faltaba el contenedor `.login-tarjeta`, que tenía estilos en Login.css pero no existía en el JSX | ✅ Corregido | Se agregó el `<div className="login-tarjeta">` en Login.jsx |
| DEF-02 | El formulario de registro se sale 9px de la pantalla en celulares de 320px | /registro | Media | `width: 100%` más `padding: 30px` hacía el formulario más ancho que la pantalla | ✅ Corregido | Se agregó `box-sizing: border-box` en Registro.css |
| DEF-03 | La página "Página no encontrada" no tiene forma de volver al inicio | Cualquier URL inexistente | Baja | La ruta `*` mostraba solo un título | ✅ Corregido | Nueva página PaginaNoEncontrada con enlace "Volver al inicio" |
| DEF-04 | Con un precio máximo negativo aparecen 0 prestadores sin explicar por qué | Inicio (filtros) | Baja | No había validación visible del precio | ✅ Corregido | Mensaje "El precio máximo no puede ser negativo." |
| DEF-05 | El login muestra "El servicio de autenticación todavía no está configurado." | /login | Media | Faltaba configurar `VITE_API_URL` | ✅ Configuración corregida | URL pública configurada, servicios conectados y GET reales verificados. El login con credenciales reales sigue pendiente; ver entrega final. |
| DEF-06 | `npm audit` informa 3 dependencias con severidad alta | Herramientas de desarrollo | Media | Vite 8.3.2, undici 8.11.2 (jsdom) y zod 4.6.5 (eslint-plugin-react-hooks) | ✅ Corregido localmente el 30/10, sin commit/push todavía | Parches compatibles a Vite 8.3.5, undici 8.12.3 y zod 4.6.7. Instalación limpia, 484 tests, lint/build y audit con cero vulnerabilidades. Ver [evidencia y límites](seguridad-sonarqube.md). |

**Resumen actualizado al 30/10:** 7 defectos registrados · 7 corregidos (DEF-06 solo en la rama local de seguridad). Las brechas de requisitos y los bloqueos de publicación se detallan en [entrega final](entrega-final.md); los pendientes actuales de seguridad/cobertura están en [el diagnóstico Sonar](seguridad-sonarqube.md).

Los defectos DEF-01, DEF-03 y DEF-04 tienen tests automáticos en `src/tests/CorreccionesF26.test.jsx`. El DEF-02 se verificó a mano (caso de prueba CP-18), porque el entorno de tests no mide el ancho real de la pantalla.
