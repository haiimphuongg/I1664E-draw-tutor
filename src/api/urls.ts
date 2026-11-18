import { API_BASE_URL, API_MODE } from '../config/env';

/** Root of the static mock assets (public/mock/). */
export const MOCK_ROOT = `${import.meta.env.BASE_URL}mock/`;

const ABSOLUTE = /^(https?:|data:|blob:)/i;

/**
 * Turn an image path from the backend into a URL the browser can load (SPEC §7.1).
 * - Absolute http(s)://, data: and blob: URLs are used as they are.
 * - Live mode:  relative paths become {BASE}/files/{path}
 * - Mock mode:  relative paths are resolved against public/mock/
 * Change this one function if the backend serves files differently.
 */
export function resolveFileUrl(path: string): string {
  if (ABSOLUTE.test(path)) return path;
  const clean = path.replace(/^\/+/, '');
  if (API_MODE === 'live') {
    const encoded = clean.split('/').map(encodeURIComponent).join('/');
    return `${API_BASE_URL}/files/${encoded}`;
  }
  return `${MOCK_ROOT}${clean}`;
}
