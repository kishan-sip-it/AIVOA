import { useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { setDuplicatesReviewed } from "../../store/complaintSlice";
import { selectLocked } from "../../store/selectors";
import { formatAgo, formatDate, formatIsoDate, shortId } from "../../lib/format";
import CopyButton from "../common/CopyButton.jsx";

const norm = (s) => (s || "").trim().toLowerCase();

function reasonFor(match, data) {
  const sameBatch = Boolean(norm(match.batch_number)) && norm(match.batch_number) === norm(data.batch_number);
  const sameProdCust =
    Boolean(norm(match.product_name)) &&
    norm(match.product_name) === norm(data.product_name) &&
    norm(match.customer_name) === norm(data.customer_name);
  if (sameBatch) return { kind: "batch", label: "Same batch", sameBatch, sameProdCust };
  if (sameProdCust) return { kind: "prodcust", label: "Same product + customer", sameBatch, sameProdCust };
  return { kind: "earlier", label: "Earlier match", sameBatch, sameProdCust };
}

function ReasonTag({ reason }) {
  const cls =
    reason.kind === "earlier"
      ? "bg-sunken text-ink-500"
      : "border border-minor-line bg-minor-bg text-minor-fg";
  return (
    <span className={`inline-flex h-5 shrink-0 items-center whitespace-nowrap rounded-chip px-1.5 text-[11px] font-medium ${cls}`}>
      {reason.label}
    </span>
  );
}

// Matched values get a tinted chip so you see why it matched.
function Hit({ on, mono, children }) {
  if (!children) return <span className="text-ink-500">–</span>;
  return (
    <span className={`${mono ? "font-mono" : ""} ${on ? "rounded-chip bg-minor-bg px-1 text-ink-900" : ""}`}>{children}</span>
  );
}

function Header({ count, headingId, asHeading }) {
  const Tag = asHeading ? "h2" : "p";
  return (
    <div className="mb-3">
      <Tag id={headingId} className="flex items-center gap-2 text-section text-ink-900">
        <TriangleAlert className="h-4 w-4 shrink-0 text-minor-fg" strokeWidth={1.75} aria-hidden />
        {count} possible duplicate{count === 1 ? "" : "s"} in the ledger
      </Tag>
      <p className="mt-1 text-meta text-ink-500">
        Matched on the same batch, or the same product and customer. Checked when Copilot last read the complaint.
      </p>
    </div>
  );
}

// Possible duplicates found when Copilot last ran. Never blocks commit;
// ticking the box changes "Commit anyway" back to "Commit to ledger".
export default function DuplicateList({ variant = "rows", headingId, showHeading = true }) {
  const dispatch = useDispatch();
  const matches = useSelector((s) => s.complaint.duplicateMatches) || [];
  const data = useSelector((s) => s.complaint.extractedData);
  const checked = useSelector((s) => s.complaint.duplicatesChecked);
  const reviewed = useSelector((s) => s.complaint.duplicatesReviewed);
  const processing = useSelector((s) => s.complaint.isProcessing);
  const locked = useSelector(selectLocked);
  const [expanded, setExpanded] = useState(false);

  if (!matches.length) {
    let line;
    if (processing) line = <p className="text-meta text-ink-500">Checking the ledger…</p>;
    else if (checked)
      line = (
        <p className="flex items-center gap-1.5 text-ui text-ink-700">
          <Check className="h-3.5 w-3.5 text-ok-fg" strokeWidth={2} aria-hidden />
          No matching complaints in the ledger
        </p>
      );
    else line = <p className="text-meta text-ink-500">Checked after Copilot reads the complaint.</p>;
    return (
      <div>
        {showHeading && (
          <h2 id={headingId} className="mb-2 eyebrow">
            Possible duplicates
          </h2>
        )}
        {line}
      </div>
    );
  }

  const visible = expanded ? matches : matches.slice(0, 3);
  const hidden = matches.length - visible.length;
  const rows = visible.map((m) => ({ m, reason: reasonFor(m, data) }));

  return (
    <div>
      <Header count={matches.length} headingId={headingId} asHeading={showHeading} />

      {variant === "table" ? (
        <div className="overflow-hidden rounded-card border border-line-strong">
          <table className="w-full table-fixed text-left text-ui">
            <thead className="bg-sunken">
              <tr className="h-8">
                <th scope="col" className="w-[112px] px-3 eyebrow">Record</th>
                <th scope="col" className="px-3 eyebrow">Product</th>
                <th scope="col" className="w-[124px] px-3 eyebrow">Batch</th>
                <th scope="col" className="px-3 eyebrow">Customer</th>
                <th scope="col" className="w-[150px] px-3 eyebrow">Logged</th>
                <th scope="col" className="w-[176px] px-3 eyebrow">Reason</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ m, reason }) => (
                <tr key={m.id} className="group h-9 border-t border-line">
                  <td className="px-3">
                    <span className="flex items-center gap-1">
                      <span className="font-mono text-[13px]" title={m.id}>
                        {shortId(m.id)}
                      </span>
                      <span className="opacity-0 transition-opacity duration-[120ms] focus-within:opacity-100 group-hover:opacity-100">
                        <CopyButton text={m.id} label="Copy record ID" />
                      </span>
                    </span>
                  </td>
                  <td className="truncate px-3" title={m.product_name}>
                    <Hit on={reason.sameProdCust}>{m.product_name}</Hit>
                  </td>
                  <td className="truncate px-3">
                    <Hit on={reason.sameBatch} mono>
                      {m.batch_number}
                    </Hit>
                  </td>
                  <td className="truncate px-3" title={m.customer_name}>
                    <Hit on={reason.sameProdCust}>{m.customer_name}</Hit>
                  </td>
                  <td className="whitespace-nowrap px-3">
                    {m.created_at ? (
                      <time dateTime={m.created_at}>
                        <span className="font-mono text-[13px]">{formatIsoDate(m.created_at)}</span>{" "}
                        <span className="text-meta text-ink-500">{formatAgo(m.created_at)}</span>
                      </time>
                    ) : (
                      <span className="text-ink-500">–</span>
                    )}
                  </td>
                  <td className="px-3">
                    <ReasonTag reason={reason} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map(({ m, reason }) => (
            <li key={m.id} className="py-2.5">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 text-ui">
                  <span className="font-medium text-ink-900">
                    <Hit on={reason.sameProdCust}>{m.product_name}</Hit>
                  </span>
                  <span className="text-ink-500"> · </span>
                  <Hit on={reason.sameBatch} mono>
                    {m.batch_number}
                  </Hit>
                </p>
                <ReasonTag reason={reason} />
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-meta text-ink-500">
                <Hit on={reason.sameProdCust}>{m.customer_name}</Hit>
                {m.created_at && (
                  <>
                    <span aria-hidden>·</span>
                    <time dateTime={m.created_at}>
                      Logged {formatDate(m.created_at)} · {formatAgo(m.created_at)}
                    </time>
                  </>
                )}
                <span aria-hidden>·</span>
                <span className="inline-flex items-center">
                  <span className="font-mono" title={m.id}>
                    {shortId(m.id)}
                  </span>
                  <CopyButton text={m.id} label="Copy record ID" className="-my-2 lg:-my-1.5" />
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {hidden > 0 && (
        <button type="button" className="link mt-2 inline-flex h-11 items-center text-ui lg:h-8" onClick={() => setExpanded(true)}>
          Show {hidden} more
        </button>
      )}

      <label
        className={`mt-3 flex min-h-11 items-center gap-2.5 rounded-card border px-3 text-ui lg:min-h-9 ${
          reviewed ? "border-line bg-white text-ink-700" : "border-minor-line bg-minor-bg text-ink-900"
        } ${locked ? "cursor-default opacity-70" : "cursor-pointer"}`}
      >
        <input
          type="checkbox"
          className="h-4 w-4 shrink-0 accent-[#0B6E7C]"
          checked={reviewed}
          disabled={locked}
          onChange={(e) => dispatch(setDuplicatesReviewed(e.target.checked))}
        />
        I&apos;ve checked these. This is a separate complaint.
      </label>
    </div>
  );
}
