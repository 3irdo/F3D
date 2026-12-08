-- Verificación rápida del schema F3D
USE `F3D`;

-- 1. Tablas creadas (deben aparecer 17 tablas + 2 vistas)
SHOW FULL TABLES;

-- 2. Conteos esperados
SELECT 'roles' AS tabla, COUNT(*) AS filas FROM `roles`
UNION ALL SELECT 'clients', COUNT(*) FROM `clients`
UNION ALL SELECT 'profiles', COUNT(*) FROM `profiles`
UNION ALL SELECT 'plans', COUNT(*) FROM `plans`
UNION ALL SELECT 'subscriptions', COUNT(*) FROM `subscriptions`
UNION ALL SELECT 'product_categories', COUNT(*) FROM `product_categories`
UNION ALL SELECT 'products', COUNT(*) FROM `products`
UNION ALL SELECT 'orders', COUNT(*) FROM `orders`
UNION ALL SELECT 'order_items', COUNT(*) FROM `order_items`
UNION ALL SELECT 'payments', COUNT(*) FROM `payments`
UNION ALL SELECT 'shelf_configurations', COUNT(*) FROM `shelf_configurations`
UNION ALL SELECT 'stl_files', COUNT(*) FROM `stl_files`
UNION ALL SELECT 'stl_downloads', COUNT(*) FROM `stl_downloads`
UNION ALL SELECT 'production_jobs', COUNT(*) FROM `production_jobs`;

-- 3. F3D debe tener client_id NULL
SELECT p.email, r.name AS rol, c.name AS tenant
FROM `profiles` p
JOIN `roles` r ON r.id_role = p.id_role
LEFT JOIN `clients` c ON c.id_client = p.client_id
ORDER BY r.name, p.email;

-- 4. Catálogo 3D
SELECT c.name AS tenant, p.name, p.price, p.stock, p.material
FROM `products` p
JOIN `clients` c ON c.id_client = p.client_id
ORDER BY c.name, p.name;

-- 5. Pedidos demo
SELECT o.order_number, c.name AS tenant, o.status, o.total
FROM `orders` o
JOIN `clients` c ON c.id_client = o.client_id
ORDER BY o.order_number;

-- 6. Configuración STL demo
SELECT sc.name, sc.status, sf.file_name, sf.storage_path
FROM `shelf_configurations` sc
LEFT JOIN `stl_files` sf ON sf.configuration_id = sc.id_configuration;
