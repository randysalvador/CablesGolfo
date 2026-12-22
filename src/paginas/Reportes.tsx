import { useState, type FormEvent } from 'react'
import { FileSpreadsheet } from 'lucide-react'
import { useApp } from '../lib/estado'
import { Campo } from '../componentes/base'
import { generarReporte } from '../lib/excel'

export default function Reportes() {
  const { datos, hoy, repo, avisar } = useApp()
  const [o, setO] = useState({ clienteId: '', desde: '', hasta: '', conFotos: false })
  const [ocupado, setOcupado] = useState(false)

  const descargar = async (e: FormEvent) => {
    e.preventDefault()
    setOcupado(true)
    try {
      const url = URL.createObjectURL(await generarReporte(datos, o, repo.urlFoto))
      const cliente = datos.clientes.find((c) => c.id === o.clienteId)?.nombre ?? 'Todos los clientes'
      const a = document.createElement('a')
      a.href = url
      a.download = `Mantenimiento ${cliente.replace(/[^\p{L}\p{N} ._-]/gu, '')} ${hoy}.xlsx`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      avisar('Reporte descargado')
    } catch (err) {
      avisar(`No se pudo generar el reporte: ${(err as Error).message}`, true)
    }
    setOcupado(false)
  }

  return (
    <>
      <h1>Reportes</h1>
      <p className="entrada">El archivo de Excel trae el programa con la próxima fecha de cada equipo y el historial de servicios.</p>
      <form className="reporte" onSubmit={descargar}>
        <div className="campos">
          <Campo etiqueta="Cliente" ancho>
            <select value={o.clienteId} onChange={(e) => setO({ ...o, clienteId: e.target.value })}>
              <option value="">Todos los clientes</option>
              {datos.clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Historial desde"><input type="date" max={o.hasta || undefined} value={o.desde} onChange={(e) => setO({ ...o, desde: e.target.value })} /></Campo>
          <Campo etiqueta="Hasta"><input type="date" min={o.desde || undefined} value={o.hasta} onChange={(e) => setO({ ...o, hasta: e.target.value })} /></Campo>
          <label className="marca ancho">
            <input type="checkbox" checked={o.conFotos} onChange={(e) => setO({ ...o, conFotos: e.target.checked })} />
            <span>Incluir fotografías<small>El archivo pesa más y tarda más en generarse.</small></span>
          </label>
        </div>
        <button className="btn" disabled={ocupado}><FileSpreadsheet size={18} />{ocupado ? 'Generando…' : 'Descargar Excel'}</button>
      </form>
    </>
  )
}
