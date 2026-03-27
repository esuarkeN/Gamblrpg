import { forwardRef } from "react";
import type { WheelSegment } from "../../domain/game";

function polarPoint(angleDeg: number, radius: number): { x: number; y: number } {
  const radians = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: 50 + Math.cos(radians) * radius,
    y: 50 + Math.sin(radians) * radius,
  };
}

function describeSlicePath(startDeg: number, endDeg: number, radius = 48): string {
  const start = polarPoint(startDeg, radius);
  const end = polarPoint(endDeg, radius);
  const largeArcFlag = endDeg - startDeg > 180 ? 1 : 0;
  return `M 50 50 L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x} ${end.y} Z`;
}

export const OutcomeWheel = forwardRef<HTMLDivElement, { segments: WheelSegment[] }>(
  ({ segments }, wheelRef) => {
    const lights = Array.from({ length: 18 }, (_, index) => index);

    return (
      <div className="wheel-wrap">
        <div className="pointer" />
        <div className="wheel-light-ring" aria-hidden="true">
          {lights.map((light) => (
            <span key={light} className="wheel-light" />
          ))}
        </div>
        <div ref={wheelRef} className="wheel">
          <svg className="wheel-face" viewBox="0 0 100 100" aria-hidden="true">
            <circle className="wheel-face-backdrop" cx="50" cy="50" r="49" />
            {segments.map((segment) => (
              <path
                key={segment.id}
                d={describeSlicePath(segment.startDeg, segment.endDeg)}
                fill={segment.color}
                className={`wheel-slice wheel-slice-${segment.tone}`}
              />
            ))}
            <circle className="wheel-face-ring" cx="50" cy="50" r="48.6" />
            <circle className="wheel-face-ring inner" cx="50" cy="50" r="28" />
          </svg>

          <div className="wheel-label-layer">
            {segments.map((segment) => {
              const span = segment.endDeg - segment.startDeg;
              const labelAngle = segment.startDeg + span / 2;
              const point = polarPoint(labelAngle, 34);

              return (
                <span
                  key={segment.id}
                  className="wheel-edge-label"
                  style={{
                    left: `${point.x}%`,
                    top: `${point.y}%`,
                  }}
                >
                  <span className="wheel-edge-label-chip" title={segment.label}>
                    {segment.label}
                  </span>
                </span>
              );
            })}
          </div>

          <div className="wheel-core">
            <span>Fate</span>
          </div>
        </div>
        {segments.length > 0 && (
          <div className="wheel-marquee" aria-label="Highlighted outcomes">
            {segments.map((segment) => (
              <span key={`${segment.id}-marquee`} className={`wheel-marquee-chip tone-${segment.tone}`}>
                {segment.label}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  },
);

OutcomeWheel.displayName = "OutcomeWheel";
