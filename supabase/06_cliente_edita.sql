-- Ejecuta este archivo una vez, después de 04_acceso_clientes.sql.
-- Permite que algunas cuentas de cliente EDITEN los equipos, servicios y fotos de su empresa
-- (y sus datos de contacto). Nunca ven ni tocan a otros clientes, ni pueden crear o borrar clientes.
-- Qué cuentas pueden editar se decide con miembros.puede_editar (ver 05_agregar_cliente.sql).

alter table public.miembros add column if not exists puede_editar boolean not null default false;

-- Cliente con permiso de edición: devuelve su cliente; si no, null.
create or replace function public.mi_cliente_editable() returns uuid
language sql stable security definer set search_path = '' as $$
  select cliente_id from public.miembros where user_id = (select auth.uid()) and puede_editar
$$;

create or replace function public.mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select case when cliente_id is null then 'equipo' when puede_editar then 'cliente_edita' else 'cliente' end
  from public.miembros where user_id = (select auth.uid())
$$;

revoke all on function public.mi_cliente_editable() from public, anon;
grant execute on function public.mi_cliente_editable() to authenticated, service_role;

drop policy if exists cliente_edita on public.clientes;
drop policy if exists cliente_edita on public.equipos;
drop policy if exists cliente_edita on public.mantenimientos;
drop policy if exists fotos_cliente_edita on storage.objects;

-- Sus datos de contacto: solo modificar, no crear ni borrar.
create policy cliente_edita on public.clientes for update to authenticated
  using (id = (select public.mi_cliente_editable())) with check (id = (select public.mi_cliente_editable()));
create policy cliente_edita on public.equipos for all to authenticated
  using (cliente_id = (select public.mi_cliente_editable()))
  with check (cliente_id = (select public.mi_cliente_editable()));
create policy cliente_edita on public.mantenimientos for all to authenticated
  using (exists (select 1 from public.equipos e where e.id = equipo_id and e.cliente_id = (select public.mi_cliente_editable())))
  with check (exists (select 1 from public.equipos e where e.id = equipo_id and e.cliente_id = (select public.mi_cliente_editable())));
create policy fotos_cliente_edita on storage.objects for all to authenticated
  using (bucket_id = 'fotos' and exists (
    select 1 from public.equipos e
    where e.id::text = split_part(name, '/', 1) and e.cliente_id = (select public.mi_cliente_editable())))
  with check (bucket_id = 'fotos' and exists (
    select 1 from public.equipos e
    where e.id::text = split_part(name, '/', 1) and e.cliente_id = (select public.mi_cliente_editable())));
