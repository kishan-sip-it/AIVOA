import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { isSupportedFile, useCopilotActions } from "../../hooks/useCopilotActions";
import { useIsDesktop } from "../../hooks/useMedia";
import { selectAssessmentColumn } from "../../store/selectors";
import { clearHighlights } from "../../store/complaintSlice";
import { setMobileTab } from "../../store/uiSlice";
import { isDesktop } from "../../lib/media";
import AssessmentPanel from "../assessment/AssessmentPanel.jsx";
import CopilotPanel from "../copilot/CopilotPanel.jsx";
import DropOverlay from "../copilot/DropOverlay.jsx";
import { focusComposer } from "../copilot/StarterRows.jsx";
import RecordForm from "../record/RecordForm.jsx";
import AppBar from "./AppBar.jsx";
import MobileDock from "./MobileDock.jsx";
import RecordRail from "./RecordRail.jsx";
import Toast from "./Toast.jsx";

// Each phone tab keeps its own scroll position.
function useTabScrollMemory(tab) {
  const positions = useRef({ record: 0, copilot: null });
  const current = useRef(tab);
  useEffect(() => {
    const onScroll = () => {
      if (!isDesktop()) positions.current[current.current] = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useLayoutEffect(() => {
    if (current.current === tab) return;
    current.current = tab;
    if (isDesktop()) return;
    const saved = positions.current[tab];
    // First visit to Copilot opens at the newest message.
    window.scrollTo({ top: saved ?? document.documentElement.scrollHeight });
  }, [tab]);
}

// Drag a file anywhere on the app to attach it.
function useFileDrop() {
  const { sendFile } = useCopilotActions();
  const locked = useSelector((s) => Boolean(s.complaint.qmsReference));
  const [state, setState] = useState("idle");
  const depth = useRef(0);
  const timer = useRef(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const hasFiles = (e) => Array.from(e.dataTransfer?.types || []).includes("Files");
  return {
    state,
    handlers: {
      onDragEnter(e) {
        if (!hasFiles(e) || locked) return;
        e.preventDefault();
        depth.current += 1;
        setState("over");
      },
      onDragOver(e) {
        if (!hasFiles(e) || locked) return;
        e.preventDefault();
      },
      onDragLeave(e) {
        if (!hasFiles(e) || locked) return;
        depth.current -= 1;
        if (depth.current <= 0) {
          depth.current = 0;
          setState("idle");
        }
      },
      onDrop(e) {
        if (!hasFiles(e) || locked) return;
        e.preventDefault();
        depth.current = 0;
        const file = e.dataTransfer.files?.[0];
        sendFile(file);
        if (file && !isSupportedFile(file)) {
          setState("reject");
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => setState("idle"), 600);
        } else {
          setState("idle");
        }
      },
    },
  };
}

export default function AppShell() {
  const dispatch = useDispatch();
  const tab = useSelector((s) => s.ui.mobileTab);
  const updateToken = useSelector((s) => s.complaint.updateToken);
  const drop = useFileDrop();
  useTabScrollMemory(tab);

  // AI-highlighted fields fade back to normal after 2s.
  useEffect(() => {
    if (!updateToken) return undefined;
    const timer = window.setTimeout(() => dispatch(clearHighlights()), 2000);
    return () => window.clearTimeout(timer);
  }, [dispatch, updateToken]);

  // "/" jumps to the composer from anywhere outside a form control.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      if (!isDesktop()) dispatch(setMobileTab("copilot"));
      requestAnimationFrame(focusComposer);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch]);

  const desktop = useIsDesktop();
  const column = useSelector(selectAssessmentColumn);

  // Below lg the two panes are phone tabs: each sits in a tabpanel, and the
  // page's <main> wraps both so a landmark and an h1 exist on either tab.
  const Content = desktop ? "div" : "main";
  const phonePanel = (id, children) =>
    desktop ? (
      children
    ) : (
      <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={tab !== id}>
        {children}
      </div>
    );

  return (
    <div
      className="min-h-dvh bg-canvas lg:grid lg:h-dvh lg:grid-rows-[48px_minmax(0,1fr)] lg:overflow-hidden"
      {...drop.handlers}
    >
      <AppBar />
      <Content
        className={`bg-white pb-[calc(64px+env(safe-area-inset-bottom))] lg:grid lg:min-h-0 lg:grid-cols-[56px_minmax(0,1fr)_360px] lg:bg-transparent lg:pb-0 xl:grid-cols-[232px_minmax(0,1fr)_400px] ${
          column ? "wide:grid-cols-[248px_minmax(0,1fr)_380px_460px]" : "wide:grid-cols-[248px_minmax(0,1fr)_460px]"
        }`}
      >
        <RecordRail />
        {phonePanel("record", <RecordForm landmark={desktop} className="min-h-[calc(100dvh-48px-64px)] lg:flex lg:min-h-0" />)}
        {column && (
          <section aria-label="Assessment" className="hidden min-h-0 flex-col border-l border-line bg-white wide:flex">
            <AssessmentPanel placement="column" />
          </section>
        )}
        {phonePanel("copilot", <CopilotPanel className="min-h-[calc(100dvh-48px-64px)] lg:flex lg:min-h-0" />)}
      </Content>
      <MobileDock />
      <Toast />
      <DropOverlay state={drop.state} />
    </div>
  );
}
