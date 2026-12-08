-- Fraktal 3D — datos demo del dashboard (Fase 1)
-- Aplicar con execute_sql (rol postgres). Idempotente: se puede ejecutar varias veces.
-- Depende de: migraciones fraktal3d_core, fraktal3d_rls, fraktal3d_seed.
-- No crea usuarios de auth: los 4 usuarios demo ya existen en auth.users.

-- ============================================================
-- Perfiles de los usuarios demo
-- ============================================================
insert into public.profiles
  (id, client_id, id_role, first_name, last_name, phone, email, is_active)
values
  (
    '11111111-1111-4111-8111-111111111111',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '997329cf-fe17-470f-9121-7bcc26651933',
    'Sofía', 'Ramírez', '+57 300 111 2233', 'admin.fraktal@fraktal3d.co', true
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    'f82da42a-567c-4c1d-a62b-157278502a34',
    'Carlos', 'Gómez', '+57 300 222 3344', 'cliente.fraktal@fraktal3d.co', true
  ),
  (
    '33333333-3333-4333-8333-333333333333',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '997329cf-fe17-470f-9121-7bcc26651933',
    'Valentina', 'Ospina', '+57 300 333 4455', 'admin.nodo@fraktal3d.co', true
  ),
  (
    '44444444-4444-4444-8444-444444444444',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    'f82da42a-567c-4c1d-a62b-157278502a34',
    'Andrés', 'Mejía', '+57 300 444 5566', 'cliente.nodo@fraktal3d.co', true
  )
on conflict (id) do update set
  client_id = excluded.client_id,
  id_role = excluded.id_role,
  first_name = excluded.first_name,
  last_name = excluded.last_name,
  phone = excluded.phone,
  email = excluded.email,
  is_active = excluded.is_active;

-- ============================================================
-- Productos demo de Nodo 3D (categoría Decoración)
-- ============================================================
insert into public.products
  (id_product, client_id, category_id, name, slug, sku, description, price, currency, stock, image_url, material, dimensions, print_time_hours, is_customizable, is_active)
values
  (
    '5a000000-0000-4000-8000-000000000001',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '20000000-0000-4000-8000-000000000005',
    'Jarrón Facetado',
    'jarron-facetado',
    'N3D-JAR-006',
    'Jarrón decorativo de superficies facetadas, impreso en PLA. Disponible en varios colores.',
    89000.00,
    'COP',
    15,
    null,
    'PLA',
    '{"width_cm": 14, "height_cm": 26, "depth_cm": 14}'::jsonb,
    7.50,
    false,
    true
  ),
  (
    '5a000000-0000-4000-8000-000000000002',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '20000000-0000-4000-8000-000000000005',
    'Lámpara Capas',
    'lampara-capas',
    'N3D-LAM-007',
    'Lámpara de mesa con pantalla de capas translúcidas impresa en PETG.',
    129000.00,
    'COP',
    6,
    null,
    'PETG',
    '{"width_cm": 18, "height_cm": 24, "depth_cm": 18}'::jsonb,
    11.00,
    true,
    true
  )
on conflict (id_product) do update set
  client_id = excluded.client_id,
  category_id = excluded.category_id,
  name = excluded.name,
  slug = excluded.slug,
  sku = excluded.sku,
  description = excluded.description,
  price = excluded.price,
  currency = excluded.currency,
  stock = excluded.stock,
  image_url = excluded.image_url,
  material = excluded.material,
  dimensions = excluded.dimensions,
  print_time_hours = excluded.print_time_hours,
  is_customizable = excluded.is_customizable,
  is_active = excluded.is_active;

-- ============================================================
-- Pedidos demo (los triggers calculan subtotal y total)
-- ============================================================
insert into public.orders
  (id_order, client_id, customer_id, order_number, status, subtotal, shipping, total, notes)
