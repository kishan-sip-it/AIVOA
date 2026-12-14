import { useEffect, useRef, useState } from "react";
import { PowerOff } from "lucide-react";
import { useSelector } from "react-redux";
import { selectLocked, selectMissing } from "../../store/selectors";
import { focusField } from "../../lib/focusField";

// Shown once when the API says AI triage is off. Collapses to a one-line
// strip but never disappears, so manual mode is always explained.
export default function AiOffBanner() {
  const off = useSelector((s) => s.complaint.aiAvailable === false);
  const missing = useSelector(selectMissing);
  const locked = useSelector(selectLocked);
  const [collapsed, setCollapsed] = useState(false);
  const toggled = useRef(false);
  const showRef = useRef(null);
  const hideRef = useRef(null);

  // Hide and Show unmount under focus: hand focus to the other one.
  useEffect(() => {
    if (!toggled.current) return;
    toggled.current = false;
    (collapsed ? showRef : hideRef).current?.focus();
  }, [collapsed]);

  const toggle = (next) => {
    toggled.current = true;
    setCollapsed(next);
  };

  if (!off) return null;

  if (collapsed) {
    return (
      <div className="mx-4 mt-3 flex h-7 shrink-0 items-center gap-2 rounded-card bg-sunken px-3 text-meta text-ink-700 shadow-[inset_2px_0_0_#5F6875]">
        <PowerOff className="h-3 w-3 shrink-0 text-ink-500" strokeWidth={2} aria-hidden />
        <span className="flex-1 truncate">AI off · manual mode</span>
        <button
          ref={showRef}
          type="button"
          className="link relative -mr-1 inline-flex h-6 items-center px-1 text-meta before:absolute before:-inset-y-2.5 before:inset-x-0 before:content-[''] lg:before:hidden"
          onClick={() => toggle(false)}
        >
          Show
        </button>
      </div>
    );
  }

  return (
    <div
      role="note"
      aria-labelledby="ai-off-title"
      className="mx-4 mt-3 shrink-0 rounded-card bg-sunken px-3 py-2.5 shadow-[inset_2px_0_0_#5F6875] animate-rise"
    >
      <p id="ai-off-title" className="flex items-center gap-2 text-[13px] font-semibold leading-5 text-ink-900">
        <PowerOff className="h-3.5 w-3.5 shrink-0 text-ink-500" strokeWidth={1.75} aria-hidden />
        AI triage is off
      </p>
      <p className="mt-1 text-ui text-ink-700">
        I can&apos;t read or assess complaints on this workspace. You can still fill the record by hand, check the
        ledger for duplicates and commit.
      </p>
      <div className="-mb-1 mt-1 flex items-center gap-4">
        {!locked && (
          <button
            type="button"
            className="link inline-flex h-11 items-center text-ui lg:h-8"
            onClick={() => focusField(missing[0] || "complaint_source", { reveal: false })}
          >
            Fill the form by hand
          </button>
        )}
        <button
          ref={hideRef}
          type="button"
          className="link inline-flex h-11 items-center text-ui lg:h-8"
          onClick={() => toggle(true)}
        >
          Hide
        </button>
      </div>
    </div>
  );
}
