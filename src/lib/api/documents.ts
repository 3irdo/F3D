// src/lib/api/documents.ts
// Documents live in the private `documents` bucket; reads return signed URLs.
// `clientId = null` means platform scope (F3D): no tenant filter.

import { supabase } from '../supabase'

export type DocumentType = 'INVOICE' | 'CONTRACT' | 'SPEC' | 'OTHER'

export interface DocumentUpload {
  file_name: string
  file_type: string
  size_bytes: number
  storage_path: string
}

export interface DocumentRecordInput {
  title: string
  file_name: string
  file_type: string
  size_bytes: number
  file_url?: string | null
  storage_path?: string | null
  sort_order?: number
  document_type?: DocumentType
  is_public?: boolean
}

export interface DocumentUpdates {
  title?: string
  sort_order?: number
  document_type?: DocumentType
  is_public?: boolean
}

const SIGNED_URL_TTL = 3600

function scopeByClient<T>(query: T, clientId?: string | null): T {
  if (clientId) {
    return (query as any).eq('client_id', clientId) as T
  }
  return query
}

function scopeByUser<T>(query: T, userId?: string | null): T {
  if (userId) {
    return (query as any).eq('user_id', userId) as T
  }
  return query
}

async function signDocuments<T extends { storage_path?: string | null; file_url?: string | null }>(
  docs: T[]
): Promise<(T & { signed_url: string | null; file_url: string | null })[]> {
  const paths = Array.from(
    new Set(
      docs
        .map((d) => d.storage_path)
        .filter((p): p is string => Boolean(p))
    )
  )

  let signedByPath = new Map<string, string>()

  if (paths.length > 0) {
    const { data, error } = await supabase.storage
      .from('documents')
      .createSignedUrls(paths, SIGNED_URL_TTL)

    if (error) {
      console.error(error)
      throw error
    }

    signedByPath = new Map(
      (data ?? [])
        .filter((item) => Boolean(item.signedUrl))
        .map((item) => [item.path, item.signedUrl as string])
    )
  }

  return docs.map((doc) => {
    const signed = doc.storage_path ? signedByPath.get(doc.storage_path) ?? null : null
    const url = signed ?? doc.file_url ?? null
    return { ...doc, signed_url: signed ?? url, file_url: url }
  })
}

export async function getDocuments(clientId?: string | null, userId?: string | null) {
  let query = supabase
    .from('documents')
    .select('*')
    .order('sort_order', { ascending: true })

  query = scopeByClient(query, clientId)
  query = scopeByUser(query, userId)

  const { data, error } = await query

  if (error) {
    console.error(error)
    throw error
  }
  return signDocuments(data ?? [])
}

export async function getDocumentById(
  id: string,
  clientId?: string | null,
  userId?: string | null
) {
  let query = supabase
    .from('documents')
    .select('*')
    .eq('id_document', id)

  query = scopeByClient(query, clientId)
  query = scopeByUser(query, userId)

  const { data, error } = await query.maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  if (!data) return null

  const [doc] = await signDocuments([data])
  return doc
}

export async function uploadDocumentFile(
  file: File,
  clientId?: string | null
): Promise<DocumentUpload> {
  const folder = clientId ?? 'f3d'
  const filePath = `${folder}/${Date.now()}_${file.name}`

  const { error: uploadError } = await supabase.storage
    .from('documents')
    .upload(filePath, file, { upsert: false })

  if (uploadError) {
    console.error(uploadError)
    throw uploadError
  }

  return {
    file_name: file.name,
    file_type: file.type,
    size_bytes: file.size,
    storage_path: filePath,
  }
}

export async function createDocument(
  record: DocumentRecordInput,
  clientId: string,
  userId: string
) {
  const { data, error } = await supabase
    .from('documents')
    .insert({
      ...record,
      client_id: clientId,
      user_id: userId,
      file_url: record.file_url ?? null,
      storage_path: record.storage_path ?? null,
      document_type: record.document_type ?? 'OTHER',
      is_public: record.is_public ?? false,
    } as any)
    .select()
    .maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function updateDocument(
  id: string,
  updates: DocumentUpdates,
  clientId?: string | null,
  userId?: string | null
) {
  let query = supabase
    .from('documents')
    .update(updates as any)
    .eq('id_document', id)

  query = scopeByClient(query, clientId)
  query = scopeByUser(query, userId)

  const { data, error } = await query.select().maybeSingle()

  if (error) {
    console.error(error)
    throw error
  }
  return data
}

export async function deleteDocument(
  id: string,
  clientId?: string | null,
  userId?: string | null
) {
  let fetchQuery = supabase
    .from('documents')
    .select('storage_path, file_url')
    .eq('id_document', id)

  fetchQuery = scopeByClient(fetchQuery, clientId)
  fetchQuery = scopeByUser(fetchQuery, userId)

  const { data: doc, error: fetchError } = await fetchQuery.maybeSingle()

  if (fetchError) {
    console.error(fetchError)
    throw fetchError
  }

  let storagePath = doc?.storage_path ?? null

  // Fallback for legacy rows that only stored a public URL.
  if (!storagePath && doc?.file_url) {
    const marker = '/storage/v1/object/public/documents/'
    if (doc.file_url.includes(marker)) {
      storagePath = doc.file_url.split(marker)[1] ?? null
    }
  }

  let deleteQuery = supabase
    .from('documents')
    .delete()
    .eq('id_document', id)

  deleteQuery = scopeByClient(deleteQuery, clientId)
  deleteQuery = scopeByUser(deleteQuery, userId)

  const { data: deleted, error } = await deleteQuery.select('id_document')

  if (error) {
    console.error(error)
    throw error
  }
  if (!deleted || deleted.length === 0) {
    throw new Error('Documento no encontrado o sin permiso para eliminarlo')
  }

  // Borra el objeto de Storage solo después de eliminar la fila.
  if (storagePath) {
    const { error: storageError } = await supabase.storage
      .from('documents')
      .remove([storagePath])
    if (storageError) {
      console.error(storageError)
    }
  }

  return true
}

export async function reorderDocuments(
  orderedIds: string[],
  clientId?: string | null,
  userId?: string | null
) {
  const results = await Promise.all(
    orderedIds.map((id, index) => {
      let query = supabase
        .from('documents')
        .update({ sort_order: index })
        .eq('id_document', id)

      query = scopeByClient(query, clientId)
      query = scopeByUser(query, userId)

      return query
    })
  )

  const failed = results.find((result) => result.error)
  if (failed?.error) {
    console.error(failed.error)
    throw failed.error
  }

  return true
}
