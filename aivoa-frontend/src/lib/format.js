const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const dateOnly = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const timeOnly = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
const relative = new Intl.RelativeTimeFormat("en-GB", { style: "short", numeric: "auto" });

const valid = (d) => d instanceof Date && !Number.isNaN(d.getTime());

// 14 Dec 2026, 14:02
export function formatDateTime(value) {
  const d = new Date(value);
  return valid(d) ? dateTime.format(d) : "";
}

// 3 Nov 2026
export function formatDate(value) {
  const d = new Date(value);
  return valid(d) ? dateOnly.format(d) : "";
}

// 14:02
export function formatTime(value) {
  const d = new Date(value);
  return valid(d) ? timeOnly.format(d) : "";
}

// 2026-11-03
export function formatIsoDate(value) {
  const d = new Date(value);
  if (!valid(d)) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// "6 wk ago", "yesterday"
export function formatAgo(value) {
  const d = new Date(value);
  if (!valid(d)) return "";
  const seconds = (d.getTime() - Date.now()) / 1000;
  const abs = Math.abs(seconds);
  if (abs < 60) return "just now";
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), "hour");
  if (abs < 86400 * 14) return relative.format(Math.round(seconds / 86400), "day");
  if (abs < 86400 * 60) return relative.format(Math.round(seconds / (86400 * 7)), "week");
  if (abs < 86400 * 365) return relative.format(Math.round(seconds / (86400 * 30)), "month");
  return relative.format(Math.round(seconds / (86400 * 365)), "year");
}

// 182 KB / 1.4 MB
export function formatBytes(size) {
  if (!Number.isFinite(size)) return "";
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function fileExtension(name = "") {
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot + 1).toUpperCase() : "FILE";
}

export function shortId(id = "") {
  return String(id).slice(0, 8);
}

// Backend text sometimes starts with a warning emoji; the UI shows its own icon.
export function stripLeadingEmoji(text = "") {
  return String(text).replace(/^(?:⚠️?|️|\s)+/u, "");
}

export function startsWithWarning(text = "") {
  return /^\s*(?:⚠|️)/u.test(String(text));
}

export function uid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
