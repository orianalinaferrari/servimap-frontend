import { useEffect, useState } from 'react'
import { ModeracionComentarios } from './ModeracionComentarios'
import { AdministracionOficios } from './AdministracionOficios'
import { IconoAdministracion } from './IconoAdministracion'
import '../styles/PanelAdministracion.css'
import { listarCalificaciones, moderarComentario } from '../services/calificacionesService'
import { useRevisionAlVolver } from '../hooks/useRevisionAlVolver'

export function PanelAdministracion({ prestadores = [], calificaciones, onModerar }) {
  const [seccionActiva, setSeccionActiva] = useState('comentarios')
  const [remotas, setRemotas] = useState([])
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(calificaciones === undefined)
  const { revision, revalidar } = useRevisionAlVolver()
  useEffect(() => {
    if (calificaciones !== undefined || seccionActiva !== 'comentarios') return
    let activo = true
    listarCalificaciones().then((lista) => { if (activo) { setRemotas(lista); setError('') } }).catch((fallo) => { if (activo) setError(fallo.message) }).finally(() => { if (activo) setCargando(false) })
    return () => { activo = false }
  }, [calificaciones, revision, seccionActiva])
  async function moderar(id, motivo) {
    if (onModerar) return onModerar(id, motivo)
    const actualizada = await moderarComentario(id, motivo)
    if (actualizada?.id !== id || actualizada.moderada !== true) throw new Error('El servidor no confirmó la moderación.')
    setRemotas((lista) => lista.map((calificacion) => calificacion.id === id ? actualizada : calificacion))
  }
  return <section className="panel panel-administracion"><h2>Panel de administración</h2>
    <nav className="panel-nav" aria-label="Secciones de administración">
      <button aria-pressed={seccionActiva === 'comentarios'} onClick={() => setSeccionActiva('comentarios')}><IconoAdministracion />Moderación de comentarios</button>
      <button aria-pressed={seccionActiva === 'oficios'} onClick={() => setSeccionActiva('oficios')}><IconoAdministracion tipo="configuracion" />Administración de oficios</button>
    </nav>
    {seccionActiva === 'comentarios' && <>
      {cargando && <p role="status">Cargando calificaciones...</p>}
      {error && <div role="alert"><p>{error}</p><button onClick={revalidar}>Reintentar calificaciones</button></div>}
      {!cargando && !error && <ModeracionComentarios prestadores={prestadores} calificaciones={calificaciones ?? remotas} onModerar={moderar} />}
    </>}
    {seccionActiva === 'oficios' && <AdministracionOficios />}
  </section>
}
