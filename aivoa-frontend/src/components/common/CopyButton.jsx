import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import Tooltip from "./Tooltip.jsx";

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers without the async clipboard API.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

// Icon-only copy (32px desktop, 44px touch) or a labelled ghost button.
// Swaps to a tick for 1.5s after copying.
export default function CopyButton({ text, label = "Copy", withText = false, className = "", tooltipAlign = "center" }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function onClick() {
    if (await copyText(text)) {
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1500);
    }
  }

  const Icon = copied ? Check : Copy;
  if (withText) {
    return (
      <button type="button" onClick={onClick} className={`btn-ghost ${className}`}>
        <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        <span aria-live="polite">{copied ? "Copied" : label}</span>
      </button>
    );
  }
  return (
    <Tooltip label={copied ? "Copied" : label} describe={false} align={tooltipAlign}>
      <button type="button" onClick={onClick} aria-label={label} className={`btn-icon ${className}`}>
        <Icon className={`h-4 w-4 ${copied ? "text-ok-fg" : ""}`} strokeWidth={1.75} aria-hidden />
        <span className="sr-only" aria-live="polite">
          {copied ? "Copied" : ""}
        </span>
      </button>
    </Tooltip>
  );
}
