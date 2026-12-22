// @vitest-environment node
// Ejecuta el SQL real en un Postgres en memoria, con un esquema mínimo que imita a Supabase.
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, expect, it } from 'vitest'

const sql = (n: string) => readFileSync(new URL(`../supabase/${n}`, import.meta.url), 'utf8')
const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'
const bd = new PGlite()

async function como<T>(rol: string, id: string, consulta: string) {
  await bd.exec(`set role ${rol}; select set_config('prueba.uid', '${id}', false);`)
  try {
    return await bd.query<T>(consulta)
  } finally {
    await bd.exec('reset role')
  }
}

beforeAll(async () => {
  await bd.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('prueba.uid', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema auth, storage to anon, authenticated;
    grant all on storage.objects to anon, authenticated;
    insert into auth.users values ('${A}', 'a@x.test'), ('${B}', 'b@x.test');`)
  await bd.exec(sql('01_esquema.sql'))
  await bd.exec(readFileSync(new URL('./datos_prueba.sql', import.meta.url), 'utf8'))
  await bd.exec(sql('03_agregar_usuario.sql').replace('CAMBIA@ESTE.CORREO', 'a@x.test'))
}, 60_000)

it('carga los 19 equipos y 7 servicios, y conserva la fecha programada', async () => {
  const r = await como<{ e: number; m: number }>('service_role', '', `select (select count(*)::int from equipos) e, (select count(*)::int from mantenimientos) m`)
  expect(r.rows[0]).toEqual({ e: 19, m: 7 })
  const f = await como<{ f: string }>('service_role', '', `select fecha_programada::text f from equipos where codigo = 'EQ-AC-07'`)
  expect(f.rows[0].f).toBe('2026-11-17')
})

it('solo los miembros ven y escriben', async () => {
  expect((await como('authenticated', A, 'select id from equipos')).rows).toHaveLength(19)
  expect((await como('authenticated', B, 'select id from equipos')).rows).toHaveLength(0)
  await expect(como('authenticated', B, `insert into clientes (nombre) values ('x')`)).rejects.toThrow(/row-level security/)
  await expect(como('anon', '', 'select id from equipos')).rejects.toThrow(/permission denied/)
  await expect(como('authenticated', B, `insert into miembros values ('${B}')`)).rejects.toThrow(/permission denied/)
  await expect(como('authenticated', B, `insert into storage.objects (bucket_id, name) values ('fotos', 'x')`)).rejects.toThrow(/row-level security/)
  await como('authenticated', A, `insert into storage.objects (bucket_id, name) values ('fotos', 'x')`)
})

it('registrar un servicio reciente reinicia el ciclo; uno antiguo no', async () => {
  const id = (await como<{ id: string }>('authenticated', A, `select id from equipos where codigo = 'EQ-AC-12'`)).rows[0].id
  const ver = async () => (await como<{ c: boolean }>('authenticated', A, `select confirmado c from equipos where id = '${id}'`)).rows[0].c
  await como('authenticated', A, `update equipos set confirmado = true, fecha_programada = '2027-05-13' where id = '${id}'`)
  await como('authenticated', A, `insert into mantenimientos (equipo_id, fecha) values ('${id}', '2026-01-10')`)
  expect(await ver()).toBe(true)
  await como('authenticated', A, `insert into mantenimientos (equipo_id, fecha) values ('${id}', '2027-05-13')`)
  expect(await ver()).toBe(false)
})

it('no permite borrar un equipo con historial ni repetir código', async () => {
  await expect(como('authenticated', A, `delete from equipos where codigo = 'EQ-AC-02'`)).rejects.toThrow(/foreign key/)
  await expect(como('authenticated', A, `insert into equipos (cliente_id, codigo, ubicacion) select cliente_id, codigo, 'x' from equipos where codigo = 'EQ-AC-02'`)).rejects.toThrow(/unique/)
})

it('el cliente solo lee lo suyo y no puede cambiar nada', async () => {
  const C = '33333333-3333-4333-8333-333333333333'
  const OTRO = '44444444-4444-4444-8444-444444444444'
  await bd.exec(sql('04_acceso_clientes.sql'))
  await bd.exec(`
    insert into auth.users values ('${C}', 'c@x.test');
    insert into clientes (id, nombre) values ('${OTRO}', 'Otra empresa');
    insert into equipos (cliente_id, codigo, ubicacion) values ('${OTRO}', 'OT-1', 'Bodega');`)
  await bd.exec(sql('05_agregar_cliente.sql').replace('CORREO@DEL.CLIENTE', 'c@x.test').replace('NOMBRE DEL CLIENTE', 'Cliente de ejemplo'))

  const rol = async (id: string) => (await como<{ r: string | null }>('authenticated', id, 'select public.mi_rol() r')).rows[0].r
  expect(await rol(A)).toBe('equipo')
  expect(await rol(C)).toBe('cliente')
  expect(await rol(B)).toBeNull()

  // El equipo interno sigue viendo todo; el cliente, solo su empresa.
  expect((await como('authenticated', A, 'select id from equipos')).rows).toHaveLength(20)
  expect((await como('authenticated', C, 'select id from equipos')).rows).toHaveLength(19)
  expect((await como('authenticated', C, 'select id from clientes')).rows).toHaveLength(1)
  expect((await como('authenticated', C, 'select id from mantenimientos')).rows.length).toBeGreaterThan(0)

  // Escribir: no.
  await expect(como('authenticated', C, `insert into clientes (nombre) values ('x')`)).rejects.toThrow(/row-level security/)
  const cambiados = await como('authenticated', C, `update equipos set confirmado = true returning id`)
  expect(cambiados.rows).toHaveLength(0)
  expect((await como('authenticated', C, `delete from mantenimientos returning id`)).rows).toHaveLength(0)
  await expect(como('authenticated', C, `insert into storage.objects (bucket_id, name) values ('fotos', 'x')`)).rejects.toThrow(/row-level security/)

  // Fotos: ve las de sus equipos, no las de otra empresa.
  const suyo = (await como<{ id: string }>('service_role', '', `select id from equipos where codigo = 'EQ-AC-12'`)).rows[0].id
  const ajeno = (await como<{ id: string }>('service_role', '', `select id from equipos where codigo = 'OT-1'`)).rows[0].id
  await bd.exec(`insert into storage.objects (bucket_id, name) values ('fotos', '${suyo}/s/1.jpg'), ('fotos', '${ajeno}/s/2.jpg')`)
  const fotos = await como<{ name: string }>('authenticated', C, `select name from storage.objects where bucket_id = 'fotos' and name like '%.jpg'`)
  expect(fotos.rows.map((f) => f.name)).toEqual([`${suyo}/s/1.jpg`])
  // El equipo interno puede seguir subiendo.
  await como('authenticated', A, `insert into storage.objects (bucket_id, name) values ('fotos', 'y')`)
})

it('un cliente con permiso edita solo lo de su empresa', async () => {
  const D = '55555555-5555-4555-8555-555555555555'
  await bd.exec(sql('06_cliente_edita.sql'))
  await bd.exec(`insert into auth.users values ('${D}', 'd@x.test');`)
  await bd.exec(sql('05_agregar_cliente.sql').replace('CORREO@DEL.CLIENTE', 'd@x.test').replace('NOMBRE DEL CLIENTE', 'Cliente de ejemplo').replace(', false', ', true'))
  const C = '33333333-3333-4333-8333-333333333333'

  expect((await como<{ r: string }>('authenticated', D, 'select public.mi_rol() r')).rows[0].r).toBe('cliente_edita')
  expect((await como<{ r: string }>('authenticated', C, 'select public.mi_rol() r')).rows[0].r).toBe('cliente')

  // Ve solo lo suyo.
  expect((await como('authenticated', D, 'select id from equipos')).rows).toHaveLength(19)
  // Edita sus equipos, servicios y contacto.
  expect((await como('authenticated', D, `update equipos set confirmado = true where codigo = 'EQ-AC-13' returning id`)).rows).toHaveLength(1)
  const eq = (await como<{ id: string; cliente_id: string }>('authenticated', D, `select id, cliente_id from equipos where codigo = 'EQ-AC-13'`)).rows[0]
  await como('authenticated', D, `insert into mantenimientos (equipo_id, fecha) values ('${eq.id}', '2026-12-20')`)
  await como('authenticated', D, `insert into equipos (cliente_id, codigo, ubicacion) values ('${eq.cliente_id}', 'EQ-NUEVO', 'Bodega')`)
  expect((await como('authenticated', D, `update clientes set telefono = '9990000000' returning id`)).rows).toHaveLength(1)
  await como('authenticated', D, `insert into storage.objects (bucket_id, name) values ('fotos', '${eq.id}/s/3.jpg')`)

  // No toca a otros clientes ni crea o borra clientes.
  const ajeno = (await como<{ id: string; cliente_id: string }>('service_role', '', `select id, cliente_id from equipos where codigo = 'OT-1'`)).rows[0]
  expect((await como('authenticated', D, `update equipos set confirmado = true where id = '${ajeno.id}' returning id`)).rows).toHaveLength(0)
  await expect(como('authenticated', D, `insert into equipos (cliente_id, codigo, ubicacion) values ('${ajeno.cliente_id}', 'X', 'x')`)).rejects.toThrow(/row-level security/)
  await expect(como('authenticated', D, `insert into mantenimientos (equipo_id, fecha) values ('${ajeno.id}', '2026-12-20')`)).rejects.toThrow(/row-level security/)
  await expect(como('authenticated', D, `insert into clientes (nombre) values ('x')`)).rejects.toThrow(/row-level security/)
  expect((await como('authenticated', D, `delete from clientes returning id`)).rows).toHaveLength(0)
  await expect(como('authenticated', D, `insert into storage.objects (bucket_id, name) values ('fotos', '${ajeno.id}/s/4.jpg')`)).rejects.toThrow(/row-level security/)

  // El de solo lectura sigue sin poder editar.
  expect((await como('authenticated', C, `update equipos set confirmado = false returning id`)).rows).toHaveLength(0)
})
