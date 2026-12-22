-- Ejecuta este archivo una vez, después de 01_esquema.sql.
-- Agrega cuentas de cliente: solo ven los equipos, servicios y fotos de su empresa, sin poder cambiar nada.
-- Las cuentas de tu equipo (miembros sin cliente) siguen viendo y editando todo.

alter table public.miembros
  add column if not exists cliente_id uuid references public.clientes (id) on delete cascade;
-- Si es true, la cuenta de cliente también puede editar (requiere 06_cliente_edita.sql).
alter table public.miembros add column if not exists puede_editar boolean not null default false;

-- Equipo interno: miembro sin cliente asignado.
create or replace function public.es_equipo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.miembros where user_id = (select auth.uid()) and cliente_id is null)
$$;

-- Cliente al que pertenece la cuenta (null si es del equipo interno o no es miembro).
create or replace function public.mi_cliente() returns uuid
language sql stable security definer set search_path = '' as $$
  select cliente_id from public.miembros where user_id = (select auth.uid())
$$;

-- La app lo usa para saber qué mostrar: 'equipo', 'cliente' o null (sin acceso).
create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select case when cliente_id is null then 'equipo' else 'cliente' end
  from public.miembros where user_id = (select auth.uid())
$$;

revoke all on function public.es_equipo(), public.mi_cliente(), public.mi_rol() from public, anon;
grant execute on function public.es_equipo(), public.mi_cliente(), public.mi_rol() to authenticated, service_role;

-- Escribir: solo el equipo interno.
drop policy if exists miembros_todo on public.clientes;
drop policy if exists miembros_todo on public.equipos;
drop policy if exists miembros_todo on public.mantenimientos;
drop policy if exists equipo_todo on public.clientes;
drop policy if exists equipo_todo on public.equipos;
drop policy if exists equipo_todo on public.mantenimientos;

create policy equipo_todo on public.clientes for all to authenticated
  using ((select public.es_equipo())) with check ((select public.es_equipo()));
create policy equipo_todo on public.equipos for all to authenticated
  using ((select public.es_equipo())) with check ((select public.es_equipo()));
create policy equipo_todo on public.mantenimientos for all to authenticated
  using ((select public.es_equipo())) with check ((select public.es_equipo()));

-- Leer: cada cliente solo lo suyo.
drop policy if exists cliente_lee on public.clientes;
drop policy if exists cliente_lee on public.equipos;
drop policy if exists cliente_lee on public.mantenimientos;

create policy cliente_lee on public.clientes for select to authenticated
  using (id = (select public.mi_cliente()));
create policy cliente_lee on public.equipos for select to authenticated
  using (cliente_id = (select public.mi_cliente()));
create policy cliente_lee on public.mantenimientos for select to authenticated
  using (exists (select 1 from public.equipos e where e.id = equipo_id and e.cliente_id = (select public.mi_cliente())));

-- Fotos: se guardan como <equipo>/<servicio>/<foto>.jpg
drop policy if exists fotos_miembros on storage.objects;
drop policy if exists fotos_equipo on storage.objects;
drop policy if exists fotos_cliente on storage.objects;

create policy fotos_equipo on storage.objects for all to authenticated
  using (bucket_id = 'fotos' and (select public.es_equipo()))
  with check (bucket_id = 'fotos' and (select public.es_equipo()));
create policy fotos_cliente on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and exists (
    select 1 from public.equipos e
    where e.id::text = split_part(name, '/', 1) and e.cliente_id = (select public.mi_cliente())
  ));
