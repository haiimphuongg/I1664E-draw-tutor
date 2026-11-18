import { API_BASE_URL, API_MODE } from '../config/env';
import { createLiveApi } from './liveApi';
import { createMockApi } from './mockApi';
import type { TutorApi } from './types';

/** The single backend client, chosen by VITE_API_MODE (SPEC §7). */
export const api: TutorApi = API_MODE === 'live' ? createLiveApi(API_BASE_URL) : createMockApi();

export const API_DESCRIPTION =
  API_MODE === 'live' ? `Live mode · ${API_BASE_URL}` : 'Mock mode · no backend needed';

export { SESSION_ID } from './session';
export { resolveFileUrl } from './urls';
export type * from './types';
