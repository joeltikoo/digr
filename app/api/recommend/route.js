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

  // occasional cleanup so the map doesn't grow forever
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

async function deezerGet(path) {
  const res = await fetch(`${DEEZER}${path}`, { signal: AbortSignal.timeout(5000) })
  const data = await res.json()
  if (data.error) throw new Error(data.error.message || "deezer error")
  return data
}

async function getDeezerData(artistName) {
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
      `/search/artist?q=${encodeURIComponent(artistName)}&limit=5`
    )

    const target = norm(artistName)
    const match = (search.data || []).find(a => norm(a.name) === target)
    if (!match) return empty

    const [top, related] = await Promise.all([
      deezerGet(`/artist/${match.id}/top?limit=5`).catch(() => ({ data: [] })),
      deezerGet(`/artist/${match.id}/related?limit=4`).catch(() => ({ data: [] }))
    ])

    const preview = (top.data || []).find(t => t.preview)
    const fans = typeof match.nb_fan === "number" ? match.nb_fan : null

    console.log(`[deezer] ${artistName}: ${fans} fans`)

    let obscurity = null
    if (fans !== null) {
      obscurity = LEVELS.find(l => fans < l.max).label
    }

    return {
      onDeezer: true,
      fans,
      obscurity,
      similar: (related.data || []).map(a => a.name),
      image: match.picture_medium || null,
      previewUrl: preview?.preview || null,
      previewTitle: preview?.title || null,
      deezerUrl: match.link || null
    }
  } catch (err) {
    console.warn(`Deezer failed for ${artistName}:`, err.message)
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

    const seedSet = new Set(
      (seeds || "").split(",").map(s => norm(s.trim())).filter(Boolean)
    )
    const fresh = data.artists.filter(a => !seedSet.has(norm(a.name)))

    const enriched = await Promise.all(
      fresh.map(async artist => {
        const deezer = await getDeezerData(artist.name)
        return { ...artist, ...deezer }
      })
    )

    return Response.json({ artists: enriched })

  } catch (err) {
    console.error("API error:", err)
    return Response.json({ error: err.message }, { status: 500 })
  }
}
