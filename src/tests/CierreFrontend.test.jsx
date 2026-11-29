import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { MemoryRouter } from 'react-router-dom'
import { AuthProvider } from '../context/AuthContext'
import CamposDetalleSolicitud from '../components/CamposDetalleSolicitud'
import DirectorioPrestadores from '../components/DirectorioPrestadores'
import FichaPrestadorRemota from '../components/FichaPrestadorRemota'
import PerfilCliente from '../pages/PerfilCliente'
import PerfilPrestador from '../pages/PerfilPrestador'
import SolicitudesCliente from '../pages/SolicitudesCliente'
import SolicitudesPrestador from '../pages/SolicitudesPrestador'
import { AdministracionOficios } from '../components/AdministracionOficios'
import { PanelAdministracion } from '../components/PanelAdministracion'
import { FotoPrestador } from '../components/prestador/FotoPrestador'
import { listarMarcadores } from '../services/prestadoresService'
import { guardarToken, obtenerToken } from '../services/sesionToken'
import { BASE, instalarHttp, respuesta, jwtPrueba, perfilPrueba } from './helpers/contratos'

vi.mock('../components/mapa/MapaPrestadores', () => ({ MapaPrestadores: ({ prestadores }) => <section aria-label="Mapa de prueba">{prestadores.map(p => <span key={p.id}>{p.nombre}</span>)}</section> }))
const publico = { ...perfilPrueba, id: 'p1', nombre: 'Profesional listado', oficios: [{ id: 'o1', nombre: 'Gas' }], reputacion: { promedio: 2, totalCalificaciones: 2 } }
const marcador = { id: 'p99', nombre: 'Fuera de página', oficioPrincipal: 'Pintura', promedio: 5, latitud: -34, longitud: -58 }
let http
beforeEach(() => {
  vi.stubEnv('VITE_API_URL', BASE)
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
  http = instalarHttp(url => {
    if (url.pathname === '/api/oficios') return respuesta([{ id: 'o1', nombre: 'Gas' }, { id: 'o2', nombre: 'Pintura' }])
    if (url.pathname === '/api/prestadores/mapa') return respuesta([marcador, { ...marcador, id: 'p98', nombre: 'Sin calificación', promedio: null }])
    if (url.pathname === '/api/prestadores') return respuesta([publico])
    if (url.pathname === '/api/prestadores/p1') return respuesta(publico)
    if (url.pathname === '/api/prestadores/me') return respuesta(perfilPrueba)
    if (url.pathname.endsWith('/calificaciones')) return respuesta([])
  })
})
afterEach(() => { cleanup(); vi.unstubAllEnvs(); vi.restoreAllMocks() })

describe('Fechas nuevas e históricas, sin inferencias', () => {
  it.each([
    ['2026-11-26T01:00:00Z', '2026-11-27T02:00:00Z', '25/11/2026', '26/11/2026'],
    [null, '2026-11-27T02:00:00Z', 'No disponible', '26/11/2026'],
    [null, null, 'No disponible', 'No disponible'],
    [undefined, undefined, 'No disponible', 'No disponible'],
    ['fecha inválida', '2026-02-30T00:00:00Z', 'No disponible', 'No disponible'],
  ])('presenta campos independientes en Argentina: %#', (fechaAceptacion, fechaFinalizacion, aceptacion, finalizacion) => {
    render(<dl><CamposDetalleSolicitud solicitud={{ fechaCreacion: '2026-11-01T12:00:00Z', fechaAceptacion, fechaFinalizacion }} formatear={valor => valor || 'No disponible'} /></dl>)
    expect(screen.getByText('Fecha de aceptación').nextElementSibling).toHaveTextContent(aceptacion)
    expect(screen.getByText('Fecha de finalización').nextElementSibling).toHaveTextContent(finalizacion)
    expect(screen.getByText('Fecha de creación').nextElementSibling).toHaveTextContent('01/11/2026')
  })
  it.each([SolicitudesCliente, SolicitudesPrestador])('muestra fechas históricas en el detalle de cada rol: %#', async Pantalla => {
    http.mockResolvedValue(respuesta([{ id: 's1', estado: 'FINALIZADA', servicio: 'Gas', descripcion: 'Trabajo histórico', fechaCreacion: '2026-11-01T12:00:00Z', fechaAceptacion: null, fechaFinalizacion: '2026-11-26T01:00:00Z' }]))
    render(<MemoryRouter><Pantalla /></MemoryRouter>)
    fireEvent.click(await screen.findByRole('button', { name: 'Ver detalle' }))
    expect(screen.getByText('Fecha de aceptación').nextElementSibling).toHaveTextContent('No disponible')
    expect(screen.getByText('Fecha de finalización').nextElementSibling).toHaveTextContent('25/11/2026')
  })
})

