import { ChevronRight, ClipboardPaste, FileText, Paperclip } from "lucide-react";
import { useDispatch } from "react-redux";
import { setDraft } from "../../store/uiSlice";
import { SAMPLE_COMPLAINT } from "../../lib/sample";

export function focusComposer() {
  const el = document.getElementById("copilot-composer");
  if (el && !el.disabled) {
    el.focus();
    const end = el.value.length;
    el.setSelectionRange(end, end);
  }
}

// Three ways to start, shown under the welcome line on an empty transcript.
export default function StarterRows() {
  const dispatch = useDispatch();
  const rows = [
    { Icon: ClipboardPaste, label: "Paste a complaint email or call note", onClick: focusComposer },
    {
      Icon: Paperclip,
      label: "Attach a PDF, DOCX, TXT or EML",
      onClick: () => document.getElementById("copilot-file-input")?.click(),
    },
    {
      Icon: FileText,
      label: "Try a sample complaint",
      onClick: () => {
        dispatch(setDraft(SAMPLE_COMPLAINT));
        requestAnimationFrame(focusComposer);
      },
    },
  ];
  return (
    <ul className="space-y-2" aria-label="Ways to start">
      {rows.map(({ Icon, label, onClick }) => (
        <li key={label}>
          <button
            type="button"
            onClick={onClick}
            className="flex h-11 w-full items-center gap-2 rounded-card border border-line px-3 text-left text-ui text-ink-900 transition-colors duration-[120ms] hover:bg-sunken lg:h-9"
          >
            <Icon className="h-4 w-4 shrink-0 text-ink-500" strokeWidth={1.75} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{label}</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-500" strokeWidth={1.75} aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
