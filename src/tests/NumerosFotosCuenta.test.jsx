import { useEffect } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import { useAuth } from '../context/useAuth'
import AvatarSesion from '../components/auth/AvatarSesion'
import PerfilCliente from '../pages/PerfilCliente'
import PerfilPrestador from '../pages/PerfilPrestador'
import SolicitudesCliente from '../pages/SolicitudesCliente'
import SolicitudesPrestador from '../pages/SolicitudesPrestador'
import { formatearNumeroPublico } from '../utils/numeroPublico'
import { registrarUsuario, iniciarSesion, obtenerSesion } from '../services/authService'
import { subirFotoCuenta, eliminarFotoCuenta, validarArchivoFoto, MAXIMO_FOTO } from '../services/fotoCuentaService'
import { guardarToken, obtenerToken } from '../services/sesionToken'
import { BASE, instalarHttp, respuesta, jwtPrueba, perfilPrueba } from './helpers/contratos'

const anterior = 'https://imagenes.example.test/anterior.png'
const nueva = 'https://imagenes.example.test/nueva.png'
const firmas = { 'image/jpeg': [255, 216, 255, 224], 'image/png': [137, 80, 78, 71, 13, 10, 26, 10], 'image/webp': [82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80] }
const imagen = (tipo = 'image/png', size = 24) => {
  const bytes = new Uint8Array(size); bytes.set(firmas[tipo]); return new File([bytes], 'foto-prueba', { type: tipo })
}
let cuenta, token, http, auth
function Vista() {
  const contexto = useAuth()
  useEffect(() => { auth = contexto }, [contexto])
  if (contexto.cargando) return <p>Verificando sesión de prueba</p>
  if (!contexto.usuario) return <p>Sin sesión de prueba</p>
  return <MemoryRouter><header><AvatarSesion usuario={contexto.usuario} /></header>{contexto.usuario.rol === 'CLIENTE' ? <PerfilCliente /> : <PerfilPrestador />}</MemoryRouter>
}
const montar = () => render(<AuthProvider><Vista /></AuthProvider>)
const fotos = () => http.mock.calls.filter(([url]) => new URL(url).pathname.endsWith('/foto'))
const elegir = archivo => fireEvent.change(screen.getByLabelText('Archivo de foto'), { target: { files: [archivo] } })
const enviar = () => fireEvent.submit(screen.getByRole('form', { name: 'Actualizar foto de perfil' }))
beforeEach(() => {
  vi.stubEnv('VITE_API_URL', BASE)
  cuenta = { id: 'usuario-uuid', numero: 101, nombre: 'Ana Pérez', email: 'ana@example.test', dni: '12345678', rol: 'CLIENTE', fotoPerfil: anterior }
  token = jwtPrueba(); guardarToken(token)
  http = instalarHttp((url, config) => {
    if (url.pathname === '/api/auth/login') return respuesta({ token, usuario: cuenta })
    if (url.pathname === '/api/auth/me') {
      if (config.method === 'PATCH') cuenta = { ...cuenta, nombre: JSON.parse(config.body).nombre }
      return respuesta({ ...cuenta })
    }
    if (url.pathname === '/api/auth/me/foto') {
      cuenta.fotoPerfil = config.method === 'DELETE' ? null : nueva
      return respuesta({ fotoPerfil: cuenta.fotoPerfil })
    }
    if (url.pathname === '/api/prestadores/me') return respuesta({ ...perfilPrueba, fotoPerfil: anterior })
    if (url.pathname.endsWith('/calificaciones')) return respuesta([])
  })
})
afterEach(() => { cleanup(); vi.unstubAllEnvs(); vi.restoreAllMocks() })

