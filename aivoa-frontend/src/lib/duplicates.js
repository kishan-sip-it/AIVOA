// The backend's duplicate_check_node looks the record up in the ledger by
// batch number, or by product + customer, and skips the check (returning [])
// when it has neither. This key captures exactly the values the check used,
// so a result can be told apart from "not checked" and goes stale when the
// user changes those values by hand. Null means the check can't run yet.
export function duplicateKey(data = {}) {
  const batch = data.batch_number || "";
  const pair = data.product_name && data.customer_name ? `${data.product_name}\u0000${data.customer_name}` : "";
  if (!batch && !pair) return null;
  return `${batch}\u0001${pair}`;
}
