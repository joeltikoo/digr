import Groq from "groq-sdk"
import { getIp, checkRateLimit } from "../../../lib/server/rateLimit"
import { norm, cleanString, cleanBlock } from "../../../lib/server/text"
import { enrichArtist } from "../../../lib/server/deezer"
import { buildPrompt } from "../../../lib/server/prompt"

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export async function POST(request) {
  let body
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 })
  }

  // count: 1 means "swap one card", which is cheaper for the rate limit
  const swap = body?.count === 1
  const { limited, retryAfter } = checkRateLimit(getIp(request), swap ? 0.5 : 1)

  if (limited) {
    return Response.json(
      { error: `Too many requests. Try again in ${retryAfter} seconds.` },
      { status: 429, headers: { "Retry-After": String(retryAfter) } }
    )
  }

  try {
    const vibe = cleanString(body.vibe, 300)
    const seeds = cleanString(body.seeds, 300)
    const refs = cleanString(body.refs, 300)
    const tasteContext = cleanBlock(body.tasteContext, 4, 800)
    const exclude = Array.isArray(body.exclude)
      ? body.exclude.slice(0, 80).map(s => cleanString(s, 80)).filter(Boolean)
      : []

    const completion = await groq.chat.completions.create({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
      messages: [{ role: "user", content: buildPrompt({ vibe, seeds, refs, tasteContext, swap }) }],
      response_format: { type: "json_object" }
    })

    const text = completion.choices[0].message.content
    const found = text.match(/\{[\s\S]*\}/)
    if (!found) throw new Error("no JSON found in response")
    const data = JSON.parse(found[0])
    if (!Array.isArray(data.artists)) throw new Error("bad response format")

    // drop seeds, already-rated/seen artists and duplicates (don't trust the model to do it)
    const blocked = new Set([
      ...seeds.split(",").map(s => norm(s.trim())).filter(Boolean),
      ...exclude.map(norm).filter(Boolean)
    ])
    const taken = new Set()

    const fresh = data.artists
      .filter(a => a && typeof a.name === "string" && a.name.trim())
      .filter(a => {
        const k = norm(a.name)
        if (!k || blocked.has(k) || taken.has(k)) return false
        taken.add(k)
        return true
      })
      .map(a => ({
        ...a,
        tracks: Array.isArray(a.tracks) ? a.tracks : [],
        albums: Array.isArray(a.albums) ? a.albums : []
      }))
      .slice(0, swap ? 3 : 8)

    const enriched = await Promise.all(fresh.map(enrichArtist))

    if (swap) {
      const pick = enriched.find(a => a.onDeezer) || enriched[0]
      return Response.json({ artists: pick ? [pick] : [] })
    }

    return Response.json({ artists: enriched })

  } catch (err) {
    console.error("API error:", err)
    return Response.json({ error: err.message }, { status: 500 })
  }
}
