import React, { useRef, useState } from 'react';
import { FileText, Upload, Download, Trash2, Pencil, GripVertical } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';
import { PageHeader } from '../ui/PageHeader';
import { StatusBadge } from '../ui/StatusBadge';
import { LoadingSpinner, ErrorMessage } from '../ui/LoadingSpinner';
import { TenantSelect } from '../admin/TenantSelect';
import { useAuth, ROLE_NAMES } from '../../context/AuthContext';
import { useTenantScope } from '../../hooks/useTenantScope';
import { useData } from '../../hooks/useData';
import {
  getDocuments,
  uploadDocumentFile,
  createDocument,
  updateDocument,
  deleteDocument,
  reorderDocuments,
} from '../../lib/api/documents';
import { DOCUMENT_TYPE_LABELS, DOCUMENT_TYPE_OPTIONS, formatDate } from '../../lib/labels';

const ACCEPTED_TYPES = '.pdf,.doc,.docx,.png,.jpg,.jpeg,.webp';

export const DocumentManager: React.FC = () => {
  const { profile, hasRole } = useAuth();
  const isCustomer = hasRole(ROLE_NAMES.CUSTOMER);
  const scope = useTenantScope();

  const { data: documents, isLoading, error, reload } = useData<any[]>(
    async () => {
      if (!profile || scope.loading || !scope.clientId) return [];
      const docs = await getDocuments(scope.clientId, isCustomer ? profile.id : undefined);
      return docs ?? [];
    },
    [profile?.id, scope.clientId, scope.loading, isCustomer]
  );

  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [documentType, setDocumentType] = useState('OTHER');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [editingDoc, setEditingDoc] = useState<any | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editType, setEditType] = useState('OTHER');

  const scopedUserId = isCustomer ? profile?.id : undefined;

  const formatFileSize = (bytes: number) => {
    if (!bytes) return '—';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  const openUpload = () => {
    setTitle('');
    setDocumentType('OTHER');
    setFile(null);
    setFormError(null);
    setActionError(null);
    if (fileRef.current) fileRef.current.value = '';
    setIsUploadModalOpen(true);
  };

  const handleUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!scope.clientId || !profile) return;
    if (!file) {
      setFormError('Selecciona un archivo.');
      return;
    }
    if (!title.trim()) {
      setFormError('Escribe un título para el documento.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const fileInfo = await uploadDocumentFile(file, scope.clientId);
      const maxOrder = (documents ?? []).reduce(
        (max, doc: any) => Math.max(max, doc.sort_order ?? 0),
        0
      );
      await createDocument(
        {
          title: title.trim(),
          ...fileInfo,
          document_type: documentType as any,
          sort_order: maxOrder + 1,
        },
        scope.clientId,
        profile.id
      );
      setIsUploadModalOpen(false);
      setTitle('');
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      await reload();
    } catch (err: any) {
      console.error(err);
      setFormError(err?.message ?? 'No se pudo subir el documento.');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (doc: any) => {
    setEditingDoc(doc);
    setEditTitle(doc.title ?? '');
    setEditType(doc.document_type ?? 'OTHER');
    setFormError(null);
  };

  const handleEdit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!scope.clientId || !editingDoc) return;
    if (!editTitle.trim()) {
      setFormError('El título no puede estar vacío.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await updateDocument(
        editingDoc.id_document,
        { title: editTitle.trim(), document_type: editType as any },
        scope.clientId,
        scopedUserId
      );
      setEditingDoc(null);
      setEditTitle('');
      setFormError(null);
      await reload();
    } catch (err: any) {
      console.error(err);
      setFormError(err?.message ?? 'No se pudo actualizar el documento.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (doc: any) => {
    if (!scope.clientId) return;
    if (!window.confirm(`¿Eliminar "${doc.title}"?`)) return;
    setActionError(null);
    setDeleting(doc.id_document);
    try {
      await deleteDocument(doc.id_document, scope.clientId, scopedUserId);
      await reload();
    } catch (err: any) {
      console.error(err);
      setActionError(err?.message ?? 'No se pudo eliminar el documento.');
    } finally {
      setDeleting(null);
    }
  };

  const handleDragStart = (id: string) => {
    setDragId(id);
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
  };

  const handleDrop = async (targetId: string) => {
    if (!scope.clientId || !dragId || dragId === targetId) return;
    const items = [...(documents ?? [])] as any[];
    const fromIdx = items.findIndex((doc) => doc.id_document === dragId);
    const toIdx = items.findIndex((doc) => doc.id_document === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const [moved] = items.splice(fromIdx, 1);
    items.splice(toIdx, 0, moved);
    const orderedIds = items.map((doc) => doc.id_document);

    setActionError(null);
    try {
      await reorderDocuments(orderedIds, scope.clientId, scopedUserId);
      await reload();
    } catch (err: any) {
      console.error(err);
      setActionError(err?.message ?? 'No se pudo reordenar los documentos.');
    }
    setDragId(null);
  };

  if (!profile) return <LoadingSpinner message="Cargando perfil..." />;
  if (scope.error) return <ErrorMessage message={scope.error} />;
  if (scope.loading || isLoading) return <LoadingSpinner message="Cargando documentos..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Documentos"
        description={
          isCustomer
            ? 'Tus documentos personales.'
            : 'Documentos de la empresa. Arrastra para reordenar.'
        }
        actions={
          <>
            <TenantSelect
              isF3D={scope.isF3D}
              clients={scope.clients}
              value={scope.clientId}
              onChange={scope.setClientId}
            />
            {scope.clientId && (
              <Button variant="primary" onClick={openUpload} className="w-full sm:w-auto">
                <span className="inline-flex items-center gap-2">
                  <Upload size={18} aria-hidden="true" />
                  Subir documento
                </span>
              </Button>
            )}
          </>
        }
      />

      {actionError && (
        <div role="alert" className="rounded-lg border border-danger/25 bg-danger/10 p-3 text-sm text-danger">
          {actionError}
        </div>
      )}

      {!scope.clientId ? (
        <Card className="p-5 sm:p-6">
          <p className="text-sm text-ink-muted">
            {scope.isF3D ? 'Elige una empresa para ver sus documentos.' : 'Tu perfil no tiene una empresa asignada.'}
          </p>
        </Card>
      ) : (documents ?? []).length === 0 ? (
        <Card className="p-5 sm:p-6">
          <div className="flex flex-col items-center justify-center gap-3 py-10 text-ink-muted">
            <FileText size={40} className="opacity-40" aria-hidden="true" />
            <p className="text-base font-medium">No hay documentos.</p>
            <p className="text-sm">Sube un PDF o una imagen para empezar.</p>
          </div>
        </Card>
      ) : (
        <ul className="grid gap-4">
          {(documents ?? []).map((doc: any) => {
            const downloadUrl = doc.signed_url || doc.file_url || null;
            return (
              <li
                key={doc.id_document}
                draggable
                onDragStart={() => handleDragStart(doc.id_document)}
                onDragOver={handleDragOver}
                onDrop={() => handleDrop(doc.id_document)}
                onDragEnd={() => setDragId(null)}
                className={`${dragId === doc.id_document ? 'opacity-50' : ''}`}
              >
                <Card>
                  <div className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 items-center gap-4">
                      <span
                        className="cursor-grab rounded-lg bg-muted p-3 text-ink-muted active:cursor-grabbing"
                        aria-hidden="true"
                      >
                        <GripVertical size={22} />
                      </span>
                      <span className="rounded-lg bg-brand/10 p-3 text-brand-strong" aria-hidden="true">
                        <FileText size={26} />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate text-base font-semibold text-ink">
                            {doc.title}
                          </h3>
                          <StatusBadge tone="neutral">
                            {DOCUMENT_TYPE_LABELS[doc.document_type] ?? doc.document_type ?? 'Otro'}
                          </StatusBadge>
                        </div>
                        <p className="truncate text-sm text-ink-muted">
                          {doc.file_name} · {formatFileSize(doc.size_bytes)} · {formatDate(doc.created_at)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() => openEdit(doc)}
                        aria-label={`Editar ${doc.title}`}
                        className="rounded-lg p-2 text-brand-strong transition-colors hover:bg-brand/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong"
                      >
                        <Pencil size={18} />
                      </button>
                      {downloadUrl ? (
                        <a
                          href={downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Descargar ${doc.title}`}
                          className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong"
                        >
                          <Download size={18} />
                        </a>
                      ) : (
                        <span
                          className="p-2 text-ink-muted"
                          title="Archivo no disponible"
                          aria-label="Archivo no disponible"
                        >
                          <Download size={18} />
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(doc)}
                        disabled={deleting === doc.id_document}
                        aria-label={`Eliminar ${doc.title}`}
                        className="rounded-lg p-2 text-danger transition-colors hover:bg-danger/10 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        isOpen={!!editingDoc}
        onClose={() => {
          setEditingDoc(null);
          setEditTitle('');
          setFormError(null);
        }}
        title="Editar documento"
      >
        <form onSubmit={handleEdit} className="space-y-4">
          <Input
            label="Título del documento"
            value={editTitle}
            onChange={(event) => setEditTitle(event.target.value)}
            required
          />
          <div className="flex flex-col gap-2">
            <label htmlFor="edit-document-type" className="text-sm font-medium text-ink">
              Tipo de documento
            </label>
            <select
              id="edit-document-type"
              value={editType}
              onChange={(event) => setEditType(event.target.value)}
              className="input-field"
            >
              {DOCUMENT_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          {formError && (
            <p role="alert" className="text-sm text-danger">
              {formError}
            </p>
          )}
          <div className="flex flex-wrap gap-3 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditingDoc(null);
                setEditTitle('');
                setFormError(null);
              }}
            >
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Guardando...' : 'Guardar'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        title="Subir documento"
      >
        <form onSubmit={handleUpload} className="space-y-4">
          <Input
            label="Título del documento"
            placeholder="Ej: Contrato de servicio"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
          <div className="flex flex-col gap-2">
            <label htmlFor="upload-document-type" className="text-sm font-medium text-ink">
              Tipo de documento
            </label>
            <select
              id="upload-document-type"
              value={documentType}
              onChange={(event) => setDocumentType(event.target.value)}
              className="input-field"
            >
              {DOCUMENT_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="mb-2 block text-sm font-medium text-ink">
              Archivo
            </span>
            <div className="rounded-lg border-2 border-dashed border-line p-6 text-center transition-colors hover:border-brand-strong">
              <Upload size={36} className="mx-auto mb-2 text-ink-muted" aria-hidden="true" />
              <p className="text-sm text-ink-muted">
                {file ? file.name : 'Selecciona un archivo'}
              </p>
              <p className="mt-1 text-xs text-ink-muted">PDF, DOC, DOCX, PNG, JPG o WebP</p>
              <label
                htmlFor="document-file"
                className="mt-3 inline-block cursor-pointer rounded-lg bg-action px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-action-hover hover:text-white focus-within:ring-2 focus-within:ring-brand-strong"
              >
                Elegir archivo
              </label>
            </div>
            <input
              ref={fileRef}
              id="document-file"
              type="file"
              accept={ACCEPTED_TYPES}
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="sr-only"
            />
          </div>
          {formError && (
            <p role="alert" className="text-sm text-danger">
              {formError}
            </p>
          )}
          <div className="flex flex-wrap gap-3 justify-end">
            <Button type="button" variant="outline" onClick={() => setIsUploadModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" disabled={saving || !file || !title.trim()}>
              {saving ? 'Subiendo...' : 'Subir'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
