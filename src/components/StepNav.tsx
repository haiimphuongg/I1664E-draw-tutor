import { useTutor } from '../state/TutorContext';

/** Previous / Next through any number of steps. Only the reference changes; the drawing is untouched. */
export function StepNav() {
  const { state, dispatch } = useTutor();
  const { steps, stepIndex, busy } = state;
  const n = steps.length;

  return (
    <>
      <div className="stepnav">
        <button
          type="button"
          title="Previous step (←)"
          disabled={busy !== null || n === 0 || stepIndex === 0}
          onClick={() => dispatch({ type: 'stepBy', delta: -1 })}
        >
          ‹ Previous
        </button>
        <span className="stepcount" aria-live="polite">
          {n ? `${stepIndex + 1} / ${n}` : '– / –'}
        </span>
        <button
          type="button"
          title="Next step (→)"
          disabled={busy !== null || n === 0 || stepIndex === n - 1}
          onClick={() => dispatch({ type: 'stepBy', delta: 1 })}
        >
          Next ›
        </button>
      </div>
      <div className="stepname">{n ? steps[stepIndex].name : ''}</div>
    </>
  );
}
