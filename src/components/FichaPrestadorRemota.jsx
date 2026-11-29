import { useEffect, useState } from 'react'
import { obtenerPrestador } from '../services/prestadoresService'
import { DetallePrestador } from './DetallePrestador'
import { useRevisionAlVolver } from '../hooks/useRevisionAlVolver'

export default function FichaPrestadorRemota({ id, onVolver, referencia }) {
  const [prestador, setPrestador] = useState(null)
  const [error, setError] = useState('')
  const { revision, revalidar } = useRevisionAlVolver()
  useEffect(() => {
    let activo = true
    obtenerPrestador(id).then((dato) => { if (activo) { setPrestador(dato); setError('') } }).catch((fallo) => { if (activo) setError(fallo.message) })
    return () => { activo = false }
  }, [id, revision])
  if (error) return <section><p role="alert">{error}</p><button onClick={revalidar}>Reintentar ficha</button><button onClick={onVolver}>Volver</button></section>
  if (!prestador) return <section><p role="status">Cargando ficha...</p><button onClick={onVolver}>Volver</button></section>
  return <DetallePrestador prestador={prestador} calificaciones={prestador.comentarios} referencia={referencia} onVolver={onVolver} />
}
