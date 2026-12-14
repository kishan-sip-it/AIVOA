import { useCallback } from "react";
import { useDispatch, useStore } from "react-redux";
import { chatCorrection, processComplaint, restoreConversation, snapshotConversation } from "../api/complaintApi";
import { addMessage, markRetried, toChatHistory } from "../store/chatSlice";
import {
  applyDuplicateCheck,
  applyWorkflowResult,
  setAiAvailable,
  setDuplicatesChecking,
  setProcessing,
  setRawInput,
} from "../store/complaintSlice";
import {
  setApiOnline,
  setLastRequestOk,
  setProcessingSince,
  setUnreadCopilot,
} from "../store/uiSlice";
import { MANDATORY_FIELDS } from "../lib/complaintFields";
import { buildIntakeReply } from "../lib/intakeReply";
import { isNetworkError } from "../lib/humanizeError";
import { isDesktop } from "../lib/media";
import { uid } from "../lib/format";
import { duplicateKey } from "../lib/duplicates";
import { showToast } from "../lib/toast";

// Must match SUPPORTED_EXTENSIONS in app/services/document_service.py
export const SUPPORTED_EXTENSIONS = [".pdf", ".docx", ".txt", ".eml"];
export const ACCEPT = SUPPORTED_EXTENSIONS.join(",");

export const isSupportedFile = (file) =>
  Boolean(file) && SUPPORTED_EXTENSIONS.some((ext) => file.name.toLowerCase().endsWith(ext));

