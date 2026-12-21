/**
 * Reduces an error to non-identifying diagnostics (spec 014): public-page console
 * output can appear in privacy-masked session recordings, and Supabase/PostgREST or
 * edge-function errors may echo submitted values (names, emails) in their message or
 * details. Only the error class, code and HTTP status are kept.
 */
export interface SafeErrorSummary {
  name?: string;
  code?: string;
  status?: number;
}

export function safeErrorSummary(error: unknown): SafeErrorSummary {
  if (!error || typeof error !== 'object') {
    return {};
  }
  const candidate = error as { name?: unknown; code?: unknown; status?: unknown };
  return {
    ...(typeof candidate.name === 'string' && candidate.name !== 'Object' ? { name: candidate.name } : {}),
    ...(typeof candidate.code === 'string' || typeof candidate.code === 'number'
      ? { code: String(candidate.code) }
      : {}),
    ...(typeof candidate.status === 'number' ? { status: candidate.status } : {}),
  };
}
