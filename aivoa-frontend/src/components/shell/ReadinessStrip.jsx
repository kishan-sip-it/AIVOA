import { useSelector } from "react-redux";
import { selectMissing } from "../../store/selectors";
import { focusField } from "../../lib/focusField";
import { shortLabel } from "../../lib/fields";
import { formatTime } from "../../lib/format";
import ReadinessMeter from "../common/ReadinessMeter.jsx";

// Phone/tablet: sticky 32px strip under the app bar with the meter and
// tappable names of what is still missing. It clips only sideways
// (overflow-x: clip), so the links' 44px hit areas and focus rings can
// extend above and below it.
export default function ReadinessStrip() {
  const missing = useSelector(selectMissing);
  const committedAt = useSelector((s) => s.complaint.committedAt);
  const locked = useSelector((s) => Boolean(s.complaint.qmsReference));

  let content;
  if (locked) {
    content = <span className="truncate text-meta text-ink-500">Read-only · committed {formatTime(committedAt)}</span>;
  } else if (missing.length === 0) {
    content = <span className="truncate text-meta font-medium text-ok-fg">All 7 required fields are in</span>;
  } else {
    const shown = missing.slice(0, 2);
    content = (
      <span className="flex min-w-0 items-center gap-1 text-meta text-ink-500">
        <span className="shrink-0">Missing:</span>
        {shown.map((name, i) => (
          <span key={name} className="flex shrink-0 items-center gap-1">
            {i > 0 && <span aria-hidden>·</span>}
            <button
              type="button"
              onClick={() => focusField(name, { reveal: true })}
              className="relative -my-2 rounded-chip px-0.5 py-2 font-medium before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] text-minor-fg underline decoration-minor-line underline-offset-2"
            >
              {shortLabel(name)}
            </button>
          </span>
        ))}
        {missing.length > 2 && <span className="shrink-0 font-mono">+{missing.length - 2}</span>}
      </span>
    );
  }

  return (
    <div className="sticky top-12 z-10 flex h-8 items-center gap-3 overflow-x-clip border-b border-line bg-white px-4 md:px-6 lg:hidden">
      <ReadinessMeter className="w-20 shrink-0" interactive={false} />
      {content}
    </div>
  );
}
