import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { ArrowUp, Paperclip } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { ACCEPT, useCopilotActions } from "../../hooks/useCopilotActions";
import { selectLocked } from "../../store/selectors";
import { setComposerFocused, setDraft } from "../../store/uiSlice";
import Tooltip from "../common/Tooltip.jsx";

const MAX_ROWS = 6;

export default function Composer() {
  const dispatch = useDispatch();
  const draft = useSelector((s) => s.ui.draft);
  const focused = useSelector((s) => s.ui.composerFocused);
  const processing = useSelector((s) => s.complaint.isProcessing);
  const aiOff = useSelector((s) => s.complaint.aiAvailable === false);
  const mobileTab = useSelector((s) => s.ui.mobileTab);
  const locked = useSelector(selectLocked);
  const { sendText, sendFile } = useCopilotActions();
  const textRef = useRef(null);
  const wrapRef = useRef(null);
  const fileRef = useRef(null);

  // Auto-grow from 1 to 6 lines. On a phone the panel first renders hidden
  // (display:none on the Record tab), where scrollHeight is 0, so it is
  // measured again when the tab or its size changes, and never drops below
  // one line.
  const resize = useCallback(() => {
    const el = textRef.current;
    if (!el) return;
    const style = window.getComputedStyle(el);
    const line = parseFloat(style.lineHeight) || 20;
    const padding = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
    const min = line + padding;
    el.style.height = "auto";
    const next = el.scrollHeight ? Math.min(el.scrollHeight, line * MAX_ROWS + padding) : min;
    el.style.height = `${Math.max(min, next)}px`;
  }, []);

  useLayoutEffect(resize, [draft, mobileTab, resize]);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return undefined;
    // Fires when the panel goes from display:none to visible, and on width
    // changes that rewrap the draft.
    let width = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (el.clientWidth === width) return;
      width = el.clientWidth;
      resize();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [resize]);

  // Phone: the transcript reserves room for the fixed composer.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const set = () => document.documentElement.style.setProperty("--composer-h", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const canSend = Boolean(draft.trim()) && !processing && !locked;

  async function submit() {
    if (!canSend) return;
    const text = draft;
    dispatch(setDraft(""));
    // Put the text back if the send was refused (e.g. a request was already running).
    if (!(await sendText(text))) dispatch(setDraft(text));
  }

  const placeholder = locked
    ? "Committed. Start a new intake to continue."
    : aiOff
    ? "AI is off. Notes stay with the record."
    : "Paste a complaint or ask for a change";

  return (
    <div
      ref={wrapRef}
      className={`fixed inset-x-0 z-20 border-t border-line bg-white px-3 py-2 transition-[bottom] duration-[180ms] ease-enter md:px-6 lg:static lg:z-auto lg:shrink-0 lg:border-t-0 lg:p-3 ${
        focused ? "bottom-0" : "bottom-[calc(64px+env(safe-area-inset-bottom))]"
      }`}
    >
      <div
        className={`rounded-card border bg-white transition-[border-color,box-shadow] duration-[120ms] focus-within:border-petrol-600 focus-within:ring-[3px] focus-within:ring-petrol-100 ${
          locked ? "border-line bg-sunken" : "border-control"
        }`}
      >
        <textarea
          id="copilot-composer"
          ref={textRef}
          rows={1}
          value={draft}
          disabled={locked}
          aria-label="Message Copilot"
          placeholder={placeholder}
          onChange={(e) => dispatch(setDraft(e.target.value))}
          onFocus={() => dispatch(setComposerFocused(true))}
          onBlur={() => dispatch(setComposerFocused(false))}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.currentTarget.blur();
              return;
            }
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          className="block w-full resize-none bg-transparent px-3 pb-1 pt-2.5 text-[16px] leading-6 text-ink-900 placeholder:text-ink-placeholder focus:outline-none disabled:cursor-not-allowed lg:text-ui"
        />
        <div className="flex items-center gap-2 px-2 pb-2">
          <input
            id="copilot-file-input"
            ref={fileRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            tabIndex={-1}
            onChange={(e) => {
              sendFile(e.target.files?.[0]);
              e.currentTarget.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={locked || processing}
            aria-label="Attach a file"
            className="btn-ghost -ml-0.5 min-w-11 px-2.5 lg:min-w-0"
          >
            <Paperclip className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            <span className="max-[399px]:sr-only">Attach</span>
          </button>
          <p className="hidden min-w-0 flex-1 truncate text-center text-meta text-ink-500 md:block [@media(pointer:coarse)]:invisible">
            Enter to send · Shift+Enter for a new line
          </p>
          <span className="flex-1 md:hidden" />
          <Tooltip label="Send" describe={false} side="top" align="end">
            <button
              type="button"
              aria-label="Send"
              onClick={submit}
              disabled={!canSend}
              className="grid h-11 w-11 shrink-0 place-items-center rounded bg-petrol-600 text-white transition-colors duration-[120ms] hover:bg-petrol-700 disabled:cursor-not-allowed disabled:bg-sunken disabled:text-ink-500 lg:h-8 lg:w-8"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={2} aria-hidden />
            </button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
}