values
  (
    '60000000-0000-4000-8000-000000000001',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '22222222-2222-4222-8222-222222222222',
    'F3D-20261208-0001',
    'CONFIRMED', 0, 15000, 0,
    'Entregar en recepción del edificio.'
  ),
  (
    '60000000-0000-4000-8000-000000000002',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '22222222-2222-4222-8222-222222222222',
    'F3D-20261208-0002',
    'DELIVERED', 0, 10000, 0,
    'Pedido entregado y confirmado por el cliente.'
  ),
  (
    '60000000-0000-4000-8000-000000000003',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '44444444-4444-4444-8444-444444444444',
    'F3D-20261208-0003',
    'PENDING', 0, 12000, 0,
    'Pendiente de confirmación de pago.'
  ),
  (
    '60000000-0000-4000-8000-000000000004',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '44444444-4444-4444-8444-444444444444',
    'F3D-20261208-0004',
    'IN_PRODUCTION', 0, 20000, 0,
    'Prioridad alta: evento corporativo.'
  )
on conflict (id_order) do nothing;

insert into public.order_items
  (id_order_item, order_id, product_id, quantity, unit_price, customization)
values
  (
    '61000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000001',
    '40fa6c39-a35a-478e-ac0e-3eae21e2a5a8',
    1, 149000.00, null
  ),
  (
    '61000000-0000-4000-8000-000000000002',
    '60000000-0000-4000-8000-000000000001',
    '8c8e85db-9ef8-4854-8986-6753819f831d',
    2, 65000.00, null
  ),
  (
    '61000000-0000-4000-8000-000000000003',
    '60000000-0000-4000-8000-000000000002',
    '4774ff91-1d3f-4cf1-a5ef-47b6f45e4a55',
    4, 45000.00, null
  ),
  (
    '61000000-0000-4000-8000-000000000004',
    '60000000-0000-4000-8000-000000000003',
    '5a000000-0000-4000-8000-000000000001',
    2, 89000.00, null
  ),
  (
    '61000000-0000-4000-8000-000000000005',
    '60000000-0000-4000-8000-000000000004',
    '5a000000-0000-4000-8000-000000000002',
    1, 129000.00, null
  ),
  (
    '61000000-0000-4000-8000-000000000006',
    '60000000-0000-4000-8000-000000000004',
    '4dbb2b3c-7b92-48bd-81fc-69c003825130',
    1, 189000.00, '{"color": "azul", "levels": 4}'::jsonb
  )
on conflict (id_order_item) do nothing;

-- Garantiza totales correctos también en re-ejecuciones.
update public.orders o
set subtotal = x.subtotal,
    total = x.subtotal + o.shipping,
    updated_at = now()
from (
  select order_id, sum(quantity * unit_price)::numeric(12,2) as subtotal
  from public.order_items
  where order_id in (
    '60000000-0000-4000-8000-000000000001',
    '60000000-0000-4000-8000-000000000002',
    '60000000-0000-4000-8000-000000000003',
    '60000000-0000-4000-8000-000000000004'
  )
  group by order_id
) x
where o.id_order = x.order_id;

-- ============================================================
-- Pagos demo PAID (pedido y suscripción)
-- ============================================================
insert into public.payments
  (id_payment, client_id, user_id, amount, currency, payment_method, status, payment_type, concept, provider, provider_reference)
