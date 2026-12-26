import Groq from "groq-sdk"

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
const DEEZER = "https://api.deezer.com"

// ---------- rate limiting ----------
const RATE_LIMIT = 10          // max requests
const WINDOW_MS = 60 * 1000    // per 60 seconds
const hits = new Map()         // ip -> array of request timestamps

function getIp(request) {
  const fwd = request.headers.get("x-forwarded-for")
  if (fwd) return fwd.split(",")[0].trim()
  return request.headers.get("x-real-ip") || "unknown"
}

function checkRateLimit(ip) {
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS)

  if (recent.length >= RATE_LIMIT) {
    const retryAfter = Math.ceil((WINDOW_MS - (now - recent[0])) / 1000)
    hits.set(ip, recent)
    return { limited: true, retryAfter }
  }

  recent.push(now)
  hits.set(ip, recent)

  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (times.every(t => now - t >= WINDOW_MS)) hits.delete(key)
    }
  }

  return { limited: false, retryAfter: 0 }
}

// ---------- deezer ----------
const LEVELS = [
  { max: 1000, label: "extremely underground" },
  { max: 10000, label: "very underground" },
  { max: 50000, label: "underground" },
  { max: 250000, label: "somewhat niche" },
  { max: Infinity, label: "mainstream" }
]

function norm(s) {
  return String(s)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
}

// strips "(feat. x)", "[remastered]", "ft. x" before comparing titles
function cleanTitle(s) {
  const stripped = String(s)
    .replace(/\(.*?\)|\[.*?\]/g, "")
    .replace(/\b(feat|ft)\.?.*$/i, "")
  return norm(stripped) || norm(s)
}

function titlesMatch(a, b) {
  if (!a || !b) return false
  if (a === b) return true
  // allow "Song" vs "Song - Radio Edit" style differences on longer titles
  return Math.min(a.length, b.length) >= 6 && (a.includes(b) || b.includes(a))
}

function yearOf(date) {
  const y = parseInt(String(date || "").slice(0, 4))
  return Number.isFinite(y) ? y : null
}

