import type { WheelSegment } from "../domain/game";

export class WheelAnimator {
  private rotation = 0;

  async spinToSegment(wheelEl: HTMLDivElement | null, winner: WheelSegment): Promise<void> {
    if (!wheelEl) {
      return;
    }

    const middle = winner.startDeg + (winner.endDeg - winner.startDeg) / 2;
    const currentRotation = this.rotation % 360;
    const targetAtTop = (360 - middle + 360) % 360;
    const delta = (targetAtTop - currentRotation + 360) % 360;
    const finalRotation = this.rotation + 5 * 360 + delta;

    await new Promise<void>((resolve) => {
      let finished = false;
      const finish = () => {
        if (finished) {
          return;
        }
        finished = true;
        wheelEl.removeEventListener("transitionend", onEnd);
        this.rotation = finalRotation % 360;
        resolve();
      };
      const onEnd = () => finish();

      wheelEl.addEventListener("transitionend", onEnd, { once: true });
      wheelEl.style.transition = "transform 2800ms cubic-bezier(0.12, 0.86, 0.22, 1)";
      requestAnimationFrame(() => {
        wheelEl.style.transform = `rotate(${finalRotation}deg)`;
      });
      window.setTimeout(finish, 3300);
    });
  }

  reset(wheelEl: HTMLDivElement | null): void {
    this.rotation = 0;
    if (!wheelEl) {
      return;
    }
    wheelEl.style.transition = "none";
    wheelEl.style.transform = "rotate(0deg)";
    window.requestAnimationFrame(() => {
      wheelEl.style.transition = "transform 2800ms cubic-bezier(0.12, 0.86, 0.22, 1)";
    });
  }
}
