import { useSelector } from "react-redux";
import { selectFilledCount, selectTicks } from "../../store/selectors";
import { focusField } from "../../lib/focusField";
import { fieldLabel } from "../../lib/fields";

const STATE_TEXT = { ai: "filled by Copilot", hand: "filled by hand", missing: "missing" };

// 7 ticks, one per required field. Petrol = Copilot filled it, ink = filled
// by hand, all green at 7/7.
// `interactive`: each tick is a mouse shortcut to its field. They are kept
// out of the Tab order (tabIndex -1): the Missing list and links next to
// the meter reach the same fields by keyboard, and the sr-only meter
// reports the value. The phone strip passes interactive={false}: 9px-wide
// ticks are no tap target, and the "Missing:" links beside them are.
// Native titles, not the CSS tooltip, so the rail's overflow never clips
// them.
export default function ReadinessMeter({ vertical = false, className = "", interactive = true }) {
  const ticks = useSelector(selectTicks);
  const filled = useSelector(selectFilledCount);
  const complete = filled === ticks.length;

  return (
    <div
      role="group"
      aria-label="Required fields"
      className={`flex ${vertical ? "flex-col items-center" : "items-center"} ${className}`}
    >
      {/* A meter can't contain buttons, so the value lives in its own node. */}
      <span
        role="meter"
        aria-valuemin={0}
        aria-valuemax={7}
        aria-valuenow={filled}
        aria-valuetext={`${filled} of 7`}
        aria-label="Required fields filled"
        className="sr-only"
      />
      {ticks.map((tick) => {
        const color = complete
          ? "bg-ok-fg"
          : tick.state === "ai"
          ? "bg-petrol-600"
          : tick.state === "hand"
          ? "bg-ink-900"
          : "bg-line-strong";
        const text = `${fieldLabel(tick.name)}: ${STATE_TEXT[tick.state]}`;
        const bar = (
          <span
            className={`block rounded-[1px] transition-colors duration-[120ms] ${color} ${
              vertical ? "h-3 w-1" : "h-1 w-full"
            } ${interactive ? "group-hover/tick:opacity-80" : ""}`}
          />
        );
        const box = `grid place-items-center rounded-[2px] ${vertical ? "h-[14px] w-6" : "h-6 w-full min-w-0"}`;
        return (
          <span key={tick.name} className={vertical ? "" : "min-w-0 flex-1 px-px"}>
            {interactive ? (
              <button
                type="button"
                tabIndex={-1}
                aria-label={text}
                title={text}
                onClick={() => focusField(tick.name, { reveal: tick.state === "missing" })}
                className={`group/tick ${box}`}
              >
                {bar}
              </button>
            ) : (
              <span aria-hidden className={box}>
                {bar}
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}
