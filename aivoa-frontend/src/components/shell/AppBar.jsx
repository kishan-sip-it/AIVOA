import { useEffect } from "react";
import { ShieldCheck } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { API_BASE_URL, checkHealth } from "../../api/complaintApi";
import { setApiOnline, setMobileTab } from "../../store/uiSlice";
import { isDesktop } from "../../lib/media";
import StatusBadge from "../common/StatusBadge.jsx";
import Tooltip from "../common/Tooltip.jsx";

function ApiStatus() {
  const online = useSelector((s) => s.ui.apiOnline);
  const dot = online === null ? "bg-ink-500" : online ? "bg-ok-fg" : "bg-critical-fg";
  const text = online === null ? "Checking API…" : online ? "API online" : "API unreachable";
  const body = (
    <span className="inline-flex items-center gap-1.5 text-meta text-ink-500" tabIndex={online === false ? 0 : undefined}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
      {text}
    </span>
  );
  return online === false ? (
    <Tooltip label={API_BASE_URL || "AIVOA server"} align="end">
      {body}
    </Tooltip>
  ) : (
    body
  );
}

function AiStatus() {
  const ai = useSelector((s) => s.complaint.aiAvailable);
  return (
    <span className="inline-flex items-center gap-1.5 text-meta text-ink-500">
      AI triage:
      {ai === null ? (
        <span className="text-ink-700">–</span>
      ) : ai ? (
        <span className="inline-flex items-center gap-1 font-medium text-ink-900">
          <span className="h-1.5 w-1.5 rounded-full bg-petrol-600" aria-hidden />
          On
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 font-medium text-ink-900">
          <span className="h-1.5 w-1.5 rounded-full border border-ink-500" aria-hidden />
          Off
        </span>
      )}
    </span>
  );
}

export default function AppBar() {
  const dispatch = useDispatch();
  useEffect(() => {
    let alive = true;
    checkHealth().then((ok) => alive && dispatch(setApiOnline(ok)));
    return () => {
      alive = false;
    };
  }, [dispatch]);

  return (
    <header className="sticky top-0 z-30 flex h-12 items-center gap-3 border-b border-line bg-white px-4 lg:static lg:col-span-full">
      {/* First Tab stop: past the app bar and rail straight to the record. */}
      <a
        href="#record-scroller"
        onClick={(e) => {
          e.preventDefault();
          if (!isDesktop()) dispatch(setMobileTab("record"));
          requestAnimationFrame(() => document.getElementById("record-scroller")?.focus());
        }}
        className="btn-primary absolute left-2 top-1.5 z-50 -translate-y-16 focus-visible:translate-y-0 lg:top-1.5"
      >
        Skip to record
      </a>
      <div className="flex min-w-0 items-center gap-2">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-chip bg-petrol-600 text-white">
          <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
        </span>
        <span className="text-[13px] font-semibold leading-5 text-ink-900">AIVOA</span>
        <nav aria-label="Breadcrumb" className="hidden min-w-0 md:block">
          <ol className="flex items-center gap-1.5 truncate text-[13px] leading-5 text-ink-500">
            <li aria-hidden>/</li>
            <li>Complaints</li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-ink-700">
              New intake
            </li>
          </ol>
        </nav>
      </div>
      <div className="ml-auto flex items-center gap-4">
        <div className="hidden items-center gap-4 xl:flex">
          <ApiStatus />
          <AiStatus />
        </div>
        <StatusBadge />
        <span className="hidden border-l border-line pl-4 text-meta text-ink-500 lg:inline">Quality Operations</span>
      </div>
    </header>
  );
}
