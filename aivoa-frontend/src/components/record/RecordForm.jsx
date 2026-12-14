import { Check, Lock } from "lucide-react";
import { useSelector } from "react-redux";
import { selectAssessmentColumn, selectSectionStates } from "../../store/selectors";
import { formatDateTime } from "../../lib/format";
import AssessmentPanel from "../assessment/AssessmentPanel.jsx";
import DuplicateList from "../assessment/DuplicateList.jsx";
import SeverityBadge from "../common/SeverityBadge.jsx";
import ReadinessStrip from "../shell/ReadinessStrip.jsx";
import CommitBar, { ClearButton, CommitAlert, Receipt } from "./CommitBar.jsx";
import DuplicateBanner from "./DuplicateBanner.jsx";
import Field from "./Field.jsx";
import Section from "./Section.jsx";

function RecordHeader() {
  const severity = useSelector((s) => s.complaint.riskAssessment?.severity_suggested);
  const startedAt = useSelector((s) => s.complaint.startedAt);
  const committedAt = useSelector((s) => s.complaint.committedAt);
  const locked = useSelector((s) => Boolean(s.complaint.qmsReference));

  return (
    <header className="px-4 pb-2 pt-5 md:px-6 lg:pt-6 xl:px-8">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-title text-ink-900">New complaint intake</h1>
        {severity && (
          <div className="hidden xl:block wide:hidden">
            <SeverityBadge severity={severity} />
          </div>
        )}
      </div>
      <p className="mt-1 flex flex-wrap gap-x-3 text-meta text-ink-500">
        <span className="font-mono uppercase">
          {locked ? `Committed · ${formatDateTime(committedAt)}` : `Draft · ${formatDateTime(startedAt)}`}
        </span>
        {!locked && <span>Required fields are marked *</span>}
      </p>
    </header>
  );
}

function DuplicatesSection({ className }) {
  const state = useSelector(selectSectionStates)["06"];
  const n = typeof state.value === "number" ? state.value : 0;
  const status =
    n > 0 ? (
      <span className="font-mono text-meta text-minor-fg">
        {n}
        <span className="sr-only"> possible duplicates</span>
      </span>
    ) : state.value === "none" ? (
      <Check className="h-3.5 w-3.5 text-ok-fg" strokeWidth={2} aria-label="No duplicates" />
    ) : null;
  return (
    <Section id="06" title="Possible duplicates" status={status} className={className}>
      <DuplicateList showHeading={false} />
    </Section>
  );
}

const SPAN_HALF = "col-span-2 md:col-span-1";

// The record: header, numbered sections 01–06, and the commit bar (lg+).
// Below lg the page itself scrolls; at lg+ this column scrolls on its own.
// `landmark`: the record is the page's <main> at lg+. On phones AppShell's
// <main> wraps both tabs, so the record is a labelled region instead.
export default function RecordForm({ className = "", landmark = true }) {
  const states = useSelector(selectSectionStates);
  const locked = useSelector((s) => Boolean(s.complaint.qmsReference));
  // At `wide` sections 05 and 06 move to their own column when it is shown.
  const column = useSelector(selectAssessmentColumn);
  const inColumn = column ? "wide:hidden" : "";
  // With no column at `wide` the record is ~1200px: every section uses the
  // same 3-column grid so nothing stretches or leaves a gap.
  const three = column ? "ultra:grid-cols-3" : "wide:grid-cols-3";
  const span2 = column ? "ultra:col-span-2" : "wide:col-span-2";
  const Tag = landmark ? "main" : "section";

  return (
    <Tag id="record" aria-label="Complaint record" className={`flex flex-col bg-white lg:min-h-0 ${className}`}>
      <ReadinessStrip />
      <div id="record-scroller" tabIndex={-1} className="relative outline-none lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
        {locked && (
          <div className="hidden items-center gap-2 border-b border-ok-line bg-ok-bg px-4 py-2 text-meta text-ok-fg md:px-6 lg:flex xl:px-8">
            <Lock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden />
            Read-only. This record is in the QMS ledger.
          </div>
        )}
        <RecordHeader />

        {/* Phone: commit outcome sits at the top of the record. */}
        <div className="px-4 md:px-6 lg:hidden">
          <CommitAlert id="commit-alert-m" className="mt-3" />
          {locked && (
            <div className="mt-3">
              <Receipt idPrefix="receipt-m" compact />
            </div>
          )}
        </div>

        <DuplicateBanner className={inColumn} />

        <div className="px-4 pb-8 pt-6 md:px-6 lg:pb-10 xl:px-8">
          <Section id="01" title="Origin & customer" first status={states["01"]}>
            <div className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${three}`}>
              <Field name="complaint_source" />
              <Field name="customer_name" className={span2} />
            </div>
          </Section>

          <Section id="02" title="Product & batch" status={states["02"]}>
            <div className="grid grid-cols-2 gap-4 wide:grid-cols-3">
              <Field name="product_name" className={SPAN_HALF} />
              <Field name="product_strength" className={SPAN_HALF} />
              <Field name="batch_number" className={SPAN_HALF} />
              <Field name="affected_quantity" className={SPAN_HALF} />
              <Field name="manufacturing_date" />
              <Field name="expiry_date" />
            </div>
          </Section>

          <Section id="03" title="Facility & material" status={states["03"]}>
            <div className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${three}`}>
              <Field name="originating_site_block" />
              <Field name="impacted_npm" className={span2} />
            </div>
          </Section>

          <Section id="04" title="Defect analysis" status={states["04"]}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 wide:grid-cols-3">
              <Field name="complaint_category" />
              <Field name="complaint_date" />
              <Field name="priority" />
              <Field name="complaint_description" className="md:col-span-2 wide:col-span-3" />
            </div>
          </Section>

          <AssessmentPanel placement="inline" className={inColumn} />
          <DuplicatesSection className={inColumn} />

          {!locked && (
            <div className="mt-8 lg:hidden">
              <ClearButton id="clear-button-m" className="-ml-3.5" />
            </div>
          )}
        </div>
      </div>
      <CommitBar />
    </Tag>
  );
}
