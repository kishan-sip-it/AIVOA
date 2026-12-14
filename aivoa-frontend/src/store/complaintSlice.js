import { createSlice } from "@reduxjs/toolkit";
import { EMPTY_EXTRACTED_DATA, EMPTY_RISK_ASSESSMENT, isComplaintComplete } from "../lib/complaintFields";
import { duplicateKey } from "../lib/duplicates";

const initialState = {
  rawInput: "",
  extractedData: { ...EMPTY_EXTRACTED_DATA },
  riskAssessment: { ...EMPTY_RISK_ASSESSMENT },
  complaintSummary: null,
  rootCauseRecommendation: null,
  capaRecommendation: null,
  duplicateMatches: [],
  status: "pending", // "pending" | "ready" | "error" — mirrors backend ComplaintGraphState.status
  isComplete: false,
  highlightedFields: [], // field names to flash for 2s (AI-driven updates)
  updateToken: null, // bumped on every AI update so the highlight-clear effect re-fires
  isProcessing: false, // true while /process or /follow-up is in flight
  isCommitting: false,
  qmsReference: null,
  error: null,
  // Provenance: which values came from Copilot, and which of those the user
  // then changed by hand. Hand-filled fields are in neither list.
  aiFilledFields: [],
  aiEditedFields: [],
  aiAvailable: null, // null unknown | true | false
  // The backend only checks the ledger when it has a batch number, or both a
  // product and a customer. This is the key (see lib/duplicates.js) of the
  // values the last real check ran on; null when nothing was checked. The
  // result is stale once the record's key no longer matches it.
  duplicatesKey: null,
  duplicatesChecking: false, // "Check the ledger" request in flight
  duplicatesReviewed: false, // "I've checked these" ticked for the current match set
  missingRevealed: false, // show "Needed before commit" on empty required fields
  startedAt: new Date().toISOString(), // shown as "DRAFT · 14 Dec 2026, 14:02"
  committedAt: null,
};

function matchIds(matches) {
  return (matches || [])
    .map((m) => m.id)
    .sort()
    .join("|");
}

const complaintSlice = createSlice({
  name: "complaint",
  initialState,
  reducers: {
    setRawInput(state, action) {
      state.rawInput = action.payload;
    },

    // Manual edit by the user typing directly into a form field.
    updateField(state, action) {
      if (state.qmsReference) return; // committed records are read-only
      const { field, value } = action.payload;
      state.extractedData[field] = value;
      if (state.aiFilledFields.includes(field)) {
        state.aiFilledFields = state.aiFilledFields.filter((f) => f !== field);
        if (!state.aiEditedFields.includes(field)) state.aiEditedFields.push(field);
      }
      state.isComplete = isComplaintComplete(state.extractedData);
      state.status = state.isComplete ? "ready" : "pending";
    },

    // Applied after a successful /process or /follow-up call — merges the
    // backend's extracted_data/risk_assessment into state and flags which
    // fields actually changed so the UI can highlight them.
    applyWorkflowResult(state, action) {
      if (state.qmsReference) return; // defensive lock after commit
      const {
        extracted_data,
        risk_assessment,
        is_complete,
        status,
        complaint_summary,
        root_cause_recommendation,
        capa_recommendation,
        duplicate_matches,
        byHand = false, // deterministic edit (e.g. "change name to X"): not Copilot's
      } = action.payload;

      const changed = [];

      Object.entries(extracted_data || {}).forEach(([field, value]) => {
        if (value !== undefined && value !== null && state.extractedData[field] !== value) {
          changed.push(field);
        }
      });

      const previousMatches = matchIds(state.duplicateMatches);

      state.extractedData = { ...state.extractedData, ...extracted_data };
      state.riskAssessment = { ...state.riskAssessment, ...risk_assessment };
      state.complaintSummary = complaint_summary ?? state.complaintSummary;
      state.rootCauseRecommendation = root_cause_recommendation ?? state.rootCauseRecommendation;
      state.capaRecommendation = capa_recommendation ?? state.capaRecommendation;
      state.duplicateMatches = duplicate_matches ?? state.duplicateMatches;
      state.isComplete = Boolean(is_complete);
      state.status = status || (state.isComplete ? "ready" : "pending");
      state.highlightedFields = changed;
      state.updateToken = Date.now();

      if (byHand) {
        changed.forEach((field) => {
          if (state.aiFilledFields.includes(field)) {
            state.aiFilledFields = state.aiFilledFields.filter((f) => f !== field);
            if (!state.aiEditedFields.includes(field)) state.aiEditedFields.push(field);
          }
        });
      } else {
        changed.forEach((field) => {
          if (!state.aiFilledFields.includes(field)) state.aiFilledFields.push(field);
        });
        state.aiEditedFields = state.aiEditedFields.filter((f) => !changed.includes(f));
      }

      if (matchIds(state.duplicateMatches) !== previousMatches) state.duplicatesReviewed = false;
      // The backend skips the ledger check without a batch, or a product and
      // customer, and returns [] — that is "not checked", not "none found".
      state.duplicatesKey = duplicateKey(extracted_data || {});
    },

    // Result of "Check the ledger": only the duplicate part is applied, so a
    // field typed while the check ran is never overwritten.
    applyDuplicateCheck(state, action) {
      if (state.qmsReference) return;
      const { matches, key } = action.payload;
      const previousMatches = matchIds(state.duplicateMatches);
      state.duplicateMatches = matches || [];
      if (matchIds(state.duplicateMatches) !== previousMatches) state.duplicatesReviewed = false;
      state.duplicatesKey = key;
    },

    setDuplicatesChecking(state, action) {
      state.duplicatesChecking = Boolean(action.payload);
    },

    clearHighlights(state) {
      state.highlightedFields = [];
    },

    setProcessing(state, action) {
      state.isProcessing = action.payload;
    },

    setCommitting(state, action) {
      state.isCommitting = action.payload;
    },

    setCommitSuccess(state, action) {
      state.qmsReference = action.payload;
      state.committedAt = new Date().toISOString();
      state.error = null;
    },

    setComplaintError(state, action) {
      state.error = action.payload;
    },

    setAiAvailable(state, action) {
      state.aiAvailable = action.payload;
    },

    setDuplicatesReviewed(state, action) {
      if (state.qmsReference) return;
      state.duplicatesReviewed = Boolean(action.payload);
    },

    revealMissing(state) {
      state.missingRevealed = true;
    },

    // Undo after Clear puts the whole slice back as it was.
    restoreComplaint(_state, action) {
      return action.payload;
    },

    resetComplaint() {
      return { ...initialState, startedAt: new Date().toISOString() };
    },
  },
});

export const {
  setRawInput,
  updateField,
  applyWorkflowResult,
  applyDuplicateCheck,
  setDuplicatesChecking,
  clearHighlights,
  setProcessing,
  setCommitting,
  setCommitSuccess,
  setComplaintError,
  setAiAvailable,
  setDuplicatesReviewed,
  revealMissing,
  restoreComplaint,
  resetComplaint,
} = complaintSlice.actions;

export default complaintSlice.reducer;
