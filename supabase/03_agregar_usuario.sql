-- 1) Crea la cuenta en Authentication > Users > Add user (marca "Auto Confirm User").
-- 2) Cambia el correo de abajo y ejecuta para darle acceso al sistema.
insert into public.miembros (user_id)
select id from auth.users where email = 'CAMBIA@ESTE.CORREO'
on conflict do nothing
returning user_id; -- Debe devolver una fila. Si sale vacío, el correo no coincide o ya tenía acceso.
-- Esta cuenta será del equipo interno (ve y edita todo). Para clientes usa 05_agregar_cliente.sql.
