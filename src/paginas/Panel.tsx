import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, Mail, MessageCircle, Phone, PhoneCall } from 'lucide-react'
import { useApp, type Fila } from '../lib/estado'
import { ETIQUETA, fechaCorta, requiereAviso, sumarMeses, textoDias } from '../lib/fechas'
import type { Cliente } from '../lib/tipos'
import { Insignia } from '../componentes/base'
import { FormConfirmar } from '../componentes/formularios'

function Calendario({ filas, hoy }: { filas: Fila[]; hoy: string }) {
  const meses = Array.from({ length: 12 }, (_, i) => sumarMeses(hoy.slice(0, 7) + '-01', i).slice(0, 7))
  const mes = (m: string) => new Intl.DateTimeFormat('es-MX', { month: 'short', timeZone: 'UTC' }).format(new Date(m + '-01T00:00:00Z'))
  return (
    <section aria-labelledby="t-cal">
      <h2 id="t-cal">Próximos 12 meses</h2>
      <div className="calendario">
        {meses.map((m) => {
          const delMes = filas.filter((f) => f.s.proxima?.startsWith(m) && f.s.estado !== 'vencido')
          return (
            <div key={m} className="mes">
              <div className="pila">
                {delMes.map((f) => (
                  <Link key={f.equipo.id} to={`/equipos/${f.equipo.id}`} className={f.s.estado}
                    title={`${f.equipo.codigo || 'Sin código'}, ${f.equipo.ubicacion}: ${fechaCorta(f.s.proxima)}`}
                    aria-label={`${f.equipo.codigo || 'Sin código'}, ${f.equipo.ubicacion}, ${fechaCorta(f.s.proxima)}, ${ETIQUETA[f.s.estado]}`} />
                ))}
              </div>
              <b>{delMes.length || ''}</b>
              <span>{mes(m)}{(m.endsWith('-01') || m === meses[0]) && <small>{m.slice(0, 4)}</small>}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Contacto({ cliente, filas }: { cliente: Cliente; filas: Fila[] }) {
  const digitos = cliente.telefono.replace(/\D/g, '')
  const wa = digitos.length === 10 ? '52' + digitos : digitos
  const lista = filas.map((f) => `- ${f.equipo.codigo ? f.equipo.codigo + ', ' : ''}${f.equipo.ubicacion}: ${fechaCorta(f.s.proxima)}`).join('\n')
  const texto = `Buen día${cliente.contacto ? ', ' + cliente.contacto : ''}. Le escribo para programar el mantenimiento de sus aires acondicionados:\n${lista}\n¿Qué fecha le queda bien?`
  if (!digitos && !cliente.correo) return <Link className="btn chico plano" to="/clientes">Agregar datos de contacto</Link>
  return (
    <div className="acciones">
      {digitos && <a className="btn chico plano" href={`tel:${digitos}`}><Phone size={16} />Llamar</a>}
      {digitos && <a className="btn chico plano" href={`https://wa.me/${wa}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer"><MessageCircle size={16} />WhatsApp</a>}
      {cliente.correo && <a className="btn chico plano" href={`mailto:${cliente.correo}?subject=${encodeURIComponent('Mantenimiento de aires acondicionados')}&body=${encodeURIComponent(texto)}`}><Mail size={16} />Correo</a>}
    </div>
  )
}

export default function Panel() {
  const { filas, datos, hoy, repo, hacer, soloLectura } = useApp()
  const [confirmar, setConfirmar] = useState<Fila | null>(null)
  const activas = filas.filter((f) => f.equipo.activo)
  const pendientes = activas.filter((f) => requiereAviso(f.s))
  const sinFecha = activas.filter((f) => f.s.estado === 'sin_fecha').length
  const proximo = activas.find((f) => f.s.proxima && !requiereAviso(f.s))
  const grupos = datos.clientes
    .map((cliente) => ({ cliente, filas: pendientes.filter((f) => f.equipo.cliente_id === cliente.id) }))
    .filter((g) => g.filas.length)

  return (
    <>
      <h1>{pendientes.length ? `${pendientes.length} ${pendientes.length === 1 ? 'equipo' : 'equipos'} por atender` : 'Todo al corriente'}</h1>
      <p className="entrada">
        {proximo && <>El siguiente servicio es el {fechaCorta(proximo.s.proxima)}. </>}
        {sinFecha > 0 && <Link to="/equipos?estado=sin_fecha">{sinFecha === 1 ? 'Hay 1 equipo' : `Hay ${sinFecha} equipos`} sin fecha</Link>}
      </p>

      {grupos.map(({ cliente, filas: suyas }) => (
        <section key={cliente.id} className="atender">
          <header>
            <div><h2>{cliente.nombre}</h2>{cliente.contacto && <p>{cliente.contacto}</p>}</div>
            {!soloLectura && <Contacto cliente={cliente} filas={suyas} />}
          </header>
          <ul>
            {suyas.map((f) => (
              <li key={f.equipo.id}>
                <Link to={`/equipos/${f.equipo.id}`}><b>{f.equipo.codigo || 'Sin código'}</b> {f.equipo.ubicacion}</Link>
                <span className="cuando"><Insignia s={f.s} /> {fechaCorta(f.s.proxima)}, {textoDias(f.s.dias)}</span>
                {!soloLectura && <div className="acciones">
                  {f.equipo.contactado_en ? (
                    <span className="nota">Contactado el {fechaCorta(f.equipo.contactado_en)}</span>
                  ) : (
                    <button className="btn chico plano" onClick={() => hacer(() => repo.guardarEquipo({ ...f.equipo, contactado_en: hoy }), 'Marcado como contactado')}>
                      <PhoneCall size={16} />Ya contacté
                    </button>
                  )}
                  <button className="btn chico" onClick={() => setConfirmar(f)}><CalendarCheck size={16} />Confirmar fecha</button>
                </div>}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Calendario filas={activas} hoy={hoy} />
      {confirmar && <FormConfirmar equipo={confirmar.equipo} sugerida={confirmar.s.proxima!} alCerrar={() => setConfirmar(null)} />}
    </>
  )
}
