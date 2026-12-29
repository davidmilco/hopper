import { useState } from 'react';
import { motion } from 'framer-motion';
import { Share2, RefreshCw, Check, Sparkles, Film, Tv, User } from 'lucide-react';
import type { ChainNode } from '../types';
import { formatTime } from '../utils/format';

export interface WinningEntry {
  node: ChainNode;
  role?: string;
}

interface VictoryOverlayProps {
  chain: WinningEntry[];
  elapsedMs: number;
  hops: number;
  hintsUsed: number;
  onNewPuzzle: () => void;
}

export function VictoryOverlay({
  chain,
  elapsedMs,
  hops,
  hintsUsed,
  onNewPuzzle,
}: VictoryOverlayProps) {
  const [copied, setCopied] = useState(false);

  const startNode = chain[0]?.node;
  const endNode = chain[chain.length - 1]?.node;
  const startName = startNode?.kind === 'media' ? startNode.title : '';
  const endName = endNode?.kind === 'media' ? endNode.title : '';

  async function handleShare() {
    const shareText = [
      `HOPPER 🎬`,
      `${startName} ↔ ${endName}`,
      `⏱️ ${formatTime(elapsedMs)} · ${hops} ${hops === 1 ? 'hop' : 'hops'}${
        hintsUsed > 0 ? ` · ${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'}` : ''
      }`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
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
        <button className="primary-btn" onClick={onNewPuzzle}>
          <RefreshCw size={16} />
          Next Puzzle
        </button>
      </div>

      <div className="victory-chain-scroll">
        {chain.map((entry, idx) => {
          const isAnchor = idx === 0 || idx === chain.length - 1;
          const node = entry.node;
          return (
            <div
              key={`${node.id}-${idx}`}
              className={`victory-step ${isAnchor ? 'anchor' : ''}`}
            >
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
              {entry.role && (
                <span className="victory-step-role">{entry.role}</span>
              )}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
