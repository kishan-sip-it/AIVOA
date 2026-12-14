import { Children, cloneElement, useId } from "react";

const SIDES = {
  bottom: "top-full mt-1.5",
  top: "bottom-full mb-1.5",
  right: "left-full top-1/2 ml-2 [transform:translateY(-50%)]",
  left: "right-full top-1/2 mr-2 [transform:translateY(-50%)]",
};
const ALIGN = {
  center: "left-1/2 [transform:translateX(-50%)]",
  start: "left-0",
  end: "right-0",
};

// CSS-only tooltip: shows on hover and on keyboard focus (not on a mouse
// click), desktop only. Linked to its trigger with aria-describedby unless
// the trigger's aria-label already says the same thing.
export default function Tooltip({ label, children, side = "bottom", align = "center", describe = true, className = "" }) {
  const id = useId();
  if (!label) return children;
  const child = Children.only(children);
  const describedBy = describe ? [child.props["aria-describedby"], id].filter(Boolean).join(" ") : child.props["aria-describedby"];
  const position = side === "left" || side === "right" ? SIDES[side] : `${SIDES[side]} ${ALIGN[align]}`;
  return (
    <span className={`group/tt relative inline-flex ${className}`}>
      {cloneElement(child, { "aria-describedby": describedBy || undefined })}
      <span
        role="tooltip"
        id={id}
        className={`pointer-events-none invisible absolute z-40 hidden w-max max-w-[260px] rounded-chip bg-ink-900 px-2 py-1 text-meta font-normal normal-case tracking-normal text-white opacity-0 shadow-pop transition-opacity duration-[120ms] group-hover/tt:visible group-hover/tt:opacity-100 group-has-[:focus-visible]/tt:visible group-has-[:focus-visible]/tt:opacity-100 lg:block ${position}`}
      >
        {label}
      </span>
    </span>
  );
}
