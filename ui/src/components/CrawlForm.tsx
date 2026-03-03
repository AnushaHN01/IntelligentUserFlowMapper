import React, { useCallback, useMemo } from 'react';
import { AuthType, useCrawlDispatch, useCrawlState } from '../state/CrawlContext';

export const CrawlForm: React.FC = React.memo(() => {
  const { state } = useCrawlState();
  const { updateForm, startCrawl } = useCrawlDispatch();

  const { form } = state;

  const onChange = useCallback(
    (field: keyof typeof form) =>
      (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        updateForm({ [field]: event.target.value });
      },
    [updateForm]
  );

  const authType = form.authType;

  const onAuthTypeChange = useCallback(
    (event: React.ChangeEvent<HTMLSelectElement>) => {
      const next = event.target.value as AuthType;
      updateForm({ authType: next });
    },
    [updateForm]
  );

  const urlError = useMemo(() => {
    if (!form.url.trim()) return null;
    if (!form.url.startsWith('http://') && !form.url.startsWith('https://')) {
      return 'URL must start with https:// or http://';
    }
    try {
      new URL(form.url);
      return null;
    } catch {
      return 'Please enter a valid URL e.g. https://example.com';
    }
  }, [form.url]);

  const isUrlValid = useMemo(() => {
    if (!form.url.trim()) return false;
    try {
      new URL(form.url);
      return true;
    } catch {
      return false;
    }
  }, [form.url]);

  const isAuthValid = useMemo(() => {
    if (authType === 'none') return true;
    if (authType === 'username_password') {
      return Boolean(form.username.trim()) && Boolean(form.password.trim());
    }
    if (authType === 'token') {
      return Boolean(form.token.trim());
    }
    return false;
  }, [authType, form.username, form.password, form.token]);

  const canSubmit = isUrlValid && isAuthValid && !state.loading;

  const handleSubmit = useCallback(
    (event: React.FormEvent) => {
      event.preventDefault();
      if (!canSubmit) return;
      startCrawl();
    },
    [canSubmit, startCrawl]
  );

  return (
    <form className="crawl-form" onSubmit={handleSubmit} noValidate>
      <label className="field">
        <span className="field-label">Website URL</span>
        <input
          type="url"
          className={`field-input ${form.url && !isUrlValid ? 'field-input--error' : ''}`}
          placeholder="https://example.com"
          value={form.url}
          onChange={onChange('url')}
          required
        />
        {urlError && (
          <span className="hint-text error-text">{urlError}</span>
        )}
      </label>

      <label className="field">
        <span className="field-label">Authentication Type</span>
        <select
          value={authType}
          onChange={onAuthTypeChange}
          className="field-input"
        >
          <option value="none">None</option>
          <option value="username_password">Username &amp; Password</option>
          <option value="token">Bearer Token</option>
        </select>
      </label>

      {authType === 'username_password' && (
        <div className="inline-fields">
          <label className="field">
            <span className="field-label">Username</span>
            <input
              type="text"
              className="field-input"
              value={form.username}
              onChange={onChange('username')}
              required
            />
          </label>
          <label className="field">
            <span className="field-label">Password</span>
            <input
              type="password"
              className="field-input"
              value={form.password}
              onChange={onChange('password')}
              required
            />
          </label>
        </div>
      )}

      {authType === 'token' && (
        <label className="field">
          <span className="field-label">Bearer Token</span>
          <textarea
            className="field-input"
            rows={3}
            value={form.token}
            onChange={onChange('token')}
            required
          />
          <span className="hint-text">Required when using bearer token auth.</span>
        </label>
      )}

      <button type="submit" className="primary-button" disabled={!canSubmit}>
        {state.loading ? 'Analyzing…' : 'Start Crawl'}
      </button>
    </form>
  );
});