import { ApiError, apiRequest } from './apiClient'

export const MAXIMO_FOTO = 2 * 1024 * 1024
export const TIPOS_FOTO = ['image/jpeg', 'image/png', 'image/webp']

export async function validarArchivoFoto(archivo) {
  if (!(archivo instanceof Blob) || archivo.size === 0) throw new Error('Elegí una imagen JPG, PNG o WebP.')
  if (archivo.size > MAXIMO_FOTO) throw new Error('La foto no puede superar los 2 MB.')
  if (archivo.type && !TIPOS_FOTO.includes(archivo.type)) throw new Error('Solo se admiten imágenes JPG, PNG o WebP.')
  const bytes = await new Promise((resolve, reject) => {
    const lector = new FileReader()
    lector.onload = () => resolve(new Uint8Array(lector.result))
    lector.onerror = () => reject(new Error('No se pudo leer la imagen. Volvé a seleccionarla.'))
    lector.readAsArrayBuffer(archivo.slice(0, 12))
  })
  const empieza = firma => firma.every((byte, indice) => bytes[indice] === byte)
  const tipo = empieza([255, 216, 255]) ? 'image/jpeg'
    : empieza([137, 80, 78, 71, 13, 10, 26, 10]) ? 'image/png'
      : bytes.length >= 12 && empieza([82, 73, 70, 70]) && [87, 69, 66, 80].every((byte, indice) => bytes[indice + 8] === byte) ? 'image/webp' : null
  if (!tipo || (archivo.type && archivo.type !== tipo)) throw new Error('El contenido del archivo no coincide con una imagen JPG, PNG o WebP válida.')
  return tipo
}

function esUrlFoto(valor) {
  try {
    const url = new URL(valor)
    return typeof valor === 'string' && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password
  } catch { return false }
}

async function solicitarFoto(opciones, eliminar = false) {
  let confirmacion
  try { confirmacion = await apiRequest('/api/auth/me/foto', opciones) }
  catch (fallo) {
    const mensajes = {
      400: 'La imagen fue rechazada. Revisá el formato y el contenido del archivo.',
      401: 'Tu sesión venció. Iniciá sesión nuevamente.',
      403: 'No tenés permiso para cambiar esta foto.',
      404: eliminar ? 'El servidor informa que no había foto. Volvé a consultar tu perfil.' : 'La carga de fotos no está disponible en este servidor.',
      413: 'La foto supera el tamaño permitido de 2 MB.',
    }
    throw new ApiError(mensajes[fallo.status] || 'No se pudo confirmar el cambio de foto. Revisá tu perfil antes de reintentar.', { status: fallo.status, codigo: fallo.codigo })
  }
  if (!confirmacion || Array.isArray(confirmacion) || (eliminar ? confirmacion.fotoPerfil !== null : !esUrlFoto(confirmacion.fotoPerfil))) {
    throw new Error('El servidor no confirmó una foto válida. Revisá tu perfil antes de reintentar.')
  }
  return { fotoPerfil: confirmacion.fotoPerfil }
}

export async function subirFotoCuenta(archivo, { token } = {}) {
  const tipo = await validarArchivoFoto(archivo)
  return solicitarFoto({ method: 'PUT', token, headers: { 'Content-Type': tipo }, body: archivo })
}

export const eliminarFotoCuenta = ({ token } = {}) => solicitarFoto({ method: 'DELETE', token }, true)
