import { useState } from 'react';
import { X, Check, Database } from 'lucide-react';
import { createTmdbProvider } from '../data/tmdb';

interface SettingsModalProps {
  apiKey: string;
  onSaveApiKey: (key: string) => void;
  onClose: () => void;
}

export function SettingsModal({ apiKey, onSaveApiKey, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState(apiKey);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    const trimmed = draft.trim();
    if (!trimmed) {
      onSaveApiKey('');
      onClose();
      return;
    }

    setTesting(true);
    setError(null);
    try {
      const provider = createTmdbProvider(trimmed);
      await provider.getPair('movie');
      onSaveApiKey(trimmed);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? `Could not connect to TMDB (${err.message}). Check your API key or Read Access Token.`
          : 'Could not connect to TMDB.',
      );
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Database size={18} color="#f59e0b" />
            <h2 className="modal-title">Data Source</h2>
          </div>
          <button className="mini-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div>
          <label className="field-label" htmlFor="tmdb-key">
            TMDB API Key or Read Access Token (Optional)
          </label>
          <input
            id="tmdb-key"
            type="password"
            className="text-input"
            placeholder="Paste your free TMDB key, or leave blank for Demo Mode"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </div>

        <p className="helper-text">
          Leave blank to play in <strong>Demo Mode</strong> (38 curated iconic movies &amp; TV shows,
          instant offline play). To unlock the entire live Movie &amp; TV catalog with posters and
          headshots, grab a free API key at{' '}
          <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noreferrer">
            themoviedb.org/settings/api
          </a>
          . Your key stays in your browser&apos;s local storage.
        </p>

        {error && <div className="feedback-banner error">{error}</div>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          {apiKey && (
            <button
              className="secondary-btn"
              onClick={() => {
                setDraft('');
                onSaveApiKey('');
                onClose();
              }}
            >
              Switch to Demo Mode
            </button>
          )}
          <button className="primary-btn" onClick={handleSave} disabled={testing}>
            <Check size={16} />
            {testing ? 'Testing TMDB...' : draft.trim() ? 'Connect TMDB' : 'Use Demo Mode'}
          </button>
        </div>
      </div>
    </div>
  );
}
