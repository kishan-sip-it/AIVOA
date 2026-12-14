import { FIELD_LABELS } from "./complaintFields";

// Turns a commit failure into a sentence that says what to do next.
// Returns { message, missingFields }.
export function humanizeCommitError(error) {
  const detail = String(error?.message || error || "");
  const missingMatch = detail.match(/missing fields: \[(.*)\]/);
  if (missingMatch) {
    const names = missingMatch[1]
      .split(",")
      .map((part) => part.trim().replace(/^['"]|['"]$/g, ""))
      .filter(Boolean);
    const labels = names.map((n) => FIELD_LABELS[n] || n).join(", ");
    return {
      message: `The ledger needs ${labels} before it accepts this record.`,
      missingFields: names,
    };
  }
  if (isNetworkError(error)) {
    return { message: "Couldn't reach the ledger. Your draft is still here.", missingFields: [] };
  }
  const clean = detail.replace(/[.\s]+$/, "");
  return {
    message: `Couldn't commit this complaint: ${clean || "the server didn't say why"}. Your draft is still here.`,
    missingFields: [],
  };
}

export function isNetworkError(error) {
  return error instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(String(error?.message || ""));
}
