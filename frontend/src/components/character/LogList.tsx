import type { LogEntry } from "../../domain/session/types";

export function LogList({ logs }: { logs: LogEntry[] }) {
  return (
    <section className="panel">
      <div className="panel-header">
        <h2>Run Log</h2>
        <p>Newest event first.</p>
      </div>
      <ul className="log-list">
        {logs.map((entry) => (
          <li key={entry.id} className={`tone-${entry.tone}`}>
            <h4>{entry.title}</h4>
            <p>{entry.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
