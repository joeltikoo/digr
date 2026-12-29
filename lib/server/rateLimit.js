// a full dig costs 1, a single-card swap costs 0.5
const RATE_LIMIT = 10          // max total cost
const WINDOW_MS = 60 * 1000    // per 60 seconds
const hits = new Map()         // ip -> [{ t, cost }]

export function getIp(request) {
  const fwd = request.headers.get("x-forwarded-for")
  if (fwd) return fwd.split(",")[0].trim()
  return request.headers.get("x-real-ip") || "unknown"
}

export function checkRateLimit(ip, cost) {
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter(h => now - h.t < WINDOW_MS)
  const used = recent.reduce((sum, h) => sum + h.cost, 0)

  if (used + cost > RATE_LIMIT) {
    const retryAfter = Math.max(1, Math.ceil((WINDOW_MS - (now - recent[0].t)) / 1000))
    hits.set(ip, recent)
    return { limited: true, retryAfter }
  }

  recent.push({ t: now, cost })
  hits.set(ip, recent)

  // occasional cleanup so the map doesn't grow forever
  if (hits.size > 5000) {
    for (const [key, list] of hits) {
      if (list.every(h => now - h.t >= WINDOW_MS)) hits.delete(key)
    }
  }

  return { limited: false, retryAfter: 0 }
}