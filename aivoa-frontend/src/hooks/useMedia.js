import { useEffect, useState } from "react";
import { LG } from "../lib/media";

// Live media-query match, for markup that must differ by breakpoint (ARIA
// roles and landmarks), not just styling.
export function useMedia(query) {
  const get = () => typeof window !== "undefined" && window.matchMedia(query).matches;
  const [match, setMatch] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatch(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return match;
}

export const useIsDesktop = () => useMedia(LG);
