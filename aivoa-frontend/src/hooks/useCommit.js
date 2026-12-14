import { useCallback } from "react";
import { useDispatch, useStore } from "react-redux";
import {
  commitComplaint,
  resetConversation,
  restoreConversation,
  snapshotConversation,
} from "../api/complaintApi";
import { addMessage, resetChat, restoreChat, toChatHistory } from "../store/chatSlice";
import {
  resetComplaint,
  restoreComplaint,
  revealMissing,
  setCommitSuccess,
  setCommitting,
  setComplaintError,
} from "../store/complaintSlice";
import { setApiOnline, setMobileTab } from "../store/uiSlice";
import { selectHasContent } from "../store/selectors";
import { humanizeCommitError, isNetworkError } from "../lib/humanizeError";
import { isDesktop } from "../lib/media";
import { showToast } from "../lib/toast";
import { shortId, uid } from "../lib/format";

function focusLater(id) {
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ block: isDesktop() ? "nearest" : "center" });
        el.focus({ preventScroll: true });
      }
    })
  );
}

export function useCommit() {
  const dispatch = useDispatch();
  const store = useStore();

  const commit = useCallback(async () => {
    const { complaint, chat } = store.getState();
    if (complaint.status !== "ready" || complaint.isCommitting || complaint.qmsReference) return;

    dispatch(setCommitting(true));
    dispatch(setComplaintError(null));
    try {
      const result = await commitComplaint({
        extracted_data: complaint.extractedData,
        risk_assessment: complaint.riskAssessment,
        raw_input: complaint.rawInput,
        chat_history: toChatHistory(chat.messages),
        complaint_summary: complaint.complaintSummary,
        root_cause_recommendation: complaint.rootCauseRecommendation,
        capa_recommendation: complaint.capaRecommendation,
      });

      dispatch(setApiOnline(true));
      dispatch(setCommitSuccess(result.id));
      dispatch(
        addMessage({
          id: uid(),
          role: "assistant",
          kind: "system",
          content: `Committed to the QMS ledger as ${shortId(result.id)}. This record is now read-only.`,
          timestamp: new Date().toISOString(),
        })
      );
      if (!isDesktop()) dispatch(setMobileTab("record"));
      focusLater(isDesktop() ? "receipt-id" : "receipt-m-id");
    } catch (err) {
      const { message, missingFields } = humanizeCommitError(err);
      if (isNetworkError(err)) dispatch(setApiOnline(false));
      if (missingFields.length) dispatch(revealMissing());
      dispatch(setComplaintError(message));
      if (!isDesktop()) dispatch(setMobileTab("record"));
      focusLater(isDesktop() ? "commit-alert" : "commit-alert-m");
    } finally {
      dispatch(setCommitting(false));
    }
  }, [dispatch, store]);

  // Clears form + chat, with an Undo that restores all three pieces of state
  // (including the module-level conversation routing in complaintApi.js).
  const clearWithUndo = useCallback(() => {
    const state = store.getState();
    if (!selectHasContent(state) || state.complaint.isProcessing || state.complaint.isCommitting) return;
    const complaint = state.complaint;
    const chat = state.chat;
    const conversation = snapshotConversation();

    dispatch(resetComplaint());
    dispatch(resetChat());
    resetConversation();

    showToast(dispatch, {
      text: "Form and chat cleared",
      actionLabel: "Undo",
      onAction: () => {
        dispatch(restoreComplaint(complaint));
        dispatch(restoreChat(chat));
        restoreConversation(conversation);
      },
    });
  }, [dispatch, store]);

  const clearChat = useCallback(() => {
    const state = store.getState();
    if (state.chat.messages.every((m) => m.id === "welcome") || state.complaint.isProcessing) return;
    const chat = state.chat;
    dispatch(resetChat());
    showToast(dispatch, {
      text: "Chat cleared",
      actionLabel: "Undo",
      onAction: () => dispatch(restoreChat(chat)),
    });
  }, [dispatch, store]);

  // After a commit the record is safe in the ledger, so no undo.
  const startNew = useCallback(() => {
    dispatch(resetComplaint());
    dispatch(resetChat());
    resetConversation();
    dispatch(setMobileTab("record"));
    requestAnimationFrame(() => {
      document.getElementById("record-scroller")?.scrollTo({ top: 0 });
      if (!isDesktop()) window.scrollTo({ top: 0 });
      document.getElementById("field-complaint_source")?.focus({ preventScroll: true });
    });
  }, [dispatch]);

  return { commit, clearWithUndo, clearChat, startNew };
}
