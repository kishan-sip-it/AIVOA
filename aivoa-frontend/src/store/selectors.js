import { createSelector } from "@reduxjs/toolkit";
import { MANDATORY_FIELDS } from "../lib/complaintFields";
import { SECTIONS, REQUIRED } from "../lib/fields";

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

// Per-section state for the rail and section headings.
// 01–04: { kind: "fields", required, filled, missing }
// 05: { kind: "assessment", value: "empty" | "off" | "loading" | <severity> }
// 06: { kind: "duplicates", value: "unchecked" | "none" | n }
export const selectSectionStates = createSelector(
  [selectComplaint, selectAssessmentState],
  (c, assessmentState) => {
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
        const n = c.duplicateMatches?.length || 0;
        out[section.id] = { kind: "duplicates", value: n > 0 ? n : c.duplicatesChecked ? "none" : "unchecked" };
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
