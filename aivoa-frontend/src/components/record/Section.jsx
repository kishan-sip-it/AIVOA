import { Check } from "lucide-react";

// One numbered record section. `status` is either a node or
// { filled, required } for the "1/2" counter / complete tick.
export default function Section({ id, title, first = false, status, meta, children, className = "" }) {
  let right = null;
  if (status && typeof status === "object" && "required" in status) {
    if (status.required === 0) right = null;
    else if (status.filled === status.required)
      right = (
        <span className="inline-flex items-center gap-1 text-meta text-ok-fg">
          <Check className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
          <span className="sr-only">Section complete</span>
        </span>
      );
    else
      right = (
        <span className="font-mono text-meta text-ink-500">
          {status.filled}/{status.required}
          <span className="sr-only"> required fields filled</span>
        </span>
      );
  } else if (status) {
    right = status;
  }

  return (
    <section
      id={`section-${id}`}
      aria-labelledby={`section-${id}-title`}
      className={`scroll-mt-24 lg:scroll-mt-4 ${first ? "" : "mt-8 border-t border-line pt-6"} ${className}`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id={`section-${id}-title`} className="flex w-fit items-baseline gap-2 rounded-chip text-section text-ink-900 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-petrol-600">
            <span className="font-mono text-[12px] font-medium text-ink-500">{id}</span>
            {title}
          </h2>
          {meta && <p className="mt-0.5 text-meta text-ink-500">{meta}</p>}
        </div>
        {right && <div className="shrink-0 pt-0.5">{right}</div>}
      </div>
      {children}
    </section>
  );
}
