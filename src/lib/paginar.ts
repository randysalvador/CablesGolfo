import type { SupabaseClient } from '@supabase/supabase-js'

/** Supabase entrega máximo 1000 filas por consulta; aquí se piden todas las páginas. */
export async function leerTodo<T>(bd: SupabaseClient, tabla: string): Promise<T[]> {
  const filas: T[] = []
  for (;;) {
    const { data, error } = await bd.from(tabla).select('*').order('id').range(filas.length, filas.length + 999)
    if (error) throw new Error(error.message)
    filas.push(...(data as T[]))
    if (data.length < 1000) return filas
  }
}
