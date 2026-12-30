import { useState } from 'react';
import { motion } from 'framer-motion';
import { Share2, RefreshCw, Check, Sparkles, Film, Tv, User, Bot, Loader2 } from 'lucide-react';
import type { ChainStep, MediaItem } from '../types';
import { formatTime } from '../utils/format';

export type WinningEntry = ChainStep;

interface VictoryOverlayProps {
  chain: WinningEntry[];
  elapsedMs: number;
  hops: number;
  hintsUsed: number;
  onNewPuzzle: () => void;
  onFindBotPath: (start: MediaItem, end: MediaItem) => Promise<ChainStep[] | null>;
}

export function VictoryOverlay({
  chain,
  elapsedMs,
  hops,
  hintsUsed,
  onNewPuzzle,
  onFindBotPath,
}: VictoryOverlayProps) {
  const [copied, setCopied] = useState(false);
  const [botLoading, setBotLoading] = useState(false);
  const [botChecked, setBotChecked] = useState(false);
  const [botPath, setBotPath] = useState<ChainStep[] | null>(null);

  const startNode = chain[0]?.node;
  const endNode = chain[chain.length - 1]?.node;
  const startName = startNode?.kind === 'media' ? startNode.title : '';
  const endName = endNode?.kind === 'media' ? endNode.title : '';

  async function handleShare() {
    const botHops = botPath ? Math.max(1, botPath.length - 2) : null;
    const botLine =
      botChecked && botHops !== null
        ? hops < botHops
          ? `🤖 Beat Hopper Bot (${botHops} ${botHops === 1 ? 'hop' : 'hops'})`
          : hops === botHops
            ? `🤖 Tied Hopper Bot (${botHops} ${botHops === 1 ? 'hop' : 'hops'})`
            : `🤖 Hopper Bot: ${botHops} ${botHops === 1 ? 'hop' : 'hops'}`
        : botChecked
          ? `🤖 Stumped Hopper Bot!`
          : null;

    const shareText = [
      `HOPPER 🎬`,
      `${startName} ↔ ${endName}`,
      `⏱️ ${formatTime(elapsedMs)} · ${hops} ${hops === 1 ? 'hop' : 'hops'}${
        hintsUsed > 0 ? ` · ${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'}` : ''
      }`,
      ...(botLine ? [botLine] : []),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  }

  async function handleCheckBot() {
    if (botLoading || botChecked) return;
    if (startNode?.kind !== 'media' || endNode?.kind !== 'media') return;
    setBotLoading(true);
    try {
      const result = await onFindBotPath(startNode, endNode);
      setBotPath(result);
    } catch {
      setBotPath(null);
    } finally {
      setBotLoading(false);
      setBotChecked(true);
    }
  }

  const botHops = botPath ? Math.max(1, botPath.length - 2) : null;
  let botVerdict: { text: string; tone: 'win' | 'tie' | 'loss' } | null = null;
  if (botChecked) {
    if (botHops === null) {
      botVerdict = { text: 'You stumped Hopper Bot! (No ≤5-hop path found)', tone: 'win' };
    } else if (hops < botHops) {
      botVerdict = {
        text: `You beat Hopper Bot! (${hops} vs ${botHops} hops)`,
        tone: 'win',
      };
    } else if (hops === botHops) {
      botVerdict = {
        text: `Tied with Hopper Bot! (${botHops} ${botHops === 1 ? 'hop' : 'hops'})`,
        tone: 'tie',
      };
    } else {
      botVerdict = {
        text: `Hopper Bot found a ${botHops}-hop path`,
        tone: 'loss',
      };
    }
  }

  return (
    <motion.div
      className="victory-card"
      initial={{ opacity: 0, scale: 0.96, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
    >
      <div className="victory-header">
        <Sparkles size={20} color="#34d399" />
        <h2 className="victory-title">Connected!</h2>
        <p className="victory-pair">
          {startName} <span>↔</span> {endName}
        </p>
        <div className="victory-stats">
          <div className="stat-pill">
            <div className="stat-num">{formatTime(elapsedMs)}</div>
            <div className="stat-label">Time</div>
          </div>
          <div className="stat-pill">
            <div className="stat-num">{hops}</div>
            <div className="stat-label">{hops === 1 ? 'Hop' : 'Hops'}</div>
          </div>
        </div>
      </div>

      <div className="victory-actions">
        <button className="secondary-btn" onClick={handleShare}>
          {copied ? <Check size={16} color="#34d399" /> : <Share2 size={16} />}
          {copied ? 'Copied Result!' : 'Share Result'}
        </button>
        {!botChecked && (
          <button className="secondary-btn" onClick={handleCheckBot} disabled={botLoading}>
            {botLoading ? <Loader2 size={16} /> : <Bot size={16} color="#818cf8" />}
            {botLoading ? 'Bot thinking...' : "Hopper Bot's Path"}
          </button>
        )}
        <button className="primary-btn" onClick={onNewPuzzle}>
          <RefreshCw size={16} />
          Next Puzzle
        </button>
      </div>

      {botChecked && botVerdict && (
        <motion.div
          className={`bot-panel ${botVerdict.tone}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="bot-header">
            <Bot size={16} />
            <span>{botVerdict.text}</span>
          </div>
          {botPath && (
            <div className="bot-trail">
              {botPath.map((entry, idx) => (
                <div key={`bot-${entry.node.id}-${idx}`} className="victory-step">
                  <span className="victory-step-icon">
                    {entry.node.kind === 'person' ? (
                      <User size={13} />
                    ) : entry.node.mediaType === 'tv' ? (
                      <Tv size={13} />
                    ) : (
                      <Film size={13} />
                    )}
                  </span>
                  <span className="victory-step-name">
                    {entry.node.kind === 'media' ? entry.node.title : entry.node.name}
                  </span>
                  {entry.node.kind === 'media' && entry.node.year && (
                    <span className="victory-step-meta">{entry.node.year}</span>
                  )}
                  {entry.role && <span className="victory-step-role">{entry.role}</span>}
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      <div className="victory-chain-scroll">
        <div className="chain-section-label">Your Path</div>
        {chain.map((entry, idx) => {
          const isAnchor = idx === 0 || idx === chain.length - 1;
          const node = entry.node;
          return (
            <div key={`${node.id}-${idx}`} className={`victory-step ${isAnchor ? 'anchor' : ''}`}>
              <span className="victory-step-icon">
                {node.kind === 'person' ? (
                  <User size={13} />
                ) : node.mediaType === 'tv' ? (
                  <Tv size={13} />
                ) : (
                  <Film size={13} />
                )}
              </span>
              <span className="victory-step-name">
                {node.kind === 'media' ? node.title : node.name}
              </span>
              {node.kind === 'media' && node.year && (
                <span className="victory-step-meta">{node.year}</span>
              )}
              {entry.role && <span className="victory-step-role">{entry.role}</span>}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
