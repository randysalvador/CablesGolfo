import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Repo, Rol, Sesion } from './repo'
import type { Datos, Equipo } from './tipos'
import { hoyISO, situacionDe, type Situacion } from './fechas'

export interface Fila {
  equipo: Equipo
  s: Situacion
}

interface Contexto {
  repo: Repo
  sesion: Sesion
  datos: Datos
  hoy: string
  filas: Fila[]
  /** Cuenta de cliente: puede consultar y descargar, pero no cambiar nada. */
  soloLectura: boolean
  /** Cuenta de un cliente (con o sin edición): no crea ni borra clientes. */
  esCliente: boolean
  /** Ejecuta un cambio, recarga los datos y avisa. Devuelve true si salió bien. */
  hacer: (accion: () => Promise<void>, listo: string) => Promise<boolean>
  avisar: (texto: string, esError?: boolean) => void
}

const Ctx = createContext<Contexto | null>(null)
export const useApp = () => useContext(Ctx)!

export function Proveedor({ repo, sesion, children }: { repo: Repo; sesion: Sesion; children: ReactNode }) {
  const [datos, setDatos] = useState<Datos | null>(null)
  const [rol, setRol] = useState<Rol>('equipo')
  const [fallo, setFallo] = useState('')
  const [hoy, setHoy] = useState(hoyISO)
  const [aviso, setAviso] = useState<{ texto: string; esError: boolean } | null>(null)

  const cargar = useCallback(async () => {
    const r = await repo.rol()
    if (!r) throw new Error(`La cuenta ${sesion.correo} todavía no tiene acceso. Pide al administrador que la agregue.`)
    setRol(r)
    setDatos(await repo.cargar())
    setHoy(hoyISO())
    setFallo('')
  }, [repo, sesion.correo])

  useEffect(() => {
    const intentar = () => cargar().catch((e: Error) => setFallo(e.message))
    intentar()
    // Al volver a la app se actualiza: otra persona pudo haber registrado cambios.
    const alVolver = () => document.visibilityState === 'visible' && intentar()
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [cargar])

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), aviso.esError ? 8000 : 3500)
    return () => clearTimeout(t)
  }, [aviso])

  const avisar = useCallback((texto: string, esError = false) => setAviso({ texto, esError }), [])
  const hacer = useCallback(
    async (accion: () => Promise<void>, listo: string) => {
      try {
        await accion()
      } catch (e) {
        avisar((e as Error).message, true)
        return false
      }
      avisar(listo)
      await cargar().catch(() => avisar(`${listo}, pero no se pudo actualizar la pantalla. Recarga la página.`, true))
      return true
    },
    [avisar, cargar],
  )

  const filas = useMemo<Fila[]>(
    () =>
      (datos?.equipos ?? [])
        .map((equipo) => ({ equipo, s: situacionDe(equipo, datos!.mantenimientos, hoy) }))
        .sort((a, b) => (a.s.proxima ?? '9').localeCompare(b.s.proxima ?? '9') || a.equipo.codigo.localeCompare(b.equipo.codigo)),
    [datos, hoy],
  )

  if (!datos)
    return (
      <div className="centro">
        {fallo ? (
          <>
            <h1>No se pudieron cargar los datos</h1>
            <p>{fallo}</p>
            <div className="acciones">
              <button className="btn" onClick={() => cargar().catch((e: Error) => setFallo(e.message))}>Reintentar</button>
              <button className="btn plano" onClick={() => repo.salir()}>Cerrar sesión</button>
            </div>
          </>
        ) : (
          <p>Cargando…</p>
        )}
      </div>
    )

  return (
    <Ctx.Provider value={{ repo, sesion, datos, hoy, filas, soloLectura: rol === 'cliente', esCliente: rol !== 'equipo', hacer, avisar }}>
      {children}
      <div className="avisos" role="status" aria-live="polite" popover="manual" ref={(n) => {
        // Como "popover" el aviso queda por encima de los formularios abiertos.
        if (!n?.showPopover) return
        if (n.matches(':popover-open')) n.hidePopover()
        if (aviso) n.showPopover()
      }}>
        {aviso && <p className={aviso.esError ? 'error' : ''}>{aviso.texto}</p>}
      </div>
    </Ctx.Provider>
  )
}
