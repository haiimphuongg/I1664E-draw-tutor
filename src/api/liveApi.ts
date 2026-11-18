import { parseDecomposeResponse, parseGenerateResponse } from './mappers';
import type { TutorApi } from './types';

/** Pull a readable message out of an error response (FastAPI uses {"detail": ...}). */
async function errorDetail(res: Response): Promise<string> {
  let text = '';
  try {
    text = await res.text();
  } catch {
    return '';
  }
  try {
    const json = JSON.parse(text) as { detail?: unknown };
    if (typeof json.detail === 'string') return json.detail;
    if (json.detail !== undefined) return JSON.stringify(json.detail).slice(0, 200);
  } catch {
    /* not JSON */
  }
  return text.slice(0, 200);
}

export function createLiveApi(baseUrl: string): TutorApi {
  async function post(path: string, init: RequestInit): Promise<unknown> {
    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}`, { method: 'POST', ...init });
    } catch {
      throw new Error(`cannot reach the backend at ${baseUrl}`);
    }
    if (!res.ok) {
      const detail = await errorDetail(res);
      throw new Error(`HTTP ${res.status}${detail ? ` · ${detail}` : ''}`);
    }
    try {
      return await res.json();
    } catch {
      throw new Error(`the backend did not return JSON for ${path}`);
    }
  }

  return {
    /** POST {BASE}/generate, multipart/form-data: session_id, sketch (PNG), attributes (JSON string). */
    async generate({ sessionId, sketchPng, attributes }) {
      const form = new FormData();
      form.append('session_id', sessionId);
      form.append('sketch', sketchPng, 'sketch.png');
      form.append('attributes', JSON.stringify(attributes));
      return parseGenerateResponse(await post('/generate', { body: form }));
    },

    /** POST {BASE}/decompose, JSON: { session_id, generation_id }. */
    async decompose({ sessionId, generationId }) {
      const json = await post('/decompose', {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, generation_id: generationId }),
      });
      const res = parseDecomposeResponse(json);
      return { ...res, generationId: res.generationId || generationId };
    },
  };
}
