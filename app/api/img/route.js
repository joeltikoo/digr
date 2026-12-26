export async function GET(request) {
  const raw = new URL(request.url).searchParams.get("url")

  let target
  try {
    target = new URL(raw)
  } catch {
    return new Response("bad url", { status: 400 })
  }

  const allowed =
    target.protocol === "https:" &&
    (target.hostname === "dzcdn.net" || target.hostname.endsWith(".dzcdn.net"))

  if (!allowed) {
    return new Response("host not allowed", { status: 400 })
  }

  try {
    const upstream = await fetch(target.toString(), { signal: AbortSignal.timeout(5000) })
    if (!upstream.ok) return new Response("upstream error", { status: 502 })

    const type = upstream.headers.get("content-type") || ""
    if (!type.startsWith("image/")) return new Response("not an image", { status: 400 })

    const buf = await upstream.arrayBuffer()
    if (buf.byteLength > 2_000_000) return new Response("too large", { status: 413 })

    return new Response(buf, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=86400, s-maxage=86400"
      }
    })
  } catch {
    return new Response("fetch failed", { status: 502 })
  }
}
