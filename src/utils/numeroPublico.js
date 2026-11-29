// Nunca sustituir un número público ausente por el UUID usado en operaciones.
export const formatearNumeroPublico = numero => Number.isSafeInteger(numero) ? String(numero) : 'No disponible'