// Deezer lists the same album several times (deluxe, regional), keep one of each
function dedupeByTitle(items) {
  const seen = new Set()
  return items.filter(it => {
    const key = cleanTitle(it.title)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

async function deezerGet(path) {
  const res = await fetch(`${DEEZER}${path}`, { signal: AbortSignal.timeout(5000) })
  const data = await res.json()
  if (data.error) throw new Error(data.error.message || "deezer error")
  return data
}

function unverified(list) {
  return (list || []).map(x => ({ title: x.title, year: x.year ?? null, verified: false }))
}

// keep only suggestions that exist on Deezer, then top up with real ones
function buildTracks(suggested, catalog) {
  const used = new Set()
  const out = []

  for (const s of suggested || []) {
    const key = cleanTitle(s.title)
    const hit = catalog.find(t => !used.has(t.id) && titlesMatch(key, cleanTitle(t.title)))
    if (hit) {
      used.add(hit.id)
      out.push({
        title: hit.title,
        year: null, // Deezer's top-tracks list has no reliable release year
        url: `https://www.deezer.com/track/${hit.id}`,
        verified: true
      })
    }
  }

  for (const t of catalog) {
    if (out.length >= 3) break
    if (used.has(t.id)) continue
    used.add(t.id)
    out.push({
      title: t.title,
      year: null,
      url: `https://www.deezer.com/track/${t.id}`,
      verified: true
    })
  }

  return out.slice(0, 3)
}

function buildAlbums(suggested, catalog) {
  const used = new Set()
  const out = []

  for (const s of suggested || []) {
    const key = cleanTitle(s.title)
    const hit = catalog.find(a => !used.has(a.id) && titlesMatch(key, cleanTitle(a.title)))
    if (hit) {
      used.add(hit.id)
      out.push({
        title: hit.title,
        year: yearOf(hit.release_date),
        url: `https://www.deezer.com/album/${hit.id}`,
        verified: true
      })
    }
  }

  // top up with real albums/EPs, newest first
  const rest = catalog
    .filter(a => !used.has(a.id))
    .sort((x, y) => String(y.release_date).localeCompare(String(x.release_date)))
  for (const a of rest) {
    if (out.length >= 2) break
    used.add(a.id)
    out.push({
      title: a.title,
      year: yearOf(a.release_date),
      url: `https://www.deezer.com/album/${a.id}`,
      verified: true
    })
  }

  return out.slice(0, 2)
}

async function getDeezerData(artist) {
  const empty = {
    onDeezer: false,
    fans: null,
    obscurity: null,
    similar: [],
    image: null,
    previewUrl: null,
    previewTitle: null,
    deezerUrl: null
  }

  try {
    const search = await deezerGet(
      `/search/artist?q=${encodeURIComponent(artist.name)}&limit=5`
    )

    // only accept an exact name match so we don't enrich the wrong artist
    const target = norm(artist.name)
    const match = (search.data || []).find(a => norm(a.name) === target)
    if (!match) return empty

    const [top, related, albums] = await Promise.all([
      deezerGet(`/artist/${match.id}/top?limit=50`).catch(() => ({ data: [] })),
      deezerGet(`/artist/${match.id}/related?limit=4`).catch(() => ({ data: [] })),
      deezerGet(`/artist/${match.id}/albums?limit=100`).catch(() => ({ data: [] }))
    ])

    const topTracks = (top.data || []).filter(t => t.title)
    const catalogAlbums = dedupeByTitle((albums.data || []).filter(a => a.title))

    const preview = topTracks.find(t => t.preview)
    const fans = typeof match.nb_fan === "number" ? match.nb_fan : null

    console.log(
      `[deezer] ${artist.name}: ${fans} fans, ${topTracks.length} tracks, ${catalogAlbums.length} albums`
    )

    let obscurity = null
    if (fans !== null) {
      obscurity = LEVELS.find(l => fans < l.max).label
    }

    const result = {
      onDeezer: true,
      fans,
      obscurity,
      similar: (related.data || []).map(a => a.name),
      image: match.picture_medium || null,
      previewUrl: preview?.preview || null,
      previewTitle: preview?.title || null,
      deezerUrl: match.link || null
    }

    // only replace the AI's lists when Deezer actually gave us a catalog to check against
    result.tracks = topTracks.length > 0
      ? buildTracks(artist.tracks, topTracks)
      : unverified(artist.tracks)
    result.albums = catalogAlbums.length > 0
      ? buildAlbums(artist.albums, catalogAlbums)
      : unverified(artist.albums)

    return result
  } catch (err) {
    console.warn(`Deezer failed for ${artist.name}:`, err.message)
    return empty
  }
}

// ---------- route ----------
export async function POST(request) {
  const ip = getIp(request)
  const { limited, retryAfter } = checkRateLimit(ip)

  if (limited) {
    return Response.json(
      { error: `Too many requests. Try again in ${retryAfter} seconds.` },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    )
  }

  try {
    const { vibe, seeds, refs } = await request.json()

    const prompt = [
      "You are a music expert. You must respond with ONLY a JSON object.",
      "Do not write any explanation, greeting, or text before or after the JSON.",
      "",
      "Vibe: " + (vibe || "not specified"),
      "Seed artists: " + (seeds || "not specified"),
      "Reference songs/albums: " + (refs || "not specified"),
      "",
      "Return this exact structure:",
      `{
  "artists": [
    {
      "name": "Artist Name",
      "genre": "specific genre",
      "vibe": "3-4 word descriptor",
      "why": "one sentence why this matches",
      "tracks": [
        { "title": "Track Name", "year": 2020 }
      ],
      "albums": [
        { "title": "Album Name", "year": 2021 }
      ]
    }
  ]
}`,
      "",
      "Rules:",
      "- 6 to 8 artists",
      "- NEVER include any of the seed artists or artists named in the reference songs/albums",
      "- underground and niche only, no mainstream, prefer artists with very small followings",
      "- only recommend real artists that actually exist",
      "- only list tracks and albums you are certain really exist. Fewer is better than invented ones",
      "- 2-3 tracks per artist",
      "- 1-2 albums per artist",
      "- return ONLY the JSON, nothing else"
    ].join("\n")

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" }
    })

    const text = completion.choices[0].message.content
    const match = text.match(/\{[\s\S]*\}/)
    if (!match) throw new Error("no JSON found in response")
    const data = JSON.parse(match[0])
    if (!Array.isArray(data.artists)) throw new Error("bad response format")

    // drop any seed artists the model echoed back
    const seedSet = new Set(
      (seeds || "").split(",").map(s => norm(s.trim())).filter(Boolean)
    )
    const fresh = data.artists
      .filter(a => a && a.name && !seedSet.has(norm(a.name)))
      .map(a => ({
        ...a,
        tracks: Array.isArray(a.tracks) ? a.tracks : [],
        albums: Array.isArray(a.albums) ? a.albums : []
      }))

    const enriched = await Promise.all(
      fresh.map(async artist => {
        const deezer = await getDeezerData(artist)
        const merged = { ...artist, ...deezer }
        // artists we couldn't check keep the AI's lists, marked as unverified
        if (!deezer.onDeezer) {
          merged.tracks = unverified(artist.tracks)
          merged.albums = unverified(artist.albums)
        }
        return merged
      })
    )

    return Response.json({ artists: enriched })

  } catch (err) {
    console.error("API error:", err)
    return Response.json({ error: err.message }, { status: 500 })
  }
}
