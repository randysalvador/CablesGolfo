import { describe, expect, it } from 'vitest'
import semilla from '../src/demo/semilla.json'
import { armarCorreo } from '../src/lib/correo'
import { hoyISO, situacionDe, sumarMeses } from '../src/lib/fechas'
import type { Datos, Equipo } from '../src/lib/tipos'

const datos = () => structuredClone(semilla) as unknown as Datos
const equipo = (d: Datos, codigo: string): Equipo => d.equipos.find((e) => e.codigo === codigo)!

describe('fechas', () => {
  it('suma meses sin desbordar fin de mes', () => {
    expect(sumarMeses('2026-11-12', 6)).toBe('2027-05-12')
    expect(sumarMeses('2026-08-31', 6)).toBe('2027-02-28')
    expect(sumarMeses('2027-08-31', 6)).toBe('2028-02-29')
  })
  it('usa el día de México, no el de UTC', () => {
    expect(hoyISO(new Date('2026-12-16T03:00:00Z'))).toBe('2026-12-15')
  })
  it('avisa justo 7 días antes', () => {
    const d = datos()
    const e = equipo(d, 'EQ-AC-12')
    expect(situacionDe(e, d.mantenimientos, '2027-05-03').estado).toBe('al_dia')
    expect(situacionDe(e, d.mantenimientos, '2027-05-04').estado).toBe('avisar')
    expect(situacionDe(e, d.mantenimientos, '2027-05-12').estado).toBe('vencido')
  })
  it('confirmar detiene el aviso, pero no si la fecha ya pasó', () => {
    const d = datos()
    const e = { ...equipo(d, 'EQ-AC-12'), fecha_programada: '2027-05-13', confirmado: true }
    expect(situacionDe(e, d.mantenimientos, '2027-05-10').estado).toBe('confirmado')
    expect(situacionDe(e, d.mantenimientos, '2027-05-14').estado).toBe('vencido')
  })
})

describe('correo', () => {
  it('incluye solo lo que toca ese día', () => {
    const d = datos()
    const c = armarCorreo(d, '2027-05-04', 'https://x.test')!
    expect(c.total).toBe(4) // AC-12, 13 y 17 por avisar, más AC-07 vencido
    expect(c.html).toContain('EQ-AC-17')
    expect(c.html).not.toContain('EQ-AC-16')
  })
  it('no manda nada si no hay pendientes ni equipos dados de baja', () => {
    const d = datos()
    equipo(d, 'EQ-AC-07').activo = false
    expect(armarCorreo(d, '2026-12-15', '')).toBeNull()
  })
  it('escapa el texto capturado', () => {
    const d = datos()
    equipo(d, 'EQ-AC-07').ubicacion = '<img src=x>'
    expect(armarCorreo(d, '2026-12-15', '')!.html).not.toContain('<img')
  })
})
