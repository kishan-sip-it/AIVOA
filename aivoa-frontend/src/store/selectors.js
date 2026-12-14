import { createSelector } from "@reduxjs/toolkit";
import { MANDATORY_FIELDS } from "../lib/complaintFields";
import { SECTIONS, REQUIRED } from "../lib/fields";
import { duplicateKey } from "../lib/duplicates";

const selectComplaint = (state) => state.complaint;
const selectData = (state) => state.complaint.extractedData;

export const selectLocked = (state) => Boolean(state.complaint.qmsReference);

// Required fields that are still empty, in MANDATORY_FIELDS order.
export const selectMissing = createSelector([selectData], (data) => MANDATORY_FIELDS.filter((f) => !data[f]));

export const selectFilledCount = createSelector([selectMissing], (missing) => MANDATORY_FIELDS.length - missing.length);

// One entry per required field, for the readiness meter.
export const selectTicks = createSelector([selectComplaint], (c) =>
  MANDATORY_FIELDS.map((name) => {
    const filled = Boolean(c.extractedData[name]);
    const ai = filled && c.aiFilledFields.includes(name);
    return { name, state: !filled ? "missing" : ai ? "ai" : "hand" };
  })
);

export const selectBadgeState = (state) => {
  const c = state.complaint;
  if (c.qmsReference) return "committed";
  if (c.isCommitting) return "committing";
  if (c.isProcessing) return "processing";
  if (c.status === "error") return "error";
  if (c.status === "ready") return "ready";
  return "draft";
};

export const selectHasAssessment = createSelector([selectComplaint], (c) =>
  Boolean(
    c.riskAssessment?.severity_suggested ||
      c.riskAssessment?.suggested_next_action ||
      c.riskAssessment?.initial_risk_assessment ||
      c.complaintSummary ||
      c.rootCauseRecommendation ||
      c.capaRecommendation
  )
);

export const selectAssessmentState = (state) => {
  const has = selectHasAssessment(state);
  if (has) return "filled";
  if (state.complaint.aiAvailable === false) return "off";
  if (state.complaint.isProcessing) return "loading";
  return "empty";
};

// Whether the ledger check result can be trusted for the record as it is now.
// "checking" | "fresh" (checked for these values) | "stale" (values changed
// since) | "unchecked" (never ran for anything) | "ineligible" (no batch, and
// no product + customer, so the backend can't check yet).
export const selectDuplicateCheck = createSelector([selectComplaint], (c) => {
  const key = duplicateKey(c.extractedData);
  const count = c.duplicateMatches?.length || 0;
  let status;
  if (c.duplicatesChecking) status = "checking";
  else if (!key) status = c.duplicatesKey ? "stale" : "ineligible";
  else if (c.duplicatesKey === key) status = "fresh";
  else status = c.duplicatesKey ? "stale" : "unchecked";
  return { status, count, eligible: Boolean(key) };
});

// At `wide` the assessment gets its own column, but only when there is
// something to put in it. Otherwise the record takes the room.
export const selectAssessmentColumn = (state) => {
  const a = selectAssessmentState(state);
  return a === "filled" || (a === "loading" && state.complaint.aiAvailable === true);
};

// Per-section state for the rail and section headings.
// 01–04: { kind: "fields", required, filled, missing }
// 05: { kind: "assessment", value: "empty" | "off" | "loading" | <severity> }
// 06: { kind: "duplicates", value: "unchecked" | "checking" | "none" | n }
export const selectSectionStates = createSelector(
  [selectComplaint, selectAssessmentState, selectDuplicateCheck],
  (c, assessmentState, dup) => {
    const out = {};
    SECTIONS.forEach((section) => {
      if (section.id === "05") {
        const severity = c.riskAssessment?.severity_suggested;
        out[section.id] = {
          kind: "assessment",
          value: severity || (assessmentState === "filled" ? "filled" : assessmentState),
        };
        return;
      }
      if (section.id === "06") {
        const n = dup.count;
        let value = "unchecked";
        if (dup.status === "checking") value = "checking";
        else if (n > 0) value = n;
        else if (dup.status === "fresh") value = "none";
        out[section.id] = { kind: "duplicates", value };
        return;
      }
      const required = section.fields.filter((f) => REQUIRED.has(f));
      const missing = required.filter((f) => !c.extractedData[f]);
      out[section.id] = { kind: "fields", required: required.length, filled: required.length - missing.length, missing };
    });
    return out;
  }
);

export const selectDuplicatesPending = (state) =>
  (state.complaint.duplicateMatches?.length || 0) > 0 && !state.complaint.duplicatesReviewed;

// Something to clear? Used to disable Clear on an untouched intake.
export const selectHasContent = (state) =>
  state.chat.messages.some((m) => m.id !== "welcome") ||
  Object.values(state.complaint.extractedData).some(Boolean) ||
  Boolean(state.complaint.rawInput);
