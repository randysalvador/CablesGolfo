-- Datos ficticios para pruebas y demostración. Los datos reales del cliente no van en el repositorio.
insert into public.clientes (id, nombre) values ('816d6edd-842f-5693-8760-7cdd0f6d08ce', 'Cliente de ejemplo') on conflict (id) do nothing;
insert into public.equipos (id, cliente_id, codigo, ubicacion, marca, fecha_programada, observaciones) values
  ('a1cbf50f-9c23-5981-a6a2-60dd1e3aa381', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-02', 'Área 1', 'Lennox', null, ''),
  ('712f1e70-aca2-5606-b239-1ce4425c5e0c', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-03', 'Área 2', 'Lennox', null, ''),
  ('de9da72d-1c0b-5cad-b99b-b9c0dc3d9fd6', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-11', 'Área 3', 'Lennox', null, ''),
  ('1686980a-f831-5a1b-a12f-800f7ad984ee', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-12', 'Área 4', 'Lennox', null, ''),
  ('853c31e3-144d-5be7-84c5-7cbaf5e79532', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-13', 'Área 5', 'Lennox', null, ''),
  ('7850cc17-37a9-5bda-9092-01e47986761e', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-17', 'Área 6', 'Lennox', null, ''),
  ('3c75287f-59f0-5fc4-b3b6-5e69d6bdb1ca', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-04', 'Área 7', 'Midea', null, 'Fecha de ejemplo: validar el año.'),
  ('2a189d49-4f03-5637-a295-ffa9c983732f', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-05', 'Área 8', 'York', null, 'Fecha de ejemplo: validar el año.'),
  ('0981dad9-1150-53f1-a5bb-05a8396d42d1', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-07', 'Área 9', 'York', '2026-11-17', ''),
  ('1324ef72-98c2-5b88-a48b-d45ab7fbf9c8', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-08', 'Área 10', 'York', null, ''),
  ('fbd14647-48c2-5b6e-a4ea-0d50df926a36', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-15', 'Área 11', 'Lennox', null, 'Fecha de ejemplo: validar el año.'),
  ('c0ff04a3-798d-5c95-8659-8c38ded87f5c', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-16', 'Área 12', 'Lennox', null, ''),
  ('a8179f80-ef6b-55ba-b9c8-86dbf3025109', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-18', 'Área 13', 'LG', null, ''),
  ('a96ded05-0abd-5ea2-8fdc-d289ca3eff02', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-20', 'Área 14', 'Frikko', null, 'Fecha de ejemplo: validar el año.'),
  ('9e7bb332-b2a9-54b5-831a-a954cd0c0878', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-21', 'Área 15', 'Frikko', null, 'Fecha de ejemplo: validar el año.'),
  ('992349c4-31c7-5faa-b42f-d61f3ffc2283', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-22', 'Área 16', 'Frikko', null, 'Fecha de ejemplo: validar el año.'),
  ('9b6dd7a0-ddb9-5ea7-844f-40f7f08f8d71', '816d6edd-842f-5693-8760-7cdd0f6d08ce', 'EQ-AC-23', 'Área 17', 'Frikko', null, 'Fecha de ejemplo: validar el año.'),
  ('40a60221-a231-5be5-b5a7-cb312e154232', '816d6edd-842f-5693-8760-7cdd0f6d08ce', '', 'Área 18', 'Mabe', null, 'Fecha de ejemplo: validar el año.'),
  ('a67d8a01-e4b5-564f-afcf-d7e5217e30d1', '816d6edd-842f-5693-8760-7cdd0f6d08ce', '', 'Área 19', 'Mabe', null, 'Fecha de ejemplo: validar el año.')
on conflict (id) do nothing;
insert into public.mantenimientos (id, equipo_id, fecha, responsable) values
  ('0f3206f9-fb49-5dd0-8a58-57940589f68f', 'a1cbf50f-9c23-5981-a6a2-60dd1e3aa381', '2026-11-12', 'Técnico'),
  ('20d40d86-3638-51a3-bd3c-329adefbba87', '712f1e70-aca2-5606-b239-1ce4425c5e0c', '2026-11-12', 'Técnico'),
  ('218d5ca2-f95e-517e-abb4-025e104c26d4', 'de9da72d-1c0b-5cad-b99b-b9c0dc3d9fd6', '2026-11-12', 'Técnico'),
  ('247fbd34-7d1c-58e3-815f-e5762125d790', '1686980a-f831-5a1b-a12f-800f7ad984ee', '2026-11-11', 'Técnico'),
  ('25c075f7-f80c-579e-a332-be0e018c3adf', '853c31e3-144d-5be7-84c5-7cbaf5e79532', '2026-11-11', 'Técnico'),
  ('757b27bd-370e-5d7a-8ffa-30a29bbf07af', '7850cc17-37a9-5bda-9092-01e47986761e', '2026-11-11', 'Técnico'),
  ('1770936a-0e28-5834-aab8-062fe684e1a7', 'c0ff04a3-798d-5c95-8659-8c38ded87f5c', '2026-11-18', 'Técnico')
on conflict (id) do nothing;
