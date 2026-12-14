import { FIELD_LABELS, MANDATORY_FIELDS } from "./complaintFields";

// Plain-text reply stored as the message content after an intake. The UI
// shows it as an extraction card; the text still travels in chat_history.
export function buildIntakeReply(extractedData = {}) {
  const filled = MANDATORY_FIELDS.filter((f) => Boolean(extractedData[f]));
  const missing = MANDATORY_FIELDS.filter((f) => !extractedData[f]);

  if (missing.length === 0) {
    return "Got everything I need. All required fields are filled in. Review the record and commit when you're ready.";
  }

  const missingLabels = missing.map((f) => FIELD_LABELS[f] || f).join(", ");

  if (filled.length === 0) {
    return `I couldn't pick up any complaint details from that. Could you share the product, batch number and a description of what happened? Still needed: ${missingLabels}.`;
  }

  const filledLabels = filled.map((f) => FIELD_LABELS[f] || f).join(", ");
  return `I've filled in ${filledLabels} from that. Still missing: ${missingLabels}. Add those in the record, or tell me the details here.`;
}
