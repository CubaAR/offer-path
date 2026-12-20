import { supabase, supabaseConfigError } from '../../lib/supabaseClient';

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ?? 'Resumes are not available because Supabase is not configured.',
    );
  }
  return supabase;
}

function toClientResume(row) {
  return {
    id: row.id,
    label: row.label,
    fileName: row.file_name,
    storagePath: row.storage_path,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
  };
}

function sanitizeFileName(name) {
  return String(name || 'resume.pdf').replace(/[^a-zA-Z0-9._-]+/g, '_');
}

export async function listResumes(userId) {
  const { data, error } = await requireSupabase()
    .from('resumes')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map(toClientResume);
}

export async function uploadResume(userId, file, label) {
  const client = requireSupabase();
  if (!file) throw new Error('Select a resume file to upload.');
  if (file.size > MAX_RESUME_BYTES) {
    throw new Error('Resume file must be 5 MB or smaller.');
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Only PDF and DOCX resume files are supported.');
  }

  const fileId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : String(Date.now());
  const safeName = sanitizeFileName(file.name);
  const storagePath = `${userId}/${fileId}-${safeName}`;

  const { error: uploadError } = await client.storage
    .from('resumes')
    .upload(storagePath, file, {
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) throw uploadError;

  const { data, error: insertError } = await client
    .from('resumes')
    .insert({
      user_id: userId,
      label: (label || file.name).trim(),
      file_name: file.name,
      storage_path: storagePath,
      mime_type: file.type,
      size_bytes: file.size,
    })
    .select()
    .single();

  if (insertError) {
    await client.storage.from('resumes').remove([storagePath]);
    throw insertError;
  }

  return toClientResume(data);
}

export async function getResumeDownloadUrl(storagePath) {
  const { data, error } = await requireSupabase()
    .storage.from('resumes')
    .createSignedUrl(storagePath, 60);

  if (error) throw error;
  return data.signedUrl;
}

export async function deleteResume(userId, resume) {
  const client = requireSupabase();
  if (resume.storagePath) {
    const { error: storageError } = await client.storage
      .from('resumes')
      .remove([resume.storagePath]);
    if (storageError) throw storageError;
  }

  const { error } = await client
    .from('resumes')
    .delete()
    .eq('user_id', userId)
    .eq('id', resume.id);

  if (error) throw error;
}
