import { useEffect, useState } from "react";
import { ArrowRight, Check, LockKeyhole } from "lucide-react";
import { useSelector } from "react-redux";
import { selectFilledCount, selectMissing, selectSectionStates } from "../../store/selectors";
import { focusField, scrollToSection } from "../../lib/focusField";
import { SECTIONS, fieldLabel } from "../../lib/fields";
import ReadinessMeter from "../common/ReadinessMeter.jsx";
import { severityTone } from "../common/SeverityBadge.jsx";

const RAIL_LABELS = {
  "01": "Origin & customer",
  "02": "Product & batch",
  "03": "Facility & material",
  "04": "Defect analysis",
  "05": "Assessment",
  "06": "Duplicates",
};

// Scroll-spy over the record column: the active section is the last one
// whose top has passed 120px (or 25%) into the column. 05/06 are hidden at
// `wide` (they move to their own column), so they never become active there.
function useActiveSection() {
  const [active, setActive] = useState("01");
  useEffect(() => {
    const root = document.getElementById("record-scroller");
    if (!root) return undefined;
    let frame = 0;
    const compute = () => {
      frame = 0;
      const top = root.getBoundingClientRect().top;
      const line = top + Math.min(root.clientHeight * 0.25, 120);
      let current = "01";
      SECTIONS.forEach((s) => {
        const el = document.getElementById(`section-${s.id}`);
        if (!el || el.offsetParent === null) return;
        if (el.getBoundingClientRect().top <= line) current = s.id;
      });
      if (root.scrollTop > 0 && root.scrollTop + root.clientHeight >= root.scrollHeight - 4) {
        const visible = SECTIONS.filter((s) => document.getElementById(`section-${s.id}`)?.offsetParent);
        const lastVisible = visible[visible.length - 1];
        if (lastVisible && document.getElementById(`section-${lastVisible.id}`).getBoundingClientRect().top < top + root.clientHeight) {
          current = lastVisible.id;
        }
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(compute);
    };
    compute();
    root.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      root.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return [active, setActive];
}

// `revealed`: until the user asks what's missing (or tries to commit), the
// counts stay neutral, so a fresh form doesn't open with warnings everywhere.
function describe(id, state, revealed) {
  if (state.kind === "fields") {
    if (state.missing.length === 0) return { text: "complete", node: <Check className="h-3.5 w-3.5 text-ok-fg" strokeWidth={2} aria-hidden />, dot: "ok" };
    const n = state.missing.length;
    return {
      text: `${n} missing`,
      node: <span className={`font-mono text-meta font-medium ${revealed ? "text-minor-fg" : "text-ink-500"}`}>{n}</span>,
      dot: revealed ? "missing" : "hollow",
    };
  }
  if (state.kind === "assessment") {
    const v = state.value;
    if (v === "empty") return { text: "not assessed yet", node: <span className="text-meta text-ink-500">◇</span>, dot: "hollow" };
    if (v === "off") return { text: "AI off", node: <span className="text-meta text-ink-500">Off</span>, dot: "hollow" };
    if (v === "loading") return { text: "assessing", node: <span className="text-meta text-ink-500">…</span>, dot: "hollow" };
    if (v === "filled") return { text: "assessed", node: <Check className="h-3.5 w-3.5 text-ok-fg" strokeWidth={2} aria-hidden />, dot: "ok" };
    return { text: v, node: <span className={`text-meta font-medium ${severityTone(v)}`}>{v}</span>, dot: "severity", tone: severityTone(v) };
  }
  const v = state.value;
  if (v === "unchecked") return { text: "not checked", node: <span className="text-meta text-ink-500">–</span>, dot: "hollow" };
  if (v === "checking") return { text: "checking", node: <span className="text-meta text-ink-500">…</span>, dot: "hollow" };
  if (v === "none") return { text: "none found", node: <Check className="h-3.5 w-3.5 text-ok-fg" strokeWidth={2} aria-hidden />, dot: "ok" };
  return { text: `${v} possible`, node: <span className="font-mono text-meta font-medium text-minor-fg">{v}</span>, dot: "missing" };
}

function Dot({ kind, tone }) {
  if (kind === "ok") return <span className="h-1.5 w-1.5 rounded-full bg-ok-fg" aria-hidden />;
  if (kind === "missing") return <span className="h-1.5 w-1.5 rounded-full bg-minor-fg" aria-hidden />;
  if (kind === "severity") return <span className={`h-1.5 w-1.5 rounded-full bg-current ${tone}`} aria-hidden />;
  return <span className="h-1.5 w-1.5 rounded-full border border-ink-500" aria-hidden />;
}

// Left rail (lg+): readiness, section outline, what's missing, audit note.
// 56px icon strip at lg, full rail from xl.
export default function RecordRail() {
  const filled = useSelector(selectFilledCount);
  const missing = useSelector(selectMissing);
  const states = useSelector(selectSectionStates);
  const locked = useSelector((s) => Boolean(s.complaint.qmsReference));
  const revealed = useSelector((s) => s.complaint.missingRevealed);
  const [active, setActive] = useActiveSection();
  // The commit bar already lists what's left; the rail repeats it only when
  // it's short, or once the user has asked.
  const showMissing = missing.length > 0 && !locked && (missing.length <= 3 || revealed);

  const go = (id) => {
    if (id !== "05" && id !== "06") setActive(id);
    scrollToSection(id);
  };

  return (
    <aside aria-label="Record outline" className="relative hidden min-h-0 flex-col overflow-y-auto overflow-x-hidden border-r border-line bg-canvas lg:flex">
      {/* lg: icon strip */}
      <div className="flex flex-col items-center gap-3 py-3 xl:hidden">
        <ReadinessMeter vertical />
        <span className="font-mono text-meta text-ink-700">
          {filled}/7<span className="sr-only"> required fields filled</span>
        </span>
        <nav aria-label="Record sections" className="w-full">
          <ul className="space-y-1">
            {SECTIONS.map((s) => {
              const d = describe(s.id, states[s.id], revealed);
              const current = active === s.id;
              // A native title: the rail's overflow would clip a CSS tooltip.
              return (
                <li key={s.id} className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => go(s.id)}
                      aria-current={current ? "location" : undefined}
                      aria-label={`${s.id} ${s.title}: ${d.text}`}
                      title={`${s.id} ${RAIL_LABELS[s.id]} · ${d.text}`}
                      className={`flex h-10 w-10 flex-col items-center justify-center gap-1 rounded transition-colors duration-[120ms] ${
                        current ? "bg-white text-ink-900 shadow-[inset_2px_0_0_#0B6E7C]" : "text-ink-500 hover:bg-white/70 hover:text-ink-900"
                      }`}
                    >
                      <span className="font-mono text-[12px] font-medium leading-none">{s.id}</span>
                      <Dot kind={d.dot} tone={d.tone} />
                    </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      {/* xl+: full rail */}
      <div className="hidden min-h-full flex-col xl:flex">
        <div className="px-4 pb-3 pt-4">
          <p className="eyebrow">Record</p>
          <p className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono text-stat text-ink-900">{filled}</span>
            <span className="font-mono text-ui text-ink-500">/7</span>
            <span className="text-meta text-ink-500">required</span>
          </p>
          <ReadinessMeter className="mt-2" />
          <p className="mt-1.5 flex items-center gap-3 text-meta text-ink-500" aria-hidden>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[1px] bg-ink-900" />
              by hand
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[1px] bg-petrol-600" />
              by Copilot
            </span>
          </p>
        </div>

        <nav aria-label="Record sections" className="mt-2">
          <ul>
            {SECTIONS.map((s) => {
              const d = describe(s.id, states[s.id], revealed);
              const current = active === s.id;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => go(s.id)}
                    aria-current={current ? "location" : undefined}
                    className={`flex h-8 w-full items-center gap-2.5 px-4 text-left text-ui transition-colors duration-[120ms] ${
                      current
                        ? "bg-white font-medium text-ink-900 shadow-[inset_2px_0_0_#0B6E7C]"
                        : "text-ink-700 hover:bg-white/70 hover:text-ink-900"
                    }`}
                  >
                    <span className="w-4 shrink-0 font-mono text-[12px] text-ink-500">{s.id}</span>
                    <span className="min-w-0 flex-1 truncate">{RAIL_LABELS[s.id]}</span>
                    <span className="flex shrink-0 items-center">
                      {d.node}
                      <span className="sr-only">: {d.text}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {showMissing && (
          <div className="mt-4 border-t border-line pt-3">
            <p className="eyebrow px-4 pb-1">Missing</p>
            <ul>
              {missing.map((name) => (
                <li key={name}>
                  <button
                    type="button"
                    onClick={() => focusField(name, { reveal: true })}
                    className="group flex h-8 w-full items-center gap-2 px-4 text-left text-ui text-ink-700 hover:bg-white/70 hover:text-ink-900"
                  >
                    <span className="min-w-0 flex-1 truncate">{fieldLabel(name)}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 text-ink-500 transition-transform duration-[120ms] group-hover:[transform:translateX(2px)]"
                      strokeWidth={1.75}
                      aria-hidden
                    />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="mt-auto flex items-start gap-2 border-t border-line px-4 py-3 text-meta text-ink-500">
          <LockKeyhole className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
          Audit trail on. Every Copilot change is kept with the record.
        </p>
      </div>
    </aside>
  );
}
