import { useSelector } from "react-redux";
import { selectFilledCount, selectTicks } from "../../store/selectors";
import { focusField } from "../../lib/focusField";
import { fieldLabel } from "../../lib/fields";
import Tooltip from "./Tooltip.jsx";

const STATE_TEXT = { ai: "filled by Copilot", hand: "filled by hand", missing: "missing" };

// 7 ticks, one per required field. Petrol = Copilot filled it, ink = filled
// by hand, all green at 7/7. Each tick jumps to its field.
export default function ReadinessMeter({ vertical = false, className = "", tooltips = true }) {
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
        const button = (
          <button
            type="button"
            aria-label={text}
            onClick={() => focusField(tick.name, { reveal: tick.state === "missing" })}
            className={`group/tick grid place-items-center rounded-[2px] ${
              vertical ? "h-[14px] w-6" : "h-6 w-full min-w-0"
            }`}
          >
            <span
              className={`block rounded-[1px] transition-colors duration-[120ms] ${color} ${
                vertical ? "h-3 w-1" : "h-1 w-full"
              } group-hover/tick:opacity-80`}
            />
          </button>
        );
        return (
          <span key={tick.name} className={vertical ? "" : "min-w-0 flex-1 px-px"}>
            {tooltips ? (
              <Tooltip label={text} describe={false} side={vertical ? "right" : "bottom"} className="w-full">
                {button}
              </Tooltip>
            ) : (
              button
            )}
          </span>
        );
      })}
    </div>
  );
}
