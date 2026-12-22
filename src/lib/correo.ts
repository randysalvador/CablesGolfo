import type { Datos } from './tipos'
import { fechaCorta, requiereAviso, situacionDe, textoDias } from './fechas.js'

const esc = (t: string) =>
  t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Arma el correo del día, o null si no hay nada que avisar. */
export function armarCorreo(datos: Datos, hoy: string, appUrl: string) {
  const grupos = datos.clientes
    .map((cliente) => ({
      cliente,
      filas: datos.equipos
        .filter((e) => e.activo && e.cliente_id === cliente.id)
        .map((equipo) => ({ equipo, s: situacionDe(equipo, datos.mantenimientos, hoy) }))
        .filter((f) => requiereAviso(f.s))
        .sort((a, b) => a.s.proxima!.localeCompare(b.s.proxima!)),
    }))
    .filter((g) => g.filas.length)

  const total = grupos.reduce((n, g) => n + g.filas.length, 0)
  if (!total) return null

  const celda = 'padding:8px 12px 8px 0;border-bottom:1px solid #d5dfe2;text-align:left'
  const html = `<div style="font-family:Arial,sans-serif;color:#12313a;max-width:640px">
<h2 style="margin:0 0 4px">Mantenimientos por atender: ${total}</h2>
<p style="margin:0 0 20px">Contacta a cada cliente y confirma la fecha en el sistema para dejar de recibir el aviso.</p>
${grupos
  .map(({ cliente, filas }) => {
    const contacto = [cliente.contacto, cliente.telefono, cliente.correo].filter(Boolean).map(esc).join(', ')
    return `<h3 style="margin:20px 0 2px">${esc(cliente.nombre)}</h3>
<p style="margin:0 0 8px;color:#4c666e">${contacto || 'Sin datos de contacto capturados'}</p>
<table style="border-collapse:collapse;width:100%;font-size:14px">
<tr><th style="${celda}">Equipo</th><th style="${celda}">Ubicación</th><th style="${celda}">Fecha</th></tr>
${filas
  .map(
    ({ equipo, s }) => `<tr><td style="${celda}">${esc(equipo.codigo || 'Sin código')}</td><td style="${celda}">${esc(equipo.ubicacion)}</td>
<td style="${celda};color:${s.estado === 'vencido' ? '#b3261e' : '#12313a'}">${fechaCorta(s.proxima)} (${textoDias(s.dias)})</td></tr>`,
  )
  .join('')}
</table>`
  })
  .join('')}
${appUrl ? `<p style="margin-top:24px"><a href="${esc(appUrl)}" style="background:#0d4f5c;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none">Abrir el sistema</a></p>` : ''}
</div>`
  const asunto = `${total} ${total === 1 ? 'mantenimiento' : 'mantenimientos'} por atender`
  return { asunto, html, total }
}
