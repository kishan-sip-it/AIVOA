import { useDispatch, useSelector } from "react-redux";
import { X } from "lucide-react";
import { dismissToast, runToastAction } from "../../lib/toast";

export default function Toast() {
  const dispatch = useDispatch();
  const toast = useSelector((s) => s.ui.toast);
  const onCopilot = useSelector((s) => s.ui.mobileTab === "copilot");

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed left-4 right-4 z-40 flex lg:bottom-4 lg:right-auto ${
        onCopilot
          ? "bottom-[calc(76px+var(--composer-h,0px)+env(safe-area-inset-bottom))]"
          : "bottom-[calc(76px+env(safe-area-inset-bottom))]"
      }`}
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex h-10 max-w-full items-center gap-3 rounded-card bg-ink-900 pl-3 pr-1 text-ui text-white shadow-pop animate-rise"
        >
          <span className="truncate">{toast.text}</span>
          {toast.actionLabel ? (
            <button
              type="button"
              onClick={() => runToastAction(dispatch, toast.id)}
              className="h-8 shrink-0 rounded px-2 font-medium text-petrol-100 hover:bg-white/10 focus-visible:outline-petrol-100"
            >
              {toast.actionLabel}
            </button>
          ) : (
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => dismissToast(dispatch, toast.id)}
              className="grid h-8 w-8 shrink-0 place-items-center rounded text-white/70 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
