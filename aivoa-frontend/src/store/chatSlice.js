import { createSlice } from "@reduxjs/toolkit";

// Message shape: { id, role: "assistant" | "user", kind, content, timestamp, ...meta }
// kind: "text" | "file" | "extraction" | "notice" | "error" | "system".
// `content` is always plain text, so the chat_history sent to /follow-up and
// /commit stays exactly what it was before message kinds existed.
const initialState = {
  messages: [
    {
      id: "welcome",
      role: "assistant",
      kind: "text",
      content:
        "Paste a complaint, or attach a document, and I'll fill what I can find in the record. Then ask for changes in plain words, like 'batch is ATF-24-1038'.",
      timestamp: new Date().toISOString(),
    },
  ],
};

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    addMessage(state, action) {
      state.messages.push(action.payload);
    },
    // A retried error row loses its Retry, so the same text is never sent twice.
    markRetried(state, action) {
      const m = state.messages.find((x) => x.id === action.payload);
      if (m) m.retry = null;
    },
    clearMessages(state) {
      state.messages = [];
    },
    restoreChat(_state, action) {
      return action.payload;
    },
    resetChat() {
      return { messages: [{ ...initialState.messages[0], timestamp: new Date().toISOString() }] };
    },
  },
});

export const { addMessage, markRetried, clearMessages, restoreChat, resetChat } = chatSlice.actions;

// Messages that travel to the backend as chat_history: everything except the
// welcome line and client-only system lines (e.g. the commit receipt).
export function toChatHistory(messages) {
  return messages
    .filter((m) => m.id !== "welcome" && m.kind !== "system")
    .map((m) => ({ role: m.role === "assistant" ? "ai" : "user", content: m.content }));
}

export default chatSlice.reducer;
