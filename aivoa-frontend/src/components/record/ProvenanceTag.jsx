import Tooltip from "../common/Tooltip.jsx";

const BASE = "inline-flex h-4 items-center rounded-chip px-1 font-mono text-[10px] font-medium leading-4";

// Who filled a field: AI (Copilot), EDITED (Copilot's value changed by hand),
// or nothing (filled by hand).
export default function ProvenanceTag({ kind }) {
  if (kind === "ai") {
    const text = "Filled by Copilot. Edit to override.";
    return (
      <Tooltip label={text} describe={false} align="end">
        <span aria-label={text} role="img" className={`${BASE} bg-petrol-50 text-petrol-700`}>
          AI
        </span>
      </Tooltip>
    );
  }
  if (kind === "edited") {
    const text = "Copilot's value was changed by hand.";
    return (
      <Tooltip label={text} describe={false} align="end">
        <span aria-label={text} role="img" className={`${BASE} bg-sunken text-ink-500`}>
          EDITED
        </span>
      </Tooltip>
    );
  }
  return null;
}
