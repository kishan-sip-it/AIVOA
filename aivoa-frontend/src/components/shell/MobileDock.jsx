import { useRef } from "react";
import { ArrowRight, ClipboardList, LoaderCircle, Plus, Sparkles } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useCommit } from "../../hooks/useCommit";
import { selectDuplicatesPending, selectMissing } from "../../store/selectors";
import { setMobileTab } from "../../store/uiSlice";
import { focusField } from "../../lib/focusField";
import { shortId } from "../../lib/format";

const ICON = { strokeWidth: 1.75, "aria-hidden": true };

function PrimaryControl() {
  const missing = useSelector(selectMissing);
  const reference = useSelector((s) => s.complaint.qmsReference);
  const committing = useSelector((s) => s.complaint.isCommitting);
  const status = useSelector((s) => s.complaint.status);
  const processing = useSelector((s) => s.complaint.isProcessing);
  const dupPending = useSelector(selectDuplicatesPending);
  const { commit, startNew } = useCommit();

  if (reference) {
    return (
      <div className="flex items-center gap-2">
        <span className="hidden h-6 items-center rounded-chip bg-sunken px-1.5 font-mono text-[12px] text-ink-700 min-[420px]:inline-flex">
          {shortId(reference)}
        </span>
        <button type="button" onClick={startNew} className="btn-ghost border border-line px-3">
          <Plus className="h-4 w-4" {...ICON} />
          New intake
        </button>
      </div>
    );
  }
  if (committing) {
    return (
      <button type="button" disabled className="btn-primary">
        <LoaderCircle className="h-4 w-4 animate-spin" {...ICON} />
        Committing…
      </button>
    );
  }
  if (missing.length > 0) {
    return (
      <button
        type="button"
        onClick={() => focusField(missing[0], { reveal: true })}
        className="btn-ghost border border-minor-line bg-minor-bg px-3 text-minor-fg hover:bg-minor-bg"
      >
        <span className="font-mono">{missing.length}</span> missing
        <ArrowRight className="h-4 w-4" {...ICON} />
      </button>
    );
  }
  if (processing) {
    // Copilot may still change the record: say so instead of a dead button.
    return (
      <button type="button" disabled className="btn-primary">
        <LoaderCircle className="h-4 w-4 animate-spin" {...ICON} />
        Copilot reading…
      </button>
    );
  }
  return (
    <button type="button" onClick={commit} disabled={status !== "ready"} className="btn-primary">
      {dupPending ? "Commit anyway" : "Commit"}
      <ArrowRight className="h-4 w-4" {...ICON} />
    </button>
  );
}

// Phone/tablet: tabs and the primary action in one bar at the bottom.
export default function MobileDock() {
  const dispatch = useDispatch();
  const tab = useSelector((s) => s.ui.mobileTab);
  const unread = useSelector((s) => s.ui.unreadCopilot);
  const hidden = useSelector((s) => s.ui.composerFocused);
  const missingCount = useSelector(selectMissing).length;
  const locked = useSelector((s) => Boolean(s.complaint.qmsReference));
  const tabs = useRef([]);

  const items = [
    { id: "record", label: "Record", Icon: ClipboardList, controls: "panel-record" },
    { id: "copilot", label: "Copilot", Icon: Sparkles, controls: "panel-copilot" },
  ];

  function onKeyDown(e) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = tab === "record" ? "copilot" : "record";
    dispatch(setMobileTab(next));
    tabs.current[next === "record" ? 0 : 1]?.focus();
  }

  return (
    <nav
      aria-label="Intake"
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] transition-transform duration-[180ms] ease-enter lg:hidden ${
        hidden ? "[transform:translateY(100%)]" : ""
      }`}
    >
      <div className="flex h-16 items-center justify-between gap-3 px-4 md:px-6">
        <div role="tablist" aria-label="View" className="flex rounded-card bg-sunken p-0.5" onKeyDown={onKeyDown}>
          {items.map(({ id, label, Icon, controls }, i) => {
            const selected = tab === id;
            return (
              <button
                key={id}
                ref={(el) => (tabs.current[i] = el)}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={selected}
                aria-controls={controls}
                tabIndex={selected ? 0 : -1}
                onClick={() => dispatch(setMobileTab(id))}
                className={`relative inline-flex h-11 items-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium transition-colors duration-[120ms] ${
                  selected ? "bg-white text-ink-900 shadow-[0_0_0_1px_#CDD2DA]" : "text-ink-500 hover:text-ink-900"
                }`}
              >
                <Icon className={`h-4 w-4 ${selected ? "text-petrol-600" : ""}`} {...ICON} />
                {label}
                {id === "record" && missingCount > 0 && !locked && (
                  <span className="font-mono text-[12px] text-minor-fg">
                    ·{missingCount}
                    <span className="sr-only"> required missing</span>
                  </span>
                )}
                {id === "copilot" && unread && (
                  <span className="h-1.5 w-1.5 rounded-full bg-petrol-600">
                    <span className="sr-only">New reply</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <PrimaryControl />
      </div>
    </nav>
  );
}
