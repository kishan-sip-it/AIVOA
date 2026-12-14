import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { X } from "lucide-react";
import { TOAST_REGION_ID, dismissToast, pauseToast, resumeToast, runToastAction } from "../../lib/toast";

export default function Toast() {
  const dispatch = useDispatch();
  const toast = useSelector((s) => s.ui.toast);
  const onCopilot = useSelector((s) => s.ui.mobileTab === "copilot");
  const actionRef = useRef(null);

  // Keyboard-started actions (Clear, Clear chat) hand focus to Undo, since
  // the button that started them has just disabled itself.
  useEffect(() => {
    if (!toast?.focusAction) return undefined;
    const frame = requestAnimationFrame(() => actionRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [toast?.id, toast?.focusAction]);

  const pause = () => toast && pauseToast(toast.id);
  const resume = (e) => {
    if (!toast) return;
    // focusout to another element inside the toast isn't leaving it.
    if (e?.relatedTarget && e.currentTarget.contains(e.relatedTarget)) return;
    resumeToast(toast.id);
  };

  return (
    <div
      id={TOAST_REGION_ID}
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
          onPointerEnter={pause}
          onPointerLeave={() => resume()}
          onFocus={pause}
          onBlur={resume}
          className="pointer-events-auto flex min-h-10 max-w-full items-center gap-3 rounded-card bg-ink-900 pl-3 pr-1 text-ui text-white shadow-pop animate-rise"
        >
          <span className="truncate">{toast.text}</span>
          {toast.actionLabel ? (
            <button
              ref={actionRef}
              type="button"
              onClick={() => runToastAction(dispatch, toast.id)}
              className="h-11 shrink-0 rounded px-2.5 font-medium text-petrol-100 hover:bg-white/10 focus-visible:outline-petrol-100 lg:h-8"
            >
              {toast.actionLabel}
            </button>
          ) : (
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => dismissToast(dispatch, toast.id)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded text-white/70 hover:bg-white/10 hover:text-white lg:h-8 lg:w-8"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
