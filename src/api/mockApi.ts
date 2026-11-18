/**
 * Mock backend (SPEC §7.3). Serves static files from public/mock/, laid out like the
 * shared session folder:  generations/gen_mock.svg,  steps/<set>/manifest.json + step_XX.svg
 */
import { MOCK_FAIL, MOCK_MANIFEST } from '../config/env';
import { parseDecomposeResponse } from './mappers';
import type { TutorApi } from './types';
import { MOCK_ROOT } from './urls';

const GENERATE_DELAY_MS = 1200;
const DECOMPOSE_DELAY_MS = 1400;
const MOCK_GENERATION_IMAGE = 'generations/gen_mock.svg';

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function createMockApi(): TutorApi {
  let count = 0;

  return {
    async generate({ sketchPng, attributes }) {
      console.info('[mock] generate', { sketchBytes: sketchPng.size, attributes });
      await delay(GENERATE_DELAY_MS);
      if (MOCK_FAIL.has('generate')) throw new Error('mock failure (?mockFail=generate)');
      count += 1;
      return {
        generationId: `gen_${String(count).padStart(3, '0')}`,
        imagePath: MOCK_GENERATION_IMAGE,
      };
    },

    async decompose({ generationId }) {
      console.info('[mock] decompose', { generationId, manifest: MOCK_MANIFEST });
      const [res] = await Promise.all([
        fetch(`${MOCK_ROOT}${MOCK_MANIFEST.replace(/^\/+/, '')}`, { cache: 'no-store' }),
        delay(DECOMPOSE_DELAY_MS),
      ]);
      if (MOCK_FAIL.has('decompose')) throw new Error('mock failure (?mockFail=decompose)');
      if (!res.ok) throw new Error(`mock manifest not found: ${MOCK_MANIFEST}`);
      let json: unknown;
      try {
        json = await res.json();
      } catch {
        throw new Error(`mock manifest is not valid JSON: ${MOCK_MANIFEST}`);
      }
      const parsed = parseDecomposeResponse(json);
      // The manifest belongs to a fixed mock image; answer for the requested generation.
      return { ...parsed, generationId };
    },
  };
}
