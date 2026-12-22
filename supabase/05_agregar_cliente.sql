-- Da acceso de SOLO LECTURA a una persona de un cliente.
-- 1) Crea la cuenta en Authentication > Users > Add user (marca "Auto Confirm User").
-- 2) Cambia el correo y el nombre del cliente (tal como aparece en la app) y ejecuta.
insert into public.miembros (user_id, cliente_id)
select u.id, c.id
from auth.users u, public.clientes c
where u.email = 'CORREO@DEL.CLIENTE' and c.nombre = 'NOMBRE DEL CLIENTE'
on conflict (user_id) do update set cliente_id = excluded.cliente_id
returning user_id, cliente_id; -- Debe devolver una fila. Si sale vacía, revisa el correo o el nombre del cliente.
