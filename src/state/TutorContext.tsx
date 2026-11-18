import { createContext, useCallback, useContext, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { API_DESCRIPTION, SESSION_ID, api, resolveFileUrl } from '../api';
import { exportStrokesPng } from '../canvas/strokes';
import { normalizeAttributes } from '../config/attributes';
import { createInitialState, reducer, type Action, type AppState } from './reducer';

interface TutorActions {
  /** First press: save the sketch (it stays on the sheet), generate. Later presses: regenerate from the saved sketch. */
  generate(): Promise<void>;
  decompose(): Promise<void>;
  startOver(): void;
}

interface TutorContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  actions: TutorActions;
  /** Latest state, for event handlers that must not re-subscribe on every change. */
  getState(): AppState;
}

const TutorContext = createContext<TutorContextValue | null>(null);

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** Warm the browser cache so Previous/Next feel instant. */
function preload(paths: string[]) {
  for (const p of paths) {
    const img = new Image();
    img.src = resolveFileUrl(p);
  }
}

export function TutorProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, API_DESCRIPTION, createInitialState);
  const stateRef = useRef(state);
  stateRef.current = state;
  // Guards against double clicks before the 'busy' re-render lands.
  const inFlight = useRef(false);

  const getState = useCallback(() => stateRef.current, []);

  const actions = useMemo<TutorActions>(
    () => ({
      async generate() {
        const s = stateRef.current;
        if (inFlight.current || s.busy) return;
        inFlight.current = true;
        try {
          const first = s.phase === 'sketch';
          const saved = s.sketchPng;
          if (first ? !s.strokes.some((st) => st.tool === 'pencil') : !saved) return;

          // Show the loading state at once: PNG encoding of the full sheet takes a moment.
          dispatch({ type: 'generateStarted' });
          try {
            let sketch: Blob;
            if (first || !saved) {
              sketch = await exportStrokesPng(s.strokes);
              dispatch({ type: 'sketchSaved', sketchPng: sketch });
            } else {
              sketch = saved;
            }
            const generation = await api.generate({
              sessionId: SESSION_ID,
              sketchPng: sketch,
              attributes: normalizeAttributes(s.attributes),
            });
            preload([generation.imagePath]);
            dispatch({ type: 'generateSucceeded', generation });
          } catch (err) {
            dispatch({ type: 'requestFailed', message: `Generation failed: ${errorMessage(err)}` });
          }
        } finally {
          inFlight.current = false;
        }
      },

      async decompose() {
        const s = stateRef.current;
        if (inFlight.current || s.busy || !s.generation) return;
        inFlight.current = true;
        dispatch({ type: 'decomposeStarted' });
        try {
          const res = await api.decompose({ sessionId: SESSION_ID, generationId: s.generation.generationId });
          preload(res.steps.flatMap((st) => (st.shadowPath ? [st.imagePath, st.shadowPath] : [st.imagePath])));
          dispatch({ type: 'decomposeSucceeded', steps: res.steps });
        } catch (err) {
          dispatch({ type: 'requestFailed', message: `Decomposition failed: ${errorMessage(err)}` });
        } finally {
          inFlight.current = false;
        }
      },

      startOver() {
        if (stateRef.current.busy) return;
        const ok = window.confirm('Discard the sketch, the generated portrait, the steps and your drawing, and start a new sketch?');
        if (ok) dispatch({ type: 'startOver' });
      },
    }),
    [],
  );

  const value = useMemo(() => ({ state, dispatch, actions, getState }), [state, actions, getState]);
  return <TutorContext.Provider value={value}>{children}</TutorContext.Provider>;
}

export function useTutor(): TutorContextValue {
  const ctx = useContext(TutorContext);
  if (!ctx) throw new Error('useTutor must be used inside <TutorProvider>');
  return ctx;
}
