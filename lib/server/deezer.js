import { norm, cleanTitle, titlesMatch, yearOf } from "./text"

const DEEZER = "https://api.deezer.com"

// obscurity labels from Deezer fan counts. Tune these after checking your logs
const LEVELS = [
  { max: 1000, label: "extremely underground" },
  { max: 10000, label: "very underground" },
  { max: 50000, label: "underground" },
  { max: 250000, label: "somewhat niche" },
  { max: Infinity, label: "mainstream" }
]

async function deezerGet(path) {
  const res = await fetch(`${DEEZER}${path}`, { signal: AbortSignal.timeout(5000) })
  const data = await res.json()
  if (data.error) throw new Error(data.error.message || "deezer error")
  return data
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
        year: null,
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

const NOT_ON_DEEZER = {
  onDeezer: false,
  deezerId: null,
  fans: null,
  obscurity: null,
  similar: [],
  image: null,
  imageXl: null,
  previewUrl: null,
  previewTitle: null,
  deezerUrl: null
}

async function getDeezerData(artist) {
  try {
    const search = await deezerGet(
      `/search/artist?q=${encodeURIComponent(artist.name)}&limit=5`
    )

    // only accept an exact name match so we don't enrich the wrong artist
    const target = norm(artist.name)
    const match = (search.data || []).find(a => norm(a.name) === target)
    if (!match) return NOT_ON_DEEZER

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

    return {
      onDeezer: true,
      deezerId: String(match.id),
      fans,
      obscurity: fans !== null ? LEVELS.find(l => fans < l.max).label : null,
      similar: (related.data || []).map(a => a.name),
      image: match.picture_medium || null,
      imageXl: match.picture_xl || match.picture_big || null,
      previewUrl: preview?.preview || null,
      previewTitle: preview?.title || null,
      deezerUrl: match.link || null,
      // only replace the AI's lists when Deezer gave us a catalog to check against
      tracks: topTracks.length > 0 ? buildTracks(artist.tracks, topTracks) : unverified(artist.tracks),
      albums: catalogAlbums.length > 0 ? buildAlbums(artist.albums, catalogAlbums) : unverified(artist.albums)
    }
  } catch (err) {
    console.warn(`Deezer failed for ${artist.name}:`, err.message)
    return NOT_ON_DEEZER
  }
}

// the one function the route needs: AI artist in, enriched artist out
export async function enrichArtist(artist) {
  const deezer = await getDeezerData(artist)
  if (!deezer.onDeezer) {
    // artists we couldn't check keep the AI's lists, marked as unverified
    return {
      ...artist,
      ...deezer,
      tracks: unverified(artist.tracks),
      albums: unverified(artist.albums)
    }
  }
  return { ...artist, ...deezer }
}