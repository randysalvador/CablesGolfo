import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { DIAS_DE_AVISO, ETIQUETA, diasEntre, fechaCorta, type Situacion } from '../lib/fechas'

export function Dialogo({ titulo, alCerrar, children }: { titulo: string; alCerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={titulo} onCancel={(e) => { e.preventDefault(); alCerrar() }}>
      <header>
        <h2>{titulo}</h2>
        <button type="button" className="icono" aria-label="Cerrar" onClick={alCerrar}><X /></button>
      </header>
      {children}
    </dialog>
  )
}

/** Formulario dentro de un diálogo; bloquea el botón mientras guarda. */
export function Formulario(p: {
  titulo: string
  guardar: string
  alGuardar: () => Promise<boolean>
  alCerrar: () => void
  peligro?: boolean
  children: ReactNode
}) {
  const [ocupado, setOcupado] = useState(false)
  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setOcupado(true)
    const bien = await p.alGuardar()
    setOcupado(false)
    if (bien) p.alCerrar()
  }
  return (
    <Dialogo titulo={p.titulo} alCerrar={() => !ocupado && p.alCerrar()}>
      <form onSubmit={enviar}>
        <div className="campos">{p.children}</div>
        <footer>
          <button type="button" className="btn plano" onClick={p.alCerrar} disabled={ocupado}>Cancelar</button>
          <button className={p.peligro ? 'btn peligro' : 'btn'} disabled={ocupado}>{ocupado ? 'Espera…' : p.guardar}</button>
        </footer>
      </form>
    </Dialogo>
  )
}

export function Campo({ etiqueta, ayuda, ancho, children }: { etiqueta: string; ayuda?: string; ancho?: boolean; children: ReactNode }) {
  return (
    <label className={ancho ? 'campo ancho' : 'campo'}>
      <span>{etiqueta}</span>
      {children}
      {ayuda && <small>{ayuda}</small>}
    </label>
  )
}

export const Insignia = ({ s, activo = true }: { s: Situacion; activo?: boolean }) =>
  activo ? <span className={`insignia ${s.estado}`}>{ETIQUETA[s.estado]}</span> : <span className="insignia sin_fecha">Dado de baja</span>

/** Barra del ciclo: del último servicio al próximo, con la semana de aviso marcada al final. */
export function Ciclo({ s, hoy }: { s: Situacion; hoy: string }) {
  if (!s.proxima || !s.ultimo) return null
  const total = Math.max(1, diasEntre(s.ultimo.fecha, s.proxima))
  const pct = Math.min(100, Math.max(0, (diasEntre(s.ultimo.fecha, hoy) / total) * 100))
  return (
    <div
      className={`ciclo ${s.estado}`}
      role="img"
      aria-label={`Último servicio ${fechaCorta(s.ultimo.fecha)}, próximo ${fechaCorta(s.proxima)}`}
    >
      <i className="avance" style={{ width: `${pct}%` }} />
      <i className="semana" style={{ width: `${Math.min(100, (DIAS_DE_AVISO / total) * 100)}%` }} />
    </div>
  )
}
