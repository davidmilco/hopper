import { Film, Tv, User } from 'lucide-react';
import type { ChainNode } from '../types';
import { getInitials } from '../utils/format';

interface ChainCardProps {
  node: ChainNode;
  role?: string;
  isAnchor?: boolean;
  anchorLabel?: string;
  tipSide?: 'active' | 'target';
  compact?: boolean;
}

export function ChainCard({
  node,
  role,
  isAnchor,
  anchorLabel,
  tipSide,
  compact,
}: ChainCardProps) {
  const cardClasses = [
    'node-card',
    isAnchor ? 'anchor' : '',
    tipSide === 'active' ? 'tip-active' : '',
    tipSide === 'target' ? 'tip-target' : '',
    compact ? 'compact' : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (node.kind === 'media') {
    return (
      <div className={cardClasses}>
        <div
          className="node-avatar"
          style={{
            background: node.posterUrl
              ? '#1e2230'
              : `linear-gradient(135deg, ${node.accentColor ?? '#3b82f6'}, #181c28)`,
          }}
        >
          {node.posterUrl ? (
            <img src={node.posterUrl} alt={node.title} loading="lazy" />
          ) : (
            <span>{getInitials(node.title)}</span>
          )}
        </div>
        <div className="node-info">
          <div className="node-title-row">
            <span className="node-title">{node.title}</span>
            {isAnchor && anchorLabel && <span className="anchor-pill">{anchorLabel}</span>}
          </div>
          <div className="node-meta">
            <span className="kind-tag">
              {node.mediaType === 'tv' ? (
                <Tv size={10} style={{ display: 'inline', marginRight: 3, verticalAlign: '-1px' }} />
              ) : (
                <Film size={10} style={{ display: 'inline', marginRight: 3, verticalAlign: '-1px' }} />
              )}
              {node.mediaType === 'tv' ? 'TV' : 'Film'}
            </span>
            {node.year && <span>{node.year}</span>}
            {role && <span className="role-text">· {role}</span>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cardClasses}>
      <div className="node-avatar person">
        {node.profileUrl ? (
          <img src={node.profileUrl} alt={node.name} loading="lazy" />
        ) : (
          <User size={18} color="#9499a8" />
        )}
      </div>
      <div className="node-info">
        <div className="node-title-row">
          <span className="node-title">{node.name}</span>
        </div>
        <div className="node-meta">
          <span className="kind-tag">Actor</span>
          {role && <span className="role-text">as {role}</span>}
        </div>
      </div>
    </div>
  );
}
