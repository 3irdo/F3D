-- Fraktal 3D — checkout atómico
-- Crea el pedido, valida stock/precios contra el catálogo real del tenant,
-- descuenta stock y notifica a los ADMIN en una sola transacción.
-- Los precios enviados por el cliente se ignoran: se usa products.price.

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
  v_client_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_total numeric(12,2);
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_price numeric(12,2);
  v_stock integer;
  v_is_active boolean;
  v_product_client uuid;
  v_rows integer;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión para crear un pedido';
  end if;

  if p_items is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 then
    raise exception 'El pedido debe incluir al menos un producto';
  end if;

  select p.client_id
  into v_client_id
  from public.profiles p
  where p.id = v_uid
    and coalesce(p.is_active, true);

  if not found or v_client_id is null then
    raise exception 'El usuario no tiene un tenant asignado o está inactivo';
  end if;

  insert into public.orders
    (client_id, customer_id, status, subtotal, shipping, total, notes)
  values
    (v_client_id, v_uid, 'PENDING', 0, 0, 0, p_notes)
  returning id_order, order_number into v_order_id, v_order_number;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object'
       or not (v_item ? 'product_id')
       or not (v_item ? 'quantity') then
      raise exception 'Cada ítem debe incluir product_id y quantity';
    end if;

    v_product_id := (v_item->>'product_id')::uuid;
    v_quantity := (v_item->>'quantity')::integer;

    if v_quantity is null or v_quantity <= 0 then
      raise exception 'La cantidad debe ser mayor a cero';
    end if;

    select p.price, p.stock, p.is_active, p.client_id
    into v_price, v_stock, v_is_active, v_product_client
    from public.products p
    where p.id_product = v_product_id
    for update;

    if not found then
      raise exception 'Producto no encontrado: %', v_product_id;
    end if;

    if v_product_client is distinct from v_client_id then
      raise exception 'El producto % no pertenece a tu tienda', v_product_id;
    end if;

    if not coalesce(v_is_active, true) then
      raise exception 'El producto % no está activo', v_product_id;
    end if;

    if v_stock < v_quantity then
      raise exception 'Stock insuficiente para el producto %', v_product_id;
    end if;

    update public.products
    set stock = stock - v_quantity,
        updated_at = now()
    where id_product = v_product_id
      and client_id = v_client_id
      and coalesce(is_active, true)
      and stock >= v_quantity;

    get diagnostics v_rows = row_count;
    if v_rows = 0 then
      raise exception 'No se pudo descontar stock para el producto %', v_product_id;
    end if;

    insert into public.order_items
      (order_id, product_id, quantity, unit_price, customization)
    values (
      v_order_id,
      v_product_id,
      v_quantity,
      v_price,
      case
        when v_item ? 'customization'
             and jsonb_typeof(v_item->'customization') <> 'null'
          then v_item->'customization'
        else null
      end
    );
  end loop;

  select o.total
  into v_total
  from public.orders o
  where o.id_order = v_order_id;

  insert into public.notifications
    (client_id, user_id, title, message, type, audience, link)
  select
    v_client_id,
    p.id,
    'Nuevo pedido recibido',
    'Se recibió el pedido ' || v_order_number || '.',
    'info',
    'TENANT_ADMIN',
    '/orders'
  from public.profiles p
  join public.roles r on r.id_role = p.id_role
  where p.client_id = v_client_id
    and coalesce(p.is_active, true)
    and r.name = 'ADMIN';

  return jsonb_build_object(
    'id_order', v_order_id,
    'order_number', v_order_number,
    'total', v_total
  );
end;
$$;

revoke all on function public.place_order(jsonb, text) from public;
revoke all on function public.place_order(jsonb, text) from anon;
grant execute on function public.place_order(jsonb, text) to authenticated;
