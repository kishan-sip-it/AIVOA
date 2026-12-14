import { store } from "../store";
import { revealMissing } from "../store/complaintSlice";
import { setMobileTab } from "../store/uiSlice";
import { isDesktop, isWide, scrollBehavior } from "./media";

function afterRender(fn) {
  requestAnimationFrame(() => requestAnimationFrame(fn));
}

// Brings a record field into view and focuses it, switching the phone to the
// Record tab first. Every control has id="field-<name>".
export function focusField(name, { reveal = false } = {}) {
  if (!name) return;
  if (!isDesktop()) store.dispatch(setMobileTab("record"));
  if (reveal) store.dispatch(revealMissing());
  afterRender(() => {
    const el = document.getElementById(`field-${name}`);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: scrollBehavior() });
    el.focus({ preventScroll: true });
  });
}

// Scrolls to a record section. 05 and 06 live in the assessment column at
// wide widths, so their target changes with the viewport.
export function scrollToSection(id) {
  if (!isDesktop()) store.dispatch(setMobileTab("record"));
  afterRender(() => {
    const columnTarget = isWide() && (id === "05" || id === "06") ? document.getElementById(`col-${id}`) : null;
    const el = columnTarget || document.getElementById(`section-${id}`);
    if (!el) return;
    el.scrollIntoView({ block: "start", behavior: scrollBehavior() });
    const heading = el.querySelector("h2, [data-section-heading]");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
  });
}
