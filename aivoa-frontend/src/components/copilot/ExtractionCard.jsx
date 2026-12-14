import { ArrowRight, Check, TriangleAlert } from "lucide-react";
import { focusField } from "../../lib/focusField";
import { MANDATORY_FIELDS } from "../../lib/complaintFields";
import { sentenceLabel } from "../../lib/fields";
import { stripLeadingEmoji } from "../../lib/format";

// Chips keep a 44px tap target below lg without looking 44px tall: the
// button is the target, the inner span is the chip.
const CHIP_BUTTON = "group inline-flex h-11 items-center rounded-chip lg:h-auto";
const CHIP = "inline-flex h-8 items-center gap-1 rounded-chip px-2 text-[12px] lg:h-6";

// What Copilot pulled out of a complaint, as chips that jump to the field.
// The plain-text reply is still stored as the message content for history.
export default function ExtractionCard({ message, locked }) {
  const filled = message.filled || [];
  const missing = message.missing || MANDATORY_FIELDS;
  const changed = message.changed || [];
  const also = changed.filter((f) => !MANDATORY_FIELDS.includes(f));
  const firstChanged = changed[0] || filled[0];

  let line;
  if (filled.length === MANDATORY_FIELDS.length) line = "All 7 required fields are filled. Review the record, then commit.";
  else if (filled.length === 0)
    line =
      "I couldn't find complaint details in that. Share the product, batch number and what happened, or fill the form by hand.";
  else line = `Filled ${filled.length} of 7 required fields`;

  return (
    <div className="space-y-2 rounded-card border border-line p-3">
      {message.notice && (
        <p className="-mx-3 -mt-3 mb-2 flex items-start gap-1.5 rounded-t-card border-b border-line bg-sunken px-3 py-2 text-ui text-ink-900 shadow-[inset_2px_0_0_#B42318]">
          <TriangleAlert className="mt-[3px] h-3.5 w-3.5 shrink-0 text-critical-fg" strokeWidth={1.75} aria-hidden />
          <span className="min-w-0 break-words">{stripLeadingEmoji(message.notice)}</span>
        </p>
      )}
      <p className={`text-ui ${filled.length ? "font-medium text-ink-900" : "text-ink-700"}`}>{line}</p>

      {filled.length > 0 && (
        <ul className="flex flex-wrap gap-x-1.5 lg:gap-y-1.5" aria-label="Filled by Copilot">
          {filled.map((name) => (
            <li key={name}>
              <button type="button" onClick={() => focusField(name)} className={CHIP_BUTTON}>
                <span className={`${CHIP} bg-petrol-50 text-petrol-700 group-hover:bg-petrol-100`}>
                  <Check className="h-3 w-3" strokeWidth={2} aria-hidden />
                  {sentenceLabel(name)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {missing.length > 0 && !locked && (
        <div className="space-y-1.5">
          <p className="eyebrow">Still needed</p>
          <ul className="flex flex-wrap gap-x-1.5 lg:gap-y-1.5">
            {missing.map((name) => (
              <li key={name}>
                <button type="button" onClick={() => focusField(name, { reveal: true })} className={CHIP_BUTTON}>
                  <span className={`${CHIP} bg-sunken text-ink-700 group-hover:bg-line`}>{sentenceLabel(name)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {also.length > 0 && (
        <p className="text-meta text-ink-500">
          Also filled: {also.map((f) => sentenceLabel(f).toLowerCase()).join(", ")}.
        </p>
      )}

      {changed.length > 0 && (
        <button
          type="button"
          onClick={() => focusField(firstChanged)}
          className="link inline-flex h-11 items-center gap-1 text-ui lg:hidden"
        >
          View record ({changed.length} filled)
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
        </button>
      )}
    </div>
  );
}
