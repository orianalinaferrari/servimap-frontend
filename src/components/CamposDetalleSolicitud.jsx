import { formatearFechaArgentina } from '../utils/fechas'
import { formatearNumeroPublico } from '../utils/numeroPublico'

// Campos comunes del detalle; las fechas usan el mismo formato en ambos roles.
function CamposDetalleSolicitud({ solicitud, formatear }) {
  return (
    <>
      <dt>Número de solicitud</dt>
      <dd>{formatearNumeroPublico(solicitud.numero)}</dd>
      <dt>Número de cliente</dt>
      <dd>{formatearNumeroPublico(solicitud.cliente?.numero)}</dd>
      <dt>Servicio</dt>
      <dd>{formatear(solicitud.servicio)}</dd>

      <dt>Descripción</dt>
      <dd>{formatear(solicitud.descripcion)}</dd>

      <dt>Dirección</dt>
      <dd>{formatear(solicitud.direccion)}</dd>

      <dt>Contacto preferido</dt>
      <dd>{formatear(solicitud.contactoPreferido)}</dd>

      <dt>Fecha de creación</dt>
      <dd>{formatearFechaArgentina(solicitud.fechaCreacion)}</dd>
      <dt>Fecha de aceptación</dt>
      <dd>{formatearFechaArgentina(solicitud.fechaAceptacion)}</dd>
      <dt>Fecha de finalización</dt>
      <dd>{formatearFechaArgentina(solicitud.fechaFinalizacion)}</dd>
    </>
  )
}

export default CamposDetalleSolicitud
