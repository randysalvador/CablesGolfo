import { useEffect, useState } from 'react'

export type Tema = 'sistema' | 'claro' | 'oscuro'
const medio = matchMedia('(prefers-color-scheme: dark)')

function leer(): Tema {
  try {
    const t = localStorage.getItem('tema')
    return t === 'claro' || t === 'oscuro' ? t : 'sistema'
  } catch {
    return 'sistema'
  }
}

export function useTema() {
  const [tema, setTema] = useState<Tema>(leer)
  useEffect(() => {
    const aplicar = () => {
      const oscuro = tema === 'oscuro' || (tema === 'sistema' && medio.matches)
      document.documentElement.dataset.tema = oscuro ? 'oscuro' : 'claro'
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', oscuro ? '#0c1f26' : '#0d4f5c')
    }
    aplicar()
    try {
      localStorage.setItem('tema', tema)
    } catch {
      /* sin almacenamiento: el tema dura lo que la sesión */
    }
    medio.addEventListener('change', aplicar)
    return () => medio.removeEventListener('change', aplicar)
  }, [tema])
  return [tema, setTema] as const
}
