-- Fraktal 3D — datos base
-- Depende de: 202612080001_fraktal3d_core.sql y 202612080002_fraktal3d_rls.sql
-- No crea usuarios de auth: los usuarios se registran desde la app.

insert into public.roles (id_role, name) values
  ('00000000-0000-4000-8000-000000000001', 'F3D'),
  ('997329cf-fe17-470f-9121-7bcc26651933', 'ADMIN'),
  ('f82da42a-567c-4c1d-a62b-157278502a34', 'CUSTOMER')
on conflict (id_role) do update set name = excluded.name;

insert into public.clients
  (id_client, name, slug, legal_name, description, primary_color, secondary_color, city, country, contact_email, is_active, allow_configurator)
values
  (
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    'Fraktal Lab',
    'fraktal-lab',
    'Fraktal Lab S.A.S.',
    'Estudio de impresión 3D especializado en mobiliario modular y estanterías personalizadas.',
    '#2880D8',
    '#F8D808',
    'Medellín',
    'Colombia',
    'hola@fraktallab.co',
    true,
    true
  ),
  (
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    'Nodo 3D',
    'nodo-3d',
    'Nodo 3D S.A.S.',
    'Taller de impresión 3D enfocado en organizadores, decoración y piezas a medida.',
    '#1F6FB2',
    '#F8D808',
    'Medellín',
    'Colombia',
    'hola@nodo3d.co',
    true,
    true
  )
on conflict (id_client) do update set
  name = excluded.name,
  slug = excluded.slug,
  legal_name = excluded.legal_name,
  description = excluded.description,
  primary_color = excluded.primary_color,
  secondary_color = excluded.secondary_color,
  city = excluded.city,
  country = excluded.country,
  contact_email = excluded.contact_email,
  is_active = excluded.is_active,
  allow_configurator = excluded.allow_configurator;

insert into public.plans
  (id_plan, code, name, description, price_monthly, currency, max_products, max_monthly_orders, features, is_active)
values
  (
    '10000000-0000-4000-8000-000000000001',
    'STARTER',
    'Starter',
    'Tienda básica para validar el catálogo 3D.',
    49000.00,
    'COP',
    20,
    50,
    '{"configurator": false, "support": "email"}'::jsonb,
    true
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'PRO',
    'Pro',
    'Tienda completa con configurador y pedidos.',
    99000.00,
    'COP',
    100,
    500,
    '{"configurator": true, "support": "priority"}'::jsonb,
    true
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'ENTERPRISE',
    'Enterprise',
    'Catálogo y operación a escala.',
    249000.00,
    'COP',
    null,
    null,
    '{"configurator": true, "support": "dedicated", "multi_user": true}'::jsonb,
    true
  )
on conflict (id_plan) do update set
  code = excluded.code,
  name = excluded.name,
  description = excluded.description,
  price_monthly = excluded.price_monthly,
  currency = excluded.currency,
  max_products = excluded.max_products,
  max_monthly_orders = excluded.max_monthly_orders,
  features = excluded.features,
  is_active = excluded.is_active;

insert into public.subscriptions
  (id_subscription, client_id, plan_id, status, starts_at, current_period_end)
values
  (
    '11000000-0000-4000-8000-000000000001',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '10000000-0000-4000-8000-000000000002',
    'ACTIVE',
    '2026-12-01',
    '2027-01-01'
  ),
  (
    '11000000-0000-4000-8000-000000000002',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '10000000-0000-4000-8000-000000000001',
    'TRIAL',
    '2026-12-01',
    '2026-12-15'
  )
on conflict (id_subscription) do update set
  client_id = excluded.client_id,
  plan_id = excluded.plan_id,
  status = excluded.status,
  starts_at = excluded.starts_at,
  current_period_end = excluded.current_period_end;

insert into public.product_categories
  (id_category, client_id, name, slug, description, sort_order, is_active)
