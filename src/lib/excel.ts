import type ExcelJS from 'exceljs'
import { ACTIVIDADES, type Cliente, type Datos } from './tipos'
import { ETIQUETA, hoyISO, situacionDe, sumarDias, DIAS_DE_AVISO } from './fechas'

export interface Opciones {
  clienteId: string
  desde: string
  hasta: string
  conFotos: boolean
}

const fecha = (iso: string | null) => (iso ? new Date(iso + 'T00:00:00Z') : null)
const TINTA = 'FF0D4F5C'

function crearHoja(libro: ExcelJS.Workbook, nombre: string, titulo: string, columnas: [string, number, string?][]) {
  const hoja = libro.addWorksheet(nombre, {
    views: [{ state: 'frozen', ySplit: 3, showGridLines: false }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, printTitlesRow: '3:3' },
  })
  hoja.columns = columnas.map(([, width, numFmt]) => ({ width, style: numFmt ? { numFmt } : {} }))
  hoja.getCell('A1').value = titulo
  hoja.getCell('A1').font = { bold: true, size: 14, color: { argb: TINTA } }
  const enc = hoja.getRow(3)
  enc.values = columnas.map(([t]) => t)
  enc.height = 34
  enc.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: TINTA } }
    c.alignment = { vertical: 'middle', wrapText: true }
  })
  hoja.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: columnas.length } }
  return hoja
}

function terminar(hoja: ExcelJS.Worksheet) {
  hoja.eachRow((fila, n) => {
    if (n <= 3) return
    fila.eachCell({ includeEmpty: true }, (c) => {
      c.alignment = { vertical: 'top', wrapText: true, horizontal: c.value instanceof Date ? 'left' : undefined }
      c.border = { bottom: { style: 'thin', color: { argb: 'FFD5DFE2' } } }
    })
  })
}

export async function generarReporte(datos: Datos, o: Opciones, urlFoto: (ruta: string) => Promise<string>): Promise<Blob> {
  const { default: Excel } = await import('exceljs')
  const hoy = hoyISO()
  const libro = new Excel.Workbook()
  libro.created = new Date()
  const clientes = new Map<string, Cliente>(datos.clientes.map((c) => [c.id, c]))
  const alcance = o.clienteId ? clientes.get(o.clienteId)!.nombre : 'Todos los clientes'
  const orden = new Intl.Collator('es', { numeric: true })
  const equipos = datos.equipos
    .filter((e) => !o.clienteId || e.cliente_id === o.clienteId)
    .sort(
      (a, b) =>
        orden.compare(clientes.get(a.cliente_id)?.nombre ?? '', clientes.get(b.cliente_id)?.nombre ?? '') ||
        orden.compare(a.codigo || 'zzz', b.codigo || 'zzz'),
    )

  const prog = crearHoja(libro, 'Programa', `Programa de mantenimiento: ${alcance}`, [
    ['Cliente', 24], ['Código', 14], ['Ubicación', 26], ['Marca', 12], ['Estado', 18],
    ['Último servicio', 14, 'dd/mm/yyyy'], ['Aviso', 14, 'dd/mm/yyyy'], ['Próximo servicio', 14, 'dd/mm/yyyy'],
    ['Cada (meses)', 10], ['Contactado', 14, 'dd/mm/yyyy'], ['Observaciones', 50],
  ])
  for (const e of equipos) {
    const s = situacionDe(e, datos.mantenimientos, hoy)
    prog.addRow([
      clientes.get(e.cliente_id)?.nombre, e.codigo || 'Sin código', e.ubicacion, e.marca,
      e.activo ? ETIQUETA[s.estado] : 'Dado de baja', fecha(s.ultimo?.fecha ?? null),
      e.activo && s.proxima ? fecha(sumarDias(s.proxima, -DIAS_DE_AVISO)) : null, e.activo ? fecha(s.proxima) : null,
      e.intervalo_meses, fecha(e.contactado_en), e.observaciones,
    ])
  }
  terminar(prog)

  const porId = new Map(equipos.map((e) => [e.id, e]))
  const servicios = datos.mantenimientos
    .filter((m) => porId.has(m.equipo_id) && (!o.desde || m.fecha >= o.desde) && (!o.hasta || m.fecha <= o.hasta))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || orden.compare(porId.get(a.equipo_id)!.codigo, porId.get(b.equipo_id)!.codigo))

  const hist = crearHoja(libro, 'Historial', `Historial de servicios: ${alcance}`, [
    ['Cliente', 24], ['Código', 14], ['Ubicación', 26], ['Fecha', 14, 'dd/mm/yyyy'], ['Responsable', 18],
    ['Actividades verificadas', 14], ['Actividades pendientes', 40], ['Refacciones', 28], ['Costo', 14, '"$"#,##0.00'],
    ['Recibió', 20], ['Fotos', 8], ['Observaciones', 50],
  ])
  for (const m of servicios) {
    const e = porId.get(m.equipo_id)!
    hist.addRow([
      clientes.get(e.cliente_id)?.nombre, e.codigo || 'Sin código', e.ubicacion, fecha(m.fecha), m.responsable,
      `${m.actividades.length} de ${ACTIVIDADES.length}`,
      ACTIVIDADES.filter((a) => !m.actividades.includes(a.n)).map((a) => a.nombre).join(', '),
      m.refacciones, m.costo, m.recibio, m.fotos.length, m.observaciones,
    ])
  }
  terminar(hist)

  const conFoto = servicios.filter((m) => m.fotos.length)
  if (o.conFotos && conFoto.length) {
    const hoja = crearHoja(libro, 'Fotografías', `Fotografías: ${alcance}`, [
      ['Código', 14], ['Ubicación', 26], ['Fecha', 14, 'dd/mm/yyyy'], ['Momento', 12], ['Fotografía', 44],
    ])
    for (const m of conFoto)
      for (const f of m.fotos) {
        const e = porId.get(m.equipo_id)!
        const r = await fetch(await urlFoto(f.ruta))
        if (!r.ok) throw new Error('No se pudo descargar una fotografía para el reporte.')
        const blob = await r.blob()
        const img = await createImageBitmap(blob)
        const escala = Math.min(300 / img.width, 220 / img.height)
        const ext = { width: img.width * escala, height: img.height * escala }
        img.close()
        const fila = hoja.addRow([e.codigo || 'Sin código', e.ubicacion, fecha(m.fecha), f.momento === 'antes' ? 'Antes' : 'Después'])
        fila.height = ext.height * 0.75 + 12
        const id = libro.addImage({ buffer: await blob.arrayBuffer(), extension: 'jpeg' })
        hoja.addImage(id, { tl: { col: 4.05, row: fila.number - 1 + 0.03 }, ext })
      }
    terminar(hoja)
  }
  return new Blob([await libro.xlsx.writeBuffer()], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
}
