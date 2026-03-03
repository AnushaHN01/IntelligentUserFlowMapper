import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { CrawlProvider } from './state/CrawlContext';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <CrawlProvider>
      <App />
    </CrawlProvider>
  </React.StrictMode>
);

