import { useEffect } from "react";
import { useGameSession } from "../../state/GameSessionContext";

const NOTICE_DURATION_MS = 5600;

export function RunNoticeStack() {
  const { notices, dismissNotice } = useGameSession();

  useEffect(() => {
    const timers = notices.map((notice, index) =>
      window.setTimeout(() => dismissNotice(notice.id), NOTICE_DURATION_MS + index * 350),
    );
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [dismissNotice, notices]);

  if (notices.length === 0) {
    return null;
  }

  return (
    <aside className="run-notice-stack" aria-live="polite" aria-label="Run notifications">
      {notices.map((notice) => (
        <article key={notice.id} className={`run-notice tone-${notice.tone}`}>
          <div className="run-notice-copy">
            <p className="run-notice-title">{notice.title}</p>
            <p>{notice.text}</p>
          </div>
          <button
            type="button"
            className="run-notice-dismiss"
            aria-label={`Dismiss ${notice.title}`}
            onClick={() => dismissNotice(notice.id)}
          >
            x
          </button>
        </article>
      ))}
    </aside>
  );
}
