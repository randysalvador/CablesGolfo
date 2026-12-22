import type { Cliente, Datos, Equipo, FotoNueva, Mantenimiento } from './tipos'

export type Rol = 'equipo' | 'cliente' | 'cliente_edita'

export interface Sesion {
  correo: string
}

/** Contrato de datos. Hay dos versiones: Supabase (real) y demo (solo este navegador). */
export interface Repo {
  esDemo: boolean
  observarSesion(cb: (s: Sesion | null) => void): () => void
  entrar(correo: string, clave: string): Promise<void>
  salir(): Promise<void>
  /** equipo: ve y edita todo. cliente: solo lectura de su empresa. cliente_edita: edita solo su empresa. null: sin acceso. */
  rol(): Promise<Rol | null>
  cargar(): Promise<Datos>
  guardarCliente(c: Cliente): Promise<void>
  eliminarCliente(id: string): Promise<void>
  guardarEquipo(e: Equipo): Promise<void>
  eliminarEquipo(id: string): Promise<void>
  guardarMantenimiento(m: Mantenimiento, nuevas: FotoNueva[]): Promise<void>
  eliminarMantenimiento(m: Mantenimiento): Promise<void>
  urlFoto(ruta: string): Promise<string>
}

export async function crearRepo(): Promise<Repo | null> {
  const url = import.meta.env.VITE_SUPABASE_URL
  const clave = import.meta.env.VITE_SUPABASE_KEY
  if (url && clave) return (await import('./repoSupabase')).crear(url, clave)
  // La demo trae datos de ejemplo: solo se incluye en desarrollo, nunca en la versión publicada.
  if (import.meta.env.DEV) return (await import('../demo/repoDemo')).crear()
  return null
}
