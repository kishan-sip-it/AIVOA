import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

// While a request is in flight: honest elapsed seconds, no fake percentage.
// Not a live region of its own: the transcript's log announces the row once
// when it appears, and the ticking seconds are hidden from screen readers.
export default function ThinkingRow() {
  const since = useSelector((s) => s.ui.processingSince);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const seconds = since ? Math.max(0, Math.floor((now - since) / 1000)) : 0;

  return (
    <div className="animate-rise">
      <p className="mb-0.5 text-[12px] font-semibold leading-4 text-ink-900">Copilot</p>
      <p className="text-ui text-ink-700">
        Reading the complaint… <span className="font-mono text-ink-500" aria-hidden>
          {seconds}s
        </span>
      </p>
      {seconds >= 12 && <p className="mt-0.5 text-meta text-ink-500">Larger documents take longer.</p>}
    </div>
  );
}
