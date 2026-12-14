import { hideToast, showToastState } from "../store/uiSlice";
import { uid } from "./format";

// Toast callbacks can't live in Redux (not serialisable), so the one
// pending action is kept here, keyed by toast id.
//
// Accessibility (WCAG 2.2.1, 2.4.3):
// - a toast with an action stays 10s, and the timer pauses while the pointer
//   is over it or focus is inside it;
// - when the action was started from the keyboard, focus moves to the
//   toast's action button, because the control that started it (Clear,
//   Clear chat) usually disables itself and would drop focus to <body>;
// - when the toast goes away with focus inside it (or lost on <body>),
//   focus returns to `returnFocus()`.
const EMPTY = { id: null, action: null, timer: null, remaining: 0, startedAt: 0, paused: false, returnFocus: null };
let pending = { ...EMPTY };
let dispatchRef = null;

// Last input modality, so a keyboard-started action can move focus to Undo
// while a mouse click leaves focus alone.
let keyboardLast = false;
if (typeof window !== "undefined") {
  window.addEventListener(
    "keydown",
    (e) => {
      if (!e.metaKey && !e.ctrlKey && !e.altKey) keyboardLast = true;
    },
    true
  );
  window.addEventListener(
    "pointerdown",
    () => {
      keyboardLast = false;
    },
    true
  );
}

export const TOAST_REGION_ID = "toast-region";

function focusIsLost() {
  const active = document.activeElement;
  const region = document.getElementById(TOAST_REGION_ID);
  return !active || active === document.body || Boolean(region && region.contains(active));
}

function close(id) {
  const returnFocus = pending.id === id ? pending.returnFocus : null;
  const restore = returnFocus && focusIsLost();
  window.clearTimeout(pending.timer);
  if (pending.id === id) pending = { ...EMPTY };
  dispatchRef?.(hideToast(id));
  // After React has re-rendered (Undo re-enables Clear, for example).
  if (restore) requestAnimationFrame(() => requestAnimationFrame(() => returnFocus()));
}

function arm(id, ms) {
  window.clearTimeout(pending.timer);
  pending.startedAt = Date.now();
  pending.remaining = ms;
  pending.timer = window.setTimeout(() => close(id), ms);
}

export function showToast(
  dispatch,
  { text, actionLabel = null, onAction = null, duration, kind = "info", returnFocus = null }
) {
  window.clearTimeout(pending.timer);
  dispatchRef = dispatch;
  const id = uid();
  const ms = duration ?? (actionLabel ? 10000 : 6000);
  const focusAction = Boolean(actionLabel) && keyboardLast;
  pending = { ...EMPTY, id, action: onAction, returnFocus };
  arm(id, ms);
  dispatch(showToastState({ id, text, actionLabel, kind, focusAction }));
  return id;
}

export function pauseToast(id) {
  if (pending.id !== id || pending.paused) return;
  window.clearTimeout(pending.timer);
  pending.remaining = Math.max(0, pending.remaining - (Date.now() - pending.startedAt));
  pending.paused = true;
}

export function resumeToast(id) {
  if (pending.id !== id || !pending.paused) return;
  pending.paused = false;
  // Leave at least 2s to read it after the pointer or focus moves away.
  arm(id, Math.max(pending.remaining, 2000));
}

export function runToastAction(dispatch, id) {
  dispatchRef = dispatch;
  const action = pending.id === id ? pending.action : null;
  close(id);
  action?.();
}

export function dismissToast(dispatch, id) {
  dispatchRef = dispatch;
  close(id);
}
