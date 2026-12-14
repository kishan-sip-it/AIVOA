import { Upload } from "lucide-react";

// Shown while a file is dragged over the app. `reject` flashes the border
// red for an unsupported type.
export default function DropOverlay({ state }) {
  if (state === "idle") return null;
  const reject = state === "reject";
  return (
    <div
      className={`pointer-events-none fixed inset-2 z-50 grid place-items-center rounded-card border-2 border-dashed bg-white/[.92] shadow-pop animate-fadein ${
        reject ? "border-critical-fg" : "border-petrol-600"
      }`}
      role="status"
    >
      <div className="max-w-xs px-6 text-center">
        <Upload className={`mx-auto h-5 w-5 ${reject ? "text-critical-fg" : "text-petrol-600"}`} strokeWidth={1.75} aria-hidden />
        {reject ? (
          <p className="mt-2 text-ui text-critical-fg">
            That file type isn&apos;t supported. Use PDF, DOCX, TXT or EML, or paste the text.
          </p>
        ) : (
          <>
            <p className="mt-2 text-[13px] font-semibold leading-5 text-ink-900">Drop to attach</p>
            <p className="text-meta text-ink-500">PDF, DOCX, TXT or EML</p>
          </>
        )}
      </div>
    </div>
  );
}
