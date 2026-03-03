import React, { Suspense, lazy } from 'react';
import { CrawlForm } from './components/CrawlForm';
import { useCrawlState } from './state/CrawlContext';

const FlowBlocks = lazy(() => import('./components/FlowBlocks'));

export const App: React.FC = () => {
  const { state } = useCrawlState();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <h1 className="app-title">Intelligent User Flow Mapper</h1>
        <CrawlForm />
      </aside>

      <main className="main-panel">
        <header className="panel-header">
          <h2>Detected User Flows</h2>
          {state.response?.stats && (
            <p className="panel-meta">
              {state.response.stats.pages_visited} pages &middot;{' '}
              {state.response.stats.edges} edges &middot;{' '}
              depth {state.response.stats.max_depth_reached}
            </p>
          )}
        </header>

        <section className="panel-body">
          {state.loading && (
            <div className="loading-state">
              <p>Analyzing site… this may take a moment.</p>
              <p className="muted-text">Large sites with depth 3 can take 20–30 seconds.</p>
            </div>
          )}

          {state.error && <p className="error-text">{state.error}</p>}

          {!state.loading && !state.error && state.response && (
            <Suspense fallback={<p>Rendering flows…</p>}>
              <FlowBlocks response={state.response} />
            </Suspense>
          )}

          {!state.loading && !state.error && !state.response && (
            <p className="muted-text">
              Configure a URL and authentication, then start a crawl to see detected flows.
            </p>
          )}
        </section>
      </main>
    </div>
  );
};