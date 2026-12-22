import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CalendarCheck, ClipboardPlus, Pencil, Trash2 } from 'lucide-react'
import { useApp } from '../lib/estado'
import { DIAS_DE_AVISO, fechaCorta, sumarDias, textoDias } from '../lib/fechas'
import { ACTIVIDADES, type Mantenimiento } from '../lib/tipos'
import { Ciclo, Formulario, Insignia } from '../componentes/base'
import { FormConfirmar, FormEquipo, FormMantenimiento, FotoVista, mantenimientoNuevo } from '../componentes/formularios'

const pesos = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })

export default function Detalle() {
  const { id } = useParams()
  const { filas, datos, hoy, repo, hacer, soloLectura } = useApp()
  const ir = useNavigate()
  const [editar, setEditar] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const [registro, setRegistro] = useState<Mantenimiento | null>(null)
  const [borrar, setBorrar] = useState<Mantenimiento | 'equipo' | null>(null)

  const fila = filas.find((f) => f.equipo.id === id)
  if (!fila) return <p className="vacio">Este equipo no existe o fue eliminado. <Link to="/equipos">Ver equipos</Link></p>
  const { equipo, s } = fila
  const cliente = datos.clientes.find((c) => c.id === equipo.cliente_id)
  const historial = datos.mantenimientos.filter((m) => m.equipo_id === id).sort((a, b) => b.fecha.localeCompare(a.fecha))

  return (
    <>
      <div className="titulo">
        <div><h1>{equipo.codigo || 'Sin código'}</h1><p>{[equipo.ubicacion, equipo.marca, cliente?.nombre].filter(Boolean).join(', ')}</p></div>
        {!soloLectura && <button className="btn plano" onClick={() => setEditar(true)}><Pencil size={18} />Editar</button>}
      </div>

      <section className="ficha">
        <Insignia s={s} activo={equipo.activo} />
        {equipo.activo && (s.proxima ? (
          <>
            <p className="grande">{fechaCorta(s.proxima)} <small>{textoDias(s.dias)}</small></p>
            <Ciclo s={s} hoy={hoy} />
            <dl>
              <div><dt>Último servicio</dt><dd>{fechaCorta(s.ultimo?.fecha ?? null)}</dd></div>
              <div><dt>Inicia el aviso</dt><dd>{fechaCorta(sumarDias(s.proxima, -DIAS_DE_AVISO))}</dd></div>
              <div><dt>Cliente contactado</dt><dd>{equipo.contactado_en ? fechaCorta(equipo.contactado_en) : 'Todavía no'}</dd></div>
              <div><dt>Frecuencia</dt><dd>{equipo.intervalo_meses === 1 ? 'Cada mes' : `Cada ${equipo.intervalo_meses} meses`}</dd></div>
            </dl>
          </>
        ) : <p>Programa una fecha o registra el primer servicio para empezar a contar los {equipo.intervalo_meses} meses.</p>)}
        {equipo.observaciones && <p className="observacion">{equipo.observaciones}</p>}
        {equipo.activo && !soloLectura && (
          <div className="acciones">
            <button className="btn" onClick={() => setRegistro({ ...mantenimientoNuevo(equipo.id, hoy), responsable: s.ultimo?.responsable ?? '' })}><ClipboardPlus size={18} />Registrar mantenimiento</button>
            <button className="btn plano" onClick={() => setConfirmar(true)}><CalendarCheck size={18} />Confirmar fecha</button>
          </div>
        )}
      </section>

      <h2>Historial</h2>
      {historial.length === 0 ? <p className="vacio">Aún no hay servicios registrados.</p> : (
        <ol className="historial">
          {historial.map((m) => (
            <li key={m.id}>
              <header>
                <div><h3>{fechaCorta(m.fecha)}</h3><p>{[m.responsable, `${m.actividades.length} de ${ACTIVIDADES.length} actividades verificadas`].filter(Boolean).join(', ')}</p></div>
                {!soloLectura && <div className="acciones">
                  <button className="icono" aria-label={`Editar servicio del ${fechaCorta(m.fecha)}`} onClick={() => setRegistro(m)}><Pencil size={18} /></button>
                  <button className="icono" aria-label={`Eliminar servicio del ${fechaCorta(m.fecha)}`} onClick={() => setBorrar(m)}><Trash2 size={18} /></button>
                </div>}
              </header>
              {(m.refacciones || m.costo !== null || m.recibio) && (
                <dl>
                  {m.refacciones && <div><dt>Refacciones</dt><dd>{m.refacciones}</dd></div>}
                  {m.costo !== null && <div><dt>Costo</dt><dd>{pesos.format(m.costo)}</dd></div>}
                  {m.recibio && <div><dt>Recibió</dt><dd>{m.recibio}</dd></div>}
                </dl>
              )}
              {m.observaciones && <p>{m.observaciones}</p>}
              {(['antes', 'despues'] as const).map((momento) => {
                const suyas = m.fotos.filter((f) => f.momento === momento)
                return suyas.length > 0 && (
                  <div key={momento}><h4>{momento === 'antes' ? 'Antes' : 'Después'}</h4><div className="fotos">{suyas.map((f) => <FotoVista key={f.ruta} foto={f} />)}</div></div>
                )
              })}
            </li>
          ))}
        </ol>
      )}
      {historial.length === 0 && !soloLectura && <button className="btn plano rojo" onClick={() => setBorrar('equipo')}><Trash2 size={18} />Eliminar equipo</button>}

      {editar && <FormEquipo inicial={equipo} alCerrar={() => setEditar(false)} />}
      {confirmar && <FormConfirmar equipo={equipo} sugerida={s.proxima ?? hoy} alCerrar={() => setConfirmar(false)} />}
      {registro && <FormMantenimiento inicial={registro} equipo={equipo} alCerrar={() => setRegistro(null)} />}
      {borrar === 'equipo' && (
        <Formulario titulo="Eliminar equipo" guardar="Eliminar equipo" peligro alCerrar={() => setBorrar(null)}
          alGuardar={async () => {
            const bien = await hacer(() => repo.eliminarEquipo(equipo.id), 'Equipo eliminado')
            if (bien) ir('/equipos', { replace: true })
            return bien
          }}>
          <p className="ancho">Se eliminará {equipo.codigo || 'el equipo'} ({equipo.ubicacion}). No se puede deshacer.</p>
        </Formulario>
      )}
      {borrar && borrar !== 'equipo' && (
        <Formulario titulo="Eliminar servicio" guardar="Eliminar servicio" peligro alCerrar={() => setBorrar(null)}
          alGuardar={() => hacer(() => repo.eliminarMantenimiento(borrar), 'Servicio eliminado')}>
          <p className="ancho">Se eliminará el servicio del {fechaCorta(borrar.fecha)}{borrar.fotos.length > 0 && ` y sus ${borrar.fotos.length} fotos`}. No se puede deshacer, y la próxima fecha se recalculará.</p>
        </Formulario>
      )}
    </>
  )
}
