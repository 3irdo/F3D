-- Imágenes vectoriales de producto (placeholders de marca)
-- Reemplazar por fotos reales en Storage cuando estén disponibles.

update public.products
set image_url = '/products/estanteria-modular-hexa.svg'
where id_product = '4dbb2b3c-7b92-48bd-81fc-69c003825130';

update public.products
set image_url = '/products/estanteria-flotante-onda.svg'
where id_product = '40fa6c39-a35a-478e-ac0e-3eae21e2a5a8';

update public.products
set image_url = '/products/organizador-grid-escritorio.svg'
where id_product = '8c8e85db-9ef8-4854-8986-6753819f831d';

update public.products
set image_url = '/products/modulo-esquinero-nido.svg'
where id_product = 'f3b223a2-dc22-4799-ba06-30067ca8ee0a';

update public.products
set image_url = '/products/set-soportes-cubo.svg'
where id_product = '4774ff91-1d3f-4cf1-a5ef-47b6f45e4a55';