const AI_OFF = /^AI triage is switched off/;
// Replies the backend builds without any AI call. They say nothing about
// whether AI is on, and a field they set was not filled by Copilot.
const DETERMINISTIC_EDIT = /^Updated customer name to '/;
const NOT_AI = /^(?:I couldn't apply that correction|I understood that as a field change)/;
// Sent by "Check the ledger". Worded as a no-op field instruction so the
// backend runs its correction workflow (which ends in duplicate_check_node)
// with AI on or off, and the result is applied without a transcript row.
const CHECK_LEDGER_MESSAGE = "Check the ledger for duplicates of this batch and customer. Do not change any field.";
const now = () => new Date().toISOString();

// File objects never go into Redux. Retry for a file finds it here by the
// id of the error row that offers the retry.
const retryFiles = new Map();

function buildGraphState(state) {
  const c = state.complaint;
  return {
    raw_input: c.rawInput,
    extracted_data: c.extractedData,
    chat_history: toChatHistory(state.chat.messages),
    risk_assessment: c.riskAssessment,
    is_complete: c.isComplete,
    status: c.status,
    last_message: "",
    complaint_summary: c.complaintSummary,
    root_cause_recommendation: c.rootCauseRecommendation,
    capa_recommendation: c.capaRecommendation,
    duplicate_matches: c.duplicateMatches,
    notice: null,
  };
}

export function useCopilotActions() {
  const dispatch = useDispatch();
  const store = useStore();

  const pushAssistant = useCallback(
    (message) => {
      dispatch(addMessage({ id: uid(), role: "assistant", timestamp: now(), ...message }));
      const { ui } = store.getState();
      if (!isDesktop() && ui.mobileTab === "record") dispatch(setUnreadCopilot(true));
    },
    [dispatch, store]
  );

  // Handles a /process or /follow-up result: merge the record, work out
  // whether AI is on, and post the matching transcript row.
  const handleResult = useCallback(
    (result, { intake }) => {
      const reply = result.ai_message || "";
      const deterministic = DETERMINISTIC_EDIT.test(reply);
      dispatch(applyWorkflowResult(deterministic ? { ...result, byHand: true } : result));
      const state = store.getState();
      const changed = state.complaint.highlightedFields;
      const text = intake ? result.notice || result.ai_message : result.ai_message || result.notice;
      const off = AI_OFF.test(result.notice || result.ai_message || "");

      // Only real model output proves AI is on. Deterministic replies and
      // the backend's own fallbacks leave the status as it was.
      const realAiOutput =
        !deterministic &&
        ((intake && changed.length > 0) ||
          Boolean(result.risk_assessment?.severity_suggested) ||
          Boolean(result.complaint_summary) ||
          (!intake && Boolean(reply) && !NOT_AI.test(reply) && !result.notice));
      if (off) dispatch(setAiAvailable(false));
      else if (realAiOutput) dispatch(setAiAvailable(true));

      const data = result.extracted_data || {};
      const filled = MANDATORY_FIELDS.filter((f) => Boolean(data[f]));
      if (off) {
        pushAssistant({ kind: "notice", content: text });
      } else if (result.status === "error" && intake) {
        pushAssistant({
          kind: "text",
          tone: "warning",
          content:
            result.notice || "I couldn't process that message. Try plain, factual wording, or fill the form by hand.",
        });
      } else if (intake && !result.ai_message && result.notice && filled.length === 0) {
        // Extraction failed: the backend's notice is the whole answer.
        pushAssistant({ kind: "text", tone: "warning", content: result.notice });
      } else if (intake && !result.ai_message) {
        // The notice (e.g. the assessment step failed after extraction
        // worked) rides on the card and stays in chat_history.
        const summary = buildIntakeReply(data);
        pushAssistant({
          kind: "extraction",
          content: result.notice ? `${result.notice}\n\n${summary}` : summary,
          notice: result.notice || null,
          filled,
          missing: MANDATORY_FIELDS.filter((f) => !data[f]),
          changed,
        });
      } else {
        pushAssistant({ kind: "text", content: text || "Updated." });
      }
    },
    [dispatch, pushAssistant, store]
  );

  // Runs one request with the shared processing state and error handling.
  const run = useCallback(
    async (request, { retry, file, fileName }) => {
      dispatch(setProcessing(true));
      dispatch(setProcessingSince(Date.now()));
      try {
        const outcome = await request();
        dispatch(setApiOnline(true));
        dispatch(setLastRequestOk(true));
        handleResult(outcome.result, outcome);
        return true;
      } catch (err) {
        const network = isNetworkError(err);
        if (network) dispatch(setApiOnline(false));
        dispatch(setLastRequestOk(false));
        const id = uid();
        if (file) retryFiles.set(id, file);
        const detail = (err?.message || "").replace(/[.\s]+$/, "") || "the server didn't say why";
        pushAssistant({
          id,
          kind: "error",
          content: err?.message || "Something went wrong while processing that request.",
          display:
            fileName && !network
              ? `I couldn't read ${fileName}. If it's a scan, paste the text instead.`
              : `That didn't go through: ${network ? "couldn't reach the server" : detail}. Try again, or fill the form by hand.`,
          retry,
        });
        return false;
      } finally {
        dispatch(setProcessing(false));
        dispatch(setProcessingSince(null));
      }
    },
    [dispatch, handleResult, pushAssistant]
  );

  const requestText = useCallback(
    (content, graphState, hasStarted) => async () => {
      if (!hasStarted) {
        dispatch(setRawInput(content));
        const result = await processComplaint({ rawText: content });
        return { result, intake: true };
      }
      const result = await chatCorrection({ message: content, state: graphState });
      return { result, intake: false };
    },
    [dispatch]
  );

  const sendText = useCallback(
    async (text) => {
      const content = (text || "").trim();
      const state = store.getState();
      if (!content || state.complaint.isProcessing || state.complaint.qmsReference) return false;

      // Anything already extracted means intake has started — follow-ups
      // then route through /follow-up so confirmed fields aren't wiped.
      // The graph state is taken before the new message is added, as before.
      const hasStarted = Object.values(state.complaint.extractedData).some((v) => Boolean(v));
      const graphState = buildGraphState(state);

      dispatch(addMessage({ id: uid(), role: "user", kind: "text", content, timestamp: now() }));
      run(requestText(content, graphState, hasStarted), { retry: { type: "text", text: content } });
      return true;
    },
    [dispatch, requestText, run, store]
  );

  const sendFile = useCallback(
    async (file) => {
      if (!file) return false;
      const state = store.getState();
      if (state.complaint.qmsReference) return false;
      if (!isSupportedFile(file)) {
        pushAssistant({
          kind: "error",
          content: "That file type isn't supported. Use PDF, DOCX, TXT or EML, or paste the text.",
        });
        return false;
      }
      if (state.complaint.isProcessing) return false;

      dispatch(
        addMessage({
          id: uid(),
          role: "user",
          kind: "file",
          content: "",
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          timestamp: now(),
        })
      );
      run(async () => ({ result: await processComplaint({ file }), intake: true }), {
        retry: { type: "file" },
        file,
        fileName: file.name,
      });
      return true;
    },
    [dispatch, pushAssistant, run, store]
  );

  // Resends the request behind an error row.
  const retry = useCallback(
    (message) => {
      const state = store.getState();
      if (!message?.retry || state.complaint.isProcessing || state.complaint.qmsReference) return;
      // Only one live Retry per request: a new failure posts its own row.
      dispatch(markRetried(message.id));
      if (message.retry.type === "file") {
        const file = retryFiles.get(message.id);
        retryFiles.delete(message.id);
        if (!file) return;
        run(async () => ({ result: await processComplaint({ file }), intake: true }), {
          retry: { type: "file" },
          file,
          fileName: file.name,
        });
        return;
      }
      const hasStarted = Object.values(state.complaint.extractedData).some((v) => Boolean(v));
      run(requestText(message.retry.text, buildGraphState(state), hasStarted), { retry: message.retry });
    },
    [dispatch, requestText, run, store]
  );

  // "Check the ledger": runs the backend's duplicate check for the record as
  // it is now. Only the matches are applied, and no transcript row is added.
  const checkDuplicates = useCallback(async () => {
    const state = store.getState();
    const c = state.complaint;
    if (c.qmsReference || c.duplicatesChecking || !duplicateKey(c.extractedData)) return;
    // The check mustn't change where the next chat message is routed.
    const conversation = snapshotConversation();
    dispatch(setDuplicatesChecking(true));
    try {
      const result = await chatCorrection({ message: CHECK_LEDGER_MESSAGE, state: buildGraphState(state) });
      dispatch(setApiOnline(true));
      dispatch(
        applyDuplicateCheck({
          matches: result.duplicate_matches || [],
          key: duplicateKey(result.extracted_data || c.extractedData),
        })
      );
    } catch (err) {
      if (isNetworkError(err)) dispatch(setApiOnline(false));
      showToast(dispatch, { text: "Couldn't reach the ledger. Try again.", kind: "error" });
    } finally {
      restoreConversation(conversation);
      dispatch(setDuplicatesChecking(false));
    }
  }, [dispatch, store]);

  return { sendText, sendFile, retry, checkDuplicates };
}
