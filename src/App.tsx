import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpDown,
  Clock,
  Database,
  Film,
  History,
  Lightbulb,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Tv,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { demoProvider } from './data/demoData';
import { createTmdbProvider } from './data/tmdb';
import type {
  ChainNode,
  CompletedRun,
  DataProvider,
  FilterMode,
  HintSuggestion,
  MediaItem,
  PersonItem,
  PlayMode,
} from './types';
import { formatTime } from './utils/format';
import { sound } from './utils/sound';
import { ChainCard } from './components/ChainCard';
import { SettingsModal } from './components/SettingsModal';
import { VictoryOverlay, type WinningEntry } from './components/VictoryOverlay';

interface ChainEntry {
  node: ChainNode;
  role?: string;
}

const STORAGE_KEY_TMDB = 'hopper_tmdb_key';
const STORAGE_KEY_HISTORY = 'hopper_history_v1';
const STORAGE_KEY_SOUND = 'hopper_sound_v1';

function loadHistory(): CompletedRun[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
    return raw ? (JSON.parse(raw) as CompletedRun[]) : [];
  } catch {
    return [];
  }
}

const ENV_TMDB_KEY = (import.meta.env.VITE_TMDB_API_KEY as string | undefined) ?? '';
const USE_SERVER_PROXY = import.meta.env.PROD && !ENV_TMDB_KEY;

