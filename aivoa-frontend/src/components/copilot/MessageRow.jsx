import { FileText, Lock, RotateCw, TriangleAlert } from "lucide-react";
import { fileExtension, formatBytes, formatTime, startsWithWarning, stripLeadingEmoji } from "../../lib/format";
import ExtractionCard from "./ExtractionCard.jsx";

function AssistantLabel({ timestamp }) {
  return (
    <p className="mb-0.5 flex items-baseline gap-2">
      <span className="text-[12px] font-semibold leading-4 text-ink-900">Copilot</span>
      <time dateTime={timestamp} className="font-mono text-[11px] leading-4 text-ink-500">
        {formatTime(timestamp)}
      </time>
    </p>
  );
}

function UserLabel({ timestamp }) {
  return (
    <p className="mb-1 text-right text-meta text-ink-500">
      You · <time dateTime={timestamp} className="font-mono">{formatTime(timestamp)}</time>
    </p>
  );
}

// One transcript row. No avatars, no bubbles for Copilot: its text sits on
// the panel like a log; the user's own lines are set off in a sunken block.
export default function MessageRow({ message, showLabel, locked, onRetry, processing }) {
  const { role, kind, content, timestamp } = message;

  if (kind === "system") {
    return (
      <div className="flex items-center gap-2 text-meta text-ink-500" role="note">
        <span className="h-px flex-1 bg-line" aria-hidden />
        <span className="flex max-w-[85%] items-center gap-1.5 text-center">
          <Lock className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden />
          {content}
        </span>
        <span className="h-px flex-1 bg-line" aria-hidden />
      </div>
    );
  }

  if (role === "user") {
    if (kind === "file" || message.fileName) {
      return (
        <div className="flex flex-col items-end">
          <UserLabel timestamp={timestamp} />
          <div className="flex h-10 max-w-[85%] items-center gap-2 rounded-card border border-line px-2">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-chip bg-sunken text-ink-700">
              <FileText className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            </span>
            <span className="min-w-0 truncate text-[13px] font-medium text-ink-900">{message.fileName}</span>
            <span className="shrink-0 font-mono text-meta text-ink-500">
              {fileExtension(message.fileName)}
              {Number.isFinite(message.fileSize) ? ` · ${formatBytes(message.fileSize)}` : ""}
            </span>
          </div>
        </div>
      );
    }
    return (
      <div className="flex flex-col items-end">
        <UserLabel timestamp={timestamp} />
        <p className="ml-auto max-w-[85%] whitespace-pre-wrap break-words rounded-card bg-sunken px-3 py-2 text-ui text-ink-900">
          {content}
        </p>
      </div>
    );
  }

  if (kind === "extraction") {
    return (
      <div>
        <AssistantLabel timestamp={timestamp} />
        <ExtractionCard message={message} locked={locked} />
      </div>
    );
  }

  if (kind === "error") {
    return (
      <div className="pl-3 shadow-[inset_2px_0_0_#B42318]">
        {showLabel && <AssistantLabel timestamp={timestamp} />}
        <p className="flex items-start gap-1.5 text-ui text-ink-900">
          <TriangleAlert className="mt-[3px] h-3.5 w-3.5 shrink-0 text-critical-fg" strokeWidth={1.75} aria-hidden />
          <span className="whitespace-pre-wrap break-words">{message.display || stripLeadingEmoji(content)}</span>
        </p>
        {message.retry && !locked && (
          <button
            type="button"
            onClick={() => onRetry(message)}
            disabled={processing}
            className="link mt-0.5 inline-flex h-11 items-center gap-1 text-ui disabled:cursor-not-allowed disabled:text-ink-500 disabled:no-underline lg:h-7"
          >
            <RotateCw className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            Retry
          </button>
        )}
      </div>
    );
  }

  // Assistant text. Backend warnings arrive with a leading emoji; show our
  // own tint instead.
  const warning = message.tone === "warning" || startsWithWarning(content);
  return (
    <div className={warning ? "pl-3 shadow-[inset_2px_0_0_#B42318]" : ""}>
      {showLabel && <AssistantLabel timestamp={timestamp} />}
      <p className="whitespace-pre-wrap break-words text-ui text-ink-900">{stripLeadingEmoji(content)}</p>
    </div>
  );
}
