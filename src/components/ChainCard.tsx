import { Film, Tv, User } from 'lucide-react';
import type { ChainNode } from '../types';
import { getInitials } from '../utils/format';

interface ChainCardProps {
  node: ChainNode;
  role?: string;
  isAnchor?: boolean;
  isTip?: boolean;
  compact?: boolean;
}

export function ChainCard({ node, role, isAnchor, isTip, compact }: ChainCardProps) {
  if (node.kind === 'media') {
    return (
      <div className={`node-card ${isAnchor ? 'anchor' : ''} ${isTip ? 'tip' : ''}`}>
        <div
          className="node-avatar"
          style={{
            background: node.posterUrl
              ? '#1e2230'
              : `linear-gradient(135deg, ${node.accentColor ?? '#3b82f6'}, #1e2230)`,
            height: compact ? 42 : 52,
            width: compact ? 32 : 40,
          }}
        >
          {node.posterUrl ? (
            <img src={node.posterUrl} alt={node.title} loading="lazy" />
          ) : (
            <span>{getInitials(node.title)}</span>
          )}
        </div>
        <div className="node-info">
          <div className="node-title">{node.title}</div>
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
            {role && <span>· as {role}</span>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`node-card ${isTip ? 'tip' : ''}`}>
      <div className="node-avatar person">
        {node.profileUrl ? (
          <img src={node.profileUrl} alt={node.name} loading="lazy" />
        ) : (
          <User size={18} color="#9499a8" />
        )}
      </div>
      <div className="node-info">
        <div className="node-title">{node.name}</div>
        <div className="node-meta">
          <span className="kind-tag">Actor</span>
          {role && <span>as {role}</span>}
        </div>
      </div>
    </div>
  );
}
