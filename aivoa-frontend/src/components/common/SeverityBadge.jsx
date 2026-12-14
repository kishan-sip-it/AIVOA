import { CircleAlert, OctagonAlert, TriangleAlert } from "lucide-react";

const STYLES = {
  Critical: { cls: "bg-critical-bg text-critical-fg", Icon: OctagonAlert },
  Major: { cls: "bg-major-bg text-major-fg", Icon: TriangleAlert },
  Minor: { cls: "bg-minor-bg text-minor-fg", Icon: CircleAlert },
};

export function severityTone(severity) {
  return STYLES[severity]?.cls.split(" ").find((c) => c.startsWith("text-")) || "text-ink-700";
}

// Severity always shows a word and an icon, never colour alone.
export default function SeverityBadge({ severity, size = "sm", className = "" }) {
  const geometry =
    size === "lg" ? "h-9 px-3 gap-2 text-stat" : "h-6 px-2 gap-1.5 text-[12px] font-medium leading-4";
  const iconSize = size === "lg" ? "h-[18px] w-[18px]" : "h-3 w-3";

  if (!severity) {
    return (
      <span
        className={`inline-flex items-center whitespace-nowrap rounded-chip bg-sunken text-ink-500 ${
          size === "lg" ? "h-9 px-3 text-ui font-medium" : "h-6 px-2 text-[12px] font-medium"
        } ${className}`}
      >
        Not assessed
      </span>
    );
  }

  const style = STYLES[severity];
  const Icon = style?.Icon;
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-chip shadow-[inset_3px_0_0_currentColor] ${geometry} ${
        style ? style.cls : "bg-sunken text-ink-700"
      } ${className}`}
    >
      {Icon && <Icon className={`${iconSize} shrink-0`} strokeWidth={2} aria-hidden />}
      {severity}
    </span>
  );
}