values
  ('20000000-0000-4000-8000-000000000001', '61018d17-beb6-42ef-9665-e9a6269639b0', 'Estanterías', 'estanterias', 'Estanterías modulares impresas en 3D.', 1, true),
  ('20000000-0000-4000-8000-000000000002', '61018d17-beb6-42ef-9665-e9a6269639b0', 'Organizadores', 'organizadores', 'Organizadores y piezas de escritorio.', 2, true),
  ('20000000-0000-4000-8000-000000000003', '61018d17-beb6-42ef-9665-e9a6269639b0', 'Accesorios', 'accesorios', 'Soportes y accesorios modulares.', 3, true),
  ('20000000-0000-4000-8000-000000000004', '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846', 'Estanterías', 'estanterias', 'Línea de estanterías de Nodo 3D.', 1, true),
  ('20000000-0000-4000-8000-000000000005', '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846', 'Decoración', 'decoracion', 'Piezas decorativas impresas en 3D.', 2, true)
on conflict (id_category) do update set
  client_id = excluded.client_id,
  name = excluded.name,
  slug = excluded.slug,
  description = excluded.description,
  sort_order = excluded.sort_order,
  is_active = excluded.is_active;

insert into public.products
  (id_product, client_id, category_id, name, slug, sku, description, price, currency, stock, material, dimensions, print_time_hours, is_customizable, is_active)
values
  (
    '4dbb2b3c-7b92-48bd-81fc-69c003825130',
    '6b5a8c33-fa0e-4aeb-b1e8-c99b789de846',
    '20000000-0000-4000-8000-000000000004',
    'Estantería Modular Hexa',
    'estanteria-modular-hexa',
    'N3D-HEX-001',
    'Estantería hexagonal de módulos apilables, impresa en PETG. Diseñada para colecciones y espacios pequeños.',
    189000.00,
    'COP',
    12,
    'PETG',
    '{"width_cm": 40, "height_cm": 40, "depth_cm": 30}'::jsonb,
    18.00,
    true,
    true
  ),
  (
    '40fa6c39-a35a-478e-ac0e-3eae21e2a5a8',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '20000000-0000-4000-8000-000000000001',
    'Estantería Flotante Onda',
    'estanteria-flotante-onda',
    'FL-OND-002',
    'Estantería flotante de líneas orgánicas, impresa en PLA+ y lista para montaje.',
    149000.00,
    'COP',
    8,
    'PLA+',
    '{"width_cm": 80, "height_cm": 25, "depth_cm": 18}'::jsonb,
    14.00,
    true,
    true
  ),
  (
    '8c8e85db-9ef8-4854-8986-6753819f831d',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '20000000-0000-4000-8000-000000000002',
    'Organizador Grid de Escritorio',
    'organizador-grid-escritorio',
    'FL-GRD-003',
    'Organizador modular para escritorio con divisiones configurables.',
    65000.00,
    'COP',
    25,
    'PLA',
    '{"width_cm": 30, "height_cm": 15, "depth_cm": 12}'::jsonb,
    6.00,
    true,
    true
  ),
  (
    'f3b223a2-dc22-4799-ba06-30067ca8ee0a',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '20000000-0000-4000-8000-000000000001',
    'Módulo Esquinero Nido',
    'modulo-esquinero-nido',
    'FL-NID-004',
    'Módulo esquinero apilable para completar estanterías modulares.',
    95000.00,
    'COP',
    10,
    'PETG',
    '{"width_cm": 35, "height_cm": 35, "depth_cm": 35}'::jsonb,
    12.00,
    true,
    true
  ),
  (
    '4774ff91-1d3f-4cf1-a5ef-47b6f45e4a55',
    '61018d17-beb6-42ef-9665-e9a6269639b0',
    '20000000-0000-4000-8000-000000000003',
    'Set de Soportes Cubo',
    'set-soportes-cubo',
    'FL-CUB-005',
    'Set de cuatro soportes modulares para estanterías y organizadores.',
    45000.00,
    'COP',
    30,
    'PLA',
    '{"width_cm": 12, "height_cm": 12, "depth_cm": 12}'::jsonb,
    4.00,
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
  material = excluded.material,
  dimensions = excluded.dimensions,
  print_time_hours = excluded.print_time_hours,
  is_customizable = excluded.is_customizable,
  is_active = excluded.is_active;
