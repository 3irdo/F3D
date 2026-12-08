-- Fraktal 3D — modelo de cliente y seguimiento de pedidos
-- El CUSTOMER puede comprar en cualquier tenant. client_id en profiles es
-- solo la tienda de origen y ya no limita el checkout.

-- ============================================================
-- a) Perfil básico del cliente
-- ============================================================
alter table public.profiles add column if not exists address text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists department text;
alter table public.profiles add column if not exists country text default 'Colombia';
alter table public.profiles add column if not exists document_type text;
alter table public.profiles add column if not exists document_number text;

-- ============================================================
-- b) handle_new_user: datos de perfil desde el metadata
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_client_id uuid;
  v_full_name text;
  v_first_name text;
  v_last_name text;
  v_phone text;
  v_address text;
  v_city text;
  v_department text;
  v_country text;
  v_document_type text;
  v_document_number text;
  v_customer_role uuid;
begin
  begin
    v_client_id := nullif(trim(v_meta->>'client_id'), '')::uuid;
  exception when others then
    v_client_id := null;
  end;

  if v_client_id is not null then
    if not exists (
      select 1 from public.clients c
      where c.id_client = v_client_id and c.is_active
    ) then
      v_client_id := null;
    end if;
  end if;

  v_full_name := nullif(trim(coalesce(v_meta->>'full_name', '')), '');
  v_first_name := nullif(trim(coalesce(v_meta->>'first_name', '')), '');
  v_last_name := nullif(trim(coalesce(v_meta->>'last_name', '')), '');
  v_phone := nullif(trim(coalesce(v_meta->>'phone', '')), '');
  v_address := nullif(trim(coalesce(v_meta->>'address', '')), '');
  v_city := nullif(trim(coalesce(v_meta->>'city', '')), '');
  v_department := nullif(trim(coalesce(v_meta->>'department', '')), '');
  v_country := coalesce(nullif(trim(coalesce(v_meta->>'country', '')), ''), 'Colombia');
  v_document_type := nullif(trim(coalesce(v_meta->>'document_type', '')), '');
  v_document_number := nullif(trim(coalesce(v_meta->>'document_number', '')), '');

  if v_first_name is null and v_full_name is not null then
    v_first_name := split_part(v_full_name, ' ', 1);
    if v_last_name is null then
      v_last_name := nullif(trim(substr(v_full_name, length(split_part(v_full_name, ' ', 1)) + 1)), '');
    end if;
  end if;

  v_first_name := coalesce(v_first_name, 'Usuario');

  select r.id_role into v_customer_role
  from public.roles r
  where r.name = 'CUSTOMER';

  if v_customer_role is null then
    raise exception 'El rol CUSTOMER no existe';
  end if;

  insert into public.profiles
    (id, client_id, id_role, first_name, last_name, phone, email, is_active,
     address, city, department, country, document_type, document_number)
  values
    (new.id, v_client_id, v_customer_role, v_first_name, v_last_name, v_phone, new.email, true,
     v_address, v_city, v_department, v_country, v_document_type, v_document_number)
  on conflict (id) do nothing;

  if v_client_id is not null then
    insert into public.notifications
      (client_id, user_id, title, message, type, audience, link)
    select
      v_client_id,
      p.id,
      'Nuevo usuario registrado',
      'Se registró ' || v_first_name || coalesce(' ' || v_last_name, '') || ' en la plataforma.',
      'info',
      'TENANT_ADMIN',
      '/admin'
    from public.profiles p
    join public.roles r on r.id_role = p.id_role
    where p.client_id = v_client_id
      and coalesce(p.is_active, true)
      and r.name = 'ADMIN';
  end if;

  return new;
end;
$$;

