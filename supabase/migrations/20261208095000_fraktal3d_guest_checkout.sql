-- Fraktal 3D — compra como invitado (sin registro)
-- Crea una orden por tenant a partir de un carrito multi-tenant.
-- El invitado nunca obtiene sesión: la RPC es SECURITY DEFINER.

-- ============================================================
-- a) orders: cliente opcional + datos del invitado
-- ============================================================
alter table public.orders alter column customer_id drop not null;

alter table public.orders add column if not exists guest_name text;
alter table public.orders add column if not exists guest_email text;
alter table public.orders add column if not exists guest_phone text;
alter table public.orders add column if not exists guest_address text;

alter table public.orders drop constraint if exists orders_customer_or_guest;
alter table public.orders
  add constraint orders_customer_or_guest
  check (customer_id is not null or guest_email is not null);

create index if not exists idx_orders_guest_email_created
  on public.orders(guest_email, created_at desc);

-- ============================================================
-- b) RPC de checkout invitado
-- ============================================================
create or replace function public.place_order_guest(
  p_items jsonb,
  p_guest jsonb,
  p_notes text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_guest jsonb := coalesce(p_guest, '{}'::jsonb);
  v_name text;
  v_email text;
  v_phone text;
  v_address text;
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
  -- ---------- Validación del invitado ----------
  if jsonb_typeof(v_guest) <> 'object' then
    raise exception 'Datos del invitado inválidos';
  end if;

  v_name := btrim(coalesce(v_guest->>'name', ''));
  if char_length(v_name) < 2 or char_length(v_name) > 120 then
    raise exception 'El nombre debe tener entre 2 y 120 caracteres';
  end if;

  v_email := lower(btrim(coalesce(v_guest->>'email', '')));
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Email inválido';
  end if;

  v_phone := nullif(btrim(coalesce(v_guest->>'phone', '')), '');
  if v_phone is not null and char_length(v_phone) > 30 then
    raise exception 'El teléfono no puede superar 30 caracteres';
  end if;

  v_address := nullif(btrim(coalesce(v_guest->>'address', '')), '');
  if v_address is not null and char_length(v_address) > 240 then
    raise exception 'La dirección no puede superar 240 caracteres';
  end if;

  -- ---------- Validación del carrito ----------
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

  -- ---------- Mitigación de abuso ----------
  if (
    select count(*)
    from public.orders o
    where o.guest_email = v_email
      and o.created_at >= now() - interval '1 hour'
  ) >= 5 then
    raise exception 'Demasiados pedidos para este correo. Intenta más tarde.';
  end if;

  -- ---------- Productos agrupados (una orden por tenant) ----------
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

    if v_stock < v_product.quantity then
      raise exception 'Stock insuficiente para el producto %', v_product.product_id;
    end if;

    v_index := array_position(v_client_ids, v_product_client);

    if v_index is null then
      insert into public.orders
        (client_id, customer_id, guest_name, guest_email, guest_phone, guest_address,
         status, subtotal, shipping, total, notes)
      values
        (v_product_client, null, v_name, v_email, v_phone, v_address,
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

  -- ---------- Notificaciones y resultado ----------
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
      o.client_id,
      p.id,
      'Nuevo pedido invitado',
      'Pedido invitado ' || o.order_number || ' de ' || v_name || '.',
      'info',
      'TENANT_ADMIN',
      '/orders'
    from public.profiles p
    join public.roles r on r.id_role = p.id_role
    cross join public.orders o
    where o.id_order = v_order_id
      and p.client_id = o.client_id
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

revoke all on function public.place_order_guest(jsonb, jsonb, text) from public;
grant execute on function public.place_order_guest(jsonb, jsonb, text) to anon, authenticated;