describe('Identificadores públicos de solo lectura', () => {
  it('conserva numero de registro y excluye campos de solo lectura del body', async () => {
    http.mockResolvedValueOnce(respuesta(cuenta, 201))
    const datos = { nombre: 'Ana', dni: '12345678', email: 'ana@example.test', password: 'Ficticia-123', rol: 'CLIENTE' }
    expect((await registrarUsuario({ ...datos, numero: 999, id: 'no enviar', fotoPerfil: 'no enviar' })).numero).toBe(101)
    expect(JSON.parse(http.mock.calls[0][1].body)).toEqual(datos)
  })
  it('conserva numero y foto devueltos por login y GET sin sustituir el UUID', async () => {
    const sesion = await iniciarSesion(cuenta.email, 'Ficticia-123')
    expect(sesion).toMatchObject({ id: 'usuario-uuid', numero: 101 })
    expect(await obtenerSesion()).toMatchObject({ numero: 101, fotoPerfil: anterior })
    expect(JSON.parse(http.mock.calls[0][1].body)).toEqual({ email: cuenta.email, password: 'Ficticia-123' })
  })
  it.each([0, 1, 1002, Number.MAX_SAFE_INTEGER])('muestra número confirmado sin convertirlo en UUID: %s', numero => {
    expect(formatearNumeroPublico(numero)).toBe(String(numero))
  })
  it.each([undefined, null, '', '25', 'usuario-uuid', 1.5, Infinity, {}, Number.MAX_SAFE_INTEGER + 1])('tolera número antiguo/incorrecto sin inventarlo: %#', numero => {
    expect(formatearNumeroPublico(numero)).toBe('No disponible')
  })
  it.each([SolicitudesCliente, SolicitudesPrestador])('muestra números en lista y detalle, manteniendo UUID para operar: %#', async Pagina => {
    const solicitud = { id: 'solicitud-uuid', numero: 302, estado: 'PENDIENTE', cliente: { id: 'cliente-uuid', numero: 101, nombre: 'Ana' }, oficio: { nombre: 'Gas' }, descripcion: 'Trabajo de prueba' }
    http.mockResolvedValue(respuesta([solicitud]))
    render(<MemoryRouter><Pagina /></MemoryRouter>)
    await screen.findByRole('button', { name: 'Ver detalle' })
    expect(screen.getByText('Número de solicitud:').parentElement).toHaveTextContent('302')
    expect(screen.getByText('Número de cliente:').parentElement).toHaveTextContent('101')
    fireEvent.click(screen.getByRole('button', { name: 'Ver detalle' }))
    expect(screen.getByText('Número de solicitud').nextElementSibling).toHaveTextContent('302')
    expect(screen.getByText('Número de cliente').nextElementSibling).toHaveTextContent('101')
    expect(document.body).not.toHaveTextContent('solicitud-uuid')
    expect(document.body).not.toHaveTextContent('cliente-uuid')
    if (Pagina === SolicitudesCliente) {
      http.mockImplementation((url, config) => config.method === 'PATCH' ? respuesta({ ...solicitud, estado: 'CANCELADA' }) : respuesta([{ ...solicitud, estado: 'CANCELADA' }]))
      fireEvent.click(screen.getByRole('button', { name: 'Preparar cancelación' }))
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar cancelación' }))
      await waitFor(() => expect(http.mock.calls.some(([url, config]) => config.method === 'PATCH' && new URL(url).pathname === '/api/solicitudes/solicitud-uuid/cancelar')).toBe(true))
    }
  })
})

