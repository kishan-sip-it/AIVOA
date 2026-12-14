import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { useSelector } from "react-redux";
import { useCopilotActions } from "../../hooks/useCopilotActions";
import { selectLocked } from "../../store/selectors";
import { isDesktop, scrollBehavior } from "../../lib/media";
import MessageRow from "./MessageRow.jsx";
import NoticeRow from "./NoticeRow.jsx";
import StarterRows from "./StarterRows.jsx";
import ThinkingRow from "./ThinkingRow.jsx";

const NEAR = 120;
const TWO_MINUTES = 2 * 60 * 1000;

// Render-time grouping. AI-off notices separated only by the user's own
// lines merge into one row (the last one) with a ×n counter; the store
// keeps every message.
function buildItems(messages) {
  const items = [];
  let run = 0;
  messages.forEach((m, i) => {
    if (m.kind === "notice") {
      run += 1;
      let j = i + 1;
      while (j < messages.length && messages[j].role === "user") j += 1;
      const nextIsNotice = j < messages.length && messages[j].kind === "notice";
      if (nextIsNotice) return;
      let previousUser = null;
      for (let k = i - 1; k >= 0; k -= 1) {
        if (messages[k].role === "user") {
          previousUser = messages[k];
          break;
        }
      }
      items.push({ type: "notice", key: m.id, count: run, previousUser, message: m });
      run = 0;
      return;
    }
    if (m.role === "assistant") {
      const prev = items[items.length - 1];
      const prevAssistant = prev && prev.type === "message" && prev.message.role === "assistant" && prev.message.kind !== "system";
      const close = prevAssistant && new Date(m.timestamp) - new Date(prev.message.timestamp) < TWO_MINUTES;
      items.push({ type: "message", key: m.id, message: m, showLabel: !close });
      return;
    }
    items.push({ type: "message", key: m.id, message: m, showLabel: true });
  });
  return items;
}

export default function Transcript() {
  const messages = useSelector((s) => s.chat.messages);
  const processing = useSelector((s) => s.complaint.isProcessing);
  const locked = useSelector(selectLocked);
  const mobileTab = useSelector((s) => s.ui.mobileTab);
  const { retry } = useCopilotActions();
  const ref = useRef(null);
  const nearBottom = useRef(true);
  const [showPill, setShowPill] = useState(false);
  const items = useMemo(() => buildItems(messages), [messages]);
  const onlyWelcome = messages.length === 1 && messages[0].id === "welcome";
  // Retry is offered only while the error is Copilot's latest word: once
  // anything newer has answered, resending would duplicate it.
  const lastAssistantId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === "assistant" && messages[i].kind !== "system") return messages[i].id;
    }
    return null;
  }, [messages]);

  // Desktop: this column scrolls. Phone: the page scrolls.
  const metrics = useCallback(() => {
    if (isDesktop() && ref.current) {
      const el = ref.current;
      return { distance: el.scrollHeight - el.scrollTop - el.clientHeight };
    }
    const doc = document.documentElement;
    return { distance: doc.scrollHeight - window.scrollY - window.innerHeight };
  }, []);

  const scrollToBottom = useCallback((smooth = true) => {
    const behavior = smooth ? scrollBehavior() : "auto";
    if (isDesktop() && ref.current) ref.current.scrollTo({ top: ref.current.scrollHeight, behavior });
    else window.scrollTo({ top: document.documentElement.scrollHeight, behavior });
    nearBottom.current = true;
    setShowPill(false);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      nearBottom.current = metrics().distance <= NEAR;
      if (nearBottom.current) setShowPill(false);
    };
    const el = ref.current;
    el?.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el?.removeEventListener("scroll", onScroll);
      window.removeEventListener("scroll", onScroll);
    };
  }, [metrics]);

  const last = messages[messages.length - 1];
  useLayoutEffect(() => {
    if (!isDesktop() && mobileTab !== "copilot") return;
    if (last?.role === "user" || nearBottom.current) scrollToBottom(true);
    else setShowPill(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [last?.id, processing]);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={ref}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="Conversation with Copilot"
        className="relative space-y-4 px-4 py-4 pb-[calc(var(--composer-h,120px)+64px+env(safe-area-inset-bottom)+16px)] md:px-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:px-4 lg:pb-4"
      >
        {items.map((item) =>
          item.type === "notice" ? (
            <div key={item.key} className="animate-rise">
              <NoticeRow count={item.count} previousUser={item.previousUser} locked={locked} />
            </div>
          ) : (
            <div key={item.key} className="animate-rise">
              <MessageRow
                message={item.message}
                showLabel={item.showLabel}
                locked={locked}
                onRetry={retry}
                processing={processing}
                canRetry={item.message.id === lastAssistantId}
              />
              {onlyWelcome && item.message.id === "welcome" && !locked && (
                <div className="mt-3">
                  <StarterRows />
                </div>
              )}
            </div>
          )
        )}
        {processing && <ThinkingRow />}
      </div>
      {showPill && (
        <button
          type="button"
          onClick={() => scrollToBottom(true)}
          className="fixed bottom-[calc(var(--composer-h,120px)+64px+env(safe-area-inset-bottom)+12px)] left-1/2 z-20 inline-flex h-8 [transform:translateX(-50%)] items-center gap-1 rounded-full border border-line-strong bg-white px-3 text-meta text-ink-900 shadow-pop animate-fadein lg:absolute lg:bottom-3"
        >
          Newest
          <ArrowDown className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
        </button>
      )}
    </div>
  );
}
