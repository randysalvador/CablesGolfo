-- Ejecuta este archivo completo en Supabase > SQL Editor.

-- Quién puede usar el sistema. Tener cuenta no basta: hay que estar en esta lista.
create table public.miembros (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (nombre <> ''),
  contacto text not null default '',
  telefono text not null default '',
  correo text not null default '',
  direccion text not null default '',
  creado_en timestamptz not null default now()
);

create table public.equipos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete restrict,
  codigo text not null default '',
  ubicacion text not null,
  marca text not null default '',
  intervalo_meses int not null default 6 check (intervalo_meses between 1 and 60),
  fecha_programada date,
  contactado_en date,
  confirmado boolean not null default false,
  observaciones text not null default '',
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
-- El código no se repite dentro de un mismo cliente (los vacíos sí se permiten).
create unique index equipos_codigo on public.equipos (cliente_id, codigo) where codigo <> '';

create table public.mantenimientos (
  id uuid primary key default gen_random_uuid(),
  equipo_id uuid not null references public.equipos (id) on delete restrict,
  fecha date not null,
  responsable text not null default '',
  actividades int[] not null default '{}',
  refacciones text not null default '',
  costo numeric(12, 2) check (costo >= 0),
  recibio text not null default '',
  observaciones text not null default '',
  fotos jsonb not null default '[]',
  creado_en timestamptz not null default now()
);
create index mantenimientos_equipo on public.mantenimientos (equipo_id, fecha desc);

-- Al registrar el servicio más reciente empieza un ciclo nuevo: se limpia el seguimiento.
create function public.reiniciar_ciclo() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (
    select 1 from public.mantenimientos m
    where m.equipo_id = new.equipo_id and m.id <> new.id and m.fecha > new.fecha
  ) then
    update public.equipos
    set fecha_programada = null, contactado_en = null, confirmado = false
    where id = new.equipo_id;
  end if;
  return new;
end $$;
create trigger reiniciar_ciclo after insert on public.mantenimientos
for each row execute function public.reiniciar_ciclo();

-- Permisos: solo los miembros leen y escriben.
create function public.es_miembro() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.miembros where user_id = (select auth.uid()))
$$;
revoke all on function public.es_miembro() from public, anon;
grant execute on function public.es_miembro() to authenticated, service_role;

alter table public.miembros enable row level security;
alter table public.clientes enable row level security;
alter table public.equipos enable row level security;
alter table public.mantenimientos enable row level security;

revoke all on public.miembros, public.clientes, public.equipos, public.mantenimientos from anon, authenticated;
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.clientes, public.equipos, public.mantenimientos to authenticated;
grant select on public.clientes, public.equipos, public.mantenimientos to service_role;

create policy miembros_todo on public.clientes for all to authenticated
  using ((select public.es_miembro())) with check ((select public.es_miembro()));
create policy miembros_todo on public.equipos for all to authenticated
  using ((select public.es_miembro())) with check ((select public.es_miembro()));
create policy miembros_todo on public.mantenimientos for all to authenticated
  using ((select public.es_miembro())) with check ((select public.es_miembro()));

-- Fotografías: espacio privado, solo imágenes JPEG de hasta 5 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg']);

create policy fotos_miembros on storage.objects for all to authenticated
  using (bucket_id = 'fotos' and (select public.es_miembro()))
  with check (bucket_id = 'fotos' and (select public.es_miembro()));
