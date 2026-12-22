// Worker de Cloudflare: sirve la app (carpeta dist) y envía el correo diario de recordatorios.
// La tarea programada está en "triggers.crons" de wrangler.jsonc.
import { createClient } from '@supabase/supabase-js'
import { armarCorreo } from '../src/lib/correo'
import { hoyISO } from '../src/lib/fechas'
import { leerTodo } from '../src/lib/paginar'
import type { Cliente, Equipo, Mantenimiento } from '../src/lib/tipos'

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> }
  SUPABASE_URL?: string
  SUPABASE_SECRET_KEY?: string
  CRON_SECRET?: string
  RESEND_API_KEY?: string
  AVISOS_REMITENTE?: string
  AVISOS_CORREO?: string
  APP_URL?: string
}

type Resultado = { codigo: number; cuerpo: Record<string, unknown> }

async function enviarRecordatorios(env: Env): Promise<Resultado> {
  const { SUPABASE_URL, SUPABASE_SECRET_KEY, RESEND_API_KEY, AVISOS_REMITENTE, AVISOS_CORREO, APP_URL } = env
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY || !RESEND_API_KEY || !AVISOS_REMITENTE || !AVISOS_CORREO)
    return { codigo: 500, cuerpo: { error: 'Faltan variables en Cloudflare; revisa el README' } }

  const bd = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
  const [clientes, equipos, mantenimientos] = await Promise.all([
    leerTodo<Cliente>(bd, 'clientes'),
    leerTodo<Equipo>(bd, 'equipos'),
    leerTodo<Mantenimiento>(bd, 'mantenimientos'),
  ])
  const correo = armarCorreo({ clientes, equipos, mantenimientos }, hoyISO(), APP_URL ?? '')
  if (!correo) return { codigo: 200, cuerpo: { enviado: false, motivo: 'Nada por avisar hoy' } }

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: AVISOS_REMITENTE,
      to: AVISOS_CORREO.split(',').map((c) => c.trim()).filter(Boolean),
      subject: correo.asunto,
      html: correo.html,
    }),
  })
  if (!r.ok) throw new Error(`Resend respondió ${r.status}: ${await r.text()}`)
  return { codigo: 200, cuerpo: { enviado: true, equipos: correo.total } }
}

const json = ({ codigo, cuerpo }: Resultado) =>
  new Response(JSON.stringify(cuerpo), { status: codigo, headers: { 'Content-Type': 'application/json; charset=utf-8' } })

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url)
    // Para probar el correo sin esperar: GET /api/recordatorios con "Authorization: Bearer <CRON_SECRET>".
    if (pathname === '/api/recordatorios') {
      if (!env.CRON_SECRET || req.headers.get('Authorization') !== `Bearer ${env.CRON_SECRET}`)
        return json({ codigo: 401, cuerpo: { error: 'No autorizado' } })
      try {
        return json(await enviarRecordatorios(env))
      } catch (e) {
        console.error('Recordatorios:', e)
        return json({ codigo: 500, cuerpo: { error: 'No se pudo enviar el aviso; revisa los logs del Worker' } })
      }
    }
    if (pathname.startsWith('/api/')) return json({ codigo: 404, cuerpo: { error: 'No existe' } })
    return env.ASSETS.fetch(req)
  },

  async scheduled(_evento: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) {
    ctx.waitUntil(
      enviarRecordatorios(env).then(
        (r) => console.log('Recordatorios:', JSON.stringify(r.cuerpo)),
        (e) => {
          console.error('Recordatorios:', e)
          throw e
        },
      ),
    )
  },
}