describe('Archivo binario y contrato de foto', () => {
  it.each(Object.keys(firmas))('envía bytes reales y Content-Type %s, sin FormData ni JSON', async tipo => {
    const archivo = imagen(tipo)
    expect(await subirFotoCuenta(archivo)).toEqual({ fotoPerfil: nueva })
    const [url, config] = fotos()[0]
    expect(url).toBe(BASE + '/api/auth/me/foto')
    expect(config).toMatchObject({ method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': tipo }, credentials: 'omit' })
    expect(config.body).toBe(archivo)
    expect(config.body).not.toBeInstanceOf(FormData)
    expect(config.json).toBeUndefined()
  })
  it('determina el tipo real cuando el navegador no provee MIME y admite el límite exacto', async () => {
    const archivo = new File([imagen('image/png', MAXIMO_FOTO)], 'sin-tipo')
    expect(await validarArchivoFoto(archivo)).toBe('image/png')
  })
  it.each([
    () => undefined, () => new File([], 'vacío.png', { type: 'image/png' }),
    () => imagen('image/png', MAXIMO_FOTO + 1),
    () => new File(['contenido activo'], 'archivo.svg', { type: 'image/svg+xml' }),
    () => new File(['texto'], 'falso.png', { type: 'image/png' }),
    () => new File([imagen('image/jpeg')], 'discordante.png', { type: 'image/png' }),
  ])('rechaza selección inválida sin petición: %#', async crear => {
    await expect(subirFotoCuenta(crear())).rejects.toThrow()
    expect(fotos()).toHaveLength(0)
  })
  it.each([null, {}, [], { fotoPerfil: null }, { fotoPerfil: 'javascript:alert(1)' }, { fotoPerfil: 'https://usuario:clave@example.test/a.png' }])('rechaza confirmación inválida de subida: %#', async respuestaApi => {
    http.mockResolvedValueOnce(respuesta(respuestaApi))
    await expect(subirFotoCuenta(imagen())).rejects.toThrow('no confirmó')
  })
  it.each([null, {}, [], { fotoPerfil: anterior }])('rechaza confirmación inválida de eliminación: %#', async respuestaApi => {
    http.mockResolvedValueOnce(respuesta(respuestaApi))
    await expect(eliminarFotoCuenta()).rejects.toThrow('no confirmó')
  })
  it('elimina solo con Bearer, sin body y confirma null explícito', async () => {
    expect(await eliminarFotoCuenta()).toEqual({ fotoPerfil: null })
    expect(fotos()[0][1]).toMatchObject({ method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
    expect(fotos()[0][1].body).toBeUndefined()
  })
})

describe.each(['CLIENTE', 'PRESTADOR'])('Foto y número desde perfil %s', rol => {
  beforeEach(() => { cuenta.rol = rol })
  it('muestra número de cuenta inmutable, reemplaza, recarga y elimina foto sin perder datos', async () => {
    const vista = montar()
    const etiqueta = await screen.findByText(rol === 'CLIENTE' ? 'Número de cuenta' : 'Número de cuenta:')
    expect(rol === 'CLIENTE' ? etiqueta.nextElementSibling : etiqueta.parentElement).toHaveTextContent('101')
    expect(screen.queryByLabelText(/Número de cuenta/)).toBeNull()
    elegir(imagen()); enviar()
    await screen.findByText('Foto actualizada en el servidor.')
    expect(screen.getByRole('button', { name: 'Ir a mi perfil' }).querySelector('img')).toHaveAttribute('src', nueva)
    expect(document.querySelector('.prestador-avatar img')).toHaveAttribute('src', nueva)
    expect(auth.usuario).toMatchObject({ id: cuenta.id, numero: 101, email: cuenta.email, nombre: cuenta.nombre, fotoPerfil: nueva })
    expect(obtenerToken()).toBe(token)
    vista.unmount(); montar()
    await screen.findByRole('button', { name: 'Eliminar foto' })
    expect(screen.getByRole('button', { name: 'Ir a mi perfil' }).querySelector('img')).toHaveAttribute('src', nueva)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar foto' }))
    await screen.findByText('Foto eliminada en el servidor.')
    expect(auth.usuario.fotoPerfil).toBeNull()
    expect(screen.getByRole('button', { name: 'Ir a mi perfil' })).toHaveTextContent('AP')
    expect(document.querySelector('.prestador-avatar img')).toBeNull()
    expect(fotos().map(([, config]) => config.method)).toEqual(['PUT', 'DELETE'])
  })
  it.each([400, 403, 404, 413, 500])('conserva foto y sesión ante HTTP %s sin reflejar mensajes privados', async status => {
    const handler = http.getMockImplementation()
    http.mockImplementation((url, config) => new URL(url).pathname.endsWith('/foto') ? respuesta({ error: 'mensaje privado del almacenamiento' }, status) : handler(url, config))
    montar(); await screen.findByLabelText('Archivo de foto'); elegir(imagen()); enviar()
    const error = await screen.findByRole('alert')
    expect(error).not.toHaveTextContent('mensaje privado')
    expect(auth.usuario.fotoPerfil).toBe(anterior)
    expect(obtenerToken()).toBe(token)
    expect(screen.queryByText('Foto actualizada en el servidor.')).toBeNull()
  })
  it('no trata un DELETE 404 como eliminación exitosa', async () => {
    const handler = http.getMockImplementation()
    http.mockImplementation((url, config) => config.method === 'DELETE' ? respuesta({ error: 'No había foto' }, 404) : handler(url, config))
    montar(); fireEvent.click(await screen.findByRole('button', { name: 'Eliminar foto' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('no había foto')
    expect(auth.usuario.fotoPerfil).toBe(anterior)
    expect(screen.queryByText('Foto eliminada en el servidor.')).toBeNull()
  })
  it('invalida sesión actual ante 401 sin anunciar éxito', async () => {
    const handler = http.getMockImplementation()
    http.mockImplementation((url, config) => new URL(url).pathname.endsWith('/foto') ? respuesta({ error: 'Vencida' }, 401) : handler(url, config))
    montar(); await screen.findByLabelText('Archivo de foto'); elegir(imagen()); enviar()
    expect(await screen.findByText('Sin sesión de prueba')).toBeVisible()
    expect(obtenerToken()).toBeNull()
    expect(screen.queryByText('Foto actualizada en el servidor.')).toBeNull()
  })
  it('bloquea envíos duplicados y no cambia foto antes de confirmación', async () => {
    let resolver
    const handler = http.getMockImplementation()
    http.mockImplementation((url, config) => new URL(url).pathname.endsWith('/foto') ? new Promise(resolve => { resolver = resolve }) : handler(url, config))
    montar(); await screen.findByLabelText('Archivo de foto'); elegir(imagen()); enviar(); enviar()
    await waitFor(() => expect(resolver).toBeTypeOf('function'))
    expect(fotos()).toHaveLength(1)
    expect(auth.usuario.fotoPerfil).toBe(anterior)
    expect(screen.getByLabelText('Archivo de foto')).toBeDisabled()
    await act(async () => resolver(respuesta({ fotoPerfil: nueva })))
    expect(screen.getByText('Foto actualizada en el servidor.')).toBeVisible()
  })
  it('no restaura foto antigua si llega tarde un GET de sesión', async () => {
    montar(); await screen.findByLabelText('Archivo de foto')
    let resolver, pendiente
    const vieja = { ...cuenta }
    const handler = http.getMockImplementation()
    http.mockImplementation((url, config) => new URL(url).pathname === '/api/auth/me' ? new Promise(resolve => { resolver = resolve }) : handler(url, config))
    act(() => { pendiente = auth.revalidarSesion() })
    elegir(imagen()); enviar(); await screen.findByText('Foto actualizada en el servidor.')
    await act(async () => { resolver(respuesta(vieja)); await pendiente })
    expect(auth.usuario.fotoPerfil).toBe(nueva)
  })
  it.each([200, 401])('descarta respuesta HTTP %s de una sesión anterior', async status => {
    let resolver
    const handler = http.getMockImplementation()
    http.mockImplementation((url, config) => new URL(url).pathname.endsWith('/foto') ? new Promise(resolve => { resolver = resolve }) : handler(url, config))
    montar(); await screen.findByLabelText('Archivo de foto'); elegir(imagen()); enviar()
    await waitFor(() => expect(resolver).toBeTypeOf('function'))
    cuenta = { ...cuenta, id: 'otra-cuenta', numero: 102, fotoPerfil: null }; token = jwtPrueba(Date.now() / 1000 + 7200)
    await act(async () => { await auth.logout(); await auth.login(cuenta.email, 'ficticia') })
    await act(async () => resolver(respuesta(status === 200 ? { fotoPerfil: nueva } : { error: 'Anterior vencida' }, status)))
    expect(auth.usuario.id).toBe('otra-cuenta')
    expect(auth.usuario.fotoPerfil).toBeNull()
    expect(obtenerToken()).toBe(token)
    expect(screen.queryByText('Foto actualizada en el servidor.')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('nombre y foto simultáneos conservan número, perfil y confirmaciones', async () => {
    let resolver
    const handler = http.getMockImplementation()
    http.mockImplementation((url, config) => new URL(url).pathname === '/api/auth/me' && config.method === 'PATCH' ? new Promise(resolve => { resolver = resolve }) : handler(url, config))
    montar(); fireEvent.click(await screen.findByRole('button', { name: 'Editar nombre' }))
    fireEvent.change(screen.getByLabelText('Nombre y apellido'), { target: { value: 'Beatriz Gómez' } })
    fireEvent.submit(screen.getByRole('form', { name: 'Editar datos de cuenta' }))
    elegir(imagen()); enviar(); await screen.findByText('Foto actualizada en el servidor.')
    await act(async () => resolver(respuesta({ ...cuenta, nombre: 'Beatriz Gómez', fotoPerfil: anterior })))
    expect(screen.getByText('Nombre actualizado en el servidor.')).toBeVisible()
    expect(auth.usuario).toMatchObject({ nombre: 'Beatriz Gómez', numero: 101, fotoPerfil: nueva })
    expect(JSON.parse(http.mock.calls.find(([, config]) => config.method === 'PATCH')[1].body)).toEqual({ nombre: 'Beatriz Gómez' })
  })
  it('usa controles etiquetados, solo archivo binario, sin persistir referencias nuevas fuera de sesión', async () => {
    const almacenamiento = vi.spyOn(Storage.prototype, 'setItem')
    montar(); const entrada = await screen.findByLabelText('Archivo de foto')
    expect(entrada).toHaveAttribute('type', 'file')
    expect(entrada).toHaveAccessibleDescription(/hasta 2 MB/)
    elegir(imagen()); enviar(); await screen.findByText('Foto actualizada en el servidor.')
    expect(almacenamiento).not.toHaveBeenCalled()
    expect(localStorage.length).toBe(0)
    expect(sessionStorage.length).toBe(1)
    expect(within(screen.getByRole('form', { name: 'Actualizar foto de perfil' })).queryByRole('textbox')).toBeNull()
  })
})
