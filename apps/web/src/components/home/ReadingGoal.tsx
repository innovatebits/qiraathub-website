"use client";

import { useSyncExternalStore } from "react";
import { dateKey, GOAL_TARGETS, goalProgress } from "@/lib/personal/reading-goal";
import { useReadingGoal } from "@/lib/personal/use-reading-goal";

const noopSubscribe = () => () => undefined;

/** Daily reading goal kept on this device only. Counts different ayahs you open, not time spent. */
export function ReadingGoal() {
  const { state, setTarget } = useReadingGoal();
  // The local date is only known in the browser; render the neutral card during server render.
  const today = useSyncExternalStore(noopSubscribe, () => dateKey(new Date()), () => "");
  if (!today) return null;

  const { count, met, streak } = goalProgress(state, today);
  const target = state.target;

  return (
    <section aria-labelledby="hx-goal" className="hx-section">
      <h2 className="hx-section__title" id="hx-goal">
        Daily goal
      </h2>
      {target === null ? (
        <div className="hx-goal">
          <p className="hx-goal__text">Pick how many ayahs to open each day. This stays on this device.</p>
          <div className="hx-goal__choices" role="group" aria-label="Ayahs per day">
            {GOAL_TARGETS.map((value) => (
              <button className="hx-chip" key={value} onClick={() => setTarget(value)} type="button">
                {value} a day
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="hx-goal">
          <p className="hx-goal__text">
            {met
              ? `Goal met: ${count} ayahs opened today`
              : `${count} of ${target} ayahs opened today`}
            {streak > 0 ? ` · ${streak}-day streak` : ""}
          </p>
          <progress aria-label="Daily goal progress" className="hx-goal__bar" max={target} value={Math.min(count, target)} />
          <button className="hx-goal__remove" onClick={() => setTarget(null)} type="button">
            Remove goal
          </button>
        </div>
      )}
    </section>
  );
}
