// Local taste memory for DIGR. Everything lives in localStorage, no accounts.

export const KEY = 'digr_taste_profile'
const MAX_ENTRIES = 100
const MAX_SEEN = 80
const PROMPT_EXCLUDE_CAP = 15

/**
 * @typedef {'too_mainstream' | 'wrong_vibe' | 'not_my_sound'} DislikeReason
 *
 * @typedef {Object} LikedEntry
 * @property {string} deezerId
 * @property {string} name
 * @property {string} track
 * @property {number} fanCount
 * @property {string[]} [tags]
 * @property {number} timestamp
 *
 * @typedef {Object} DislikedEntry
 * @property {string} deezerId
 * @property {string} name
 * @property {number} fanCount
 * @property {DislikeReason} [reason]
 * @property {string[]} [tags]
 * @property {number} timestamp
 *
 * @typedef {Object} SeenEntry
 * @property {string} deezerId
 * @property {string} name
 * @property {number} timestamp
 *
 * @typedef {Object} TasteProfile
 * @property {LikedEntry[]} liked
 * @property {DislikedEntry[]} disliked
 * @property {SeenEntry[]} seen
 * @property {number | null} preferredMaxFans
 */

/** @returns {TasteProfile} */
function emptyProfile() {
  return { liked: [], disliked: [], seen: [], preferredMaxFans: null }
}

/** @param {TasteProfile} profile @returns {TasteProfile} */
function save(profile) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(profile))
  } catch {
    // storage full or blocked, memory just won't persist
  }
  return profile
}

/**
 * Turn the raw localStorage string into a clean profile.
 * @param {string | null} raw
 * @returns {TasteProfile}
 */
export function parseTasteProfile(raw) {
  if (!raw) return emptyProfile()
  try {
    const p = JSON.parse(raw)
    return {
      liked: Array.isArray(p.liked) ? p.liked : [],
      disliked: Array.isArray(p.disliked) ? p.disliked : [],
      seen: Array.isArray(p.seen) ? p.seen : [],
      preferredMaxFans: typeof p.preferredMaxFans === 'number' ? p.preferredMaxFans : null
    }
  } catch {
    return emptyProfile()
  }
}

/** @returns {TasteProfile} */
export function getTasteProfile() {
  if (typeof window === 'undefined') return emptyProfile()
  try {
    return parseTasteProfile(window.localStorage.getItem(KEY))
  } catch {
    return emptyProfile()
  }
}

/** @param {TasteProfile} profile */
export function hasTasteData(profile) {
  return (
    profile.liked.length > 0 ||
    profile.disliked.length > 0 ||
    profile.seen.length > 0 ||
    profile.preferredMaxFans !== null
  )
}

/**
 * Save a like or dislike. Calling it again for the same artist replaces the old rating
 * (that's how a dislike reason gets attached).
 * @param {'like' | 'dislike'} type
 * @param {{ deezerId: string, name: string, fanCount: number, track?: string, tags?: string[] }} artist
 * @param {DislikeReason} [reason]
 * @returns {TasteProfile}
 */
export function recordFeedback(type, artist, reason) {
  const profile = getTasteProfile()
  const id = String(artist.deezerId)
  const now = Date.now()
  const fanCount = typeof artist.fanCount === 'number' ? artist.fanCount : 0

  profile.liked = profile.liked.filter(x => x.deezerId !== id)
  profile.disliked = profile.disliked.filter(x => x.deezerId !== id)

  if (type === 'like') {
    profile.liked.push({
      deezerId: id,
      name: artist.name,
      track: artist.track || '',
      fanCount,
      tags: artist.tags || [],
      timestamp: now
    })
  } else {
    profile.disliked.push({
      deezerId: id,
      name: artist.name,
      fanCount,
      reason,
      tags: artist.tags || [],
      timestamp: now
    })
    // "too mainstream" pulls the target obscurity down
    if (reason === 'too_mainstream' && fanCount > 0) {
      const target = Math.max(500, Math.round(fanCount * 0.5))
      profile.preferredMaxFans = profile.preferredMaxFans
        ? Math.min(profile.preferredMaxFans, target)
        : target
    }
  }

  profile.liked = profile.liked.slice(-MAX_ENTRIES)
  profile.disliked = profile.disliked.slice(-MAX_ENTRIES)
  return save(profile)
}

/** Remove a like or dislike (used when the user taps the active button again). */
export function clearFeedback(deezerId) {
  const profile = getTasteProfile()
  const id = String(deezerId)
  profile.liked = profile.liked.filter(x => x.deezerId !== id)
  profile.disliked = profile.disliked.filter(x => x.deezerId !== id)
  return save(profile)
}

/**
 * Remember which artists have already been shown so new digs stay fresh.
 * @param {{ deezerId: string, name: string }[]} artists
 */
export function recordSeen(artists) {
  const profile = getTasteProfile()
  const have = new Set(profile.seen.map(s => s.deezerId))
  const now = Date.now()
  for (const a of artists) {
    const id = String(a.deezerId)
    if (!have.has(id)) {
      profile.seen.push({ deezerId: id, name: a.name, timestamp: now })
      have.add(id)
    }
  }
  profile.seen = profile.seen.slice(-MAX_SEEN)
  return save(profile)
}

/** @returns {TasteProfile} */
export function clearTasteProfile() {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
  return emptyProfile()
}

/**
 * Artist names to keep out of the next dig: recent dislikes first, then recently seen.
 * @param {TasteProfile} profile
 * @param {number} [limit]
 * @returns {string[]}
 */
export function getExcludeNames(profile, limit = 60) {
  const ordered = [
    ...[...profile.disliked].reverse().map(x => x.name),
    ...[...profile.seen].reverse().map(x => x.name)
  ]
  const out = []
  const have = new Set()
  for (const name of ordered) {
    const k = String(name).toLowerCase()
    if (!k || have.has(k)) continue
    have.add(k)
    out.push(name)
    if (out.length >= limit) break
  }
  return out
}

/**
 * Short plain-text summary that gets added to the model prompt (2-4 lines, or '' if empty).
 * @param {TasteProfile} profile
 * @returns {string}
 */
export function buildPromptContext(profile) {
  const lines = []

  const names = getExcludeNames(profile, PROMPT_EXCLUDE_CAP)
  if (names.length > 0) {
    lines.push(`Never recommend these artists (already rated or seen): ${names.join(', ')}.`)
  }

  if (profile.preferredMaxFans) {
    lines.push(
      `The listener wants more underground picks: target artists with under ${profile.preferredMaxFans.toLocaleString('en-US')} Deezer fans.`
    )
  } else {
    const fans = profile.liked.map(x => x.fanCount).filter(n => n > 0).sort((a, b) => a - b)
    if (fans.length > 0) {
      const mid = Math.floor(fans.length / 2)
      const median = fans.length % 2 ? fans[mid] : Math.round((fans[mid - 1] + fans[mid]) / 2)
      lines.push(
        `Artists they liked had a median of about ${median.toLocaleString('en-US')} Deezer fans, so stay at or below that level of obscurity.`
      )
    }
  }

  const recent = profile.liked.slice(-5)
  if (recent.length > 0) {
    const parts = recent.map(x => (x.tags && x.tags.length ? `${x.name} (${x.tags.join(', ')})` : x.name))
    lines.push(`Sound direction, based on artists they recently liked: ${parts.join('; ')}.`)
  }

  return lines.join('\n')
}