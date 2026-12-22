import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useApp } from '../lib/estado'
import { ETIQUETA, fechaCorta, textoDias, type Estado } from '../lib/fechas'
import type { Equipo } from '../lib/tipos'
import { Ciclo, Insignia } from '../componentes/base'
import { FormEquipo, equipoNuevo } from '../componentes/formularios'

const limpio = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export default function Equipos() {
  const { filas, datos, hoy, soloLectura } = useApp()
  const [q, setQ] = useSearchParams()
  const [nuevo, setNuevo] = useState<Equipo | null>(null)
  const cliente = q.get('cliente') ?? ''
  const estado = q.get('estado') ?? ''
  const texto = q.get('buscar') ?? ''
  const poner = (k: string, v: string) =>
    setQ((p) => { if (v) p.set(k, v); else p.delete(k); return p }, { replace: true })
  const nombres = new Map(datos.clientes.map((c) => [c.id, c.nombre]))

  const visibles = filas.filter(
    ({ equipo: e, s }) =>
      (!cliente || e.cliente_id === cliente) &&
      (estado === 'baja' ? !e.activo : e.activo && (!estado || s.estado === estado)) &&
      limpio(`${e.codigo} ${e.ubicacion} ${e.marca}`).includes(limpio(texto)),
  )

  return (
    <>
      <div className="titulo">
        <h1>Equipos</h1>
        {datos.clientes.length > 0 && !soloLectura && (
          <button className="btn" onClick={() => setNuevo(equipoNuevo(cliente || (datos.clientes.length === 1 ? datos.clientes[0].id : '')))}><Plus size={18} />Agregar equipo</button>
        )}
      </div>
      <div className="filtros">
        <input type="search" aria-label="Buscar" placeholder="Código, ubicación o marca" value={texto} onChange={(e) => poner('buscar', e.target.value)} />
        <select aria-label="Cliente" value={cliente} onChange={(e) => poner('cliente', e.target.value)}>
          <option value="">Todos los clientes</option>
          {datos.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
        <select aria-label="Estado" value={estado} onChange={(e) => poner('estado', e.target.value)}>
          <option value="">Todos los estados</option>
          {(Object.keys(ETIQUETA) as Estado[]).map((k) => <option key={k} value={k}>{ETIQUETA[k]}</option>)}
          <option value="baja">Dados de baja</option>
        </select>
      </div>
      {visibles.length === 0 ? (
        <p className="vacio">{datos.clientes.length === 0 ? <>Primero <Link to="/clientes">agrega un cliente</Link>.</> : 'Ningún equipo coincide con los filtros.'}</p>
      ) : (
        <ul className="equipos">
          {visibles.map(({ equipo: e, s }) => (
            <li key={e.id}>
              <Link to={`/equipos/${e.id}`}>
                <b>{e.codigo || 'Sin código'}</b>
                <span className="lugar">{e.ubicacion}<small>{[nombres.get(e.cliente_id), e.marca].filter(Boolean).join(', ')}</small></span>
                <Insignia s={s} activo={e.activo} />
                <span className="tiempo">{e.activo && s.proxima && <>{fechaCorta(s.proxima)} <small>{textoDias(s.dias)}</small><Ciclo s={s} hoy={hoy} /></>}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {nuevo && <FormEquipo inicial={nuevo} alCerrar={() => setNuevo(null)} />}
    </>
  )
}
