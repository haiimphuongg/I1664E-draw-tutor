/** App state and reducer (SPEC §8). All state changes go through here. */
import type { Generation, Step } from '../api/types';
import { emptyAttributes } from '../config/attributes';
import { DARKNESS_PERCENT, TOOL_SIZES } from '../config/tools';
import { hasPencilInk, type Stroke, type Tool } from '../canvas/strokes';

export type Phase = 'sketch' | 'drawing';
export type Busy = null | 'generate' | 'decompose';

export interface AppState {
  tool: Tool;
  size: Record<Tool, number>;
  /** 0.1–1 */
  darkness: number;
  strokes: Stroke[];
  redo: Stroke[];
  phase: Phase;
  sketchPng: Blob | null;
  attributes: Record<string, string>;
  generation: Generation | null;
  steps: Step[];
  stepIndex: number;
  shadowOn: boolean;
  busy: Busy;
  status: string;
  statusIsError: boolean;
}

export type Action =
  | { type: 'setTool'; tool: Tool }
  | { type: 'setSize'; tool: Tool; size: number }
  | { type: 'setDarkness'; darkness: number }
  | { type: 'commitStroke'; stroke: Stroke }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'setAttribute'; key: string; value: string }
  | { type: 'generateStarted' }
  /** First Generate only: keep the exported sketch and switch to the drawing phase. The sketch stays on the sheet. */
  | { type: 'sketchSaved'; sketchPng: Blob }
  | { type: 'generateSucceeded'; generation: Generation }
  | { type: 'decomposeStarted' }
  | { type: 'decomposeSucceeded'; steps: Step[] }
  | { type: 'requestFailed'; message: string }
  | { type: 'stepBy'; delta: number }
  | { type: 'toggleShadow' }
  | { type: 'startOver' }
  | { type: 'setStatus'; message: string; isError?: boolean };

export function createInitialState(status: string): AppState {
  return {
    tool: 'pencil',
    size: { pencil: TOOL_SIZES.pencil.default, eraser: TOOL_SIZES.eraser.default },
    darkness: DARKNESS_PERCENT.default / 100,
    strokes: [],
    redo: [],
    phase: 'sketch',
    sketchPng: null,
    attributes: emptyAttributes(),
    generation: null,
    steps: [],
    stepIndex: 0,
    shadowOn: false,
    busy: null,
    status,
    statusIsError: false,
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const info = (status: string) => ({ status, statusIsError: false });

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'setTool':
      return { ...state, tool: action.tool };

    case 'setSize': {
      const r = TOOL_SIZES[action.tool];
      return { ...state, size: { ...state.size, [action.tool]: clamp(action.size, r.min, r.max) } };
    }

    case 'setDarkness':
      return { ...state, darkness: clamp(action.darkness, DARKNESS_PERCENT.min / 100, 1) };

    case 'commitStroke':
      // A new stroke clears the redo stack.
      return { ...state, strokes: [...state.strokes, action.stroke], redo: [] };

    case 'undo': {
      if (state.busy || state.strokes.length === 0) return state;
      const last = state.strokes[state.strokes.length - 1];
      return { ...state, strokes: state.strokes.slice(0, -1), redo: [...state.redo, last] };
    }

    case 'redo': {
      if (state.busy || state.redo.length === 0) return state;
      const next = state.redo[state.redo.length - 1];
      return { ...state, strokes: [...state.strokes, next], redo: state.redo.slice(0, -1) };
    }

    case 'setAttribute':
      return { ...state, attributes: { ...state.attributes, [action.key]: action.value } };

    case 'generateStarted':
      return { ...state, busy: 'generate', ...info('Generating portrait…') };

    case 'sketchSaved':
      // The learner's sketch is kept on the left sheet (owner's request; overrides SPEC §6.4 step 3).
      return { ...state, sketchPng: action.sketchPng, phase: 'drawing' };

    case 'generateSucceeded':
      // Old steps belonged to the old image; the shadow is turned off.
      return {
        ...state,
        busy: null,
        generation: action.generation,
        steps: [],
        stepIndex: 0,
        shadowOn: false,
        ...info(`Generated ${action.generation.generationId}. Not happy? Edit the attributes and press Generate again.`),
      };

    case 'decomposeStarted':
      return { ...state, busy: 'decompose', ...info('Breaking the portrait into steps…') };

    case 'decomposeSucceeded': {
      const n = action.steps.length;
      return {
        ...state,
        busy: null,
        steps: action.steps,
        stepIndex: 0,
        ...info(`${n} ${n === 1 ? 'step' : 'steps'}. Follow them one by one on the left sheet.`),
      };
    }

    case 'requestFailed':
      // Keep everything else as it was, so the previous state stays usable.
      return { ...state, busy: null, status: action.message, statusIsError: true };

    case 'stepBy': {
      if (state.busy || state.steps.length === 0) return state;
      const i = clamp(state.stepIndex + action.delta, 0, state.steps.length - 1);
      return i === state.stepIndex ? state : { ...state, stepIndex: i };
    }

    case 'toggleShadow':
      if (state.busy || !currentReference(state)) return state;
      return { ...state, shadowOn: !state.shadowOn };

    case 'startOver':
      if (state.busy) return state;
      return {
        ...state,
        strokes: [],
        redo: [],
        phase: 'sketch',
        sketchPng: null,
        generation: null,
        steps: [],
        stepIndex: 0,
        shadowOn: false,
        ...info('Started over. Sketch a new portrait idea.'),
      };

    case 'setStatus':
      return { ...state, status: action.message, statusIsError: !!action.isError };
  }
}

/* ---------------- Selectors ---------------- */

export interface Reference {
  kind: 'generation' | 'step';
  name: string;
  imagePath: string;
  shadowPath: string;
}

/** The current step if steps exist, otherwise the generated image, otherwise nothing (SPEC §8). */
export function currentReference(state: AppState): Reference | null {
  const step = state.steps[state.stepIndex];
  if (step) {
    return { kind: 'step', name: step.name, imagePath: step.imagePath, shadowPath: step.shadowPath ?? step.imagePath };
  }
  if (state.generation) {
    const p = state.generation.imagePath;
    return { kind: 'generation', name: 'Generated portrait', imagePath: p, shadowPath: p };
  }
  return null;
}

export const hasInk = (state: AppState) => hasPencilInk(state.strokes);

export function canGenerate(state: AppState): boolean {
  if (state.busy) return false;
  return state.phase === 'sketch' ? hasInk(state) : state.sketchPng !== null;
}
