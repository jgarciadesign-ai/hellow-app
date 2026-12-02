import { useEffect, useRef, useState } from 'react';

export default function LevelBadge({ level }) {
  const [pinned, setPinned] = useState(false);
  const badge = useRef(null);

  useEffect(() => {
    if (!pinned) return;
    function dismiss(event) {
      if (event.key === 'Escape' || (event.type === 'pointerdown' && !badge.current?.contains(event.target))) setPinned(false);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', dismiss);
    };
  }, [pinned]);

  return (
    <div className="level-badge-wrap" ref={badge} data-pinned={pinned}>
      <button
        type="button"
        className="level-badge"
        onClick={() => setPinned(value => !value)}
        aria-expanded={pinned}
        aria-controls="level-badge-details"
        aria-label={`Level ${level.degree}, ${level.title}. Show conversation progress`}
        style={{ '--level-fill': `${level.progressPct}%`, '--level-liquid-opacity': level.progressPct ? 0.75 : 0 }}
      >
        <span className="level-badge-liquid" aria-hidden="true" />
        <span className="level-badge-icon" aria-hidden="true">{level.emoji}</span>
        <span className="level-badge-label">
          <span>{level.title}</span>
          <span className="level-badge-number">Level {level.degree}</span>
        </span>
      </button>
      <div id="level-badge-details" className="level-badge-details">
        <strong>{level.count.toLocaleString()} {level.count === 1 ? 'Conversation' : 'Conversations'}</strong>
        {level.isIconic ? <span>Max level reached</span> : (
          <>
            <span>{level.remaining} to Level {level.nextLevelDegree}</span>
            <strong className="flex items-center gap-1.5"><span aria-hidden="true">{level.nextLevelEmoji}</span>{level.nextLevelTitle}</strong>
          </>
        )}
      </div>
    </div>
  );
}
