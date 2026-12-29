// small text helpers used by the API route

export function norm(s) {
  return String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
}

export function cleanString(v, max) {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : ""
}

export function cleanBlock(v, maxLines, maxChars) {
  if (typeof v !== "string") return ""
  return v
    .replace(/\r/g, "")
    .split("\n")
    .map(l => l.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .slice(0, maxLines)
    .join("\n")
    .slice(0, maxChars)
}

// strips "(feat. x)", "[remastered]", "ft. x" before comparing titles
export function cleanTitle(s) {
  const stripped = String(s)
    .replace(/\(.*?\)|\[.*?\]/g, "")
    .replace(/\b(feat|ft)\.?.*$/i, "")
  return norm(stripped) || norm(s)
}

export function titlesMatch(a, b) {
  if (!a || !b) return false
  if (a === b) return true
  return Math.min(a.length, b.length) >= 6 && (a.includes(b) || b.includes(a))
}

export function yearOf(date) {
  const y = parseInt(String(date || "").slice(0, 4))
  return Number.isFinite(y) ? y : null
}