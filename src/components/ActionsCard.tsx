import { canGenerate, currentReference } from '../state/reducer';
import { useTutor } from '../state/TutorContext';
import { StepNav } from './StepNav';

export function ActionsCard() {
  const { state, dispatch, actions } = useTutor();
  const busy = state.busy !== null;
  const hasRef = currentReference(state) !== null;

  return (
    <div className="card actions">
      <button type="button" className="primary full" disabled={!canGenerate(state)} onClick={() => void actions.generate()}>
        {state.generation ? 'Generate again' : 'Generate'}
      </button>
      <button type="button" className="full" disabled={busy || !state.generation} onClick={() => void actions.decompose()}>
        Decompose Image
      </button>
      <button
        type="button"
        className="toggle full"
        aria-pressed={state.shadowOn && hasRef}
        disabled={busy || !hasRef}
        onClick={() => dispatch({ type: 'toggleShadow' })}
      >
        Show Shadow
      </button>
      <StepNav />
    </div>
  );
}
