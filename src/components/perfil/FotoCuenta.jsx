import { useContext, useEffect, useId, useRef, useState } from 'react'
import { AuthContext } from '../../context/authContextInstance'
import { normalizarRol, ROLES } from '../../utils/roles'
import { TIPOS_FOTO } from '../../services/fotoCuentaService'

function EditorFoto({ auth, deshabilitado }) {
  const id = useId()
  const entrada = useRef(null)
  const activo = useRef(true)
  const ocupado = useRef(false)
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)
  useEffect(() => {
    activo.current = true
    const elemento = entrada.current
    return () => { activo.current = false; elemento.value = '' }
  }, [])
  async function cambiar(eliminar = false) {
    if (ocupado.current || deshabilitado) return
    ocupado.current = true
    setError(''); setMensaje(''); setEnviando(true)
    try {
      if (eliminar) await auth.eliminarFoto()
      else await auth.subirFoto(entrada.current.files?.[0])
      if (!activo.current) return
      entrada.current.value = ''
      setMensaje(eliminar ? 'Foto eliminada en el servidor.' : 'Foto actualizada en el servidor.')
    } catch (fallo) { if (activo.current) setError(fallo.message) }
    finally { ocupado.current = false; if (activo.current) setEnviando(false) }
  }
  const bloqueado = enviando || deshabilitado || auth.cambiandoFoto
  return <section className="prestador-tarjeta" aria-labelledby={`${id}-titulo`}>
    <h2 id={`${id}-titulo`}>Foto de perfil</h2>
    <form className="prestador-edicion prestador-edicion-en-sitio" aria-label="Actualizar foto de perfil" aria-busy={enviando}
      onSubmit={evento => { evento.preventDefault(); void cambiar() }}>
      <p id={`${id}-ayuda`}>Elegí una imagen JPG, PNG o WebP de hasta 2 MB. El archivo se envía al guardar; la foto cambia cuando el servidor lo confirma.</p>
      <div className="perfil-campo"><label htmlFor={`${id}-archivo`}>Archivo de foto</label>
        <input ref={entrada} id={`${id}-archivo`} type="file" accept={TIPOS_FOTO.join(',')} aria-describedby={`${id}-ayuda`} disabled={bloqueado}
          onChange={() => { setError(''); setMensaje('') }} /></div>
      <div className="prestador-acciones"><button type="submit" disabled={bloqueado}>{enviando ? 'Procesando foto...' : auth.usuario.fotoPerfil ? 'Reemplazar foto' : 'Subir foto'}</button>
        {auth.usuario.fotoPerfil && <button type="button" disabled={bloqueado} onClick={() => { void cambiar(true) }}>Eliminar foto</button>}
        <button type="button" disabled={bloqueado} onClick={() => { entrada.current.value = ''; setError(''); setMensaje('') }}>Limpiar selección</button></div>
      {error && <p role="alert">{error}</p>}
      {mensaje && <p role="status">{mensaje}</p>}
    </form>
  </section>
}

export default function FotoCuenta({ deshabilitado = false }) {
  const auth = useContext(AuthContext)
  if (!auth?.usuario?.id || typeof auth.subirFoto !== 'function' || typeof auth.eliminarFoto !== 'function' ||
      ![ROLES.CLIENTE, ROLES.PRESTADOR].includes(normalizarRol(auth.usuario.rol))) return null
  return <EditorFoto key={`${auth.claveSesion ?? 0}:${auth.usuario.id}:${auth.usuario.rol}`} auth={auth} deshabilitado={deshabilitado} />
}
