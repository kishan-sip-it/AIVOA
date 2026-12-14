import AiOffBanner from "./AiOffBanner.jsx";
import Composer from "./Composer.jsx";
import CopilotHeader from "./CopilotHeader.jsx";
import Transcript from "./Transcript.jsx";

// The copilot sits beside the record on the same white surface.
export default function CopilotPanel({ className = "" }) {
  return (
    <aside id="copilot" aria-label="Copilot" className={`relative flex flex-col bg-white lg:min-h-0 lg:border-l lg:border-line ${className}`}>
      <CopilotHeader />
      <AiOffBanner />
      <Transcript />
      <Composer />
    </aside>
  );
}
