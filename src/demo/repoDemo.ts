import { del, get, set } from 'idb-keyval'
import type { Repo } from '../lib/repo'
import type { Datos } from '../lib/tipos'
import semilla from './semilla.json'

/** Guarda todo en este navegador. Sirve para probar sin crear cuentas. */
export function crear(): Repo {
  const leer = async () => (await get<Datos>('datos')) ?? (structuredClone(semilla) as unknown as Datos)
  const poner = <T extends { id: string }>(lista: T[], x: T) => {
    const i = lista.findIndex((y) => y.id === x.id)
    if (i < 0) lista.push(x)
    else lista[i] = x
  }
  const cambiar = async (f: (d: Datos) => void) => {
    const d = await leer()
    f(d)
    await set('datos', d)
  }
  return {
    esDemo: true,
    observarSesion(cb) {
      cb({ correo: 'demo' })
      return () => {}
    },
    async entrar() {},
    async salir() {},
    rol: async () => 'equipo',
    cargar: leer,
    guardarCliente: (c) => cambiar((d) => poner(d.clientes, c)),
    eliminarCliente: (id) =>
      cambiar((d) => {
        if (d.equipos.some((e) => e.cliente_id === id)) throw new Error('No se puede eliminar porque tiene registros relacionados.')
        d.clientes = d.clientes.filter((c) => c.id !== id)
      }),
    guardarEquipo: (e) =>
      cambiar((d) => {
        if (e.codigo && d.equipos.some((x) => x.id !== e.id && x.cliente_id === e.cliente_id && x.codigo === e.codigo))
          throw new Error('Ya existe un equipo con ese código para este cliente.')
        poner(d.equipos, e)
      }),
    eliminarEquipo: (id) =>
      cambiar((d) => {
        if (d.mantenimientos.some((m) => m.equipo_id === id)) throw new Error('No se puede eliminar porque tiene registros relacionados.')
        d.equipos = d.equipos.filter((e) => e.id !== id)
      }),
    async guardarMantenimiento(m, nuevas) {
      const fotos = [...m.fotos]
      for (const { blob, momento } of nuevas) {
        const ruta = `foto/${crypto.randomUUID()}`
        await set(ruta, blob)
        fotos.push({ ruta, momento })
      }
      await cambiar((d) => {
        const esNuevo = !d.mantenimientos.some((x) => x.id === m.id)
        const hayPosterior = d.mantenimientos.some((x) => x.equipo_id === m.equipo_id && x.id !== m.id && x.fecha > m.fecha)
        poner(d.mantenimientos, { ...m, fotos })
        const e = d.equipos.find((x) => x.id === m.equipo_id)
        if (e && esNuevo && !hayPosterior) Object.assign(e, { fecha_programada: null, contactado_en: null, confirmado: false })
      })
    },
    async eliminarMantenimiento(m) {
      await cambiar((d) => void (d.mantenimientos = d.mantenimientos.filter((x) => x.id !== m.id)))
      for (const f of m.fotos) await del(f.ruta)
    },
    async urlFoto(ruta) {
      const b = await get<Blob>(ruta)
      if (!b) throw new Error('Foto no encontrada')
      return URL.createObjectURL(b)
    },
  }
}
