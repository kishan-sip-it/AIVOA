import { ArrowRight, Check } from "lucide-react";
import { focusField } from "../../lib/focusField";
import { MANDATORY_FIELDS } from "../../lib/complaintFields";
import { sentenceLabel } from "../../lib/fields";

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
      <p className={`text-ui ${filled.length ? "font-medium text-ink-900" : "text-ink-700"}`}>{line}</p>

      {filled.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Filled by Copilot">
          {filled.map((name) => (
            <li key={name}>
              <button
                type="button"
                onClick={() => focusField(name)}
                className="inline-flex h-8 items-center gap-1 rounded-chip bg-petrol-50 px-2 text-[12px] text-petrol-700 hover:bg-petrol-100 lg:h-6"
              >
                <Check className="h-3 w-3" strokeWidth={2} aria-hidden />
                {sentenceLabel(name)}
              </button>
            </li>
          ))}
        </ul>
      )}

      {missing.length > 0 && !locked && (
        <div className="space-y-1.5">
          <p className="eyebrow">Still needed</p>
          <ul className="flex flex-wrap gap-1.5">
            {missing.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  onClick={() => focusField(name, { reveal: true })}
                  className="inline-flex h-8 items-center rounded-chip bg-sunken px-2 text-[12px] text-ink-700 hover:bg-line lg:h-6"
                >
                  {sentenceLabel(name)}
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
