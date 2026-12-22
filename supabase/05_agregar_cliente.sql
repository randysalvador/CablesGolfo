-- Da acceso a una persona de un cliente. Solo ve lo de su empresa.
-- 1) Crea la cuenta en Authentication > Users > Add user (marca "Auto Confirm User").
-- 2) Cambia el correo, el nombre del cliente (tal como aparece en la app) y puede_editar:
--      false = solo lectura
--      true  = puede editar equipos, servicios y fotos de su empresa (requiere 06_cliente_edita.sql)
insert into public.miembros (user_id, cliente_id, puede_editar)
select u.id, c.id, false
from auth.users u, public.clientes c
where u.email = 'CORREO@DEL.CLIENTE' and c.nombre = 'NOMBRE DEL CLIENTE'
on conflict (user_id) do update set cliente_id = excluded.cliente_id, puede_editar = excluded.puede_editar
returning user_id, cliente_id, puede_editar; -- Debe devolver una fila. Si sale vacía, revisa el correo o el nombre del cliente.
