import { CircleCheck, LoaderCircle, Lock, TriangleAlert } from "lucide-react";
import { useSelector } from "react-redux";
import { selectBadgeState, selectFilledCount } from "../../store/selectors";
import { shortId } from "../../lib/format";

const BASE = "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-chip px-2 text-[12px] font-medium";
const ICON = { className: "h-3 w-3 shrink-0", strokeWidth: 2 };

export default function StatusBadge() {
  const state = useSelector(selectBadgeState);
  const filled = useSelector(selectFilledCount);
  const reference = useSelector((s) => s.complaint.qmsReference);

  let body;
  if (state === "committed") {
    body = (
      <span className={`${BASE} bg-petrol-600 text-white`}>
        <Lock {...ICON} aria-hidden />
        <span>
          Committed<span className="hidden md:inline"> · </span>
          <span className="hidden font-mono md:inline">{shortId(reference)}</span>
        </span>
      </span>
    );
  } else if (state === "committing") {
    body = (
      <span className={`${BASE} bg-petrol-50 text-petrol-700`}>
        <LoaderCircle {...ICON} className="h-3 w-3 shrink-0 animate-spin" aria-hidden />
        Committing…
      </span>
    );
  } else if (state === "processing") {
    body = (
      <span className={`${BASE} bg-petrol-50 text-petrol-700`}>
        <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-petrol-600" aria-hidden />
        <span className="hidden md:inline">Copilot reading…</span>
        <span className="md:hidden">Reading…</span>
      </span>
    );
  } else if (state === "error") {
    body = (
      <span className={`${BASE} border border-critical-line bg-critical-bg text-critical-fg`}>
        <TriangleAlert {...ICON} aria-hidden />
        Needs attention
      </span>
    );
  } else if (state === "ready") {
    body = (
      <span className={`${BASE} border border-ok-line bg-ok-bg text-ok-fg`}>
        <CircleCheck {...ICON} aria-hidden />
        <span className="hidden md:inline">Ready to commit</span>
        <span className="md:hidden">Ready</span>
      </span>
    );
  } else {
    body = (
      <span className={`${BASE} bg-sunken text-ink-700`}>
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ink-500" aria-hidden />
        Draft ·{" "}
        <span className="font-mono" aria-label={`${filled} of 7 required fields`}>
          {filled}/7
        </span>
      </span>
    );
  }

  return (
    <div role="status" aria-live="polite" className="inline-flex">
      {body}
    </div>
  );
}
