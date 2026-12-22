/**
 * Resolves API paths against an optional external backend base URL (e.g., when the
 * static frontend is hosted on AWS Amplify and calls a Node.js API server).
 */
export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const rawBase =
    typeof import.meta !== 'undefined'
      ? (import.meta as unknown as { env?: Record<string, string | undefined> }).env
          ?.VITE_API_BASE_URL?.trim()
      : '';
  if (!rawBase) return normalizedPath;
  try {
    const parsed = new URL(rawBase);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return normalizedPath;
    return `${parsed.origin}${parsed.pathname.replace(/\/$/, '')}${normalizedPath}`;
  } catch {
    return normalizedPath;
  }
}