-- ============================================================
-- c) place_order: compra autenticada multi-tenant
-- ============================================================
create or replace function public.place_order(
  p_items jsonb,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
  v_item jsonb;
  v_line_quantity integer;
  v_product record;
  v_price numeric(12,2);
  v_stock integer;
  v_is_active boolean;
  v_product_client uuid;
  v_order_id uuid;
  v_client_ids uuid[] := '{}';
  v_order_ids uuid[] := '{}';
  v_index integer;
  v_order_number text;
  v_total numeric(12,2);
  v_client_name text;
  v_result jsonb := '[]'::jsonb;
  v_rows integer;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para crear un pedido';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = v_uid and coalesce(p.is_active, true)
  ) then
    raise exception 'El usuario no existe o está inactivo';
  end if;

  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido debe incluir al menos un producto';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception 'El pedido no puede superar 50 líneas';
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object'
       or not (v_item ? 'product_id')
       or not (v_item ? 'quantity') then
      raise exception 'Cada ítem debe incluir product_id y quantity';
    end if;

    if (v_item->>'quantity') !~ '^[0-9]+$' then
      raise exception 'Cantidad inválida';
    end if;

    v_line_quantity := (v_item->>'quantity')::integer;
    if v_line_quantity < 1 or v_line_quantity > 100 then
      raise exception 'La cantidad por producto debe estar entre 1 y 100';
    end if;
  end loop;

  for v_product in
    select
      (value->>'product_id')::uuid as product_id,
      sum((value->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items)
    group by 1
    order by 1
  loop
    select p.price, p.stock, p.is_active, p.client_id
    into v_price, v_stock, v_is_active, v_product_client
    from public.products p
    where p.id_product = v_product.product_id
    for update;

    if not found then
      raise exception 'Producto no encontrado: %', v_product.product_id;
    end if;

    if not coalesce(v_is_active, false) then
      raise exception 'El producto % no está activo', v_product.product_id;
    end if;

    if not exists (
      select 1 from public.clients c
      where c.id_client = v_product_client and c.is_active
    ) then
      raise exception 'La tienda del producto % no está activa', v_product.product_id;
    end if;

    if v_stock < v_product.quantity then
      raise exception 'Stock insuficiente para el producto %', v_product.product_id;
    end if;

    v_index := array_position(v_client_ids, v_product_client);

    if v_index is null then
      insert into public.orders
        (client_id, customer_id, guest_name, guest_email, guest_phone, guest_address,
         status, subtotal, shipping, total, notes)
      values
        (v_product_client, v_uid, null, null, null, null,
         'PENDING', 0, 0, 0, p_notes)
      returning id_order into v_order_id;

      v_client_ids := array_append(v_client_ids, v_product_client);
      v_order_ids := array_append(v_order_ids, v_order_id);
      v_index := array_length(v_order_ids, 1);
    else
      v_order_id := v_order_ids[v_index];
    end if;

    update public.products
    set stock = stock - v_product.quantity,
        updated_at = now()
    where id_product = v_product.product_id
      and client_id = v_product_client
      and coalesce(is_active, true)
      and stock >= v_product.quantity;

    get diagnostics v_rows = row_count;
    if v_rows = 0 then
      raise exception 'No se pudo descontar stock para el producto %', v_product.product_id;
    end if;

    insert into public.order_items
      (order_id, product_id, quantity, unit_price, customization)
    values
      (v_order_id, v_product.product_id, v_product.quantity, v_price, null);
  end loop;

  for v_index in 1..array_length(v_order_ids, 1)
  loop
    v_order_id := v_order_ids[v_index];

    select o.order_number, o.total, c.name
    into v_order_number, v_total, v_client_name
    from public.orders o
    join public.clients c on c.id_client = o.client_id
    where o.id_order = v_order_id;

    insert into public.notifications
      (client_id, user_id, title, message, type, audience, link)
    select
      v_client_ids[v_index],
      p.id,
      'Nuevo pedido recibido',
      'Se recibió el pedido ' || v_order_number || '.',
      'info',
      'TENANT_ADMIN',
      '/orders'
    from public.profiles p
    join public.roles r on r.id_role = p.id_role
    where p.client_id = v_client_ids[v_index]
      and coalesce(p.is_active, true)
      and r.name in ('ADMIN', 'MANAGER');

    v_result := v_result || jsonb_build_array(
      jsonb_build_object(
        'id_order', v_order_id,
        'order_number', v_order_number,
        'total', v_total,
        'client_id', v_client_ids[v_index],
        'client_name', v_client_name
      )
    );
  end loop;

  return v_result;
end;
$$;

revoke all on function public.place_order(jsonb, text) from public;
revoke all on function public.place_order(jsonb, text) from anon;
grant execute on function public.place_order(jsonb, text) to authenticated;

-- ============================================================
-- d) Seguimiento público de pedidos
-- ============================================================
create or replace function public.track_order(
  p_order_number text,
  p_email text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_number text := btrim(coalesce(p_order_number, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_order_id uuid;
  v_status public.order_status;
  v_created_at timestamptz;
  v_total numeric(12,2);
  v_client_name text;
  v_items jsonb;
begin
  if v_order_number = '' or v_email = '' then
    raise exception 'Número de pedido y email son obligatorios';
  end if;

  select o.id_order, o.status, o.created_at, o.total, c.name
  into v_order_id, v_status, v_created_at, v_total, v_client_name
  from public.orders o
  join public.clients c on c.id_client = o.client_id
  where o.order_number = v_order_number
    and (
      lower(coalesce(o.guest_email, '')) = v_email
      or exists (
        select 1
        from public.profiles p
        where p.id = o.customer_id
          and lower(coalesce(p.email, '')) = v_email
      )
    );

  if not found then
    raise exception 'No encontramos un pedido con esos datos';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'name', pr.name,
        'quantity', oi.quantity,
        'unit_price', oi.unit_price,
        'subtotal', oi.subtotal
      )
      order by oi.created_at, oi.id_order_item
    ),
    '[]'::jsonb
  )
  into v_items
  from public.order_items oi
  join public.products pr on pr.id_product = oi.product_id
  where oi.order_id = v_order_id;

  return jsonb_build_object(
    'order_number', v_order_number,
    'status', v_status,
    'created_at', v_created_at,
    'total', v_total,
    'client_name', v_client_name,
    'items', v_items
  );
end;
$$;

revoke all on function public.track_order(text, text) from public;
grant execute on function public.track_order(text, text) to anon, authenticated;

-- ============================================================
-- e) Índice de seguimiento por cliente
-- ============================================================
create index if not exists idx_orders_customer_created
  on public.orders(customer_id, created_at desc);
