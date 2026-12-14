import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  mobileTab: "record", // "record" | "copilot" (below lg only)
  unreadCopilot: false, // a reply landed while the phone was on the Record tab
  apiOnline: null, // null checking | true | false
  toast: null, // { id, text, actionLabel, kind } — one at a time
  draft: "", // composer text, shared so starter rows can fill it
  composerFocused: false, // hides the phone dock so the composer rides the keyboard
  processingSince: null, // ms timestamp of the in-flight request, for the elapsed counter
  lastRequestOk: null, // drives the Copilot status dot
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    setMobileTab(state, action) {
      state.mobileTab = action.payload;
      if (action.payload === "copilot") state.unreadCopilot = false;
    },
    setUnreadCopilot(state, action) {
      state.unreadCopilot = action.payload;
    },
    setApiOnline(state, action) {
      state.apiOnline = action.payload;
    },
    showToastState(state, action) {
      state.toast = action.payload;
    },
    hideToast(state, action) {
      if (!action.payload || state.toast?.id === action.payload) state.toast = null;
    },
    setDraft(state, action) {
      state.draft = action.payload;
    },
    setComposerFocused(state, action) {
      state.composerFocused = action.payload;
    },
    setProcessingSince(state, action) {
      state.processingSince = action.payload;
    },
    setLastRequestOk(state, action) {
      state.lastRequestOk = action.payload;
    },
  },
});

export const {
  setMobileTab,
  setUnreadCopilot,
  setApiOnline,
  showToastState,
  hideToast,
  setDraft,
  setComposerFocused,
  setProcessingSince,
  setLastRequestOk,
} = uiSlice.actions;

export default uiSlice.reducer;
