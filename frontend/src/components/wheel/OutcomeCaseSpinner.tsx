import { forwardRef, useMemo, type CSSProperties } from "react";
import type { WheelSegment } from "../../domain/game";

interface CaseSpinnerItem {
  key: string;
  segmentId: string;
  label: string;
  tone: WheelSegment["tone"];
  color: string;
  chance: number;
}

function buildWeightedPool(segments: WheelSegment[]): CaseSpinnerItem[] {
  if (segments.length === 0) {
    return [];
  }

  const basePool = segments.flatMap((segment) => {
    const repeatCount = Math.max(2, Math.round(segment.chance * 20));
    return Array.from({ length: repeatCount }, (_, index) => ({
      key: `base-${segment.id}-${index}`,
      segmentId: segment.id,
      label: segment.label,
      tone: segment.tone,
      color: segment.color,
      chance: segment.chance,
    }));
  });

  return Array.from({ length: 6 }, (_, cycleIndex) =>
    basePool.map((item, itemIndex) => ({
      ...item,
      key: `cycle-${cycleIndex}-${item.key}-${itemIndex}`,
    })),
  ).flat();
}

function formatPercent(chance: number): string {
  return `${Math.round(chance * 100)}%`;
}

export const OutcomeCaseSpinner = forwardRef<HTMLDivElement, { segments: WheelSegment[] }>(
  ({ segments }, trackRef) => {
    const items = useMemo(() => buildWeightedPool(segments), [segments]);

    return (
      <div className="case-spinner-shell">
        <div className="case-spinner-header">
          <p className="section-kicker">Fate Reel</p>
          <h3>Case Spinner</h3>
          <p>The same odds, shown as a treasure reel sliding beneath the marker.</p>
        </div>

        <div className="case-spinner-window">
          <div className="case-spinner-marker" aria-hidden="true" />
          <div ref={trackRef} className="case-spinner-track">
            {items.length === 0 ? (
              <article className="case-spinner-item case-spinner-item-empty">
                <p>No outcome loaded</p>
              </article>
            ) : (
              items.map((item) => (
                <article
                  key={item.key}
                  className={`case-spinner-item tone-${item.tone}`}
                  data-segment-id={item.segmentId}
                  style={
                    {
                      "--case-accent": item.color,
                    } as CSSProperties
                  }
                >
                  <p className="case-spinner-item-rarity">{item.tone}</p>
                  <strong>{item.label}</strong>
                  <span>{formatPercent(item.chance)}</span>
                </article>
              ))
            )}
          </div>
        </div>
      </div>
    );
  },
);

OutcomeCaseSpinner.displayName = "OutcomeCaseSpinner";
