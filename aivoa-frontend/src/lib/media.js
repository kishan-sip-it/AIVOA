export const LG = "(min-width: 1024px)";
export const WIDE = "(min-width: 1680px)";

function matches(query) {
  return typeof window !== "undefined" && window.matchMedia(query).matches;
}

export const isDesktop = () => matches(LG);
export const isWide = () => matches(WIDE);
export const prefersReducedMotion = () => matches("(prefers-reduced-motion: reduce)");
export const scrollBehavior = () => (prefersReducedMotion() ? "auto" : "smooth");
