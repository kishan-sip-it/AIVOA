import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_SOURCES,
  FIELD_LABELS,
  MANDATORY_FIELDS,
  PRIORITY_LEVELS,
  SITE_BLOCKS,
} from "./complaintFields";

// How each of the 14 fields renders in the record. `short` is used where
// space is tight (missing links, readiness strip).
export const FIELD_DEFS = {
  complaint_source: { label: "Complaint source", short: "Source", kind: "select", options: COMPLAINT_SOURCES },
  customer_name: { label: "Customer name", short: "Customer", placeholder: "e.g. Sunrise Clinic, Pune" },
  product_name: { label: "Product name", short: "Product", placeholder: "e.g. Acetafen 500 mg tablets" },
  product_strength: { label: "Strength / grade", short: "Strength", placeholder: "e.g. 500 mg" },
  batch_number: { label: "Batch / lot number", short: "Batch", placeholder: "e.g. ATF-24-1038", mono: true },
  affected_quantity: { label: "Affected quantity", short: "Quantity", placeholder: "e.g. 24 tablets", mono: true },
  manufacturing_date: { label: "Manufacturing date", short: "Mfg date", kind: "date" },
  expiry_date: { label: "Expiry date", short: "Expiry", kind: "date" },
  originating_site_block: {
    label: "Originating site block",
    short: "Site block",
    kind: "select",
    options: SITE_BLOCKS,
  },
  impacted_npm: {
    label: "Impacted non-product materials (NPM)",
    short: "NPM",
    placeholder: "e.g. HDPE bottle, cap liner",
  },
  complaint_category: { label: "Complaint category", short: "Category", kind: "select", options: COMPLAINT_CATEGORIES },
  complaint_date: { label: "Complaint date", short: "Complaint date", kind: "date" },
  priority: { label: "Priority", short: "Priority", kind: "select", options: PRIORITY_LEVELS },
  complaint_description: {
    label: "Complaint description",
    short: "Description",
    kind: "textarea",
    placeholder: "What was observed, when, and any effect on a patient or customer.",
  },
};

export const REQUIRED = new Set(MANDATORY_FIELDS);

export function fieldLabel(name) {
  return FIELD_DEFS[name]?.label || FIELD_LABELS[name] || name;
}

export function shortLabel(name) {
  return FIELD_DEFS[name]?.short || fieldLabel(name);
}

// "batch/lot number" → "Batch/lot number"
export function sentenceLabel(name) {
  const text = FIELD_LABELS[name] || name;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Record sections. 05 and 06 hold Copilot output rather than fields.
export const SECTIONS = [
  { id: "01", title: "Origin & customer", fields: ["complaint_source", "customer_name"] },
  {
    id: "02",
    title: "Product & batch",
    fields: [
      "product_name",
      "product_strength",
      "batch_number",
      "affected_quantity",
      "manufacturing_date",
      "expiry_date",
    ],
  },
  { id: "03", title: "Facility & material", fields: ["originating_site_block", "impacted_npm"] },
  {
    id: "04",
    title: "Defect analysis",
    fields: ["complaint_category", "complaint_date", "priority", "complaint_description"],
  },
  { id: "05", title: "Risk assessment", fields: [] },
  { id: "06", title: "Possible duplicates", fields: [] },
];
