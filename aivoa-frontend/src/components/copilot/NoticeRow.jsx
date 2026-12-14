import { PowerOff } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { updateField } from "../../store/complaintSlice";
import { showToast } from "../../lib/toast";

// Compact AI-off reply. Repeats merge into one row with a ×n counter.
export default function NoticeRow({ count, previousUser, locked }) {
  const dispatch = useDispatch();
  const description = useSelector((s) => s.complaint.extractedData.complaint_description) || "";
  const text = previousUser?.kind === "text" ? previousUser.content : "";
  const canUse = !locked && text.length >= 40 && description.trim() !== text.trim();

  return (
    <div>
      <p className="flex items-start gap-2 text-meta text-ink-500">
        <PowerOff className="mt-0.5 h-3 w-3 shrink-0" strokeWidth={2} aria-hidden />
        <span>
          AI is off, so I kept your note but didn&apos;t read it.
          {count > 1 && (
            <span className="ml-1.5 font-mono text-ink-700" aria-label={`${count} times`}>
              ×{count}
            </span>
          )}
        </span>
      </p>
      {canUse && (
        <button
          type="button"
          className="link ml-5 mt-0.5 inline-flex h-11 items-center text-ui lg:h-7"
          onClick={() => {
            dispatch(updateField({ field: "complaint_description", value: text }));
            showToast(dispatch, { text: "Added to Description", duration: 2500 });
          }}
        >
          Use as complaint description
        </button>
      )}
    </div>
  );
}
