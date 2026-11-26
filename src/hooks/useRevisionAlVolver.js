import { useCallback, useEffect, useState } from 'react'

// Revalidación al recuperar la vista; sin polling ni canales de eventos inventados.
export function useRevisionAlVolver() {
  const [revision, setRevision] = useState(0)
  const revalidar = useCallback(() => setRevision(valor => valor + 1), [])
  useEffect(() => {
    const visible = () => { if (document.visibilityState === 'visible') revalidar() }
    window.addEventListener('focus', visible)
    document.addEventListener('visibilitychange', visible)
    return () => { window.removeEventListener('focus', visible); document.removeEventListener('visibilitychange', visible) }
  }, [revalidar])
  return { revision, revalidar }
}
