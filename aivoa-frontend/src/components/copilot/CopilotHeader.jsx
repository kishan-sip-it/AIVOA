import { Eraser, Sparkles } from "lucide-react";
import { useSelector } from "react-redux";
import { useCommit } from "../../hooks/useCommit";
import { useIsDesktop } from "../../hooks/useMedia";
import Tooltip from "../common/Tooltip.jsx";

function StatusDot() {
  const processing = useSelector((s) => s.complaint.isProcessing);
  const aiOff = useSelector((s) => s.complaint.aiAvailable === false);
  const ok = useSelector((s) => s.ui.lastRequestOk);
  if (processing) return <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-petrol-600" aria-hidden />;
  if (aiOff) return <span className="h-1.5 w-1.5 rounded-full border border-ink-500" aria-hidden />;
  if (ok) return <span className="h-1.5 w-1.5 rounded-full bg-ok-fg" aria-hidden />;
  return <span className="h-1.5 w-1.5 rounded-full bg-ink-500" aria-hidden />;
}

export default function CopilotHeader() {
  const aiOff = useSelector((s) => s.complaint.aiAvailable === false);
  const processing = useSelector((s) => s.complaint.isProcessing);
  const hasChat = useSelector((s) => s.chat.messages.some((m) => m.id !== "welcome"));
  const { clearChat } = useCommit();
  // On the phone's Copilot tab this is the only visible heading, so it is
  // the page's h1 there.
  const Heading = useIsDesktop() ? "h2" : "h1";

  return (
    <div className="shrink-0">
      <div className="flex h-11 items-center gap-2 border-b border-line px-4">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-chip bg-petrol-50 text-petrol-600">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
        </span>
        <Heading className="text-[13px] font-semibold leading-5 text-ink-900">Copilot</Heading>
        <StatusDot />
        <span className="truncate text-meta text-ink-500">{aiOff ? "AI off · manual mode" : "Intake assistant"}</span>
        <div className="ml-auto -mr-2 lg:-mr-1.5">
          <Tooltip label="Clear chat" describe={false} align="end">
            <button
              type="button"
              id="clear-chat-button"
              aria-label="Clear chat"
              onClick={clearChat}
              disabled={!hasChat || processing}
              className="btn-icon"
            >
              <Eraser className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            </button>
          </Tooltip>
        </div>
      </div>
      <div className={`indeterminate h-0.5 overflow-hidden ${processing ? "bg-petrol-100" : "bg-transparent"}`} aria-hidden>
        {processing && <span className="block h-full w-[30%] animate-slide bg-petrol-600" />}
      </div>
      <p className="border-b border-line px-4 pb-2 pt-1.5 text-meta text-ink-500">
        Suggestions support QA review and don&apos;t replace your SOPs.
      </p>
    </div>
  );
}
