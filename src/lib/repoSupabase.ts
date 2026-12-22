import { createClient } from '@supabase/supabase-js'
import type { Repo } from './repo'
import type { Cliente, Equipo, Foto, Mantenimiento } from './tipos'
import { leerTodo } from './paginar'

const MENSAJES: Record<string, string> = {
  '23505': 'Ya existe un equipo con ese código para este cliente.',
  '23503': 'No se puede eliminar porque tiene registros relacionados.',
  '42501': 'Tu cuenta no tiene permiso para hacer este cambio.',
}

function revisar(error: { code?: string; message: string } | null) {
  if (error) throw new Error(MENSAJES[error.code ?? ''] ?? error.message)
}

export function crear(url: string, clave: string): Repo {
  const bd = createClient(url, clave)
  const fotos = bd.storage.from('fotos')

  return {
    esDemo: false,
    observarSesion(cb) {
      const { data } = bd.auth.onAuthStateChange((_e, s) => cb(s ? { correo: s.user.email ?? '' } : null))
      return () => data.subscription.unsubscribe()
    },
    async entrar(email, password) {
      const { error } = await bd.auth.signInWithPassword({ email, password })
      if (error) throw new Error(error.code === 'invalid_credentials' ? 'Correo o contraseña incorrectos.' : error.message)
    },
    async salir() {
      await bd.auth.signOut({ scope: 'local' })
    },
    async rol() {
      const { data, error } = await bd.rpc('mi_rol')
      // Base sin 04_acceso_clientes.sql: todos los miembros son del equipo.
      if (error?.code === 'PGRST202') {
        const r = await bd.rpc('es_miembro')
        revisar(r.error)
        return r.data === true ? 'equipo' : null
      }
      revisar(error)
      return data === 'equipo' || data === 'cliente' || data === 'cliente_edita' ? data : null
    },
    async cargar() {
      const [clientes, equipos, mantenimientos] = await Promise.all([
        leerTodo<Cliente>(bd, 'clientes'),
        leerTodo<Equipo>(bd, 'equipos'),
        leerTodo<Mantenimiento>(bd, 'mantenimientos'),
      ])
      return { clientes, equipos, mantenimientos }
    },
    async guardarCliente(c) {
      revisar((await bd.from('clientes').upsert(c)).error)
    },
    async eliminarCliente(id) {
      revisar((await bd.from('clientes').delete().eq('id', id)).error)
    },
    async guardarEquipo(e) {
      revisar((await bd.from('equipos').upsert(e)).error)
    },
    async eliminarEquipo(id) {
      revisar((await bd.from('equipos').delete().eq('id', id)).error)
    },
    async guardarMantenimiento(m, nuevas) {
      const previas = await bd.from('mantenimientos').select('fotos').eq('id', m.id).maybeSingle()
      revisar(previas.error)

      const subidas: Foto[] = []
      try {
        for (const { blob, momento } of nuevas) {
          const ruta = `${m.equipo_id}/${m.id}/${crypto.randomUUID()}.jpg`
          const { error } = await fotos.upload(ruta, blob, { contentType: 'image/jpeg' })
          if (error) throw new Error(`No se pudo subir una foto: ${error.message}`)
          subidas.push({ ruta, momento })
        }
        revisar((await bd.from('mantenimientos').upsert({ ...m, fotos: [...m.fotos, ...subidas] })).error)
      } catch (e) {
        // Si algo falla no se quedan fotos huérfanas ocupando espacio.
        if (subidas.length) await fotos.remove(subidas.map((f) => f.ruta))
        throw e
      }
      const conservar = new Set(m.fotos.map((f) => f.ruta))
      const quitadas = ((previas.data?.fotos ?? []) as Foto[]).filter((f) => !conservar.has(f.ruta))
      if (quitadas.length) await fotos.remove(quitadas.map((f) => f.ruta))
    },
    async eliminarMantenimiento(m) {
      revisar((await bd.from('mantenimientos').delete().eq('id', m.id)).error)
      if (m.fotos.length) await fotos.remove(m.fotos.map((f) => f.ruta))
    },
    async urlFoto(ruta) {
      const { data, error } = await fotos.createSignedUrl(ruta, 3600)
      if (error) throw new Error(error.message)
      return data.signedUrl
    },
  }
}
