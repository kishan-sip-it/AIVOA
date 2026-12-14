import { configureStore } from "@reduxjs/toolkit";
import complaintReducer from "./complaintSlice";
import chatReducer from "./chatSlice";
import uiReducer from "./uiSlice";

export const store = configureStore({
  reducer: {
    complaint: complaintReducer,
    chat: chatReducer,
    ui: uiReducer,
  },
});
