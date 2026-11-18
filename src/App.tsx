import { useEffect } from 'react';
import { ActionsCard } from './components/ActionsCard';
import { AttributesCard } from './components/AttributesCard';
import { LeftSheet } from './components/LeftSheet';
import { ReferenceView } from './components/ReferenceView';
import { StatusLine } from './components/StatusLine';
import { ToolsCard } from './components/ToolsCard';
import { installDebugHelpers } from './debug';
import { TutorProvider, useTutor } from './state/TutorContext';
import { useKeyboardShortcuts } from './state/useKeyboardShortcuts';

function Layout() {
  const { dispatch, getState } = useTutor();
  useKeyboardShortcuts(dispatch);
  useEffect(() => installDebugHelpers(getState), [getState]);

  return (
    <div className="app">
      <div className="col">
        <LeftSheet />
      </div>
      <aside className="panel" aria-label="Controls">
        <ToolsCard />
        <AttributesCard />
        <ActionsCard />
        <StatusLine />
      </aside>
      <div className="col">
        <ReferenceView />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <TutorProvider>
      <Layout />
    </TutorProvider>
  );
}
