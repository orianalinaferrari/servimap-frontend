import { useCallback, useEffect, useRef, useState } from 'react'
import { AuthContext } from './authContextInstance'
import { EVENTO_SESION_EXPIRADA, expiracionToken, obtenerToken } from '../services/sesionToken'
import { EVENTO_PERFIL_PRESTADOR_ACTUALIZADO, obtenerMiPerfil } from '../services/prestadoresService'
import { normalizarRol, ROLES } from '../utils/roles'
import { subirFotoCuenta, eliminarFotoCuenta } from '../services/fotoCuentaService'
import {
  iniciarSesion,
  cerrarSesion,
  obtenerSesion,
  actualizarNombreCuenta,
  cambiarContrasenaCuenta,
} from '../services/authService'

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [sesionExpirada, setSesionExpirada] = useState(false)
  const version = useRef(0)
  const versionSesion = useRef(0)
  const operacionFoto = useRef(null)
  const [cambiandoFoto, setCambiandoFoto] = useState(false)
  const [claveSesion, setClaveSesion] = useState(0)
  const [fotoSesion, setFotoSesion] = useState(null)
  const esPrestador = normalizarRol(usuario?.rol) === ROLES.PRESTADOR

  useEffect(() => {
    if (normalizarRol(usuario?.rol) !== ROLES.PRESTADOR || !usuario?.id) return
    const usuarioId = usuario.id
    const token = obtenerToken()
    if (!token) return
    let activo = true
    let actualizado = false
    const sesionActual = version.current
    const vigente = () => activo && version.current === sesionActual && obtenerToken() === token
    const sincronizar = (perfil) => {
      if (vigente()) {
        setFotoSesion({ usuarioId, fotoPerfil: perfil?.fotoPerfil ?? '' })
        if (Object.hasOwn(usuario, 'fotoPerfil')) {
          version.current += 1
          setUsuario(anterior => anterior?.id === usuarioId ? { ...anterior, fotoPerfil: perfil?.fotoPerfil ?? null } : anterior)
        }
      }
    }
    const alGuardar = ({ detail }) => { actualizado = true; sincronizar(detail) }
    window.addEventListener(EVENTO_PERFIL_PRESTADOR_ACTUALIZADO, alGuardar)
    if (!Object.hasOwn(usuario, 'fotoPerfil')) obtenerMiPerfil().then((perfil) => { if (!actualizado) sincronizar(perfil) }).catch(() => {
      // Una foto no disponible no invalida la sesión ni bloquea las rutas.
    })
    return () => { activo = false; window.removeEventListener(EVENTO_PERFIL_PRESTADOR_ACTUALIZADO, alGuardar) }
  }, [usuario])

  useEffect(() => {
    const expirar = () => {
      version.current += 1
      setClaveSesion(clave => clave + 1)
      versionSesion.current += 1
      setUsuario(null)
      setFotoSesion(null)
      setCambiandoFoto(false)
      setSesionExpirada(true)
      setCargando(false)
    }
    window.addEventListener(EVENTO_SESION_EXPIRADA, expirar)
    const token = obtenerToken()
    const restante = token ? expiracionToken(token) - Date.now() : 0
    const temporizador = restante > 0 ? setTimeout(() => {
      // La lectura elimina el token vencido y notifica a todas las vistas.
      obtenerToken()
    }, Math.min(restante + 10, 2147483647)) : null
    return () => {
      clearTimeout(temporizador)
      window.removeEventListener(EVENTO_SESION_EXPIRADA, expirar)
    }
  }, [usuario])

  useEffect(() => {
    const actual = ++version.current

    obtenerSesion()
      .then((sesion) => {
        if (actual === version.current) {
          setUsuario(sesion)
        }
      })
      .catch(() => {
        if (actual === version.current) {
          setUsuario(null)
        }
      })
      .finally(() => {
        if (actual === version.current) {
          setCargando(false)
        }
      })

    return () => {
      version.current += 1
    }
  }, [])

  const revalidarSesion = useCallback(async () => {
    const actual = version.current
    const sesion = await obtenerSesion()

    if (actual !== version.current) {
      return null
    }

    if (!sesion) {
      setUsuario(null)
      setFotoSesion(null)
      setSesionExpirada(true)
      return null
    }

    setUsuario(sesion)
    setSesionExpirada(false)
    return sesion
  }, [])

  const actualizarNombre = useCallback(async (datos) => {
    const actual = versionSesion.current
    const token = obtenerToken()
    if (!token || !usuario?.id || ![ROLES.CLIENTE, ROLES.PRESTADOR].includes(normalizarRol(usuario.rol))) {
      throw new Error('Debés iniciar sesión para editar tu nombre.')
    }
    const confirmado = await actualizarNombreCuenta(datos, { token })
    if (actual !== versionSesion.current || obtenerToken() !== token) {
      throw new Error('La sesión cambió durante el guardado. Volvé a consultar tu perfil.')
    }
    if (confirmado.id !== usuario.id || normalizarRol(confirmado.rol) !== normalizarRol(usuario.rol) ||
        ['email', 'dni', 'fechaRegistro'].some(campo => usuario[campo] !== undefined && confirmado[campo] !== usuario[campo]) ||
        (Number.isSafeInteger(usuario.numero) && confirmado.numero !== usuario.numero)) {
      throw new Error('El servidor no confirmó los datos de tu cuenta. Volvé a consultar tu perfil.')
    }
    // Invalida GET de sesión anteriores para que no restituyan el nombre viejo.
    const confirmacion = ++version.current
    setUsuario(anterior => version.current === confirmacion && anterior?.id === usuario.id
      ? { ...anterior, nombre: confirmado.nombre } : anterior)
    return confirmado
  }, [usuario])

  const modificarFoto = useCallback(async (archivo, eliminar = false) => {
    const sesion = versionSesion.current
    const token = obtenerToken()
    if (!token || !usuario?.id || ![ROLES.CLIENTE, ROLES.PRESTADOR].includes(normalizarRol(usuario.rol))) throw new Error('Debés iniciar sesión para cambiar tu foto.')
    if (operacionFoto.current?.sesion === sesion && operacionFoto.current?.token === token) throw new Error('Esperá a que termine el cambio de foto anterior.')
    const operacion = { sesion, token }
    operacionFoto.current = operacion
    setCambiandoFoto(true)
    try {
      const confirmado = eliminar ? await eliminarFotoCuenta({ token }) : await subirFotoCuenta(archivo, { token })
      if (sesion !== versionSesion.current || obtenerToken() !== token) throw new Error('La sesión cambió durante la operación. Volvé a consultar tu perfil.')
      version.current += 1 // Descarta GET de sesión iniciados antes de la foto confirmada.
      setUsuario(anterior => versionSesion.current === sesion && anterior?.id === usuario.id ? { ...anterior, fotoPerfil: confirmado.fotoPerfil } : anterior)
      setFotoSesion(null)
      return confirmado
    } finally {
      if (operacionFoto.current === operacion) { operacionFoto.current = null; setCambiandoFoto(false) }
    }
  }, [usuario])

  const cambiarContrasena = useCallback(async (datos) => {
    const actual = versionSesion.current
    const token = obtenerToken()
    if (!token || !usuario?.id || ![ROLES.CLIENTE, ROLES.PRESTADOR].includes(normalizarRol(usuario.rol))) {
      throw new Error('Debés iniciar sesión para cambiar tu contraseña.')
    }
    const confirmacion = await cambiarContrasenaCuenta(datos, { token })
    if (actual !== versionSesion.current || obtenerToken() !== token) {
      throw new Error('La sesión cambió durante la operación. No se confirma el cambio en esta sesión.')
    }
    return confirmacion
  }, [usuario])

  async function login(email, contrasena) {
    const sesion = await iniciarSesion(email, contrasena)

    version.current += 1
    setClaveSesion(clave => clave + 1)
    versionSesion.current += 1
    setFotoSesion(null)
    setCambiandoFoto(false)
    setUsuario(sesion)
    setSesionExpirada(false)
    setCargando(false)
    return sesion
  }

  async function logout() {
    await cerrarSesion()

    version.current += 1
    setClaveSesion(clave => clave + 1)
    versionSesion.current += 1
    setFotoSesion(null)
    setCambiandoFoto(false)
    setUsuario(null)
    setSesionExpirada(false)
    setCargando(false)
  }

  return (
    <AuthContext.Provider
      value={{
        usuario: usuario && esPrestador && !Object.hasOwn(usuario, 'fotoPerfil') ? { ...usuario, fotoPerfil: fotoSesion?.usuarioId === usuario.id ? fotoSesion.fotoPerfil : '' } : usuario,
        cargando,
        login,
        logout,
        revalidarSesion,
        actualizarNombre,
        cambiarContrasena,
        subirFoto: archivo => modificarFoto(archivo),
        eliminarFoto: () => modificarFoto(null, true),
        cambiandoFoto,
        claveSesion,
        sesionExpirada,
        autenticado: Boolean(usuario),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
