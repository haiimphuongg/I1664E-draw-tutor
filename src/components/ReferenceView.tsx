import { useState } from 'react';
import { resolveFileUrl } from '../api';
import { currentReference } from '../state/reducer';
import { useTutor } from '../state/TutorContext';
import { Sheet } from './Sheet';

const LOADING_TEXT = {
  generate: 'Generating portrait…',
  decompose: 'Breaking the portrait into steps…',
} as const;

/** Right sheet: the generated portrait, or the current step's image, shown as received (SPEC §6.5). */
export function ReferenceView() {
  const { state } = useTutor();
  const ref = currentReference(state);
  const url = ref ? resolveFileUrl(ref.imagePath) : null;
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const step = state.steps[state.stepIndex];

  const chip = step ? (
    <>
      <b>
        Step {state.stepIndex + 1} / {state.steps.length}
      </b>{' '}
      · {step.name}
    </>
  ) : state.generation ? (
    <>
      <b>Reference</b> · generated portrait
    </>
  ) : (
    <b>Reference</b>
  );

  return (
    <Sheet label="Reference sheet" chip={chip}>
      {url ? (
        <>
          <img
            className="ref-img"
            src={url}
            alt={ref?.name ?? ''}
            draggable={false}
            onError={() => setBrokenUrl(url)}
            onLoad={() => setBrokenUrl((b) => (b === url ? null : b))}
          />
          {brokenUrl === url && (
            <div className="empty error">
              <div>
                Could not load this image.
                <code>{url}</code>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="empty">The generated portrait and the reference for each step will appear here.</div>
      )}
      {state.busy && (
        <div className="loading" role="status">
          <div>
            <div className="spinner" />
            <span>{LOADING_TEXT[state.busy]}</span>
          </div>
        </div>
      )}
    </Sheet>
  );
}