values
  (
    '70000000-0000-4000-8000-000000000001',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '11111111-1111-4111-8111-111111111111',
    99000.00, 'COP', 'TRANSFER', 'PAID', 'SUBSCRIPTION',
    'Plan Pro — diciembre 2026', 'manual', 'SUB-FRAKTAL-202612'
  ),
  (
    '70000000-0000-4000-8000-000000000002',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '22222222-2222-4222-8222-222222222222',
    294000.00, 'COP', 'CARD', 'PAID', 'ORDER',
    'Pedido F3D-20261208-0001', 'manual', 'ORD-FRAKTAL-0001'
  ),
  (
    '70000000-0000-4000-8000-000000000003',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '33333333-3333-4333-8333-333333333333',
    49000.00, 'COP', 'TRANSFER', 'PAID', 'SUBSCRIPTION',
    'Plan Starter — diciembre 2026', 'manual', 'SUB-NODO-202612'
  ),
  (
    '70000000-0000-4000-8000-000000000004',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '44444444-4444-4444-8444-444444444444',
    190000.00, 'COP', 'CARD', 'PAID', 'ORDER',
    'Pedido F3D-20261208-0003', 'manual', 'ORD-NODO-0003'
  )
on conflict (id_payment) do nothing;

-- ============================================================
-- Documentos demo (2 por tenant, sin archivo)
-- ============================================================
insert into public.documents
  (id_document, client_id, user_id, title, file_name, file_type, size_bytes, file_url, storage_path, document_type, is_public, sort_order)
values
  (
    '80000000-0000-4000-8000-000000000001',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '11111111-1111-4111-8111-111111111111',
    'Factura Plan Pro — diciembre',
    'factura-plan-pro-diciembre.pdf', 'application/pdf', 0, null, null, 'INVOICE', false, 0
  ),
  (
    '80000000-0000-4000-8000-000000000002',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '11111111-1111-4111-8111-111111111111',
    'Contrato de servicio Fraktal Lab',
    'contrato-fraktal-lab.pdf', 'application/pdf', 0, null, null, 'CONTRACT', false, 1
  ),
  (
    '80000000-0000-4000-8000-000000000003',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '33333333-3333-4333-8333-333333333333',
    'Factura Plan Starter — diciembre',
    'factura-plan-starter-diciembre.pdf', 'application/pdf', 0, null, null, 'INVOICE', false, 0
  ),
  (
    '80000000-0000-4000-8000-000000000004',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '33333333-3333-4333-8333-333333333333',
    'Especificación Lámpara Capas',
    'especificacion-lampara-capas.pdf', 'application/pdf', 0, null, null, 'SPEC', false, 1
  )
on conflict (id_document) do nothing;

-- ============================================================
-- Notificaciones demo (admins, clientes y F3D)
-- ============================================================
insert into public.notifications
  (id_notification, client_id, user_id, title, message, type, audience, is_read, link)
values
  (
    '90000000-0000-4000-8000-000000000001',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '11111111-1111-4111-8111-111111111111',
    'Nuevo pedido recibido',
    'Carlos Gómez realizó el pedido F3D-20261208-0001 por $294.000.',
    'info', 'TENANT_ADMIN', false, '/orders'
  ),
  (
    '90000000-0000-4000-8000-000000000002',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '22222222-2222-4222-8222-222222222222',
    'Pedido confirmado',
    'Tu pedido F3D-20261208-0001 fue confirmado y entrará en producción.',
    'success', 'USER', false, '/orders'
  ),
  (
    '90000000-0000-4000-8000-000000000003',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '33333333-3333-4333-8333-333333333333',
    'Pedido en producción',
    'El pedido F3D-20261208-0004 de Andrés Mejía está en producción.',
    'info', 'TENANT_ADMIN', false, '/orders'
  ),
  (
    '90000000-0000-4000-8000-000000000004',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '44444444-4444-4444-8444-444444444444',
    'Bienvenido a Nodo 3D',
    'Tu cuenta está lista. Explora el catálogo y revisa tus pedidos.',
    'success', 'USER', true, '/store'
  ),
  (
    '90000000-0000-4000-8000-000000000005',
    null,
    (select p.id from public.profiles p where p.email = 'f3d@gmail.com' limit 1),
    'Resumen de plataforma',
    'Hay 2 tenants activos, 4 pedidos demo y 4 pagos registrados en F3DB.',
    'info', 'F3D', false, '/dashboard'
  )
on conflict (id_notification) do nothing;
