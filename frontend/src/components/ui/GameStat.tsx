import type { ReactNode } from "react";

export type GameIconName =
  | "status"
  | "hp"
  | "gold"
  | "luck"
  | "floor"
  | "level"
  | "corruption"
  | "ward"
  | "soul"
  | "score"
  | "ending"
  | "xp";

function joinClasses(...classes: Array<string | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

function renderIconGlyph(name: GameIconName) {
  switch (name) {
    case "status":
      return (
        <>
          <path
            d="M6.4 4.4 12 10l-1.8 1.8-5.6-5.6 1.8-1.8Zm11.2 0 1.8 1.8-5.6 5.6L12 10l5.6-5.6Z"
            fill="currentColor"
            opacity="0.82"
          />
          <path
            d="m10.2 11.8-5.3 5.3m8.9-5.3 5.3 5.3M7.5 19.2l-2.7-2.7m11.4 2.7 2.7-2.7"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </>
      );
    case "hp":
      return (
        <path
          d="M12 20.2 10.4 18.8C5.1 14.1 2.2 11.4 2.2 7.9 2.2 5 4.4 2.8 7.3 2.8c1.8 0 3.6.8 4.7 2.2 1.1-1.4 2.9-2.2 4.7-2.2 2.9 0 5.1 2.2 5.1 5.1 0 3.5-2.9 6.2-8.2 10.9L12 20.2Z"
          fill="currentColor"
        />
      );
    case "gold":
      return (
        <>
          <ellipse cx="12" cy="6.4" rx="6.3" ry="2.6" fill="currentColor" opacity="0.95" />
          <path
            d="M5.7 6.4v4.8c0 1.4 2.8 2.6 6.3 2.6s6.3-1.2 6.3-2.6V6.4"
            fill="currentColor"
            opacity="0.55"
          />
          <ellipse cx="12" cy="11.2" rx="6.3" ry="2.6" fill="currentColor" opacity="0.32" />
          <path
            d="M5.7 11.2V16c0 1.4 2.8 2.6 6.3 2.6s6.3-1.2 6.3-2.6v-4.8"
            fill="currentColor"
            opacity="0.7"
          />
          <ellipse cx="12" cy="16" rx="6.3" ry="2.6" fill="currentColor" />
        </>
      );
    case "luck":
      return (
        <>
          <path
            d="m12 2.7 2.2 5.2 5.7.5-4.3 3.6 1.3 5.5L12 14.6l-4.9 2.9 1.3-5.5L4 8.4l5.7-.5L12 2.7Z"
            fill="currentColor"
          />
          <circle cx="12" cy="10.8" r="1.2" fill="#071018" opacity="0.72" />
        </>
      );
    case "floor":
      return (
        <>
          <path
            d="M4 18h4v-4h4v-4h4V6h4"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
          />
          <path
            d="M4 18h16"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.6"
            opacity="0.45"
          />
        </>
      );
    case "level":
      return (
        <>
          <path
            d="M12 3.3 18.6 7v4.8c0 4-2.3 6.9-6.6 9-4.3-2.1-6.6-5-6.6-9V7L12 3.3Z"
            fill="currentColor"
            opacity="0.2"
          />
          <path
            d="M12 3.3 18.6 7v4.8c0 4-2.3 6.9-6.6 9-4.3-2.1-6.6-5-6.6-9V7L12 3.3Z"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
          <path
            d="m9.1 10.2 2.9-3 2.9 3M12 7.4v7.1"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </>
      );
    case "corruption":
      return (
        <>
          <path
            d="M12 3.2c3.1 4 5.8 6.8 5.8 10.4A5.8 5.8 0 0 1 12 19.4a5.8 5.8 0 0 1-5.8-5.8c0-3.6 2.7-6.4 5.8-10.4Z"
            fill="currentColor"
            opacity="0.18"
          />
          <path
            d="M12 3.2c3.1 4 5.8 6.8 5.8 10.4A5.8 5.8 0 0 1 12 19.4a5.8 5.8 0 0 1-5.8-5.8c0-3.6 2.7-6.4 5.8-10.4Z"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
          <path
            d="m13.8 8.5-2.7 3.4h2.2l-3 4.2"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </>
      );
    case "ward":
      return (
        <>
          <path
            d="M12 3.4 18.2 6v5.1c0 4.2-2.4 7.1-6.2 9.2-3.8-2.1-6.2-5-6.2-9.2V6L12 3.4Z"
            fill="currentColor"
            opacity="0.2"
          />
          <path
            d="M12 3.4 18.2 6v5.1c0 4.2-2.4 7.1-6.2 9.2-3.8-2.1-6.2-5-6.2-9.2V6L12 3.4Z"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
          <path
            d="M12 7.2v8m-3-4h6"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </>
      );
    case "soul":
      return (
        <>
          <circle cx="12" cy="12.4" r="5.5" fill="currentColor" opacity="0.22" />
          <circle
            cx="12"
            cy="12.4"
            r="5.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <path
            d="m12 3 1.6 3.7 4 .4-3 2.4.9 3.9-3.5-2-3.5 2 .9-3.9-3-2.4 4-.4L12 3Z"
            fill="currentColor"
          />
        </>
      );
    case "score":
      return (
        <>
          <path
            d="M8 4.2h8v2.6c0 2.8-1.7 5.2-4 6.1-2.3-.9-4-3.3-4-6.1V4.2Z"
            fill="currentColor"
            opacity="0.22"
          />
          <path
            d="M8 4.2h8v2.6c0 2.8-1.7 5.2-4 6.1-2.3-.9-4-3.3-4-6.1V4.2Zm0 1H4.8c0 2 1 3.7 3 4.7M16 5.2h3.2c0 2-1 3.7-3 4.7M12 13.2V17m-3 2.8h6m-7-3h8"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </>
      );
    case "ending":
      return (
        <>
          <path
            d="M8.1 5.5h7.4A2.5 2.5 0 0 1 18 8v8.3h-8a2.5 2.5 0 0 1-2.5-2.5V5.5h.6Z"
            fill="currentColor"
            opacity="0.18"
          />
          <path
            d="M15.5 5.5A2.5 2.5 0 0 1 18 8v8.3h-8a2.5 2.5 0 0 1-2.5-2.5V6m0 0a2.5 2.5 0 1 0 0 5"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
          <path
            d="M10.5 9.5h4.7m-4.7 3h4.7"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.6"
          />
        </>
      );
    case "xp":
      return (
        <>
          <path
            d="M12 3.5 18 8l-6 12L6 8l6-4.5Z"
            fill="currentColor"
            opacity="0.18"
          />
          <path
            d="M12 3.5 18 8l-6 12L6 8l6-4.5Zm-3.6 4.4h7.2"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </>
      );
  }
}

export function GameIcon({ name, className }: { name: GameIconName; className?: string }) {
  return (
    <span className={joinClasses("game-icon", `game-icon-${name}`, className)} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" role="presentation">
        {renderIconGlyph(name)}
      </svg>
    </span>
  );
}

export function IconStat({
  icon,
  label,
  value,
  className,
}: {
  icon: GameIconName;
  label: string;
  value: ReactNode;
  className?: string;
}) {
  return (
    <article className={joinClasses("icon-stat", `icon-stat-${icon}`, className)}>
      <span className={joinClasses("game-icon-shell", `game-icon-shell-${icon}`)}>
        <GameIcon name={icon} />
      </span>
      <div className="icon-stat-copy">
        <p className="icon-stat-label">{label}</p>
        <p className="icon-stat-value">{value}</p>
      </div>
    </article>
  );
}
