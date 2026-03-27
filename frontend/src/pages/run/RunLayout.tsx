import { useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { RunNoticeStack } from "../../components/run/RunNoticeStack";
import { RunOverlay } from "../../components/run/RunOverlay";

function getViewOrder(pathname: string): number {
  if (pathname.startsWith("/run/location")) {
    return 2;
  }
  if (pathname.startsWith("/run/result")) {
    return 3;
  }
  if (pathname.startsWith("/run/character")) {
    return 4;
  }
  return 1;
}

export function RunLayout() {
  const location = useLocation();
  const [transitionDirection, setTransitionDirection] = useState<"forward" | "backward">(
    "forward",
  );
  const previousStepRef = useRef<number>(getViewOrder(location.pathname));
  const stepOrder = useMemo(() => getViewOrder(location.pathname), [location.pathname]);

  useEffect(() => {
    const previousStep = previousStepRef.current;
    setTransitionDirection(stepOrder >= previousStep ? "forward" : "backward");
    previousStepRef.current = stepOrder;
  }, [stepOrder]);

  return (
    <section className="run-shell run-shell-full">
      <RunOverlay />
      <RunNoticeStack />
      <div className="run-shell-content">
        <div
          key={location.pathname}
          className={`route-transition route-transition-${transitionDirection}`}
        >
          <Outlet />
        </div>
      </div>
    </section>
  );
}
