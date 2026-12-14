import { useState } from "react";
import { Check, LoaderCircle, Search, TriangleAlert } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { setDuplicatesReviewed } from "../../store/complaintSlice";
import { selectDuplicateCheck, selectLocked } from "../../store/selectors";
import { useCopilotActions } from "../../hooks/useCopilotActions";
import { formatAgo, formatDate, shortId } from "../../lib/format";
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
      <p className="mt-1 text-meta text-ink-500">Matched on the same batch, or the same product and customer.</p>
    </div>
  );
}

// "Check the ledger" for the record as it is now. Needed in manual mode,
// where nothing else re-runs the check after a field is typed by hand.
function CheckLedger({ label = "Check the ledger" }) {
  const { checkDuplicates } = useCopilotActions();
  const checking = useSelector((s) => s.complaint.duplicatesChecking);
  const processing = useSelector((s) => s.complaint.isProcessing);
  return (
    <button
      type="button"
      onClick={checkDuplicates}
      disabled={checking || processing}
      className="link inline-flex h-11 items-center gap-1.5 text-ui disabled:cursor-not-allowed disabled:text-ink-500 disabled:no-underline lg:h-8"
    >
      {checking ? (
        <LoaderCircle className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} aria-hidden />
      ) : (
        <Search className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
      )}
      {checking ? "Checking the ledger…" : label}
    </button>
  );
}

// Separators come from CSS on every item after the first, so a wrapped
// line starts with "·" instead of leaving one dangling at the end.
const META = "flex flex-wrap items-center gap-y-0.5 [&>*+*]:before:mx-1.5 [&>*+*]:before:text-ink-500 [&>*+*]:before:content-['·']";

// Possible duplicates from the last ledger check. Never blocks commit;
// ticking the box changes "Commit anyway" back to "Commit to ledger".
export default function DuplicateList({ headingId, showHeading = true }) {
  const dispatch = useDispatch();
  const matches = useSelector((s) => s.complaint.duplicateMatches) || [];
  const data = useSelector((s) => s.complaint.extractedData);
  const check = useSelector(selectDuplicateCheck);
  const reviewed = useSelector((s) => s.complaint.duplicatesReviewed);
  const processing = useSelector((s) => s.complaint.isProcessing);
  const locked = useSelector(selectLocked);
  const [expanded, setExpanded] = useState(false);

  if (!matches.length) {
    let line;
    if (check.status === "checking" || (processing && check.eligible))
      line = <p className="text-meta text-ink-500">Checking the ledger…</p>;
    else if (check.status === "fresh")
      line = (
        <p className="flex items-center gap-1.5 text-ui text-ink-700">
          <Check className="h-3.5 w-3.5 text-ok-fg" strokeWidth={2} aria-hidden />
          No matching complaints in the ledger
        </p>
      );
    else if (check.status === "ineligible")
      line = (
        <p className="text-ui text-ink-500">
          {locked ? "Not checked. The record has no batch number, or product and customer." : "Checked once the record has a batch number, or a product and customer."}
        </p>
      );
    else
      line = (
        <div>
          <p className="text-ui text-ink-700">
            {locked
              ? "Not checked against the ledger."
              : check.status === "stale"
              ? "Not checked for the current batch or customer."
              : "Not checked against the ledger yet."}
          </p>
          {!locked && <CheckLedger />}
        </div>
      );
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

      {check.status === "stale" && !locked && (
        <div className="-mt-1 mb-2 flex flex-wrap items-center gap-x-2 text-meta text-ink-500">
          <span>Checked for an earlier batch or customer.</span>
          <CheckLedger label="Check again" />
        </div>
      )}

      <ul className="divide-y divide-line border-y border-line">
        {rows.map(({ m, reason }) => (
          <li key={m.id} className="py-2.5">
            <p className="min-w-0 text-ui">
              <span className="font-medium text-ink-900">
                <Hit on={reason.sameProdCust}>{m.product_name}</Hit>
              </span>
              <span className="text-ink-500"> · </span>
              <span className="whitespace-nowrap">
                <Hit on={reason.sameBatch} mono>
                  {m.batch_number}
                </Hit>
              </span>
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-meta text-ink-500">
              <ReasonTag reason={reason} />
              <div className={META}>
                <span>
                  <Hit on={reason.sameProdCust}>{m.customer_name}</Hit>
                </span>
                {m.created_at && (
                  <time dateTime={m.created_at} title={formatAgo(m.created_at)}>
                    {formatDate(m.created_at)}
                  </time>
                )}
                <span className="inline-flex items-center">
                  <span className="font-mono" title={m.id}>
                    {shortId(m.id)}
                  </span>
                  <CopyButton text={m.id} label="Copy record ID" className="-my-2 lg:-my-1.5" />
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>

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
