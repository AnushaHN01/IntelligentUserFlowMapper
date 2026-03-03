import React, { createContext, useCallback, useContext, useMemo, useReducer, useRef } from 'react';
import { crawlSite } from '../api/crawl';
import type { CrawlResponse } from './types';

export type AuthType = 'none' | 'username_password' | 'token';

export interface CrawlFormState {
  url: string;
  authType: AuthType;
  username: string;
  password: string;
  token: string;
}

interface CrawlState {
  form: CrawlFormState;
  loading: boolean;
  error: string | null;
  response: CrawlResponse | null;
}

type Action =
  | { type: 'UPDATE_FORM'; patch: Partial<CrawlFormState> }
  | { type: 'START_REQUEST' }
  | { type: 'SUCCESS'; response: CrawlResponse }
  | { type: 'FAILURE'; error: string };

const initialForm: CrawlFormState = {
  url: '',
  authType: 'none',
  username: '',
  password: '',
  token: ''
};

const initialState: CrawlState = {
  form: initialForm,
  loading: false,
  error: null,
  response: null
};

function reducer(state: CrawlState, action: Action): CrawlState {
  switch (action.type) {
    case 'UPDATE_FORM':
      return { ...state, form: { ...state.form, ...action.patch } };
    case 'START_REQUEST':
      return { ...state, loading: true, error: null };
    case 'SUCCESS':
      return { ...state, loading: false, response: action.response };
    case 'FAILURE':
      return { ...state, loading: false, error: action.error };
    default:
      return state;
  }
}

interface CrawlContextValue {
  state: CrawlState;
  updateForm: (patch: Partial<CrawlFormState>) => void;
  startCrawl: () => void;
}

const CrawlContext = createContext<CrawlContextValue | undefined>(undefined);

export const CrawlProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  const formRef = useRef(state.form);
  formRef.current = state.form;

  const updateForm = useCallback((patch: Partial<CrawlFormState>) => {
    dispatch({ type: 'UPDATE_FORM', patch });
  }, []);

  const startCrawl = useCallback(async () => {
    const controller = new AbortController();
    dispatch({ type: 'START_REQUEST' });

    const { url, authType, username, password, token } = formRef.current;

    let auth_headers: Record<string, string> | null = null;
    if (authType === 'username_password') {
      const base = btoa(`${username}:${password}`);
      auth_headers = { Authorization: `Basic ${base}` };
    } else if (authType === 'token') {
      auth_headers = { Authorization: `Bearer ${token.trim()}` };
    }

    try {
      const data = await crawlSite(
        { start_url: url, max_depth: 3, max_pages: 50, auth_headers },
        controller.signal
      );
      dispatch({ type: 'SUCCESS', response: data });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      const message = error instanceof Error ? error.message : 'Crawl failed';
      dispatch({ type: 'FAILURE', error: message });
    }
  }, []);

  const value = useMemo<CrawlContextValue>(
    () => ({ state, updateForm, startCrawl }),
    [state, updateForm, startCrawl]
  );

  return <CrawlContext.Provider value={value}>{children}</CrawlContext.Provider>;
};

export function useCrawlState(): { state: CrawlState } {
  const ctx = useContext(CrawlContext);
  if (!ctx) throw new Error('useCrawlState must be used within a CrawlProvider');
  return { state: ctx.state };
}

export function useCrawlDispatch(): {
  updateForm: CrawlContextValue['updateForm'];
  startCrawl: CrawlContextValue['startCrawl'];
} {
  const ctx = useContext(CrawlContext);
  if (!ctx) throw new Error('useCrawlDispatch must be used within a CrawlProvider');
  return { updateForm: ctx.updateForm, startCrawl: ctx.startCrawl };
}