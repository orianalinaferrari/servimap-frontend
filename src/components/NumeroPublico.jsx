import { formatearNumeroPublico } from '../utils/numeroPublico'

export default function NumeroPublico({ numero, etiqueta = 'Número de solicitud' }) {
  return <p><strong>{etiqueta}:</strong> {formatearNumeroPublico(numero)}</p>
}
