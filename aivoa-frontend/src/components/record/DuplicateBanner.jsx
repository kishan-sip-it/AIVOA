import { Check, TriangleAlert } from "lucide-react";
import { useSelector } from "react-redux";
import { scrollToSection } from "../../lib/focusField";

// One-line pointer to section 06, shown above the record (hidden at `wide`
// when the assessment column lists the matches).
export default function DuplicateBanner({ className = "" }) {
  const count = useSelector((s) => s.complaint.duplicateMatches?.length || 0);
  const reviewed = useSelector((s) => s.complaint.duplicatesReviewed);
  if (!count) return null;

  if (reviewed) {
    return (
      <div className={`mx-4 mt-4 flex min-h-10 items-center gap-2 rounded-card border border-line bg-white px-3 py-2 text-ui text-ink-500 md:mx-6 xl:mx-8 ${className}`}>
        <Check className="h-4 w-4 shrink-0 text-ok-fg" strokeWidth={2} aria-hidden />
        <span className="min-w-0 flex-1">Duplicates checked</span>
        <button
          type="button"
          className="link relative -my-1 px-1 py-1 text-ui before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] lg:before:hidden"
          onClick={() => scrollToSection("06")}
        >
          View
        </button>
      </div>
    );
  }

  return (
    <div
      className={`mx-4 mt-4 flex min-h-10 items-center gap-2 rounded-card border border-minor-line bg-minor-bg px-3 py-2 text-ui text-minor-fg md:mx-6 xl:mx-8 ${className}`}
    >
      <TriangleAlert className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="min-w-0 flex-1 font-medium">
        {count} possible duplicate{count === 1 ? "" : "s"} in the ledger
      </span>
      <button
        type="button"
        className="relative -my-1 rounded-chip px-1 py-1 font-medium text-minor-fg before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] lg:before:hidden underline underline-offset-2 hover:no-underline"
        onClick={() => scrollToSection("06")}
      >
        Review
      </button>
    </div>
  );
}
