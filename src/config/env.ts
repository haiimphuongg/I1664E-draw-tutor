/** Runtime configuration from Vite env vars (see .env.example). */

export type ApiMode = 'mock' | 'live';

const rawMode = (import.meta.env.VITE_API_MODE ?? 'mock').trim().toLowerCase();
if (rawMode !== 'mock' && rawMode !== 'live') {
  console.warn(`Unknown VITE_API_MODE "${rawMode}", falling back to "mock".`);
}

export const API_MODE: ApiMode = rawMode === 'live' ? 'live' : 'mock';

/** Backend base URL without a trailing slash. */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000')
  .trim()
  .replace(/\/+$/, '');

const params = new URLSearchParams(window.location.search);

/**
 * Mock mode: manifest returned by the mock /decompose, relative to public/mock/.
 * Can be overridden per page load with ?mockManifest=steps/gen_mock_3/manifest.json
 */
export const MOCK_MANIFEST =
  params.get('mockManifest') || import.meta.env.VITE_MOCK_MANIFEST || 'steps/gen_mock/manifest.json';

/**
 * Mock mode: make requests fail on purpose to check error states,
 * e.g. ?mockFail=generate or ?mockFail=generate,decompose
 */
export const MOCK_FAIL = new Set(
  (params.get('mockFail') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
);
