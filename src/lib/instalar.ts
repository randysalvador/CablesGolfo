import { useSyncExternalStore } from 'react'

interface EventoInstalar extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// El navegador avisa una sola vez, a veces antes de que cargue la pantalla: por eso se guarda aquí.
let evento: EventoInstalar | null = null
const oyentes = new Set<() => void>()
const cambiar = (e: EventoInstalar | null) => {
  evento = e
  oyentes.forEach((f) => f())
}
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  cambiar(e as EventoInstalar)
})
addEventListener('appinstalled', () => cambiar(null))

export const yaInstalada = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const esIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export function useInstalar() {
  const e = useSyncExternalStore(
    (f) => (oyentes.add(f), () => void oyentes.delete(f)),
    () => evento,
  )
  return e
    ? async () => {
        await e.prompt()
        await e.userChoice
        cambiar(null)
      }
    : null
}
