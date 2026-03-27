import type { WheelSegment } from "../domain/game";

export class CaseSpinnerAnimator {
  async spinToSegment(trackEl: HTMLDivElement | null, winner: WheelSegment): Promise<void> {
    if (!trackEl) {
      return;
    }

    const viewportEl = trackEl.parentElement;
    if (!viewportEl) {
      return;
    }

    const items = Array.from(
      trackEl.querySelectorAll<HTMLElement>(".case-spinner-item"),
    );
    const matchingItems = items.filter((item) => item.dataset.segmentId === winner.id);
    if (matchingItems.length === 0) {
      return;
    }

    const targetItem =
      matchingItems[Math.min(matchingItems.length - 1, Math.floor(matchingItems.length * 0.7))];
    const viewportWidth = viewportEl.clientWidth;
    const targetCenter = targetItem.offsetLeft + targetItem.offsetWidth / 2;
    const finalOffset = Math.max(0, targetCenter - viewportWidth / 2);

    await new Promise<void>((resolve) => {
      let finished = false;

      const finish = () => {
        if (finished) {
          return;
        }
        finished = true;
        trackEl.removeEventListener("transitionend", onEnd);
        resolve();
      };

      const onEnd = () => finish();

      trackEl.addEventListener("transitionend", onEnd, { once: true });
      trackEl.style.transition = "transform 2800ms cubic-bezier(0.1, 0.84, 0.18, 1)";
      requestAnimationFrame(() => {
        trackEl.style.transform = `translate3d(${-finalOffset}px, 0, 0)`;
      });
      window.setTimeout(finish, 3300);
    });
  }

  reset(trackEl: HTMLDivElement | null): void {
    if (!trackEl) {
      return;
    }

    trackEl.style.transition = "none";
    trackEl.style.transform = "translate3d(0, 0, 0)";
    window.requestAnimationFrame(() => {
      trackEl.style.transition = "transform 2800ms cubic-bezier(0.1, 0.84, 0.18, 1)";
    });
  }
}