export default function App() {
  const [tmdbKey, setTmdbKey] = useState<string>(
    () => localStorage.getItem(STORAGE_KEY_TMDB) ?? ENV_TMDB_KEY,
  );
  const provider: DataProvider = useMemo(() => {
    if (tmdbKey.trim()) return createTmdbProvider(tmdbKey, false);
    if (USE_SERVER_PROXY) return createTmdbProvider('', true);
    return demoProvider;
  }, [tmdbKey]);

  const [filter, setFilter] = useState<FilterMode>('all');
  const [playMode, setPlayMode] = useState<PlayMode>('standard');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEY_SOUND) !== 'off',
  );
  const [loadingPuzzle, setLoadingPuzzle] = useState(true);
  const [puzzleError, setPuzzleError] = useState<string | null>(null);

  const [startChain, setStartChain] = useState<ChainEntry[]>([]);
  const [endChain, setEndChain] = useState<ChainEntry[]>([]);
  const [activeSide, setActiveSide] = useState<'start' | 'end'>('start');
  const [flipCount, setFlipCount] = useState(0);

  // Timer, Ready gate & Snap-win animation
  const [hasStarted, setHasStarted] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [snappingWin, setSnappingWin] = useState(false);
  const [wonChain, setWonChain] = useState<WinningEntry[] | null>(null);

  // Search & feedback
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Array<MediaItem | PersonItem>>([]);
  const [searching, setSearching] = useState(false);
  const [validating, setValidating] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [hints, setHints] = useState<HintSuggestion[] | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);

  // Modals & history
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<CompletedRun[]>(loadHistory);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const activeChain = activeSide === 'start' ? startChain : endChain;
  const targetChain = activeSide === 'start' ? endChain : startChain;
  const activeTip = activeChain[activeChain.length - 1]?.node;
  const targetTip = targetChain[targetChain.length - 1]?.node;

  const currentHops = useMemo(() => {
    return Math.max(0, startChain.length + endChain.length - 2);
  }, [startChain.length, endChain.length]);

  const startNewPuzzle = useCallback(
    async (nextFilter: FilterMode = filter, nextProvider: DataProvider = provider) => {
      setLoadingPuzzle(true);
      setPuzzleError(null);
      setWonChain(null);
      setSnappingWin(false);
      setQuery('');
      setResults([]);
      setErrorMsg(null);
      setHints(null);
      setHintsUsed(0);
      setActiveSide('start');
      setHasStarted(false);
      setStartedAt(null);
      setElapsedMs(0);

      try {
        const [startMedia, endMedia] = await nextProvider.getPair(nextFilter);
        setStartChain([{ node: startMedia }]);
        setEndChain([{ node: endMedia }]);
      } catch (err) {
        setPuzzleError(err instanceof Error ? err.message : 'Failed to load puzzle.');
      } finally {
        setLoadingPuzzle(false);
      }
    },
    [filter, provider],
  );

  // Initial load & reload when provider or filter changes
  useEffect(() => {
    void startNewPuzzle(filter, provider);
  }, [filter, provider, startNewPuzzle]);

  function handleStartRun() {
    if (hasStarted || loadingPuzzle) return;
    sound.start(soundEnabled);
    setHasStarted(true);
    setStartedAt(Date.now());
    setElapsedMs(0);
    setTimeout(() => searchInputRef.current?.focus(), 60);
  }

  function toggleSound() {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem(STORAGE_KEY_SOUND, next ? 'on' : 'off');
      return next;
    });
  }

  // Live timer (ticks whole seconds cleanly)
  useEffect(() => {
    if (!hasStarted || !startedAt || wonChain || snappingWin || loadingPuzzle) return;
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 250);
    return () => window.clearInterval(id);
  }, [hasStarted, startedAt, wonChain, snappingWin, loadingPuzzle]);

  // Global Tab shortcut to flip ends immediately during an active run
  useEffect(() => {
    if (!hasStarted || wonChain || snappingWin || loadingPuzzle || showSettings || showHistory) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        sound.flip(soundEnabled);
        setActiveSide((prev) => (prev === 'start' ? 'end' : 'start'));
        setFlipCount((c) => c + 1);
        setQuery('');
        setResults([]);
        setErrorMsg(null);
        setHints(null);
        setTimeout(() => searchInputRef.current?.focus(), 60);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasStarted, wonChain, snappingWin, loadingPuzzle, showSettings, showHistory, soundEnabled]);

  // Debounced search (supports Roles mode and Standard Actor+Character Assist)
  useEffect(() => {
    if (!activeTip || wonChain || snappingWin) {
      setResults([]);
      return;
    }
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const delay = provider.mode === 'demo' ? 40 : playMode === 'roles' ? 80 : 210;
    const timer = window.setTimeout(async () => {
      try {
        let list: Array<MediaItem | PersonItem> = [];
        if (activeTip.kind === 'media') {
          if (playMode === 'roles') {
            list = await provider.searchRolesInMedia(activeTip, trimmed);
          } else {
            // Standard mode: Actor + Character Assist!
            const [roleHits, peopleHits] = await Promise.all([
              provider.searchRolesInMedia(activeTip, trimmed),
              provider.searchPeople(trimmed),
            ]);
            const byId = new Map<string, PersonItem>();
            for (const r of roleHits) byId.set(r.id, r);
            for (const p of peopleHits) {
              if (!byId.has(p.id)) byId.set(p.id, p);
            }
            list = Array.from(byId.values()).slice(0, 8);
          }
        } else {
          list = await provider.searchMedia(trimmed);
        }

        if (!cancelled) {
          setResults(list);
          setHighlightIdx(0);
        }
      } catch {
        if (!cancelled) setResults([]);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, delay);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, activeTip, provider, wonChain, snappingWin, playMode]);

  function handleFlip() {
    if (wonChain || snappingWin) return;
    sound.flip(soundEnabled);
    setActiveSide((prev) => (prev === 'start' ? 'end' : 'start'));
    setFlipCount((c) => c + 1);
    setQuery('');
    setResults([]);
    setErrorMsg(null);
    setHints(null);
    setTimeout(() => searchInputRef.current?.focus(), 80);
  }

  function handleUndo() {
    if (wonChain || snappingWin) return;
    if (activeSide === 'start' && startChain.length > 1) {
      setStartChain((prev) => prev.slice(0, -1));
    } else if (activeSide === 'end' && endChain.length > 1) {
      setEndChain((prev) => prev.slice(0, -1));
    }
    setErrorMsg(null);
    setHints(null);
    searchInputRef.current?.focus();
  }

  async function handleHint() {
    if (!activeTip || wonChain || snappingWin) return;
    const usedIds = new Set([...startChain, ...endChain].map((e) => e.node.id));
    try {
      const list = await provider.getHints(activeTip, usedIds, playMode);
      setHints(list);
      setHintsUsed((n) => n + 1);
    } catch {
      setErrorMsg('Could not load hints right now.');
    }
  }

  function finalizeWin(fullChain: WinningEntry[]) {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const finalMs = startedAt ? Date.now() - startedAt : elapsedMs;
    setElapsedMs(finalMs);
    setQuery('');
    setResults([]);
    setErrorMsg(null);
    setHints(null);
    sound.win(soundEnabled);
    setSnappingWin(true);

    const hops = Math.max(1, fullChain.length - 2);
    const startNode = fullChain[0]?.node;
    const endNode = fullChain[fullChain.length - 1]?.node;
    const run: CompletedRun = {
      id: `${Date.now()}`,
      startTitle: startNode?.kind === 'media' ? startNode.title : '',
      endTitle: endNode?.kind === 'media' ? endNode.title : '',
      elapsedMs: finalMs,
      hops,
      hintsUsed,
      completedAt: Date.now(),
      mode: provider.mode,
    };
    setHistory((prev) => {
      const updated = [run, ...prev].slice(0, 30);
      localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(updated));
      return updated;
    });

    window.setTimeout(() => {
      setSnappingWin(false);
      setWonChain(fullChain);
    }, 560);
  }

  async function handleSelectCandidate(candidate: MediaItem | PersonItem) {
    if (!activeTip || !targetTip || validating || wonChain) return;

    if (activeChain.some((e) => e.node.id === candidate.id)) {
      sound.miss(soundEnabled);
      setErrorMsg(
        `${candidate.kind === 'media' ? candidate.title : candidate.name} is already in this chain.`,
      );
      setShakeKey((k) => k + 1);
      return;
    }

    setValidating(true);
    setErrorMsg(null);

    try {
      const check = await provider.checkConnection(activeTip, candidate);
      if (!check.connected) {
        sound.miss(soundEnabled);
        const candLabel = candidate.kind === 'media' ? candidate.title : candidate.name;
        const tipLabel = activeTip.kind === 'media' ? activeTip.title : activeTip.name;
        setErrorMsg(
          check.reason ??
            (activeTip.kind === 'media'
              ? `${candLabel} isn't credited in ${tipLabel}.`
              : `${tipLabel} isn't credited in ${candLabel}.`),
        );
        setShakeKey((k) => k + 1);
        return;
      }

      const newEntry: ChainEntry = { node: candidate, role: check.role };
      const updatedActive = [...activeChain, newEntry];

      // Check 1: Did we land on a node already in the target chain?
      const matchIdx = targetChain.findIndex((e) => e.node.id === candidate.id);
      if (matchIdx !== -1) {
        const targetPrefix = targetChain.slice(0, matchIdx);
        const merged =
          activeSide === 'start'
            ? [...updatedActive, ...targetPrefix.reverse()]
            : [...targetPrefix, ...updatedActive.reverse()];
        finalizeWin(merged);
        return;
      }

      // Check 2: Does this candidate directly connect to the tip of the target chain?
      if (candidate.kind !== targetTip.kind) {
        const bridgeCheck = await provider.checkConnection(candidate, targetTip);
        if (bridgeCheck.connected) {
          const reversedTarget = [...targetChain].reverse();
          if (reversedTarget[0] && !reversedTarget[0].role && bridgeCheck.role) {
            reversedTarget[0] = { ...reversedTarget[0], role: bridgeCheck.role };
          }
          const merged =
            activeSide === 'start'
              ? [...updatedActive, ...reversedTarget]
              : [...targetChain, ...updatedActive.reverse()];
          finalizeWin(merged);
          return;
        }
      }

      // Not connected yet — append to active chain and keep going
      sound.link(soundEnabled, currentHops);
      if (activeSide === 'start') {
        setStartChain(updatedActive);
      } else {
        setEndChain(updatedActive);
      }
      setQuery('');
      setResults([]);
      setHints(null);
      searchInputRef.current?.focus();
    } catch {
      setErrorMsg('Could not verify credit right now. Try again.');
    } finally {
      setValidating(false);
    }
  }

  function handleSaveApiKey(key: string) {
    setTmdbKey(key);
    if (key) {
      localStorage.setItem(STORAGE_KEY_TMDB, key);
    } else {
      localStorage.removeItem(STORAGE_KEY_TMDB);
    }
  }

  const placeholderText = activeTip
    ? activeTip.kind === 'media'
      ? playMode === 'roles'
        ? `Search a character in ${activeTip.title}...`
        : `Search an actor or character in ${activeTip.title}...`
      : `Search a movie or TV show with ${activeTip.name}...`
    : 'Loading...';

  const topAnchorPoster =
    hasStarted && !wonChain
      ? (activeSide === 'start' ? startChain[0]?.node : endChain[0]?.node)?.kind === 'media'
        ? ((activeSide === 'start' ? startChain[0]?.node : endChain[0]?.node) as MediaItem)
            .posterUrl
        : undefined
      : undefined;

  const bottomAnchorPoster =
    hasStarted && !wonChain
      ? (activeSide === 'start' ? endChain[0]?.node : startChain[0]?.node)?.kind === 'media'
        ? ((activeSide === 'start' ? endChain[0]?.node : startChain[0]?.node) as MediaItem)
            .posterUrl
        : undefined
      : undefined;

  const bestRun = useMemo(() => {
    if (history.length === 0) return null;
    return history.reduce((best, r) => (r.elapsedMs < best.elapsedMs ? r : best), history[0]);
  }, [history]);

  const sidesOrder: Array<'start' | 'end'> =
    activeSide === 'start' ? ['start', 'end'] : ['end', 'start'];

  return (
    <>
      {/* Ambient poster lighting that inverts with Flip */}
      <div className="ambient-layer" aria-hidden="true">
        {topAnchorPoster && (
          <div
            className="ambient-orb top"
            style={{ backgroundImage: `url(${topAnchorPoster})` }}
          />
        )}
        {bottomAnchorPoster && (
          <div
            className="ambient-orb bottom"
            style={{ backgroundImage: `url(${bottomAnchorPoster})` }}
          />
        )}
      </div>

      <div className="app-shell">
        {/* Header */}
        <header className="top-bar">
          <div className="brand">
            <h1 className="brand-title">Hopper</h1>
            <span className={`mode-pill ${provider.mode === 'tmdb' ? 'live' : ''}`}>
              {provider.mode === 'tmdb' ? 'TMDB Live' : 'Demo Mode'}
            </span>
          </div>

          <div className="top-actions">
            <button
              className="icon-btn"
              onClick={toggleSound}
              title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
            >
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>
            <button className="icon-btn" onClick={() => setShowHistory(true)} title="Run History">
              <History size={15} />
              <span className="btn-label-desktop">Stats</span>
            </button>
            <button className="icon-btn" onClick={() => setShowSettings(true)} title="Data Source">
              <Database size={15} />
              <span className="btn-label-desktop">
                {provider.mode === 'tmdb' ? 'TMDB' : 'Connect TMDB'}
              </span>
            </button>
          </div>
        </header>

        {/* Timer & Controls */}
        <section className="status-strip">
          <div className="timer-box">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Clock size={16} color={wonChain || snappingWin ? '#34d399' : '#f59e0b'} />
              <span className={`timer-value ${wonChain || snappingWin ? 'won' : ''}`}>
                {formatTime(elapsedMs)}
              </span>
            </div>
            <span className="hop-counter">
              {wonChain ? Math.max(1, wonChain.length - 2) : currentHops}{' '}
              {(wonChain ? Math.max(1, wonChain.length - 2) : currentHops) === 1 ? 'hop' : 'hops'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div className="filter-group" role="group" aria-label="Play mode">
              {(['standard', 'roles'] as PlayMode[]).map((m) => (
                <button
                  key={m}
                  className={`filter-btn ${playMode === m ? 'active' : ''}`}
                  onClick={() => {
                    setPlayMode(m);
                    setQuery('');
                    setResults([]);
                    setErrorMsg(null);
                    setHints(null);
                  }}
                  title={
                    m === 'roles'
                      ? 'Roles Mode: name characters instead of actors'
                      : 'Standard Mode: search by actor or character name'
                  }
                >
                  {m === 'standard' ? 'Standard' : 'Roles'}
                </button>
              ))}
            </div>

            <div className="filter-group" role="group" aria-label="Media filter">
              {(['all', 'movie', 'tv'] as FilterMode[]).map((mode) => (
                <button
                  key={mode}
                  className={`filter-btn ${filter === mode ? 'active' : ''}`}
                  onClick={() => setFilter(mode)}
                >
                  {mode === 'all' ? 'All' : mode === 'movie' ? 'Movies' : 'TV'}
                </button>
              ))}
            </div>

            <button
              className="icon-btn"
              onClick={() => void startNewPuzzle()}
              disabled={loadingPuzzle}
              title="New Random Pair"
            >
              <RefreshCw size={14} className={loadingPuzzle ? 'spin' : ''} />
              <span>New</span>
            </button>
          </div>
        </section>

      {/* Main Board */}
      {loadingPuzzle ? (
        <div
          className="chain-panel"
          style={{ alignItems: 'center', justifyContent: 'center', minHeight: 240 }}
        >
          <Loader2 size={24} color="#f59e0b" />
          <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Picking two well-known titles...
          </span>
        </div>
      ) : puzzleError ? (
        <div className="chain-panel">
          <div className="feedback-banner error">{puzzleError}</div>
          <button className="primary-btn" onClick={() => void startNewPuzzle()}>
            Try Again
          </button>
        </div>
      ) : !hasStarted && startChain[0]?.node.kind === 'media' && endChain[0]?.node.kind === 'media' ? (
        <motion.section
          className="ready-card"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <span className="ready-kicker">Next Connection</span>
          <h2 className="ready-heading">Ready to bridge these two?</h2>

          <div className="ready-teasers">
            {[
              { label: 'Start', item: startChain[0].node },
              { label: 'Finish', item: endChain[0].node },
            ].map(({ label, item }, i) => (
              <div key={label} style={{ display: 'contents' }}>
                {i === 1 && <span className="ready-bridge">↔</span>}
                <div className="teaser-tile">
                  <div className="teaser-poster">
                    {item.posterUrl ? (
                      <img src={item.posterUrl} alt="" aria-hidden="true" />
                    ) : item.mediaType === 'tv' ? (
                      <Tv size={22} color="#636878" />
                    ) : (
                      <Film size={22} color="#636878" />
                    )}
                  </div>
                  <span className="teaser-label">{label}</span>
                  <span className="teaser-hint">
                    {item.mediaType === 'tv' ? 'TV Series' : 'Film'}
                    {item.year ? ` · ${item.year}` : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <button className="primary-btn" onClick={handleStartRun} autoFocus>
            <Play size={16} fill="currentColor" />
            Start Run
          </button>
        </motion.section>
      ) : wonChain ? (
        <VictoryOverlay
          chain={wonChain}
          elapsedMs={elapsedMs}
          hops={Math.max(1, wonChain.length - 2)}
          hintsUsed={hintsUsed}
          onNewPuzzle={() => void startNewPuzzle()}
        />
      ) : (
        <main className={`board ${snappingWin ? 'snapping' : ''}`}>
          {sidesOrder.map((side, slotIdx) => {
            const isTop = slotIdx === 0;
            const chain = side === 'start' ? startChain : endChain;
            const label = side === 'start' ? 'Start' : 'Finish';
            // Top panel grows top-to-bottom toward center; bottom panel mirrors bottom-to-top toward center
            const displayChain = isTop
              ? chain.map((entry, origIdx) => ({ entry, origIdx }))
              : [...chain]
                  .map((entry, origIdx) => ({ entry, origIdx }))
                  .reverse();

            return (
              <div key={side} style={{ display: 'contents' }}>
                <motion.section
                  layout
                  layoutId={`chain-panel-${side}`}
                  transition={{ type: 'spring', stiffness: 340, damping: 28 }}
                  className={`chain-panel ${isTop ? 'active-side' : 'target-side'}`}
                  onClick={!isTop ? handleFlip : undefined}
                >
                  {isTop && (
                    <div className="panel-header">
                      <span className="side-badge active">
                        <span className="side-dot" />
                        Building from {label}
                      </span>

                      <div className="panel-actions">
                        <button
                          className="mini-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleHint();
                          }}
                          title="Peek 3 valid connections"
                        >
                          <Lightbulb size={13} />
                          <span>Hint</span>
                        </button>
                        <button
                          className="mini-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUndo();
                          }}
                          disabled={chain.length <= 1}
                          title="Step back one link"
                        >
                          <Undo2 size={13} />
                          <span>Undo</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Nodes in this chain (inverted on bottom so both tips meet in the middle!) */}
                  <div className="chain-track">
                    {displayChain.map(({ entry, origIdx }, renderIdx) => {
                      const isAnchorNode = origIdx === 0;
                      const isTipNode = origIdx === chain.length - 1;
                      return (
                        <motion.div
                          key={`${side}-${entry.node.id}-${origIdx}`}
                          layout
                          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                        >
                          {renderIdx > 0 && (
                            <div className="chain-connector" style={{ marginBottom: 4 }}>
                              <div className={`connector-line ${!isTop ? 'up' : ''}`} />
                            </div>
                          )}
                          <ChainCard
                            node={entry.node}
                            role={entry.role}
                            isAnchor={isAnchorNode}
                            anchorLabel={isAnchorNode ? label : undefined}
                            tipSide={isTipNode ? (isTop ? 'active' : 'target') : undefined}
                            compact={!isAnchorNode && !isTipNode}
                          />
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* Active Search Input (always facing center at bottom of top panel) */}
                  {isTop && (
                    <div className="search-wrap" onClick={(e) => e.stopPropagation()}>
                      <motion.div
                        key={shakeKey}
                        animate={
                          shakeKey > 0 ? { x: [0, -7, 7, -5, 5, 0] } : undefined
                        }
                        transition={{ duration: 0.32 }}
                        className={`search-input-box ${errorMsg ? 'error' : ''}`}
                      >
                        {validating || searching ? (
                          <Loader2 size={17} color="#f59e0b" />
                        ) : (
                          <Search size={17} color="#f59e0b" />
                        )}
                        <input
                          ref={searchInputRef}
                          type="text"
                          className="search-input"
                          placeholder={placeholderText}
                          value={query}
                          onChange={(e) => {
                            setQuery(e.target.value);
                            setErrorMsg(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'ArrowDown' && results.length > 0) {
                              e.preventDefault();
                              setHighlightIdx((i) => (i + 1) % results.length);
                            } else if (e.key === 'ArrowUp' && results.length > 0) {
                              e.preventDefault();
                              setHighlightIdx((i) => (i - 1 + results.length) % results.length);
                            } else if (e.key === 'Enter') {
                              e.preventDefault();
                              if (results.length > 0) {
                                const chosen = results[highlightIdx] ?? results[0];
                                if (chosen) void handleSelectCandidate(chosen);
                              } else if (
                                playMode === 'roles' &&
                                activeTip?.kind === 'media' &&
                                query.trim()
                              ) {
                                sound.miss(soundEnabled);
                                setErrorMsg(
                                  `No featured character matching "${query.trim()}" in ${activeTip.title}.`,
                                );
                                setShakeKey((k) => k + 1);
                              }
                            } else if (e.key === 'Escape') {
                              setQuery('');
                              setResults([]);
                            }
                          }}
                        />
                        {query && (
                          <button
                            onClick={() => {
                              setQuery('');
                              setResults([]);
                              searchInputRef.current?.focus();
                            }}
                            aria-label="Clear search"
                            style={{ color: 'var(--text-dim)' }}
                          >
                            <X size={15} />
                          </button>
                        )}
                      </motion.div>

                      {/* Autocomplete Dropdown */}
                      <AnimatePresence>
                        {results.length > 0 && (
                          <motion.div
                            className="search-dropdown"
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.12 }}
                          >
                            {results.map((item, idx) => (
                              <button
                                key={item.id}
                                className={`search-option ${idx === highlightIdx ? 'highlighted' : ''}`}
                                onMouseEnter={() => setHighlightIdx(idx)}
                                onClick={() => void handleSelectCandidate(item)}
                              >
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div className="node-title" style={{ fontSize: '0.94rem' }}>
                                    {item.kind === 'media'
                                      ? item.title
                                      : playMode === 'roles' && item.matchedCharacter
                                        ? item.matchedCharacter
                                        : item.name}
                                  </div>
                                  <div className="node-meta">
                                    {item.kind === 'media' ? (
                                      <>
                                        <span className="kind-tag">
                                          {item.mediaType === 'tv' ? 'TV' : 'Film'}
                                        </span>
                                        {item.year && <span>{item.year}</span>}
                                      </>
                                    ) : playMode === 'roles' ? (
                                      <span className="role-badge">Character</span>
                                    ) : item.matchedCharacter ? (
                                      <span className="role-badge">
                                        Role: {item.matchedCharacter}
                                      </span>
                                    ) : (
                                      item.knownFor && <span>{item.knownFor}</span>
                                    )}
                                  </div>
                                </div>
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Inline Error */}
                      {errorMsg && <div className="feedback-banner error">{errorMsg}</div>}

                      {/* Inline Hints */}
                      {hints && hints.length > 0 && (
                        <div className="feedback-banner hint">
                          <Lightbulb size={14} />
                          <span>Try:</span>
                          {hints.map((h) => (
                            <span key={h.label} className="hint-chip">
                              {h.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Mirrored Target Footer at bottom of bottom panel */}
                  {!isTop && (
                    <div className="panel-header" style={{ marginTop: 2 }}>
                      <span className="side-badge target">
                        <span className="side-dot" />
                        Target · {label}
                      </span>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-dim)' }}>
                        Click anywhere here to flip
                      </span>
                    </div>
                  )}
                </motion.section>

                {/* Playful Flip Divider between Top & Bottom */}
                {isTop && (
                  <div className="flip-divider">
                    <div className="divider-line" />
                    {snappingWin ? (
                      <motion.div
                        className="snap-pill"
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                      >
                        <Sparkles size={16} />
                        <span>Connected!</span>
                      </motion.div>
                    ) : (
                      <motion.button
                        className="flip-btn"
                        onClick={handleFlip}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.94 }}
                      >
                        <motion.span
                          animate={{ rotate: flipCount * 180 }}
                          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                          style={{ display: 'inline-flex' }}
                        >
                          <ArrowUpDown size={15} color="#f59e0b" />
                        </motion.span>
                        <span>Flip Ends</span>
                        <span className="kbd-hint">Tab</span>
                      </motion.button>
                    )}
                    <div className="divider-line" />
                  </div>
                )}
              </div>
            );
          })}
        </main>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          apiKey={tmdbKey}
          onSaveApiKey={handleSaveApiKey}
          onClose={() => setShowSettings(false)}
        />
      )}

      {/* Stats / History Modal */}
      {showHistory && (
        <div className="modal-backdrop" onClick={() => setShowHistory(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Your Runs</h2>
              <button className="mini-btn" onClick={() => setShowHistory(false)}>
                <X size={16} />
              </button>
            </div>

            <div className="victory-stats" style={{ marginTop: 0 }}>
              <div className="stat-pill">
                <div className="stat-num">{history.length}</div>
                <div className="stat-label">Solved</div>
              </div>
              <div className="stat-pill">
                <div className="stat-num">{bestRun ? formatTime(bestRun.elapsedMs) : '—'}</div>
                <div className="stat-label">Best Time</div>
              </div>
            </div>

            {history.length === 0 ? (
              <p className="helper-text" style={{ textAlign: 'center', padding: '12px 0' }}>
                Complete your first connection to see your speedrun history here.
              </p>
            ) : (
              <div className="history-list">
                {history.map((run) => (
                  <div key={run.id} className="history-row">
                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {run.startTitle} ↔ {run.endTitle}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {run.hops} {run.hops === 1 ? 'hop' : 'hops'} ·{' '}
                        {run.mode === 'tmdb' ? 'TMDB' : 'Demo'}
                      </div>
                    </div>
                    <span
                      style={{
                        fontFamily: "'JetBrains Mono', monospace",
                        fontWeight: 600,
                        color: 'var(--emerald)',
                        flexShrink: 0,
                      }}
                    >
                      {formatTime(run.elapsedMs)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      </div>
    </>
  );
}