describe('Mapa independiente y contrato acotado', () => {
  it('envía solo oficioId y jamás parámetros del listado', async () => {
    await listarMarcadores({ oficioId: 'o1', page: 2, zona: 'Centro', presupuesto: 0 })
    const [url, config] = http.mock.calls[0]
    expect(new URL(url).search).toBe('?oficioId=o1')
    expect(config.cache).toBe('no-store')
  })
  it.each([null, {}, [{ ...marcador, id: '' }], [{ ...marcador, promedio: '5' }], [{ ...marcador, promedio: 6 }]])('rechaza DTO inválido sin pantalla en blanco: %#', async datos => {
    http.mockResolvedValueOnce(respuesta(datos))
    await expect(listarMarcadores()).rejects.toThrow('ubicaciones públicas no válidas')
  })
  it('filtra promedio local, excluye null y mantiene marcadores fuera del listado', async () => {
    render(<DirectorioPrestadores />)
    await screen.findByRole('button', { name: 'Profesional listado' })
    const mapa = within(screen.getByRole('region', { name: 'Mapa de prueba' }))
    expect(mapa.getByText('Fuera de página')).toBeVisible()
    fireEvent.change(screen.getByLabelText('Calificación mínima'), { target: { value: '4' } })
    expect(mapa.getByText('Fuera de página')).toBeVisible()
    expect(mapa.queryByText('Sin calificación')).toBeNull()
  })
  it('aplica oficio en backend sin confundir oficioPrincipal con todos sus oficios', async () => {
    render(<DirectorioPrestadores />)
    await screen.findByRole('button', { name: 'Profesional listado' })
    fireEvent.change(screen.getByLabelText('Oficio'), { target: { value: 'Gas' } })
    await waitFor(() => expect(http.mock.calls.some(([url]) => new URL(url).pathname.endsWith('/mapa') && new URL(url).searchParams.get('oficioId') === 'o1')).toBe(true))
    expect(await within(screen.getByRole('region', { name: 'Mapa de prueba' })).findByText('Fuera de página')).toBeVisible()
    expect(screen.getByText(/Texto, zona y presupuesto solo filtran el listado/)).toBeVisible()
  })
  it('descarta marcadores tardíos al cambiar oficio', async () => {
    const handler = http.getMockImplementation()
    let resolver
    http.mockImplementation((url, config) => new URL(url).pathname.endsWith('/mapa') && new URL(url).searchParams.get('oficioId') === 'o1'
      ? new Promise(resolve => { resolver = resolve }) : new URL(url).pathname.endsWith('/mapa') && new URL(url).searchParams.get('oficioId') === 'o2'
        ? respuesta([{ ...marcador, nombre: 'Marcador vigente' }]) : handler(url, config))
    render(<DirectorioPrestadores />)
    await screen.findByRole('button', { name: 'Profesional listado' })
    fireEvent.change(screen.getByLabelText('Oficio'), { target: { value: 'Gas' } })
    await waitFor(() => expect(resolver).toBeTypeOf('function'))
    fireEvent.change(screen.getByLabelText('Oficio'), { target: { value: 'Pintura' } })
    await screen.findByText('Marcador vigente')
    await act(async () => resolver(respuesta([{ ...marcador, nombre: 'Marcador viejo' }])))
    expect(screen.queryByText('Marcador viejo')).toBeNull()
    expect(screen.getByText('Marcador vigente')).toBeVisible()
  })
  it('informa error del mapa sin borrar resultados y permite reintentar', async () => {
    const handler = http.getMockImplementation()
    let falla = true
    http.mockImplementation((url, config) => new URL(url).pathname.endsWith('/mapa') && new URL(url).searchParams.has('oficioId') && falla ? respuesta({ error: 'Mapa no disponible' }, 500) : handler(url, config))
    render(<DirectorioPrestadores />)
    await screen.findByRole('button', { name: 'Profesional listado' })
    fireEvent.change(screen.getByLabelText('Oficio'), { target: { value: 'Gas' } })
    expect(await screen.findByRole('alert')).toHaveTextContent('Mapa no disponible')
    expect(screen.getByRole('button', { name: 'Profesional listado' })).toBeVisible()
    falla = false
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar mapa' }))
    await screen.findByText('Fuera de página')
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('Reputación del servidor al recuperar la vista', () => {
  it('revalida moderación al recuperar foco y rechaza un éxito malformado', async () => {
    const calificacion = { id: 'c1', comentario: 'Comentario a moderar', puntaje: 1, moderada: false }
    http.mockImplementation((url, config) => config.method === 'PATCH' ? respuesta({ id: 'c1', moderada: false }) : respuesta([calificacion]))
    render(<PanelAdministracion />)
    fireEvent.click(await screen.findByRole('button', { name: 'Ocultar comentario de Cliente' }))
    fireEvent.change(screen.getByLabelText('Motivo de la moderación'), { target: { value: 'Motivo válido' } })
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('no confirmó la moderación')
    expect(screen.getByText('Comentario a moderar')).toBeVisible()
    http.mockResolvedValue(respuesta([{ ...calificacion, moderada: true, motivoModeracion: 'Confirmado remotamente' }]))
    fireEvent.focus(window)
    expect(await screen.findByText('Motivo: Confirmado remotamente')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Ocultar comentario de Cliente' })).toBeNull()
  })
  it('reconsulta ficha al recibir foco y conserva promedio null sin recalcular comentarios', async () => {
    render(<MemoryRouter><FichaPrestadorRemota id="p1" onVolver={() => {}} /></MemoryRouter>)
    await screen.findByText('Calificación: 2.0 / 5')
    http.mockResolvedValue(respuesta({ ...publico, reputacion: { promedio: null, totalCalificaciones: 0 }, comentarios: [] }))
    fireEvent.focus(window)
    expect(await screen.findByText('Sin calificaciones')).toBeVisible()
    expect(http).toHaveBeenCalledTimes(2)
    fireEvent(document, new Event('visibilitychange'))
    await waitFor(() => expect(http).toHaveBeenCalledTimes(3))
  })
  it('actualiza listado y mapa al volver al foco, sin mezclar sus DTO', async () => {
    render(<DirectorioPrestadores />)
    await screen.findByText('2.0 (2)')
    const handler = http.getMockImplementation()
    http.mockImplementation((url, config) => new URL(url).pathname === '/api/prestadores'
      ? respuesta([{ ...publico, reputacion: { promedio: 5, totalCalificaciones: 1 } }]) : handler(url, config))
    fireEvent.focus(window)
    expect(await screen.findByText('5.0 (1)')).toBeVisible()
    await waitFor(() => expect(http.mock.calls.filter(([url]) => new URL(url).pathname.endsWith('/mapa'))).toHaveLength(2))
  })
  it('conserva marcadores confirmados del mismo oficio durante una revalidación pendiente', async () => {
    render(<DirectorioPrestadores />)
    await screen.findByText('Fuera de página')
    const handler = http.getMockImplementation()
    let resolver
    http.mockImplementation((url, config) => new URL(url).pathname.endsWith('/mapa') ? new Promise(resolve => { resolver = resolve }) : handler(url, config))
    fireEvent.focus(window)
    await waitFor(() => expect(resolver).toBeTypeOf('function'))
    expect(screen.getByText('Fuera de página')).toBeVisible()
    expect(screen.getByText('Actualizando ubicaciones públicas...')).toBeVisible()
    await act(async () => resolver(respuesta([marcador, { ...marcador, id: 'p98', nombre: 'Sin calificación', promedio: null }])))
    expect(screen.getByText('Fuera de página')).toBeVisible()
    expect(screen.queryByText('Actualizando ubicaciones públicas...')).toBeNull()
  })
})

it.each(['CLIENTE', 'PRESTADOR'])('conviven nombre y contraseña con peticiones simultáneas: %s', async rol => {
  let cuenta = { id: 'u1', nombre: 'Ana Pérez', email: 'ana@example.test', dni: '12345678', rol }
  let resolver
  const token = jwtPrueba(); guardarToken(token)
  const handler = http.getMockImplementation()
  http.mockImplementation((url, config) => {
    if (new URL(url).pathname === '/api/auth/me') {
      if (config.method === 'PATCH') cuenta = { ...cuenta, nombre: JSON.parse(config.body).nombre }
      return respuesta(cuenta)
    }
    if (new URL(url).pathname.endsWith('/password')) return new Promise(resolve => { resolver = resolve })
    return handler(url, config)
  })
  render(<AuthProvider><MemoryRouter>{rol === 'CLIENTE' ? <PerfilCliente /> : <PerfilPrestador />}</MemoryRouter></AuthProvider>)
  fireEvent.click(await screen.findByRole('button', { name: 'Cambiar contraseña' }))
  fireEvent.change(screen.getByLabelText('Contraseña actual'), { target: { value: 'Actual ficticia' } })
  fireEvent.change(screen.getByLabelText('Contraseña nueva'), { target: { value: 'Nueva ficticia' } })
  fireEvent.change(screen.getByLabelText('Confirmar contraseña nueva'), { target: { value: 'Nueva ficticia' } })
  fireEvent.submit(screen.getByRole('form', { name: 'Cambiar contraseña' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Editar nombre' }))
  fireEvent.change(screen.getByLabelText('Nombre y apellido'), { target: { value: 'Beatriz Gómez' } })
  fireEvent.submit(screen.getByRole('form', { name: 'Editar datos de cuenta' }))
  await screen.findByText('Nombre actualizado en el servidor.')
  await act(async () => resolver(respuesta({ mensaje: 'Contraseña actualizada' })))
  expect(screen.getByText('Contraseña actualizada.')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Beatriz Gómez' })).toBeVisible()
  expect(obtenerToken()).toBe(token)
})

it.each(['crear', 'editar'])('conserva catálogo y borrador ante 409 de oficio duplicado al %s', async operacion => {
  const oficio = { id: 'o1', nombre: operacion === 'crear' ? 'Plomería' : 'Gasista', activo: true }
  const catalogo = operacion === 'crear' ? [oficio] : [oficio, { id: 'o2', nombre: 'Plomería', activo: true }]
  http.mockImplementation((url, config) => ['POST', 'PUT'].includes(config.method) ? respuesta({ error: 'Ya existe un oficio con ese nombre' }, 409) : respuesta(catalogo))
  render(<AdministracionOficios />)
  await screen.findByText(oficio.nombre)
  if (operacion === 'editar') fireEvent.click(screen.getByRole('button', { name: 'Editar Gasista' }))
  fireEvent.change(screen.getByLabelText('Nombre del oficio'), { target: { value: 'PLOMERÍA' } })
  fireEvent.click(screen.getByRole('button', { name: operacion === 'crear' ? 'Crear oficio' : 'Guardar cambios' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe un oficio')
  expect(screen.getByLabelText('Nombre del oficio')).toHaveValue('PLOMERÍA')
  expect(screen.getAllByText(oficio.nombre)).toHaveLength(1)
  expect(screen.getAllByText('Plomería')).toHaveLength(1)
  expect(screen.queryByText('Oficio guardado en el servidor.')).toBeNull()
  expect(http.mock.calls.some(([, config]) => ['POST', 'PUT'].includes(config.method))).toBe(true)
})

describe('Foto pública sin credenciales ni contenido activo', () => {
  it.each(['javascript:alert(1)', 'data:image/svg+xml,contenido', 'https://usuario:clave@example.test/a.png', null, 'no es URL'])('usa respaldo para referencia inválida: %#', fotoPerfil => {
    const { container } = render(<FotoPrestador prestador={{ fotoPerfil }} respaldo={<span>Iniciales</span>} />)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('Iniciales')).toBeVisible()
  })
  it('recupera una nueva referencia tras error y no envía el referente', () => {
    const { container, rerender } = render(<FotoPrestador prestador={{ fotoPerfil: 'https://example.test/uno.png' }} respaldo="Iniciales" />)
    fireEvent.error(container.querySelector('img'))
    expect(container.querySelector('img')).toBeNull()
    rerender(<FotoPrestador prestador={{ fotoPerfil: 'https://example.test/dos.png' }} respaldo="Iniciales" />)
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://example.test/dos.png')
    expect(container.querySelector('img')).toHaveAttribute('referrerpolicy', 'no-referrer')
  })
  it('evita contenido mixto en una aplicación HTTPS', () => {
    vi.stubGlobal('location', { protocol: 'https:' })
    const { container } = render(<FotoPrestador prestador={{ fotoPerfil: 'http://example.test/uno.png' }} respaldo="Iniciales" />)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByText('Iniciales')).toBeVisible()
  })
})
