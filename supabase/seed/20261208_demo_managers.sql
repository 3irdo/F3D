-- Fraktal 3D — gestores demo (rol MANAGER)
-- Idempotente. Password demo: Fraktal3D-2026
-- Aplicar con execute_sql (rol postgres).

-- ============================================================
-- Usuarios de auth
-- ============================================================
insert into auth.users
  (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
   confirmation_token, recovery_token, email_change_token_new, email_change,
   email_change_token_current, phone_change, phone_change_token, reauthentication_token,
   raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  (
    '55555555-5555-4555-8555-555555555555',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'gestor.fraktal@fraktal3d.co',
    extensions.crypt('Fraktal3D-2026', extensions.gen_salt('bf', 6)),
    now(),
    '', '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"first_name":"Gestor","last_name":"Fraktal","phone":"+57 300 555 6677","client_id":"61018d17-beb6-42ef-9665-e9a6269639b0","full_name":"Gestor Fraktal"}'::jsonb,
    now(),
    now()
  ),
  (
    '66666666-6666-4666-8666-666666666666',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'gestor.nodo@fraktal3d.co',
    extensions.crypt('Fraktal3D-2026', extensions.gen_salt('bf', 6)),
    now(),
    '', '', '', '', '', '', '', '',
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"first_name":"Gestor","last_name":"Nodo","phone":"+57 300 666 7788","client_id":"6b5a8c33-fa0e-4aeb-b1e8-c99b789de846","full_name":"Gestor Nodo"}'::jsonb,
    now(),
    now()
  )
on conflict (id) do update set
  email = excluded.email,
  encrypted_password = excluded.encrypted_password,
  email_confirmed_at = coalesce(auth.users.email_confirmed_at, excluded.email_confirmed_at),
  confirmation_token = '',
  recovery_token = '',
  email_change_token_new = '',
  email_change = '',
  email_change_token_current = '',
  phone_change = '',
  phone_change_token = '',
  reauthentication_token = '',
  raw_app_meta_data = excluded.raw_app_meta_data,
  raw_user_meta_data = excluded.raw_user_meta_data,
  updated_at = now();

-- ============================================================
-- Identidades email
-- ============================================================
insert into auth.identities
  (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
values
  (
    '55555555-5555-4555-8555-555555555555',
    '55555555-5555-4555-8555-555555555555',
    '{"sub":"55555555-5555-4555-8555-555555555555","email":"gestor.fraktal@fraktal3d.co","email_verified":true}'::jsonb,
    'email',
    '55555555-5555-4555-8555-555555555555',
    now(), now(), now()
  ),
  (
    '66666666-6666-4666-8666-666666666666',
    '66666666-6666-4666-8666-666666666666',
    '{"sub":"66666666-6666-4666-8666-666666666666","email":"gestor.nodo@fraktal3d.co","email_verified":true}'::jsonb,
    'email',
    '66666666-6666-4666-8666-666666666666',
    now(), now(), now()
  )
on conflict (id) do update set
  identity_data = excluded.identity_data,
  updated_at = now();

-- ============================================================
-- Perfiles MANAGER
-- ============================================================
insert into public.profiles
  (id, client_id, id_role, first_name, last_name, phone, email, is_active)
values
  (
    '55555555-5555-4555-8555-555555555555',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    (select id_role from public.roles where name = 'MANAGER'),
    'Gestor', 'Fraktal', '+57 300 555 6677', 'gestor.fraktal@fraktal3d.co', true
  ),
  (
    '66666666-6666-4666-8666-666666666666',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    (select id_role from public.roles where name = 'MANAGER'),
    'Gestor', 'Nodo', '+57 300 666 7788', 'gestor.nodo@fraktal3d.co', true
  )
on conflict (id) do update set
  client_id = excluded.client_id,
  id_role = excluded.id_role,
  first_name = excluded.first_name,
  last_name = excluded.last_name,
  phone = excluded.phone,
  email = excluded.email,
  is_active = excluded.is_active;

-- Evita duplicar el aviso genérico que genera handle_new_user al crear estos auth users.
delete from public.notifications
where title = 'Nuevo usuario registrado'
  and message in (
    'Se registró Gestor Fraktal en la plataforma.',
    'Se registró Gestor Nodo en la plataforma.'
  );

-- ============================================================
-- Notificación de bienvenida
-- ============================================================
insert into public.notifications
  (id_notification, client_id, user_id, title, message, type, audience, is_read, link)
values
  (
    '91000000-0000-4000-8000-000000000001',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '55555555-5555-4555-8555-555555555555',
    'Bienvenido a Fraktal 3D',
    'Tu cuenta de gestor está lista. Ya puedes administrar el catálogo, pedidos y documentos de tu tienda.',
    'success', 'USER', false, '/dashboard'
  ),
  (
    '91000000-0000-4000-8000-000000000002',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '66666666-6666-4666-8666-666666666666',
    'Bienvenido a Nodo 3D',
    'Tu cuenta de gestor está lista. Ya puedes administrar el catálogo, pedidos y documentos de tu tienda.',
    'success', 'USER', false, '/dashboard'
  )
on conflict (id_notification) do nothing;
