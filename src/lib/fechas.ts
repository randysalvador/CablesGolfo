// Reglas de fechas. Las usan la app y el correo diario, así ambos dicen lo mismo.
import type { Equipo, Mantenimiento } from './tipos'

export const DIAS_DE_AVISO = 7
const ZONA = 'America/Mexico_City'
const DIA = 86_400_000

/** Fecha de hoy en México como AAAA-MM-DD, sin importar dónde corra el código. */
export function hoyISO(ahora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(ahora)
}

const aUTC = (iso: string) => new Date(iso + 'T00:00:00Z')
const aISO = (d: Date) => d.toISOString().slice(0, 10)

/** Suma meses; si el día no existe (31 ago + 6) usa el último día del mes. */
export function sumarMeses(iso: string, meses: number): string {
  const d = aUTC(iso)
  const dia = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + meses)
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(dia, ultimo))
  return aISO(d)
}

export const sumarDias = (iso: string, dias: number) => aISO(new Date(aUTC(iso).getTime() + dias * DIA))
export const diasEntre = (desde: string, hasta: string) => Math.round((aUTC(hasta).getTime() - aUTC(desde).getTime()) / DIA)

export function fechaCorta(iso: string | null): string {
  if (!iso) return 'Sin fecha'
  return new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }).format(aUTC(iso))
}

export type Estado = 'vencido' | 'avisar' | 'confirmado' | 'al_dia' | 'sin_fecha'

export const ETIQUETA: Record<Estado, string> = {
  vencido: 'Vencido',
  avisar: 'Contactar cliente',
  confirmado: 'Fecha confirmada',
  al_dia: 'Al día',
  sin_fecha: 'Por programar',
}

export interface Situacion {
  ultimo: Mantenimiento | null
  proxima: string | null
  dias: number | null
  estado: Estado
}

export function situacionDe(equipo: Equipo, mantenimientos: Mantenimiento[], hoy: string): Situacion {
  let ultimo: Mantenimiento | null = null
  for (const m of mantenimientos) {
    if (m.equipo_id === equipo.id && (!ultimo || m.fecha > ultimo.fecha)) ultimo = m
  }
  const proxima = equipo.fecha_programada ?? (ultimo ? sumarMeses(ultimo.fecha, equipo.intervalo_meses) : null)
  if (!proxima) return { ultimo, proxima, dias: null, estado: 'sin_fecha' }
  const dias = diasEntre(hoy, proxima)
  const estado: Estado =
    dias < 0 ? 'vencido' : equipo.confirmado ? 'confirmado' : dias <= DIAS_DE_AVISO ? 'avisar' : 'al_dia'
  return { ultimo, proxima, dias, estado }
}

/** El aviso se repite a diario hasta confirmar la fecha; si ya venció, hasta registrar el servicio. */
export const requiereAviso = (s: Situacion) => s.estado === 'vencido' || s.estado === 'avisar'

export function textoDias(dias: number | null): string {
  if (dias === null) return ''
  if (dias === 0) return 'es hoy'
  const n = Math.abs(dias)
  const t = `${n} ${n === 1 ? 'día' : 'días'}`
  return dias < 0 ? `hace ${t}` : `en ${t}`
}
