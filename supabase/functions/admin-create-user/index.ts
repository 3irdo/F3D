import { createClient } from 'jsr:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

const ALLOWED_ROLES = ['CUSTOMER', 'MANAGER', 'ADMIN'] as const
type Role = (typeof ALLOWED_ROLES)[number]

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return json({ error: 'Método no permitido' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  if (!supabaseUrl || !serviceKey) {
    return json({ error: 'Configuración incompleta del servidor' }, 500)
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()

  if (!token) {
    return json({ error: 'No autorizado' }, 401)
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: authData, error: authError } = await admin.auth.getUser(token)

  if (authError || !authData?.user) {
    return json({ error: 'Sesión inválida o expirada' }, 401)
  }

  const { data: caller, error: callerError } = await admin
    .from('profiles')
    .select('id, client_id, is_active, roles(name)')
    .eq('id', authData.user.id)
    .maybeSingle()

  if (callerError) {
    return json({ error: 'No se pudo cargar el perfil del usuario' }, 500)
  }

  const callerRole = (caller?.roles as { name?: string } | null)?.name ?? ''

  if (!caller || caller.is_active === false || !callerRole) {
    return json({ error: 'Perfil inactivo o sin rol' }, 403)
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ error: 'JSON inválido' }, 400)
  }

  const email = clean(body.email).toLowerCase()
  const password = typeof body.password === 'string' ? body.password : ''
  const firstName = clean(body.first_name)
  const lastName = clean(body.last_name)
  const phone = clean(body.phone)
  const address = clean(body.address)
  const city = clean(body.city)
  const department = clean(body.department)
  const country = clean(body.country)
  const documentType = clean(body.document_type)
  const documentNumber = clean(body.document_number)
  const requestedRole = clean(body.role).toUpperCase() as Role
  const bodyClientId = clean(body.client_id)

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: 'Email inválido' }, 400)
  }
  if (password.length < 6) {
    return json({ error: 'La contraseña debe tener al menos 6 caracteres' }, 400)
  }
  if (!firstName) {
    return json({ error: 'El nombre es obligatorio' }, 400)
  }
  if (!ALLOWED_ROLES.includes(requestedRole)) {
    return json({ error: 'Rol inválido' }, 400)
  }

  let clientId: string | null = null

  if (callerRole === 'F3D') {
    if (!['CUSTOMER', 'MANAGER', 'ADMIN'].includes(requestedRole)) {
      return json({ error: 'F3D solo puede crear CUSTOMER, MANAGER o ADMIN' }, 403)
    }
    if (!bodyClientId) {
      return json({ error: 'client_id es obligatorio para F3D' }, 400)
    }

    const { data: client } = await admin
      .from('clients')
      .select('id_client')
      .eq('id_client', bodyClientId)
      .eq('is_active', true)
      .maybeSingle()

    if (!client) {
      return json({ error: 'client_id inválido o inactivo' }, 400)
    }
    clientId = client.id_client
  } else if (callerRole === 'ADMIN') {
    if (!['CUSTOMER', 'MANAGER'].includes(requestedRole)) {
      return json({ error: 'ADMIN solo puede crear CUSTOMER o MANAGER' }, 403)
    }
    if (!caller.client_id) {
      return json({ error: 'El administrador no tiene tenant asignado' }, 403)
    }
    clientId = caller.client_id
  } else if (callerRole === 'MANAGER') {
    if (requestedRole !== 'CUSTOMER') {
      return json({ error: 'MANAGER solo puede crear CUSTOMER' }, 403)
    }
    if (!caller.client_id) {
      return json({ error: 'El gestor no tiene tenant asignado' }, 403)
    }
    clientId = caller.client_id
  } else {
    return json({ error: 'No tienes permiso para crear usuarios' }, 403)
  }

  const { data: roleRow, error: roleError } = await admin
    .from('roles')
    .select('id_role')
    .eq('name', requestedRole)
    .maybeSingle()

  if (roleError || !roleRow) {
    return json({ error: 'No se pudo resolver el rol solicitado' }, 500)
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      first_name: firstName,
      last_name: lastName || undefined,
      phone: phone || undefined,
      address: address || undefined,
      city: city || undefined,
      department: department || undefined,
      country: country || undefined,
      document_type: documentType || undefined,
      document_number: documentNumber || undefined,
      client_id: clientId,
    },
  })

  if (createError || !created?.user) {
    const message = (createError?.message ?? '').toLowerCase()
    const isDuplicate =
      createError?.code === 'email_exists' ||
      createError?.code === 'user_already_exists' ||
      createError?.status === 422 ||
      message.includes('already') ||
      message.includes('registered') ||
      message.includes('exists')

    if (isDuplicate) {
      return json({ error: 'Ya existe un usuario con ese email' }, 409)
    }

    return json({ error: createError?.message ?? 'No se pudo crear el usuario' }, 400)
  }

  const userId = created.user.id

  const { data: profileRow, error: profileError } = await admin
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle()

  if (profileError) {
    await admin.auth.admin.deleteUser(userId)
    return json({ error: 'No se pudo verificar el perfil creado' }, 500)
  }

  if (!profileRow) {
    const { error: insertError } = await admin.from('profiles').insert({
      id: userId,
      client_id: clientId,
      id_role: roleRow.id_role,
      first_name: firstName,
      last_name: lastName || null,
      phone: phone || null,
      email,
      is_active: true,
      address: address || null,
      city: city || null,
      department: department || null,
      country: country || 'Colombia',
      document_type: documentType || null,
      document_number: documentNumber || null,
    })

    if (insertError) {
      await admin.auth.admin.deleteUser(userId)
      return json({ error: 'No se pudo crear el perfil del usuario' }, 500)
    }
  }

  const { error: updateError } = await admin
    .from('profiles')
    .update({ id_role: roleRow.id_role, client_id: clientId })
    .eq('id', userId)

  if (updateError) {
    await admin.auth.admin.deleteUser(userId)
    return json({ error: 'No se pudo asignar el rol al usuario' }, 500)
  }

  return json({
    user: {
      id: userId,
      email,
      role: requestedRole,
      client_id: clientId,
    },
  })
})
