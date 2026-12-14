import { memo, useEffect, useRef, useState } from "react";
import { ChevronsUpDown, CircleAlert } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { updateField } from "../../store/complaintSlice";
import { selectLocked } from "../../store/selectors";
import { FIELD_DEFS, REQUIRED } from "../../lib/fields";
import ProvenanceTag from "./ProvenanceTag.jsx";

// FIX (kept from the old form): field components live at MODULE scope. A
// component defined inside another component's render body gets a new
// identity on every keystroke, so React remounts the <input> and focus drops
// after one character.

function useFlash(highlighted) {
  // After the AI flash class goes, keep a slow transition for 1.6s so the
  // tint fades out instead of snapping off.
  const [fading, setFading] = useState(false);
  const was = useRef(highlighted);
  useEffect(() => {
    if (was.current && !highlighted) {
      setFading(true);
      const t = window.setTimeout(() => setFading(false), 1700);
      was.current = highlighted;
      return () => window.clearTimeout(t);
    }
    was.current = highlighted;
    return undefined;
  }, [highlighted]);
  return highlighted ? "field-ai-flash" : fading ? "field-ai-fade" : "";
}

function Field({ name, className = "" }) {
  const dispatch = useDispatch();
  const def = FIELD_DEFS[name];
  const required = REQUIRED.has(name);
  const value = useSelector((s) => s.complaint.extractedData[name]) || "";
  const highlighted = useSelector((s) => s.complaint.highlightedFields.includes(name));
  const provenance = useSelector((s) =>
    s.complaint.aiFilledFields.includes(name) ? "ai" : s.complaint.aiEditedFields.includes(name) ? "edited" : null
  );
  const revealed = useSelector((s) => s.complaint.missingRevealed);
  const locked = useSelector(selectLocked);
  const flash = useFlash(highlighted);

  const id = `field-${name}`;
  const helpId = `${id}-help`;
  const missing = revealed && required && !value;
  const kind = def.kind || "text";
  const mono = def.mono || kind === "date";

  const onChange = (e) => dispatch(updateField({ field: name, value: e.target.value }));
  const common = {
    id,
    name,
    value,
    onChange,
    "aria-required": required || undefined,
    "aria-invalid": missing || undefined,
    "aria-describedby": missing ? helpId : undefined,
  };
  // A committed record never shows format hints ("e.g. 500 mg", mm/dd/yyyy):
  // on the read-only surface they read like recorded values.
  const emptyLocked = locked && !value;
  const placeholder = locked ? "Not recorded" : def.placeholder;
  const cls = `field ${mono && !emptyLocked ? "font-mono placeholder:font-sans" : ""} ${flash} ${
    missing ? "field-missing" : ""
  } ${emptyLocked ? "field-empty" : ""}`;

  let control;
  if (kind === "select") {
    // FIX (kept): a native <select> only shows a value that matches one of its
    // options. If the AI sets a value that isn't byte-for-byte one of ours,
    // append it so the dropdown still shows what is actually stored.
    const hasExactMatch = !value || def.options.includes(value);
    control = (
      <div className="relative">
        <select {...common} disabled={locked} className={`${cls} appearance-none pr-8`}>
          <option value="">{emptyLocked ? "Not recorded" : "Select…"}</option>
          {def.options.map((opt) => (
            <option key={opt}>{opt}</option>
          ))}
          {!hasExactMatch && <option value={value}>{value}</option>}
        </select>
        <ChevronsUpDown
          className="pointer-events-none absolute inset-y-0 right-2.5 my-auto h-3.5 w-3.5 text-ink-500"
          strokeWidth={1.75}
          aria-hidden
        />
      </div>
    );
  } else if (kind === "textarea") {
    control = (
      <>
        <textarea
          {...common}
          readOnly={locked}
          rows={5}
          placeholder={placeholder}
          className={`${cls} h-auto min-h-[120px] resize-y py-2 leading-6 lg:leading-5`}
        />
        {!locked && (
          <p className="mt-1 text-right font-mono text-meta text-ink-500" aria-hidden>
            {value.length} chars
          </p>
        )}
      </>
    );
  } else {
    // An empty locked date is a text input so it shows "Not recorded", not
    // the browser's mm/dd/yyyy.
    control = (
      <input
        {...common}
        type={kind === "date" && !emptyLocked ? "date" : "text"}
        readOnly={locked}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={kind === "text" && !mono ? undefined : false}
        className={`${cls} ${kind === "date" ? "[color-scheme:light]" : ""}`}
      />
    );
  }

  return (
    <div className={`min-w-0 ${className}`}>
      <div className="mb-1 flex min-h-4 items-baseline justify-between gap-2">
        <label htmlFor={id} className="truncate text-label text-ink-700">
          {def.label}
          {required && (
            <span className="text-ink-500" aria-hidden>
              {" "}
              *
            </span>
          )}
        </label>
        <ProvenanceTag kind={provenance} />
      </div>
      {control}
      {missing && (
        <p id={helpId} className="mt-1 flex items-center gap-1 text-meta text-minor-fg">
          <CircleAlert className="h-3 w-3 shrink-0" strokeWidth={2} aria-hidden />
          Needed before commit
        </p>
      )}
    </div>
  );
}

export default memo(Field);
