import { useState } from 'react'
import './FotoPrestador.css'

export function FotoPrestador({ prestador, respaldo }) {
  const [fallida, setFallida] = useState(null)
  let url
  try {
    const candidata = new URL(prestador.fotoPerfil)
    if (!candidata.username && !candidata.password &&
        (candidata.protocol === 'https:' || (candidata.protocol === 'http:' && location.protocol !== 'https:'))) url = prestador.fotoPerfil
  } catch { /* Sin URL absoluta documentada, conservar el avatar. */ }

  return url && fallida !== url
    ? <img className="foto-prestador" src={url} alt="" referrerPolicy="no-referrer" onError={() => setFallida(url)} />
    : respaldo
}
