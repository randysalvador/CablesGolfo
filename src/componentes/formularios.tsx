import { useEffect, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { useApp } from '../lib/estado'
import { comprimir } from '../lib/imagen'
import { sumarMeses, fechaCorta } from '../lib/fechas'
import { ACTIVIDADES, type Cliente, type Equipo, type Foto, type FotoNueva, type Mantenimiento } from '../lib/tipos'
import { Campo, Formulario } from './base'

export const clienteNuevo = (): Cliente => ({
  id: crypto.randomUUID(), nombre: '', contacto: '', telefono: '', correo: '', direccion: '',
})
export const equipoNuevo = (cliente_id: string): Equipo => ({
  id: crypto.randomUUID(), cliente_id, codigo: '', ubicacion: '', marca: '', intervalo_meses: 6,
  fecha_programada: null, contactado_en: null, confirmado: false, observaciones: '', activo: true,
})
export const mantenimientoNuevo = (equipo_id: string, fecha: string): Mantenimiento => ({
  id: crypto.randomUUID(), equipo_id, fecha, responsable: '', actividades: [], refacciones: '',
  costo: null, recibio: '', observaciones: '', fotos: [],
})

export function FormCliente({ inicial, alCerrar }: { inicial: Cliente; alCerrar: () => void }) {
  const { repo, hacer, datos } = useApp()
  const [c, setC] = useState(inicial)
  const nuevo = !datos.clientes.some((x) => x.id === inicial.id)
  const al = (k: keyof Cliente) => ({ value: c[k], onChange: (e: { target: { value: string } }) => setC({ ...c, [k]: e.target.value }) })
  return (
    <Formulario titulo={nuevo ? 'Nuevo cliente' : 'Editar cliente'} guardar="Guardar cliente" alCerrar={alCerrar}
      alGuardar={() => hacer(() => repo.guardarCliente({ ...c, nombre: c.nombre.trim() }), 'Cliente guardado')}>
      <Campo etiqueta="Nombre o empresa" ancho><input required pattern=".*\S.*" {...al('nombre')} /></Campo>
      <Campo etiqueta="Persona de contacto"><input {...al('contacto')} /></Campo>
      <Campo etiqueta="Teléfono" ayuda="10 dígitos, para llamar o abrir WhatsApp"><input type="tel" {...al('telefono')} /></Campo>
      <Campo etiqueta="Correo"><input type="email" {...al('correo')} /></Campo>
      <Campo etiqueta="Dirección"><input {...al('direccion')} /></Campo>
    </Formulario>
  )
}

export function FormEquipo({ inicial, alCerrar }: { inicial: Equipo; alCerrar: () => void }) {
  const { repo, hacer, datos } = useApp()
  const [e, setE] = useState(inicial)
  const nuevo = !datos.equipos.some((x) => x.id === inicial.id)
  const al = (k: 'codigo' | 'ubicacion' | 'marca' | 'observaciones' | 'cliente_id') => ({
    value: e[k], onChange: (ev: { target: { value: string } }) => setE({ ...e, [k]: ev.target.value }),
  })
  const guardar = () => {
    const cambioFecha = e.fecha_programada !== inicial.fecha_programada
    return hacer(
      () => repo.guardarEquipo({ ...e, codigo: e.codigo.trim(), ubicacion: e.ubicacion.trim(), confirmado: cambioFecha ? false : e.confirmado }),
      'Equipo guardado',
    )
  }
  return (
    <Formulario titulo={nuevo ? 'Nuevo equipo' : 'Editar equipo'} guardar="Guardar equipo" alCerrar={alCerrar} alGuardar={guardar}>
      <Campo etiqueta="Cliente" ancho>
        <select required {...al('cliente_id')}>
          <option value="">Elige un cliente</option>
          {datos.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
        </select>
      </Campo>
      <Campo etiqueta="Código"><input placeholder="Por ejemplo, AC-24" {...al('codigo')} /></Campo>
      <Campo etiqueta="Ubicación"><input required pattern=".*\S.*" {...al('ubicacion')} /></Campo>
      <Campo etiqueta="Marca"><input {...al('marca')} /></Campo>
      <Campo etiqueta="Mantenimiento cada (meses)">
        <input type="number" required min={1} max={60} value={e.intervalo_meses || ''} onChange={(ev) => setE({ ...e, intervalo_meses: Number(ev.target.value) })} />
      </Campo>
      <Campo etiqueta="Fecha programada" ancho ayuda="Déjala vacía para calcularla desde el último servicio.">
        <input type="date" value={e.fecha_programada ?? ''} onChange={(ev) => setE({ ...e, fecha_programada: ev.target.value || null })} />
      </Campo>
      <Campo etiqueta="Observaciones" ancho><textarea rows={3} {...al('observaciones')} /></Campo>
      {!nuevo && (
        <label className="marca ancho">
          <input type="checkbox" checked={e.activo} onChange={(ev) => setE({ ...e, activo: ev.target.checked })} />
          <span>Equipo en servicio<small>Desmárcalo para darlo de baja: conserva el historial y deja de avisar.</small></span>
        </label>
      )}
    </Formulario>
  )
}

export function FormConfirmar({ equipo, sugerida, alCerrar }: { equipo: Equipo; sugerida: string; alCerrar: () => void }) {
  const { repo, hacer, hoy } = useApp()
  const [fecha, setFecha] = useState(sugerida < hoy ? hoy : sugerida)
  return (
    <Formulario titulo="Confirmar fecha con el cliente" guardar="Confirmar fecha" alCerrar={alCerrar}
      alGuardar={() =>
        hacer(
          () => repo.guardarEquipo({ ...equipo, fecha_programada: fecha, contactado_en: equipo.contactado_en ?? hoy, confirmado: true }),
          'Fecha confirmada',
        )}>
      <Campo etiqueta="Fecha acordada" ancho ayuda="Al confirmar dejan de llegar los avisos, salvo que la fecha pase sin registrar el servicio.">
        <input type="date" required min={hoy} value={fecha} onChange={(e) => setFecha(e.target.value)} />
      </Campo>
    </Formulario>
  )
}

export function FotoVista({ foto }: { foto: Foto }) {
  const { repo } = useApp()
  const [url, setUrl] = useState<string | null>(null)
  const [fallo, setFallo] = useState(false)
  useEffect(() => {
    let vigente = true
    repo.urlFoto(foto.ruta).then((u) => vigente && setUrl(u), () => vigente && setFallo(true))
    return () => void (vigente = false)
  }, [repo, foto.ruta])
  const texto = foto.momento === 'antes' ? 'Antes' : 'Después'
  if (fallo) return <span className="foto vacia">No disponible</span>
  return url ? <a className="foto" href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Foto: ${texto}`} loading="lazy" /></a> : <span className="foto vacia" />
}

function Fotos({ momento, titulo, guardadas, nuevas, agregar, quitar, quitarNueva }: {
  momento: Foto['momento']; titulo: string; guardadas: Foto[]; nuevas: (FotoNueva & { url: string })[]
  agregar: (a: FileList | null, m: Foto['momento']) => void; quitar: (f: Foto) => void; quitarNueva: (url: string) => void
}) {
  return (
    <fieldset className="campo">
      <legend>{titulo}</legend>
      <div className="fotos">
        {guardadas.filter((f) => f.momento === momento).map((f) => (
          <div key={f.ruta}><FotoVista foto={f} /><button type="button" aria-label="Quitar foto" onClick={() => quitar(f)}><X size={16} /></button></div>
        ))}
        {nuevas.filter((f) => f.momento === momento).map((f) => (
          <div key={f.url}><span className="foto"><img src={f.url} alt="Foto nueva" /></span><button type="button" aria-label="Quitar foto" onClick={() => quitarNueva(f.url)}><X size={16} /></button></div>
        ))}
        <label className="foto agregar">
          <ImagePlus /><span>Agregar</span>
          <input type="file" accept="image/*" multiple onChange={(e) => { agregar(e.target.files, momento); e.target.value = '' }} />
        </label>
      </div>
    </fieldset>
  )
}

export function FormMantenimiento({ inicial, equipo, alCerrar }: { inicial: Mantenimiento; equipo: Equipo; alCerrar: () => void }) {
  const { repo, hacer, hoy, datos, avisar } = useApp()
  const [m, setM] = useState(inicial)
  const [nuevas, setNuevas] = useState<(FotoNueva & { url: string })[]>([])
  const [leyendo, setLeyendo] = useState(false)
  const nuevo = !datos.mantenimientos.some((x) => x.id === inicial.id)
  const al = (k: 'responsable' | 'refacciones' | 'recibio' | 'observaciones') => ({
    value: m[k], onChange: (e: { target: { value: string } }) => setM({ ...m, [k]: e.target.value }),
  })
  const agregar = async (archivos: FileList | null, momento: Foto['momento']) => {
    setLeyendo(true)
    for (const a of Array.from(archivos ?? [])) {
      try {
        const blob = await comprimir(a)
        setNuevas((n) => [...n, { blob, momento, url: URL.createObjectURL(blob) }])
      } catch (e) {
        avisar((e as Error).message, true)
      }
    }
    setLeyendo(false)
  }
  const alternar = (n: number) =>
    setM({ ...m, actividades: m.actividades.includes(n) ? m.actividades.filter((x) => x !== n) : [...m.actividades, n].sort((a, b) => a - b) })
  const propsFotos = {
    guardadas: m.fotos, nuevas, agregar,
    quitar: (f: Foto) => setM({ ...m, fotos: m.fotos.filter((x) => x.ruta !== f.ruta) }),
    quitarNueva: (url: string) => setNuevas((n) => n.filter((x) => x.url !== url)),
  }
  const guardar = async () => {
    if (leyendo) {
      avisar('Espera a que terminen de cargar las fotos.', true)
      return false
    }
    return hacer(() => repo.guardarMantenimiento(m, nuevas.map(({ blob, momento }) => ({ blob, momento }))), 'Mantenimiento guardado')
  }
  return (
    <Formulario titulo={`${nuevo ? 'Registrar' : 'Editar'} mantenimiento: ${equipo.codigo || equipo.ubicacion}`} guardar="Guardar mantenimiento" alCerrar={alCerrar} alGuardar={guardar}>
      <Campo etiqueta="Fecha en que se realizó" ayuda={m.fecha ? `Siguiente servicio: ${fechaCorta(sumarMeses(m.fecha, equipo.intervalo_meses))}` : undefined}>
        <input type="date" required max={hoy} value={m.fecha} onChange={(e) => setM({ ...m, fecha: e.target.value })} />
      </Campo>
      <Campo etiqueta="Responsable o proveedor"><input required {...al('responsable')} /></Campo>
      <fieldset className="ancho lista">
        <legend>Actividades verificadas ({m.actividades.length} de {ACTIVIDADES.length})</legend>
        {ACTIVIDADES.map((a) => (
          <label key={a.n} className="marca">
            <input type="checkbox" checked={m.actividades.includes(a.n)} onChange={() => alternar(a.n)} />
            <span>{a.nombre}<small>{a.detalle}</small></span>
          </label>
        ))}
      </fieldset>
      <Fotos momento="antes" titulo="Fotos de antes" {...propsFotos} />
      <Fotos momento="despues" titulo="Fotos de después" {...propsFotos} />
      <Campo etiqueta="Refacciones"><input {...al('refacciones')} /></Campo>
      <Campo etiqueta="Costo (MXN)">
        <input type="number" min={0} step="0.01" inputMode="decimal" value={m.costo ?? ''} onChange={(e) => setM({ ...m, costo: e.target.value === '' ? null : Number(e.target.value) })} />
      </Campo>
      <Campo etiqueta="Recibió de conformidad" ancho ayuda="Nombre de quien firmó la orden. Puedes agregar la orden firmada como foto."><input {...al('recibio')} /></Campo>
      <Campo etiqueta="Observaciones" ancho><textarea rows={3} {...al('observaciones')} /></Campo>
    </Formulario>
  )
}
