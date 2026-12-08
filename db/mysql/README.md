# MySQL local — schema F3D

Script: `db/mysql/F3D_schema.sql`

## Qué contiene

- Tenants/tiendas: `clients`
- Roles: `F3D`, `ADMIN`, `CUSTOMER`
- Perfiles locales (sin Supabase Auth)
- Planes B2B y suscripciones
- Categorías y productos de estanterías 3D
- Pedidos, líneas, pagos
- Configurador B2C, archivos STL y descargas
- Documentos, notificaciones, producción y auditoría
- Vistas de compatibilidad `sales` y `sale_details`
- Datos demo basados en la información real de la base Clubest, ya transformados a 3D

## Cómo ejecutarlo

Con MySQL CLI:

```bash
mysql -u <usuario> -p < db/mysql/F3D_schema.sql
```

O abre el archivo en MySQL Workbench, selecciona el schema `F3D` y ejecútalo.

El script es idempotente para una base vacía: usa `CREATE TABLE IF NOT EXISTS` e `INSERT IGNORE`. No elimina tablas existentes.

## Importante: MySQL no es Supabase

La aplicación Astro usa `@supabase/supabase-js` contra Postgres/Supabase. Este schema MySQL es un **espejo local de desarrollo**, no el backend que consume la app.

MySQL no reproduce:

- Supabase Auth (`auth.users`, sesiones, JWT)
- Storage buckets y URLs firmadas
- RLS de Postgres
- Funciones/triggers de Supabase

Si se quiere que la app use MySQL, hay que añadir una capa API (por ejemplo, Astro endpoints o un backend Node) y migrar auth, storage y consultas. Eso es un cambio de arquitectura distinto de este script.

## Credenciales

No se guardan credenciales en el repositorio. Workbench tiene las conexiones `root` y `3ird`; la CLI requiere la contraseña correspondiente.
