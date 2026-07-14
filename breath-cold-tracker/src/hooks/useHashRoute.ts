import { useCallback, useEffect, useState } from 'react'

// Minimaler Hash-Router – GitHub-Pages-kompatibel ohne Server-Konfiguration.

export function currentRoute(): string {
  const hash = window.location.hash.replace(/^#/, '')
  return hash === '' ? '/' : hash
}

export function navigate(route: string): void {
  window.location.hash = route
}

export function useHashRoute(): [string, (route: string) => void] {
  const [route, setRoute] = useState<string>(() => currentRoute())

  useEffect(() => {
    const onHashChange = () => setRoute(currentRoute())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const go = useCallback((r: string) => navigate(r), [])
  return [route, go]
}
