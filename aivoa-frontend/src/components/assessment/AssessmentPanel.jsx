import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PowerOff } from "lucide-react";
import { useSelector } from "react-redux";
import { selectAssessmentState } from "../../store/selectors";
import CopyButton from "../common/CopyButton.jsx";
import SeverityBadge from "../common/SeverityBadge.jsx";
import DuplicateList from "./DuplicateList.jsx";
import Section from "../record/Section.jsx";

function useAssessment() {
  const c = useSelector((s) => s.complaint);
  return {
    severity: c.riskAssessment?.severity_suggested || null,
    rows: [
      { key: "next", term: "Suggested next action", value: c.riskAssessment?.suggested_next_action, strong: true },
      { key: "risk", term: "Initial risk", value: c.riskAssessment?.initial_risk_assessment },
      { key: "summary", term: "Summary", value: c.complaintSummary, divider: true },
      { key: "root", term: "Root cause", value: c.rootCauseRecommendation, copyLabel: "Copy root cause" },
      { key: "capa", term: "CAPA", value: c.capaRecommendation, copyLabel: "Copy CAPA recommendation" },
    ],
  };
}

// A prose value that clamps at 4 lines with Show more / Show less.
function Prose({ value, strong, flash, copyLabel, termId }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setOverflows(el.scrollHeight - el.clientHeight > 2);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [value, open]);

  return (
    <dd className={`group relative -mx-1.5 rounded-chip px-1.5 transition-colors duration-[1600ms] ${flash ? "bg-petrol-50 duration-150" : ""}`}>
      <p
        ref={ref}
        id={`${termId}-v`}
        className={`whitespace-pre-wrap pr-8 text-ui ${strong ? "font-medium text-ink-900" : "text-ink-700"} ${
          open ? "" : "line-clamp-4"
        }`}
      >
        {value}
      </p>
      {(overflows || open) && (
        <button
          type="button"
          className="link mt-0.5 inline-flex min-h-11 items-center text-meta lg:min-h-0"
          aria-expanded={open}
          aria-controls={`${termId}-v`}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Show less" : "Show more"}
        </button>
      )}
      <div className="absolute right-0 top-[-6px] transition-opacity duration-[120ms] lg:opacity-0 lg:focus-within:opacity-100 lg:group-hover:opacity-100">
        <CopyButton text={value} label={copyLabel} tooltipAlign="end" />
      </div>
    </dd>
  );
}

function useFlashKeys(values) {
  // Briefly tint each value that changed since the last render.
  const prev = useRef(values);
  const [flash, setFlash] = useState([]);
  const signature = JSON.stringify(values);
  useEffect(() => {
    const changed = Object.keys(values).filter((k) => values[k] && prev.current[k] !== values[k]);
    prev.current = values;
    if (!changed.length) return undefined;
    setFlash(changed);
    const t = window.setTimeout(() => setFlash([]), 1600);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return flash;
}

// Column only: a quiet outline of what Copilot will fill in, so the column
// reads as a form waiting for input rather than an empty void.
function Outline() {
  const terms = [
    ["Severity", "w-24"],
    ["Suggested next action", "w-[85%]"],
    ["Initial risk", "w-[70%]"],
    ["Summary", "w-[90%]"],
    ["Root cause", "w-[60%]"],
    ["CAPA", "w-[80%]"],
  ];
  return (
    <dl className="mt-5 space-y-4" aria-label="Fields Copilot fills in">
      {terms.map(([term, width]) => (
        <div key={term}>
          <dt className="eyebrow">{term}</dt>
          <dd className={`mt-1.5 h-2 rounded-chip bg-sunken ${width}`} aria-hidden />
        </div>
      ))}
    </dl>
  );
}

function Body({ placement }) {
  const state = useSelector(selectAssessmentState);
  const { severity, rows } = useAssessment();
  const values = Object.fromEntries([["severity", severity], ...rows.map((r) => [r.key, r.value])]);
  const flash = useFlashKeys(values);

  if (state === "loading") {
    return (
      <div className="space-y-2.5 py-1" aria-label="Copilot is assessing the complaint" role="status">
        <div className="h-3 w-[40%] animate-pulse rounded-chip bg-sunken" />
        <div className="h-3 w-[90%] animate-pulse rounded-chip bg-sunken" />
        <div className="h-3 w-[70%] animate-pulse rounded-chip bg-sunken" />
      </div>
    );
  }
  if (state === "off") {
    return (
      <p className="flex items-start gap-2 text-ui text-ink-500">
        <PowerOff className="mt-[3px] h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
        <span>
          AI triage is off on this workspace. Severity and CAPA stay blank on the committed record, and QA sets them in
          review.
        </span>
      </p>
    );
  }
  if (state === "empty") {
    return (
      <>
        <p className="text-ui text-ink-500">Appears after Copilot reads the complaint.</p>
        {placement === "column" && <Outline />}
      </>
    );
  }

  const inline = placement === "inline";
  const grid = inline ? "grid gap-y-3 xl:grid-cols-[148px_minmax(0,1fr)] xl:gap-x-6" : "grid gap-y-1";
  const dt = inline ? "eyebrow pt-0.5" : "eyebrow mt-3 first:mt-0";
  const present = rows.filter((r) => r.value);

  return (
    <dl className={grid}>
      {severity && (
        <>
          <dt className={inline ? "eyebrow pt-2.5" : "eyebrow"}>Severity</dt>
          <dd className={`${inline ? "" : "mb-1"} ${flash.includes("severity") ? "rounded-chip bg-petrol-50" : ""}`}>
            <SeverityBadge severity={severity} size="lg" />
          </dd>
        </>
      )}
      {present.map((row) => (
        <Row key={row.key} row={row} dt={dt} inline={inline} flash={flash.includes(row.key)} />
      ))}
    </dl>
  );
}

function Row({ row, dt, inline, flash }) {
  const termId = `assess-${row.key}-${inline ? "i" : "c"}`;
  return (
    <>
      {row.divider && <div className={`border-t border-line ${inline ? "my-1 xl:col-span-2" : "my-3"}`} aria-hidden />}
      <dt id={termId} className={dt}>
        {row.term}
      </dt>
      <Prose
        value={row.value}
        strong={row.strong}
        flash={flash}
        copyLabel={row.copyLabel || `Copy ${row.term.toLowerCase()}`}
        termId={termId}
      />
    </>
  );
}

// Copilot's suggested assessment. Inline as section 05 below `wide`;
// its own column (with the duplicate list) at `wide`.
export default function AssessmentPanel({ placement = "inline" }) {
  const severity = useSelector((s) => s.complaint.riskAssessment?.severity_suggested);

  if (placement === "column") {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-line px-5">
          <h2 className="eyebrow">Assessment</h2>
          <SeverityBadge severity={severity} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <section id="col-05" aria-label="Risk assessment" className="scroll-mt-4 px-5 py-5">
            <p className="mb-4 text-meta text-ink-500">Suggested by Copilot. Review before committing.</p>
            <Body placement="column" />
          </section>
          <section id="col-06" aria-labelledby="col-06-title" className="scroll-mt-4 border-t border-line px-5 py-5">
            <DuplicateList variant="rows" headingId="col-06-title" />
          </section>
        </div>
      </div>
    );
  }

  return (
    <Section id="05" title="Risk assessment" meta="Suggested by Copilot. Review before committing." className="wide:hidden">
      <Body placement="inline" />
    </Section>
  );
}
