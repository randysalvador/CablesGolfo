import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useApp } from '../lib/estado'
import type { Cliente } from '../lib/tipos'
import { Formulario } from '../componentes/base'
import { FormCliente, clienteNuevo } from '../componentes/formularios'

export default function Clientes() {
  const { datos, repo, hacer, soloLectura, esCliente } = useApp()
  const [editar, setEditar] = useState<Cliente | null>(null)
  const [borrar, setBorrar] = useState<Cliente | null>(null)
  const lista = [...datos.clientes].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  return (
    <>
      <div className="titulo"><h1>Clientes</h1>{!esCliente && <button className="btn" onClick={() => setEditar(clienteNuevo())}><Plus size={18} />Agregar cliente</button>}</div>
      {lista.length === 0 && <p className="vacio">Agrega tu primer cliente para empezar a registrar sus equipos.</p>}
      <ul className="clientes">
        {lista.map((c) => {
          const n = datos.equipos.filter((e) => e.cliente_id === c.id).length
          return (
            <li key={c.id}>
              <div>
                <h2>{c.nombre}</h2>
                <p>{[c.contacto, c.telefono, c.correo].filter(Boolean).join(', ') || 'Faltan datos de contacto'}</p>
                {c.direccion && <p>{c.direccion}</p>}
                <Link to={`/equipos?cliente=${c.id}`}>{n === 1 ? 'Ver 1 equipo' : `Ver ${n} equipos`}</Link>
              </div>
              {!soloLectura && <div className="acciones">
                <button className="icono" aria-label={`Editar ${c.nombre}`} onClick={() => setEditar(c)}><Pencil size={18} /></button>
                {n === 0 && !esCliente && <button className="icono" aria-label={`Eliminar ${c.nombre}`} onClick={() => setBorrar(c)}><Trash2 size={18} /></button>}
              </div>}
            </li>
          )
        })}
      </ul>
      {editar && <FormCliente inicial={editar} alCerrar={() => setEditar(null)} />}
      {borrar && (
        <Formulario titulo="Eliminar cliente" guardar="Eliminar cliente" peligro alCerrar={() => setBorrar(null)}
          alGuardar={() => hacer(() => repo.eliminarCliente(borrar.id), 'Cliente eliminado')}>
          <p className="ancho">Se eliminará {borrar.nombre}. No se puede deshacer.</p>
        </Formulario>
      )}
    </>
  )
}
