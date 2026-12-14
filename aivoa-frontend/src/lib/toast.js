import { hideToast, showToastState } from "../store/uiSlice";
import { uid } from "./format";

// Toast callbacks can't live in Redux (not serialisable), so the one
// pending action is kept here, keyed by toast id.
let pending = { id: null, action: null, timer: null };

export function showToast(dispatch, { text, actionLabel = null, onAction = null, duration = 6000, kind = "info" }) {
  window.clearTimeout(pending.timer);
  const id = uid();
  pending = {
    id,
    action: onAction,
    timer: window.setTimeout(() => {
      dispatch(hideToast(id));
      if (pending.id === id) pending = { id: null, action: null, timer: null };
    }, duration),
  };
  dispatch(showToastState({ id, text, actionLabel, kind }));
  return id;
}

export function runToastAction(dispatch, id) {
  const action = pending.id === id ? pending.action : null;
  window.clearTimeout(pending.timer);
  pending = { id: null, action: null, timer: null };
  dispatch(hideToast(id));
  action?.();
}

export function dismissToast(dispatch, id) {
  if (pending.id === id) {
    window.clearTimeout(pending.timer);
    pending = { id: null, action: null, timer: null };
  }
  dispatch(hideToast(id));
}
