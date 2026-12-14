import { ArrowRight, CircleCheck, LoaderCircle, Plus, RotateCcw, RotateCw, TriangleAlert } from "lucide-react";
import { useSelector } from "react-redux";
import { useCommit } from "../../hooks/useCommit";
import { selectDuplicatesPending, selectHasContent, selectMissing } from "../../store/selectors";
import { focusField, scrollToSection } from "../../lib/focusField";
import { shortLabel } from "../../lib/fields";
import { shortId } from "../../lib/format";
import CopyButton from "../common/CopyButton.jsx";
import Tooltip from "../common/Tooltip.jsx";

const ICON = { strokeWidth: 1.75, "aria-hidden": true };

export function CommitAlert({ id, className = "" }) {
  const error = useSelector((s) => s.complaint.error);
  const isCommitting = useSelector((s) => s.complaint.isCommitting);
  const { commit } = useCommit();
  if (!error) return null;
  return (
    <div
      id={id}
      role="alert"
      tabIndex={-1}
      className={`flex items-start gap-2 rounded-card bg-critical-bg px-3 py-2 text-ui text-critical-fg outline-none focus-visible:ring-2 focus-visible:ring-critical-fg ${className}`}
    >
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" {...ICON} />
      <p className="min-w-0 flex-1">{error}</p>
      <button
        type="button"
        onClick={commit}
        disabled={isCommitting}
        className="-my-1 inline-flex h-11 shrink-0 items-center gap-1 rounded px-1.5 font-medium underline underline-offset-2 hover:no-underline lg:h-7"
      >
        <RotateCw className="h-3.5 w-3.5" {...ICON} />
        Retry
      </button>
    </div>
  );
}

// The signature moment: the record ID set large once it is in the ledger.
export function Receipt({ idPrefix = "receipt", compact = false }) {
  const reference = useSelector((s) => s.complaint.qmsReference);
  const { startNew } = useCommit();
  if (!reference) return null;

  const idText = (
    <span
      id={`${idPrefix}-id`}
      tabIndex={-1}
      title={reference}
      className="block truncate rounded-chip font-mono text-[20px] font-medium leading-7 text-ink-900 outline-none focus-visible:outline-2"
    >
      <span className="wide:hidden">{shortId(reference)}…</span>
      <span className="hidden wide:inline">{reference}</span>
    </span>
  );

  if (compact) {
    return (
      <div className="rounded-card border border-ok-line bg-white">
        <div className="flex items-start gap-3 px-3 py-3">
          <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-ok-fg" {...ICON} />
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Committed to QMS ledger</p>
            <span id={`${idPrefix}-id`} tabIndex={-1} title={reference} className="block break-all font-mono text-[20px] font-medium leading-7 text-ink-900 outline-none focus-visible:outline-2">
              {reference}
            </span>
          </div>
        </div>
        <div className="flex gap-2 border-t border-line px-3 py-2">
          <CopyButton text={reference} label="Copy ID" withText className="flex-1 border border-line" />
          <button type="button" onClick={startNew} className="btn-primary flex-1">
            <Plus className="h-4 w-4" {...ICON} />
            Start new intake
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <CircleCheck className="h-5 w-5 shrink-0 text-ok-fg" {...ICON} />
      <div className="min-w-0">
        <p className="eyebrow">Committed to QMS ledger</p>
        {idText}
      </div>
      <CopyButton text={reference} label="Copy ID" withText />
      <div className="flex-1" />
      <button type="button" onClick={startNew} className="btn-primary">
        <Plus className="h-4 w-4" {...ICON} />
        Start new intake
      </button>
    </div>
  );
}

function StatusLine() {
  const missing = useSelector(selectMissing);
  const dupPending = useSelector(selectDuplicatesPending);
  const dupCount = useSelector((s) => s.complaint.duplicateMatches?.length || 0);

  const chip = dupPending ? (
    <button
      type="button"
      onClick={() => scrollToSection("06")}
      className="mr-2 inline-flex h-6 shrink-0 items-center gap-1 rounded-chip border border-minor-line bg-minor-bg px-1.5 text-[12px] font-medium text-minor-fg hover:border-minor-fg"
    >
      <TriangleAlert className="h-3 w-3" strokeWidth={2} aria-hidden />
      {dupCount} possible duplicate{dupCount === 1 ? "" : "s"}
    </button>
  ) : null;

  if (missing.length === 0) {
    return (
      <span className="flex min-w-0 items-center">
        {chip}
        <span className="flex min-w-0 items-center gap-1.5 truncate text-ok-fg">
          <CircleCheck className="h-4 w-4 shrink-0" {...ICON} />
          Ready to commit
        </span>
      </span>
    );
  }

  return (
    <span className="flex min-w-0 items-center">
      {chip}
      <span className="min-w-0 truncate text-ink-500">
        {missing.length} required field{missing.length === 1 ? "" : "s"} left:{" "}
        {missing.map((name, i) => (
          <span key={name}>
            {i > 0 && ", "}
            <button type="button" className="link" onClick={() => focusField(name, { reveal: true })}>
              {shortLabel(name)}
            </button>
          </span>
        ))}
      </span>
    </span>
  );
}

export function CommitButton({ className = "" }) {
  const status = useSelector((s) => s.complaint.status);
  const isCommitting = useSelector((s) => s.complaint.isCommitting);
  const dupPending = useSelector(selectDuplicatesPending);
  const { commit } = useCommit();
  const disabled = status !== "ready" || isCommitting;

  const button = (
    <button
      type="button"
      onClick={commit}
      disabled={disabled}
      aria-describedby={disabled ? "commit-status" : undefined}
      className={`btn-primary ${className}`}
    >
      {isCommitting ? (
        <>
          <LoaderCircle className="h-4 w-4 animate-spin" {...ICON} />
          Committing…
        </>
      ) : (
        <>
          {dupPending ? "Commit anyway" : "Commit to ledger"}
          <ArrowRight className="h-4 w-4" {...ICON} />
        </>
      )}
    </button>
  );
  if (disabled && !isCommitting) {
    return (
      <Tooltip label="Fill the 7 required fields first" side="top" align="end" describe={false}>
        {button}
      </Tooltip>
    );
  }
  return button;
}

export function ClearButton({ className = "" }) {
  const hasContent = useSelector(selectHasContent);
  const busy = useSelector((s) => s.complaint.isProcessing || s.complaint.isCommitting);
  const { clearWithUndo } = useCommit();
  return (
    <button type="button" onClick={clearWithUndo} disabled={!hasContent || busy} className={`btn-ghost ${className}`}>
      <RotateCcw className="h-4 w-4" {...ICON} />
      Clear
    </button>
  );
}

// Desktop commit bar under the record (lg+). On phones the same controls
// live in the dock and in an inline block at the top of the record.
export default function CommitBar() {
  const reference = useSelector((s) => s.complaint.qmsReference);

  if (reference) {
    return (
      <div className="sticky bottom-0 hidden min-h-14 shrink-0 items-center border-t border-line bg-white px-6 py-2 lg:flex xl:px-8">
        <Receipt />
      </div>
    );
  }

  return (
    <div className="sticky bottom-0 hidden shrink-0 flex-col justify-center gap-2 border-t border-line bg-white px-6 py-2.5 lg:flex xl:px-8">
      <CommitAlert id="commit-alert" />
      <div className="flex h-9 items-center gap-3">
        <div id="commit-status" className="min-w-0 flex-1 text-ui">
          <StatusLine />
        </div>
        <ClearButton />
        <CommitButton />
      </div>
    </div>
  );
}
